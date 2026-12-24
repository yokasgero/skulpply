import { NextResponse } from "next/server";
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

    // Resolve user_id if omitted
    let userId = body?.user_id;
    if (!userId) {
      const { data: profile } = await admin
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();
      userId = profile?.id;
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

    // Send via Brevo
    const apiKey = process.env.BREVO_API_KEY;
    const fromEmail = process.env.BREVO_FROM_EMAIL ?? "noreply@skulpply.ug";
    const fromName = process.env.BREVO_FROM_NAME ?? "Skulpply";

    if (apiKey) {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: fromName, email: fromEmail },
          to: [{ email, name }],
          subject: "Verify your Skulpply account",
          htmlContent: `
            <h2>Welcome to Skulpply, ${name}</h2>
            <p>Your 6-digit email verification code is:</p>
            <p style="font-size:24px;font-weight:bold;letter-spacing:4px;">${code}</p>
            <p>This code expires in 15 minutes.</p>
          `,
        }),
      });
      if (!resp.ok) {
        const text = await resp.text();
        console.error("Brevo send failed:", text);
      }
      return NextResponse.json({ ok: true, sent_via: "brevo" });
    }

    console.log("[Brevo dev fallback] Verification code for", email, "->", code);
    return NextResponse.json({
      ok: true,
      sent_via: "dev_fallback",
      dev_code: process.env.NODE_ENV !== "production" ? code : undefined,
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not send verification code" },
      { status: 500 },
    );
  }
}
