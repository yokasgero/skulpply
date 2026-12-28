import { NextResponse } from "next/server";
import {
  queueUserForNextDayVerification,
  sendBrevoEmail,
} from "@/lib/brevo-verification";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      user_id?: string;
      email?: string;
      name?: string;
    } | null;

    const email = body?.email?.trim().toLowerCase() ?? "";
    const name = body?.name?.trim() || "Student";
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { ok: false, error: "Valid email is required" },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();

    // Resolve user_id and profile metadata
    let userId = body?.user_id;
    let role: string | null = null;
    if (!userId) {
      const { data: profile } = await admin
        .from("profiles")
        .select("id, role, full_name")
        .eq("email", email)
        .maybeSingle();
      userId = profile?.id;
      role = profile?.role ?? null;
    } else {
      const { data: profile } = await admin
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      role = profile?.role ?? null;
    }

    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "Account not found for this email" },
        { status: 404 },
      );
    }

    // Generate cryptographically random 6-digit OTP
    const num = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
    const code = String(num).padStart(6, "0");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const { error: insertError } = await admin
      .from("email_verifications")
      .insert({
        user_id: userId,
        email,
        code,
        expires_at: expiresAt,
      });

    if (insertError) throw insertError;

    const hasApiKey = Boolean(process.env.BREVO_API_KEY);
    const forceLimit = process.env.BREVO_FORCE_LIMIT === "true";

    if (!hasApiKey && !forceLimit) {
      console.log("[Brevo dev fallback] Verification code for", email, "->", code);
      return NextResponse.json({
        ok: true,
        sent_via: "dev_fallback",
        dev_code: process.env.NODE_ENV !== "production" ? code : undefined,
      });
    }

    const sendResult = await sendBrevoEmail({
      to: email,
      toName: name,
      subject: "Verify your Skulpply account",
      htmlContent: `
        <h2>Welcome to Skulpply, ${name}</h2>
        <p>Your 6-digit email verification code is:</p>
        <p style="font-size:24px;font-weight:bold;letter-spacing:4px;">${code}</p>
        <p>This code expires in 15 minutes.</p>
      `,
    });

    if (sendResult.ok) {
      return NextResponse.json({ ok: true, sent_via: "brevo" });
    }

    if (sendResult.rateLimited) {
      console.warn(
        "[Brevo] Rate/daily limit reached; queuing next-day verification link for",
        email,
      );
      const { scheduledFor, autoLoginTokenHash } =
        await queueUserForNextDayVerification({
          admin,
          userId,
          email,
          name,
          reason: sendResult.error,
        });

      const redirectTo =
        role === "admin"
          ? "/admin"
          : role === "intl_student"
            ? "/global"
            : "/ug/course-matches";

      return NextResponse.json({
        ok: true,
        sent_via: "queued_grace",
        queued: true,
        scheduled_for: scheduledFor,
        link_valid_hours: 24,
        auto_login_token_hash: autoLoginTokenHash,
        role,
        redirect_to: redirectTo,
        message:
          "You're signed in! Our email service reached its daily limit, so a verification link will be sent to your email tomorrow and will remain valid for 24 hours after it is sent.",
      });
    }

    console.error("Brevo send failed:", sendResult.error);
    return NextResponse.json(
      { ok: false, error: "Could not send verification email. Please try again." },
      { status: 502 },
    );
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not send verification code" },
      { status: 500 },
    );
  }
}
