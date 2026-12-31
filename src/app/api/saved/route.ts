import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { hasActiveBasketSubscription } from "@/lib/opportunity-entitlements";

const ITEM_TYPES = ["opportunity", "master_field"] as const;
type SavedItemType = (typeof ITEM_TYPES)[number];

export const dynamic = "force-dynamic";

function isSavedItemType(value: unknown): value is SavedItemType {
  return ITEM_TYPES.some((itemType) => itemType === value);
}

async function getAuthenticatedClient() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return { response: NextResponse.json(
    { ok: false, error: "Authentication required" },
    { status: 401 },
  ) };

  return { supabase, user };
}

export async function GET() {
  try {
    const auth = await getAuthenticatedClient();
    if ("response" in auth) return auth.response;

    const { data, error } = await auth.supabase
      .from("saved_items")
      .select("id, item_type, item_key, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ ok: true, items: data ?? [] });
  } catch (error) {
    console.error("Saved items API error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch saved items" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getAuthenticatedClient();
    if ("response" in auth) return auth.response;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON" },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid saved item" },
        { status: 400 },
      );
    }

    const { item_type, item_key } = body as {
      item_type?: unknown;
      item_key?: unknown;
    };
    if (
      !isSavedItemType(item_type) ||
      typeof item_key !== "string" ||
      !item_key.trim() ||
      item_key.trim().length > 160
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid saved item type or key" },
        { status: 400 },
      );
    }

    const normalizedKey = item_key.trim();
    if (item_type === "opportunity") {
      if (!/^[\da-f-]{36}$/i.test(normalizedKey)) {
        return NextResponse.json(
          { ok: false, error: "Invalid opportunity ID" },
          { status: 400 },
        );
      }

      const { data: profile, error: profileError } = await auth.supabase
        .from("profiles")
        .select("role, country_code")
        .eq("id", auth.user.id)
        .single();

      if (profileError) throw profileError;
      if (!profile) {
        return NextResponse.json(
          { ok: false, error: "Profile not found" },
          { status: 404 },
        );
      }

      const { data: payments, error: paymentsError } = await auth.supabase
        .from("payments")
        .select("purpose, status, created_at")
        .eq("user_id", auth.user.id)
        .in("purpose", ["basket_monthly", "basket_yearly"]);

      if (paymentsError) throw paymentsError;
      if (
        profile.role !== "admin" &&
        !hasActiveBasketSubscription(payments ?? [])
      ) {
        return NextResponse.json(
          { ok: false, error: "Active basket subscription required" },
          { status: 402 },
        );
      }

      const countryCode = profile.country_code?.trim().toUpperCase();
      if (profile.role !== "admin" && !countryCode) {
        return NextResponse.json(
          { ok: false, error: "Set a country in your profile first" },
          { status: 400 },
        );
      }

      const { data: opportunity, error } = await auth.supabase
        .from("opportunities")
        .select("id, status, eligible_countries")
        .eq("id", normalizedKey)
        .eq("status", "approved")
        .maybeSingle();

      if (error) throw error;
      if (!opportunity) {
        return NextResponse.json(
          { ok: false, error: "Approved opportunity not found" },
          { status: 404 },
        );
      }
      if (
        profile.role !== "admin" &&
        !opportunity.eligible_countries.includes(countryCode)
      ) {
        return NextResponse.json(
          { ok: false, error: "Opportunity is not eligible in your country" },
          { status: 403 },
        );
      }
    }

    const { data: existing } = await auth.supabase
      .from("saved_items")
      .select("id, item_type, item_key, created_at")
      .eq("user_id", auth.user.id)
      .eq("item_type", item_type)
      .eq("item_key", normalizedKey)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ ok: true, item: existing }, { status: 200 });
    }

    const { data, error } = await auth.supabase
      .from("saved_items")
      .insert({
        user_id: auth.user.id,
        item_type,
        item_key: normalizedKey,
      })
      .select("id, item_type, item_key, created_at")
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, item: data }, { status: 201 });
  } catch (error) {
    console.error("Saved item create error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to save item" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await getAuthenticatedClient();
    if ("response" in auth) return auth.response;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON" },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid saved item" },
        { status: 400 },
      );
    }

    const { item_type, item_key } = body as {
      item_type?: unknown;
      item_key?: unknown;
    };
    if (
      !isSavedItemType(item_type) ||
      typeof item_key !== "string" ||
      !item_key.trim() ||
      item_key.trim().length > 160
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid saved item type or key" },
        { status: 400 },
      );
    }

    const { data, error } = await auth.supabase
      .from("saved_items")
      .delete()
      .eq("user_id", auth.user.id)
      .eq("item_type", item_type)
      .eq("item_key", item_key.trim())
      .select("id");

    if (error) throw error;
    if (!data?.length) {
      return NextResponse.json(
        { ok: false, error: "Saved item not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true, removed: true });
  } catch (error) {
    console.error("Saved item delete error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to remove saved item" },
      { status: 500 },
    );
  }
}
