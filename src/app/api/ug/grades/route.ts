import { NextResponse } from "next/server";

import { parseGradeInput } from "@/lib/grade-input";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

async function getStudentClient() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return {
      response: NextResponse.json(
        { ok: true, grade: null, gender: null },
        { status: 200 },
      ),
    };
  }
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) {
    return {
      response: NextResponse.json(
        { ok: false, error: "Authentication required" },
        { status: 401 },
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, gender, email_verified, verification_status, education_type")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;
  if (
    !profile ||
    (profile.role !== "ug_student" && profile.role !== "admin")
  ) {
    return {
      response: NextResponse.json(
        { ok: false, error: "Uganda student account required" },
        { status: 403 },
      ),
    };
  }
  const hasVerifiedOrGrace =
    Boolean(profile.email_verified) ||
    profile.verification_status === "queued_grace";
  if (!hasVerifiedOrGrace && profile.role !== "admin") {
    return {
      response: NextResponse.json(
        { ok: false, error: "Verify your email before saving grades" },
        { status: 403 },
      ),
    };
  }

  return { supabase, user, profile };
}

export async function GET() {
  try {
    const result = await getStudentClient();
    if ("response" in result) return result.response;

    const { data: grade, error } = await result.supabase
      .from("student_grades")
      .select(
        "id, curriculum_type, olevel_json, alevel_json, subsidiary_json, alevel_year, lock_state, created_at, updated_at",
      )
      .eq("user_id", result.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return NextResponse.json({
      ok: true,
      grade,
      gender: result.profile.gender,
      education_type: result.profile.education_type ?? "old",
    });
  } catch (error) {
    console.error("Grade fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch saved grades" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const result = await getStudentClient();
    if ("response" in result) return result.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON" },
        { status: 400 },
      );
    }

    const input = parseGradeInput(body);
    if (!input) {
      return NextResponse.json(
        { ok: false, error: "Enter valid grades, subjects, year, and gender" },
        { status: 400 },
      );
    }

    const { data: latestGrade, error: latestError } = await result.supabase
      .from("student_grades")
      .select("id, lock_state")
      .eq("user_id", result.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestError) throw latestError;
    if (
      latestGrade &&
      latestGrade.lock_state !== "draft" &&
      latestGrade.lock_state !== "admin_unlocked"
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "These grades are locked. Request an edit before changing them.",
        },
        { status: 409 },
      );
    }

    const gradeValues = {
      curriculum_type: input.curriculum_type,
      olevel_json: input.olevel_json,
      alevel_json: input.alevel_json,
      subsidiary_json: input.subsidiary_json,
      alevel_year: input.alevel_year,
    };

    const wasAdminUnlocked = latestGrade?.lock_state === "admin_unlocked";
    const gradeClient = wasAdminUnlocked
      ? createSupabaseAdminClient()
      : result.supabase;
    const gradeQuery = latestGrade
      ? gradeClient
          .from("student_grades")
          .update({
            ...gradeValues,
            ...(wasAdminUnlocked
              ? { lock_state: "locked", locked_at: new Date().toISOString() }
              : {}),
          })
          .eq("id", latestGrade.id)
          .eq("user_id", result.user.id)
          .eq("lock_state", latestGrade.lock_state)
      : result.supabase
          .from("student_grades")
          .insert({ ...gradeValues, user_id: result.user.id });

    const { data: grade, error: saveError } = await gradeQuery
      .select(
        "id, curriculum_type, olevel_json, alevel_json, subsidiary_json, alevel_year, lock_state, created_at, updated_at",
      )
      .single();

    if (saveError) throw saveError;

    const { error: genderError } = await result.supabase
      .from("profiles")
      .update({ gender: input.gender })
      .eq("id", result.user.id);
    if (genderError) throw genderError;

    return NextResponse.json(
      { ok: true, grade, gender: input.gender },
      { status: 200 },
    );
  } catch (error) {
    console.error("Grade save error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to save grades" },
      { status: 500 },
    );
  }
}
