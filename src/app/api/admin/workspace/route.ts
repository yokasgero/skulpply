import { NextResponse } from "next/server";
import { enrichNationality } from "@/lib/country-phone-rules";
import { requireAdmin } from "@/lib/require-role";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({
        ok: true,
        pending_opportunities: [],
        opportunities: [],
        flagged_links: [],
        weighting_rules: [],
        universities: [],
        courses: [],
      });
    }
    const auth = await requireAdmin();
    if ("response" in auth) return auth.response;

    const [
      pendingOpps,
      allOpps,
      flagged,
      rules,
      universities,
      courses,
      nationalities,
      emailQueue,
    ] = await Promise.all([
      auth.supabase
        .from("opportunities")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(50),
      auth.supabase
        .from("opportunities")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      auth.supabase
        .from("flagged_links")
        .select("id, opportunity_id, reporter_id, reason, resolution, created_at, opportunities(title, official_domain, apply_url, status)")
        .is("resolution", null)
        .order("created_at", { ascending: false })
        .limit(50),
      auth.supabase
        .from("weighting_rules")
        .select("*")
        .order("curriculum_type")
        .order("level")
        .order("grade_code"),
      auth.supabase
        .from("universities")
        .select("*")
        .order("type")
        .order("name"),
      auth.supabase
        .from("courses")
        .select("id, name, code, award_level, duration_years, tuition_ugx, cutoff_govt, university_id")
        .order("name")
        .limit(100),
      auth.supabase
        .from("nationalities")
        .select("*")
        .order("name"),
      createSupabaseAdminClient()
        .from("verification_queue")
        .select("id, email, status, scheduled_for, link_expires_at, sent_at, created_at")
        .order("created_at", { ascending: false })
        .limit(50)
        .then((res) => res, () => ({ data: [], error: null })),
    ]);

    for (const r of [pendingOpps, allOpps, flagged, rules, universities, courses, nationalities]) {
      if (r.error) throw r.error;
    }

    return NextResponse.json({
      ok: true,
      pending_opportunities: pendingOpps.data ?? [],
      opportunities: allOpps.data ?? [],
      flagged_links: flagged.data ?? [],
      weighting_rules: rules.data ?? [],
      universities: universities.data ?? [],
      courses: courses.data ?? [],
      nationalities: (nationalities.data ?? []).map((row) => enrichNationality(row)),
      verification_queue: emailQueue.data ?? [],
    });
  } catch (error) {
    console.error("Admin workspace fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load admin workspace data" },
      { status: 500 },
    );
  }
}
