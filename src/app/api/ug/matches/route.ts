import { NextResponse } from "next/server";

import {
  computeGeneralBreakdown,
  evaluateCoursesForStudent,
  type CourseRow,
  type WeightingRuleRow,
} from "@/lib/pujab-matching";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/ug/matches
 *
 * Returns full qualifying course matches for an authenticated Uganda student
 * who has completed the UGX 5,000 DGateway unlock (`ug_matching_paid = true`).
 * Public universities are ranked first, followed by private universities.
 */
export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({
        ok: true,
        ug_matching_paid: false,
        lock_state: "draft",
        matches: [],
      });
    }
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { ok: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, gender, ug_matching_paid")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { ok: false, error: "Profile not found" },
        { status: 404 },
      );
    }

    if (profile.role !== "ug_student" && profile.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Uganda student account required" },
        { status: 403 },
      );
    }

    const { data: grade, error: gradeError } = await supabase
      .from("student_grades")
      .select(
        "id, curriculum_type, olevel_json, alevel_json, subsidiary_json, alevel_year, lock_state, locked_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (gradeError) throw gradeError;

    const paid = profile.role === "admin" || Boolean(profile.ug_matching_paid);
    if (!paid) {
      return NextResponse.json(
        {
          ok: true,
          ug_matching_paid: false,
          lock_state: grade?.lock_state ?? "draft",
          matches: [],
        },
        { status: 200 },
      );
    }

    if (!grade) {
      return NextResponse.json({
        ok: true,
        ug_matching_paid: true,
        lock_state: "draft",
        breakdown: null,
        matches: [],
      });
    }

    const [rulesResult, coursesResult] = await Promise.all([
      supabase
        .from("weighting_rules")
        .select(
          "curriculum_type, level, grade_code, weight_value, female_bonus, is_active",
        )
        .eq("is_active", true),
      supabase
        .from("courses")
        .select(
          "id, university_id, name, code, award_level, duration_years, tuition_ugx, functional_fees_ugx, cutoff_govt, cutoff_private, essential_subjects, relevant_subjects, intake_year, source_pdf_url, status, universities(id, name, nche_code, type, district)",
        )
        .eq("status", "active"),
    ]);

    if (rulesResult.error) throw rulesResult.error;
    if (coursesResult.error) throw coursesResult.error;

    const gradePayload = {
      curriculum_type: grade.curriculum_type as "old" | "new",
      gender: profile.gender ?? "male",
      olevel_json: (grade.olevel_json ?? {}) as Record<string, string>,
      alevel_json: (grade.alevel_json ?? {}) as Record<string, string>,
      subsidiary_json: (grade.subsidiary_json ?? {}) as Record<string, string>,
    };

    const rules = (rulesResult.data ?? []) as WeightingRuleRow[];
    const courses = (coursesResult.data ?? []) as unknown as CourseRow[];

    const breakdown = computeGeneralBreakdown(gradePayload, rules);
    const matches = evaluateCoursesForStudent(gradePayload, rules, courses);

    return NextResponse.json({
      ok: true,
      ug_matching_paid: true,
      lock_state: grade.lock_state,
      alevel_year: grade.alevel_year,
      breakdown,
      matches,
    });
  } catch (error) {
    console.error("Matches API error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load course matches" },
      { status: 500 },
    );
  }
}
