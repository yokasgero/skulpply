/**
 * Skulpply — DGateway unified payments client.
 *
 * Single unified REST API + webhook for both local and international payments:
 *   • UGX 5,000 one-time course matching unlock (itec / relworx rails — MTN & Airtel)
 *   • $5/mo or $50/yr Verified Opportunities Basket subscriptions (Stripe rail)
 *
 * Sandbox keys: dgw_test_* (free). Production: live keys.
 * Fee: UGX 150,000 one-time API connection fee + 8% per successful transaction.
 */

interface DGatewayConfig {
  baseUrl: string;
  apiKey: string;
  webhookSecret: string;
}

const config: DGatewayConfig = {
  baseUrl: process.env.DGATEWAY_BASE_URL ?? "https://api.dgateway.test",
  apiKey: process.env.DGATEWAY_API_KEY ?? "",
  webhookSecret: process.env.DGATEWAY_WEBHOOK_SECRET ?? "",
};

export interface DGatewayPaymentRequest {
  amount: number;
  currency: string; // "UGX" | "USD" | "EUR" | "GBP"
  purpose: "ug_matching" | "basket_monthly" | "basket_yearly";
  rail: "iotec" | "relworx" | "stripe";
  customer_email: string;
  customer_phone?: string; // required for itec/relworx mobile money
  reference: string; // unique merchant reference
  metadata?: Record<string, string>;
}

export interface DGatewayPaymentResponse {
  success: boolean;
  transaction_ref: string;
  status: "pending" | "succeeded" | "failed";
  checkout_url?: string; // redirect customer here to complete payment
  amount: number;
  currency: string;
  fee?: number; // 8% transaction fee
  created_at: string;
}

export interface DGatewayWebhookEvent {
  event: "payment.succeeded" | "payment.failed" | "subscription.created" | "subscription.renewed" | "subscription.cancelled";
  transaction_ref: string;
  reference: string;
  status: "succeeded" | "failed" | "refunded";
  amount: number;
  currency: string;
  purpose: string;
  rail: string;
  customer_email: string;
  timestamp: string;
  signature: string; // HMAC-SHA256 using webhook_secret
}

export class DGatewayError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "DGatewayError";
  }
}

/**
 * Initialize a payment with DGateway. Returns a checkout_url to redirect the
 * student to complete the payment (mobile money STK push or card entry).
 */
export async function initializePayment(
  req: DGatewayPaymentRequest,
): Promise<DGatewayPaymentResponse> {
  const res = await fetch(`${config.baseUrl}/v1/payments/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": req.reference,
    },
    body: JSON.stringify(req),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new DGatewayError(res.status, `DGateway init failed: ${body}`);
  }

  return res.json();
}

/**
 * Verify a payment transaction by reference (used as a fallback / audit check).
 */
export async function verifyTransaction(
  reference: string,
): Promise<DGatewayPaymentResponse> {
  const res = await fetch(`${config.baseUrl}/v1/payments/${reference}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new DGatewayError(res.status, `DGateway verify failed: ${body}`);
  }

  return res.json();
}

/**
 * Compute the 8% DGateway transaction fee on an amount.
 */
export function computeFee(amount: number): number {
  return Math.round((amount * 8) / 100);
}

/**
 * Verify a webhook signature (HMAC-SHA256).
 */
export async function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret = config.webhookSecret,
): Promise<boolean> {
  if (!secret) return false;

  const provided = signature.trim().replace(/^sha256=/i, "");
  if (!/^[\da-f]{64}$/i.test(provided)) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)),
  );
  const expected = Array.from(digest, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |=
      expected.charCodeAt(index) ^ provided.toLowerCase().charCodeAt(index);
  }
  return difference === 0;
}

/** Prices per spec (exclusive of taxes & fees; checkout adds them automatically) */
export const PRICES = {
  ug_matching: { amount: 5000, currency: "UGX", purpose: "ug_matching", rail: "iotec" },
  basket_monthly: { amount: 5, currency: "USD", purpose: "basket_monthly", rail: "stripe" },
  basket_yearly: { amount: 50, currency: "USD", purpose: "basket_yearly", rail: "stripe" },
} as const;
