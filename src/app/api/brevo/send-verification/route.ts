/**
 * POST /api/brevo/send-verification
 *
 * Sends a verification email via Brevo.
 * Used for: sign-up verification, password resets, grade-unlock decisions,
 * payment receipts, suspicious-link alerts.
 *
 * Body: { to, name, code, type? }
 */

import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    const fromEmail = process.env.BREVO_FROM_EMAIL ?? "noreply@skulpply.ug";
    const fromName = process.env.BREVO_FROM_NAME ?? "Skulpply";

    if (!apiKey) {
      // Development fallback: log instead of sending
      const body = await req.json();
      console.log("[Brevo] (no API key) would send verification to", body.to, "code:", body.code);
      return NextResponse.json({ ok: true, queued: false, reason: "no_api_key" });
    }

    const { to, name = "Student", code, type = "verification" } = await req.json();

    const subjectMap: Record<string, string> = {
      verification: "Verify your Skulpply account",
      unlock_approved: "Skulpply — Grade Unlock Approved",
      unlock_rejected: "Skulpply — Grade Unlock Rejected",
      payment_receipt: "Skulpply — Payment Receipt",
      suspicious_link: "Skulpply — Suspicious Link Reported",
    };

    const htmlMap: Record<string, (c: string) => string> = {
      verification: (c) => `
        <h2>Welcome to Skulpply, ${name}</h2>
        <p>Your verification code is: <strong>${c}</strong></p>
        <p>Enter this code to verify your email and access your student dashboard.</p>
      `,
      unlock_approved: (c) => `
        <h2>Grade Unlock Approved, ${name}</h2>
        <p>Your grade unlock request has been approved.</p>
        <p><strong>Code:</strong> ${c}</p>
        <p>You now have one edit window to correct your grades.</p>
      `,
      unlock_rejected: (c) => `
        <h2>Grade Unlock Rejected, ${name}</h2>
        <p>Your grade unlock request was rejected.</p>
        <p><strong>Code:</strong> ${c}</p>
        <p>Your grades remain locked.</p>
      `,
      payment_receipt: (c) => `
        <h2>Payment Receipt, ${name}</h2>
        <p><strong>Transaction:</strong> ${c}</p>
        <p>Thank you for using Skulpply.</p>
      `,
      suspicious_link: (c) => `
        <h2>Suspicious Link Reported, ${name}</h2>
        <p>A link you reported has been reviewed: ${c}</p>
        <p>Thank you for helping keep Skulpply scam-free.</p>
      `,
    };

    const html = (htmlMap[type] ?? htmlMap.verification)(code);

    const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        to: [{ email: to }],
        subject: subjectMap[type] ?? subjectMap.verification,
        htmlContent: html,
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      return NextResponse.json(
        { ok: false, error: `Brevo API error: ${text}` },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, queued: true });
  } catch (err) {
    console.error("Brevo send error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to send email" },
      { status: 500 },
    );
  }
}
