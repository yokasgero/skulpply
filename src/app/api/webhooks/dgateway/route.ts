/**
 * POST /api/webhooks/dgateway
 *
 * Single unified webhook receiver for DGateway (all rails: itec, relworx, stripe).
 * Per Master Spec Section 9:
 *   • Verifies the event signature
 *   • Handles UGX 5,000 one-time unlocks → ug_matching_paid = true + locks grades
 *   • Handles $5/mo · $50/yr recurring subscriptions
 *
 * Grade lock state machine (anti-account-sharing):
 *   draft → submitted → locked (on payment webhook) →
 *   unlock_requested → admin_unlocked (one edit window) → locked
 */

import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import {
  verifyWebhookSignature,
  type DGatewayWebhookEvent,
} from "@/lib/dgateway";

/** Transition a grade's lock state and record an audit timestamp. */
async function transitionGradeLock({
  supabase,
  gradeId,
  newState,
  userId,
}: {
  supabase: ReturnType<typeof createSupabaseAdminClient>;
  gradeId: string;
  newState:
    | "draft"
    | "submitted"
    | "locked"
    | "unlock_requested"
    | "admin_unlocked";
  userId: string;
}) {
  const now = new Date().toISOString();
  const updates: Record<string, unknown> = {
    lock_state: newState,
    updated_at: now,
  };

  if (newState === "locked") {
    updates.locked_at = now;
  }

  const { error } = await supabase
    .from("student_grades")
    .update(updates)
    .eq("id", gradeId)
    .eq("user_id", userId);

  if (error) throw error;
}

/** Mark a user's profile as having paid for Ugandan course matching. */
async function markUgMatchingPaid({
  supabase,
  userId,
}: {
  supabase: ReturnType<typeof createSupabaseAdminClient>;
  userId: string;
}) {
  const { error } = await supabase
    .from("profiles")
    .update({ ug_matching_paid: true })
    .eq("id", userId);

  if (error) throw error;
}

/** Record a payment in the audit ledger. */
async function recordPayment({
  supabase,
  userId,
  purpose,
  rail,
  amount,
  currency,
  taxAndFees,
  externalRef,
  status,
}: {
  supabase: ReturnType<typeof createSupabaseAdminClient>;
  userId: string;
  purpose: "ug_matching" | "basket_monthly" | "basket_yearly";
  rail: "iotec" | "relworx" | "stripe";
  amount: number;
  currency: string;
  taxAndFees: number;
  externalRef: string;
  status: "succeeded" | "failed" | "refunded";
}) {
  const { error } = await supabase.from("payments").upsert({
    user_id: userId,
    provider: "dgateway",
    rail,
    purpose,
    amount,
    currency,
    tax_and_fees: taxAndFees,
    external_ref: externalRef,
    status,
  }, { onConflict: "external_ref" });
  if (error) throw error;
}

export async function POST(req: Request) {
  try {
    const signature = req.headers.get("dgateway-signature") ?? "";
    const payload = await req.text();

    // 1. Verify webhook signature
    if (!(await verifyWebhookSignature(payload, signature))) {
      return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 401 });
    }

    let event: DGatewayWebhookEvent;
    try {
      event = JSON.parse(payload);
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
    }

    const validPurposes = ["ug_matching", "basket_monthly", "basket_yearly"];
    const validRails = ["iotec", "relworx", "stripe"];
    const validStatuses = ["succeeded", "failed", "refunded"];
    if (
      !event.transaction_ref ||
      !event.customer_email ||
      !validPurposes.includes(event.purpose) ||
      !validRails.includes(event.rail) ||
      !validStatuses.includes(event.status) ||
      !Number.isFinite(event.amount) ||
      event.amount <= 0 ||
      !event.currency
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid payment event" },
        { status: 400 },
      );
    }

    const supabase = createSupabaseAdminClient();
    const {
      event: eventType,
      transaction_ref,
      status,
      amount,
      currency,
      purpose,
      rail,
      customer_email,
    } = event;

    // 2. Find the user profile by customer email
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role, ug_matching_paid")
      .eq("email", customer_email)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { ok: false, error: "Profile not found for email" },
        { status: 404 },
      );
    }

    const userId = profile.id;

    // 3. Record the payment in the audit ledger
    const taxAndFees =
      purpose === "ug_matching"
        ? Math.round((amount * 8) / 100) // 8% DGateway fee
        : 0;

    await recordPayment({
      supabase,
      userId,
      purpose: purpose as "ug_matching" | "basket_monthly" | "basket_yearly",
      rail: rail as "iotec" | "relworx" | "stripe",
      amount,
      currency,
      taxAndFees,
      externalRef: transaction_ref,
      status: status as "succeeded" | "failed" | "refunded",
    });

    // 4. Handle by event type
    if (status === "succeeded") {
      if (purpose === "ug_matching") {
        // UGX 5,000 one-time unlock → ug_matching_paid = true + lock grades
        await markUgMatchingPaid({ supabase, userId });

        // Find the user's most recent grade submission and lock it
        const { data: grades } = await supabase
          .from("student_grades")
          .select("id, lock_state")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(1);

        if (grades?.[0] && grades[0].lock_state !== "locked") {
          await transitionGradeLock({
            supabase,
            gradeId: grades[0].id,
            newState: "locked",
            userId,
          });
        }
      } else if (purpose === "basket_monthly" || purpose === "basket_yearly") {
        // Subscription: create/extend subscription entitlement
        // (stored via payments ledger; subscription gating enforced on /api/opportunities)
      }
    }

    return NextResponse.json({ ok: true, received: eventType });
  } catch (err) {
    console.error("DGateway webhook error:", err);
    return NextResponse.json(
      { ok: false, error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}
