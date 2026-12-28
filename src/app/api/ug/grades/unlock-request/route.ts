import { NextResponse } from "next/server";

import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

async function getStudent() {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) return { response: NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 }) };
  const { data: profile, error: profileError } = await supabase
    .from("profiles").select("role, email_verified, verification_status, ug_matching_paid").eq("id", user.id).single();
  if (profileError) throw profileError;
  if (profile?.role !== "ug_student") return { response: NextResponse.json({ ok: false, error: "Uganda student account required" }, { status: 403 }) };
  const hasVerifiedOrGrace =
    Boolean(profile.email_verified) ||
    profile.verification_status === "queued_grace";
  if (!hasVerifiedOrGrace) return { response: NextResponse.json({ ok: false, error: "Verify your email first" }, { status: 403 }) };
  return { supabase, user, profile };
}

export async function GET() {
  try {
    const auth = await getStudent();
    if ("response" in auth) return auth.response;
    const { data, error } = await auth.supabase.from("grade_unlock_requests")
      .select("id, reason, status, created_at, reviewed_at")
      .eq("user_id", auth.user.id).order("created_at", { ascending: false }).limit(10);
    if (error) throw error;
    return NextResponse.json({ ok: true, requests: data ?? [] });
  } catch (error) {
    console.error("Grade unlock request fetch error:", error);
    return NextResponse.json({ ok: false, error: "Could not load edit requests" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getStudent();
    if ("response" in auth) return auth.response;
    if (!auth.profile.ug_matching_paid) return NextResponse.json({ ok: false, error: "A paid and locked grade profile is required" }, { status: 403 });
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
    const reason = body && typeof body === "object" ? (body as { reason?: unknown }).reason : null;
    if (typeof reason !== "string" || reason.trim().length < 10 || reason.trim().length > 1000) {
      return NextResponse.json({ ok: false, error: "Explain the correction in 10–1000 characters" }, { status: 400 });
    }
    const { data: grade, error: gradeError } = await auth.supabase.from("student_grades")
      .select("id, lock_state").eq("user_id", auth.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (gradeError) throw gradeError;
    if (!grade || grade.lock_state !== "locked") return NextResponse.json({ ok: false, error: "Only locked grades can be edited by request" }, { status: 409 });
    const admin = createSupabaseAdminClient();
    const { data: existing, error: existingError } = await admin.from("grade_unlock_requests")
      .select("id").eq("grade_id", grade.id).eq("status", "pending").maybeSingle();
    if (existingError) throw existingError;
    if (existing) return NextResponse.json({ ok: false, error: "A request is already pending review" }, { status: 409 });

    const { data: ticket, error: insertError } = await admin.from("grade_unlock_requests")
      .insert({ grade_id: grade.id, user_id: auth.user.id, reason: reason.trim(), status: "pending" })
      .select("id, reason, status, created_at").single();
    if (insertError) throw insertError;
    const { error: lockError } = await admin.from("student_grades").update({ lock_state: "unlock_requested", updated_at: new Date().toISOString() })
      .eq("id", grade.id).eq("lock_state", "locked");
    if (lockError) throw lockError;
    return NextResponse.json({ ok: true, request: ticket }, { status: 201 });
  } catch (error) {
    console.error("Grade unlock request create error:", error);
    return NextResponse.json({ ok: false, error: "Could not submit edit request" }, { status: 500 });
  }
}
