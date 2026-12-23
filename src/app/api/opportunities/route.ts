/**
 * GET /api/opportunities?country=XX&type=...
 *
 * Server-enforced subscription check + region eligibility filter.
 * Per Master Spec Section 9: Unpaid clients never receive full opportunity
 * URLs from API responses. Only approved opportunities are returned.
 *
 * Query params:
 *   country  — optional assertion; must match the authenticated profile
 *   type     — "scholarship" | "fellowship" | "bootcamp" (optional)
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { hasActiveBasketSubscription } from "@/lib/opportunity-entitlements";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const requestedCountry = searchParams.get("country")?.trim().toUpperCase();
    const type = searchParams.get("type");
    const validTypes = ["scholarship", "fellowship", "bootcamp"];

    if (type && type !== "all" && !validTypes.includes(type)) {
      return NextResponse.json(
        { ok: false, error: "Invalid opportunity type" },
        { status: 400 },
      );
    }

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

    const country = profile.country_code?.trim().toUpperCase();
    if (!country || !/^[A-Z]{2}$/.test(country)) {
      return NextResponse.json(
        { ok: false, error: "Set a valid country in your profile first" },
        { status: 400 },
      );
    }
    if (requestedCountry && requestedCountry !== country) {
      return NextResponse.json(
        { ok: false, error: "Country must match your profile" },
        { status: 403 },
      );
    }

    // Build the query — only approved opportunities
    let query = supabase
      .from("opportunities")
      .select(
        "id, type, title, provider, official_domain, apply_url, eligible_countries, coverage, deadline, status, created_at",
      )
      .eq("status", "approved");

    // The authenticated profile, not a caller-selected region, controls eligibility.
    query = query.contains("eligible_countries", [country]);

    // Type filter
    if (type && type !== "all") {
      query = query.eq("type", type);
    }

    const { data: opportunities, error } = await query.order("deadline", {
      ascending: true,
    });

    if (error) throw error;

    // Check subscription via payments ledger for basket_monthly/basket_yearly
    const { data: payments, error: paymentsError } = await supabase
      .from("payments")
      .select("purpose, status, created_at")
      .eq("user_id", user.id)
      .in("purpose", ["basket_monthly", "basket_yearly"])
      .order("created_at", { ascending: false });

    if (paymentsError) throw paymentsError;

    const activeSubscription = hasActiveBasketSubscription(payments ?? []);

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
