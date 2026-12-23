import { NextResponse } from "next/server";

import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({
        ok: true,
        metrics: {
          pending_university_updates: 0,
          verified_opportunities: 0,
          suspicious_link_reports: 0,
          grade_unlock_requests: 0,
        },
        requests: [],
        payments: [],
      });
    }
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ ok: false, error: "Admin only" }, { status: 403 });

    const [requestsResult, opportunitiesResult, reportsResult, paymentsResult, queueResult] = await Promise.all([
      supabase.from("grade_unlock_requests").select("id, grade_id, user_id, reason, status, created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
      supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("status", "approved"),
      supabase.from("flagged_links").select("id", { count: "exact", head: true }).is("resolution", null),
      supabase.from("payments").select("id, user_id, rail, purpose, amount, currency, status, external_ref, created_at").order("created_at", { ascending: false }).limit(20),
      supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("status", "pending"),
    ]);
    for (const result of [requestsResult, opportunitiesResult, reportsResult, paymentsResult, queueResult]) if (result.error) throw result.error;

    const userIds = [...new Set((requestsResult.data ?? []).map((item) => item.user_id))];
    const { data: students, error: studentsError } = userIds.length
      ? await supabase.from("profiles").select("id, email").in("id", userIds)
      : { data: [], error: null };
    if (studentsError) throw studentsError;
    const emails = new Map((students ?? []).map((student) => [student.id, student.email]));
    const requests = (requestsResult.data ?? []).map((item) => ({ ...item, student_email: emails.get(item.user_id) ?? "" }));

    return NextResponse.json({ ok: true, metrics: {
      pending_university_updates: queueResult.count ?? 0,
      verified_opportunities: opportunitiesResult.count ?? 0,
      suspicious_link_reports: reportsResult.count ?? 0,
      grade_unlock_requests: requests.length,
    }, requests, payments: paymentsResult.data ?? [] });
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ ok: false, error: "Could not load admin data" }, { status: 500 });
  }
}
