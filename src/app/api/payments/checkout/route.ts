import { NextResponse } from "next/server";

import {
  PRICES,
  computeFee,
  initializePayment,
  DGatewayError,
} from "@/lib/dgateway";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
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

    const body = (await request.json().catch(() => null)) as {
      purpose?: "ug_matching" | "basket_monthly" | "basket_yearly";
      rail?: "iotec" | "relworx" | "stripe";
      phone?: string;
    } | null;

    const purpose = body?.purpose;
    if (
      purpose !== "ug_matching" &&
      purpose !== "basket_monthly" &&
      purpose !== "basket_yearly"
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid payment purpose" },
        { status: 400 },
      );
    }

    const price = PRICES[purpose];
    const rail =
      purpose === "ug_matching" &&
      (body?.rail === "iotec" || body?.rail === "relworx")
        ? body.rail
        : price.rail;

    if (purpose === "ug_matching" && !body?.phone?.trim()) {
      return NextResponse.json(
        {
          ok: false,
          error: "Enter your MTN or Airtel mobile money phone number.",
        },
        { status: 400 },
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", user.id)
      .single();

    const taxAndFees = computeFee(price.amount);
    const totalAmount = price.amount + taxAndFees;
    const reference = `skp_${purpose}_${crypto.randomUUID().slice(0, 12)}`;

    // Record pending payment in audit ledger
    const adminClient = createSupabaseAdminClient();
    const { error: insertError } = await adminClient.from("payments").insert({
      user_id: user.id,
      provider: "dgateway",
      rail,
      purpose,
      amount: price.amount,
      currency: price.currency,
      tax_and_fees: taxAndFees,
      external_ref: reference,
      status: "pending",
    });
    if (insertError) throw insertError;

    if (!process.env.DGATEWAY_API_KEY) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "DGateway checkout is awaiting API credentials (DGATEWAY_API_KEY).",
          reference,
          total_amount: totalAmount,
          currency: price.currency,
        },
        { status: 503 },
      );
    }

    const response = await initializePayment({
      amount: totalAmount,
      currency: price.currency,
      purpose,
      rail,
      customer_email: profile?.email ?? user.email ?? "",
      customer_phone: body?.phone?.trim(),
      reference,
      metadata: {
        user_id: user.id,
        purpose,
      },
    });

    return NextResponse.json({
      ok: true,
      checkout_url: response.checkout_url ?? null,
      transaction_ref: response.transaction_ref,
      reference,
      total_amount: totalAmount,
      currency: price.currency,
    });
  } catch (error) {
    if (error instanceof DGatewayError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.status || 502 },
      );
    }
    console.error("Checkout initiation error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not start DGateway checkout" },
      { status: 500 },
    );
  }
}
