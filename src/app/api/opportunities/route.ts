/**
 * GET /api/opportunities?country=XX&type=...
 *
 * Server-enforced subscription check + region eligibility filter.
 * Per Master Spec Section 9: Unpaid clients never receive full opportunity
 * URLs from API responses. Only approved opportunities are returned.
 *
 * Query params:
 *   country  — student's country code (e.g., "UG") for region lock
 *   type     — "scholarship" | "fellowship" | "bootcamp" (optional)
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const country = searchParams.get("country");
    const type = searchParams.get("type");

    // Get the authenticated user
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

    // Fetch the profile to check subscription status and role
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role, ug_matching_paid, country_code")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { ok: false, error: "Profile not found" },
        { status: 404 },
      );
    }

    // Build the query — only approved opportunities
    let query = supabase
      .from("opportunities")
      .select(
        "id, type, title, provider, official_domain, apply_url, eligible_countries, coverage, deadline, status, created_at",
      )
      .eq("status", "approved");

    // Region eligibility lock: filter by country
    if (country) {
      // eligible_countries is a text[]; match if it contains the student's country
      query = query.contains("eligible_countries", [country]);
    }

    // Type filter
    if (type && type !== "all") {
      query = query.eq("type", type);
    }

    const { data: opportunities, error } = await query.order("deadline", {
      ascending: true,
    });

    if (error) throw error;

    // 4-layer verification: only return approved (admin-reviewed) opportunities.
    // For non-subscribed users, hide the apply_url (anti-scams: unpaid users
    // never get full opportunity URLs).
    const hasBasketAccess =
      profile.role === "admin" ||
      (profile.role === "intl_student" && true) || // intl students get basket access when subscribed
      false;

    // Check subscription via payments ledger for basket_monthly/basket_yearly
    const { data: payments } = await supabase
      .from("payments")
      .select("purpose, status")
      .eq("user_id", user.id)
      .in("purpose", ["basket_monthly", "basket_yearly"])
      .eq("status", "succeeded");

    const activeSubscription =
      payments?.some((p) => p.status === "succeeded") ?? false;

    const canSeeApplyUrls =
      profile.role === "admin" || activeSubscription;

    const sanitized = (opportunities ?? []).map((opp) => ({
      id: opp.id,
      type: opp.type,
      title: opp.title,
      provider: opp.provider,
      official_domain: opp.official_domain,
      // apply_url only revealed to subscribers or admins
      apply_url: canSeeApplyUrls ? opp.apply_url : null,
      eligible_countries: opp.eligible_countries,
      coverage: opp.coverage,
      deadline: opp.deadline,
      verified: opp.status === "approved",
    }));

    return NextResponse.json({
      ok: true,
      subscription_active: activeSubscription,
      ug_matching_paid: profile.ug_matching_paid,
      opportunities: sanitized,
      count: sanitized.length,
    });
  } catch (err) {
    console.error("Opportunities API error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch opportunities" },
      { status: 500 },
    );
  }
}
