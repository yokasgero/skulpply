import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { hasActiveBasketSubscription } from "@/lib/opportunity-entitlements";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({
        ok: true,
        ug_matching_paid: false,
        subscription_active: false,
        subscription_purpose: null,
        payments: [],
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

    const [profileRes, paymentsRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("ug_matching_paid")
        .eq("id", user.id)
        .single(),
      supabase
        .from("payments")
        .select("id, rail, purpose, amount, currency, tax_and_fees, external_ref, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const payments = paymentsRes.data ?? [];
    const activeBasket = payments.filter(
      (p) =>
        (p.purpose === "basket_monthly" || p.purpose === "basket_yearly") &&
        p.status === "succeeded",
    );
    const subscriptionActive = hasActiveBasketSubscription(
      activeBasket.map((p) => ({
        purpose: p.purpose,
        status: p.status,
        created_at: p.created_at,
      })),
    );
    const latestBasket = activeBasket[0] ?? null;

    return NextResponse.json({
      ok: true,
      ug_matching_paid: Boolean(profileRes.data?.ug_matching_paid),
      subscription_active: subscriptionActive,
      subscription_purpose: subscriptionActive ? latestBasket?.purpose ?? null : null,
      payments,
    });
  } catch (error) {
    console.error("Payment history error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load payment history" },
      { status: 500 },
    );
  }
}
