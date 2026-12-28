import type { SupabaseClient } from "@supabase/supabase-js";

export const LINK_VALIDITY_HOURS = 24;

export function isBrevoRateLimitError(status: number, bodyText: string): boolean {
  if (status === 429 || status === 402) return true;
  if (status >= 400) {
    return /limit|quota|credit|too_many_requests|rate[_ -]?limit|exceeded|daily/i.test(
      bodyText,
    );
  }
  return false;
}

export function computeNextDaySchedule(now: Date = new Date()): Date {
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1,
      6,
      0,
      0,
      0,
    ),
  );
}

export function computeLinkExpiry(sentAt: Date = new Date()): Date {
  return new Date(sentAt.getTime() + LINK_VALIDITY_HOURS * 60 * 60 * 1000);
}

export function generateVerificationToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export type BrevoSendResult =
  | { ok: true }
  | { ok: false; rateLimited: boolean; status: number; error: string };

export async function sendBrevoEmail({
  to,
  toName,
  subject,
  htmlContent,
}: {
  to: string;
  toName?: string;
  subject: string;
  htmlContent: string;
}): Promise<BrevoSendResult> {
  if (process.env.BREVO_FORCE_LIMIT === "true") {
    return {
      ok: false,
      rateLimited: true,
      status: 429,
      error: "Brevo daily limit simulated via BREVO_FORCE_LIMIT",
    };
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      rateLimited: false,
      status: 0,
      error: "BREVO_API_KEY not configured",
    };
  }

  const fromEmail = process.env.BREVO_FROM_EMAIL ?? "noreply@skulpply.ug";
  const fromName = process.env.BREVO_FROM_NAME ?? "Skulpply";

  try {
    const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        to: [{ email: to, name: toName || "Student" }],
        subject,
        htmlContent,
      }),
    });

    if (resp.ok) {
      return { ok: true };
    }

    const text = await resp.text().catch(() => "");
    return {
      ok: false,
      rateLimited: isBrevoRateLimitError(resp.status, text),
      status: resp.status,
      error: text || `Brevo HTTP ${resp.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      rateLimited: false,
      status: 502,
      error: err instanceof Error ? err.message : "Network error calling Brevo",
    };
  }
}

export async function queueUserForNextDayVerification({
  admin,
  userId,
  email,
  name,
  reason,
}: {
  admin: SupabaseClient;
  userId: string;
  email: string;
  name: string;
  reason?: string;
}): Promise<{
  scheduledFor: string;
  autoLoginTokenHash: string | null;
}> {
  const now = new Date();
  const scheduledFor = computeNextDaySchedule(now).toISOString();

  // Reuse an existing queued entry if one already exists for this user
  const { data: existing } = await admin
    .from("verification_queue")
    .select("id, scheduled_for")
    .eq("user_id", userId)
    .eq("status", "queued")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!existing) {
    const token = generateVerificationToken();
    const { error: queueErr } = await admin.from("verification_queue").insert({
      user_id: userId,
      email,
      full_name: name,
      token,
      status: "queued",
      scheduled_for: scheduledFor,
      last_error: reason ?? "Brevo daily limit reached",
    });
    if (queueErr) throw queueErr;
  }

  // Mark profile in queued_grace so the user is never locked out,
  // while still tracking that their email link hasn't been clicked yet.
  const { error: profileErr } = await admin
    .from("profiles")
    .update({
      verification_status: "queued_grace",
      verification_queued_at: now.toISOString(),
      email_verified: false,
    })
    .eq("id", userId);

  if (profileErr) throw profileErr;

  // Confirm auth.users so signInWithPassword & magic-link session creation succeed
  await admin.auth.admin.updateUserById(userId, {
    email_confirm: true,
  });

  // Generate a one-time magiclink token_hash so the client can establish a
  // session immediately even if the user didn't submit a password in that step.
  let autoLoginTokenHash: string | null = null;
  try {
    const { data: linkData } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
    autoLoginTokenHash = linkData?.properties?.hashed_token ?? null;
  } catch (err) {
    console.warn("Could not generate auto-login token_hash:", err);
  }

  return {
    scheduledFor: existing?.scheduled_for ?? scheduledFor,
    autoLoginTokenHash,
  };
}
