import { NextResponse } from "next/server";
import {
  computeLinkExpiry,
  computeNextDaySchedule,
  sendBrevoEmail,
} from "@/lib/brevo-verification";
import { requireAdmin } from "@/lib/require-role";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

/**
 * POST /api/brevo/process-queue
 *
 * Processes queued verification emails scheduled for today or earlier.
 * When sent, each verification link is valid for 24 hours (link_expires_at = sent_at + 24h).
 * Also marks any sent links past their 24-hour window as expired.
 *
 * Authorized via `Authorization: Bearer <CRON_SECRET>` or an authenticated admin user.
 */
export async function POST(req: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.get("authorization");
    const isCronAuthorized =
      Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

    if (!isCronAuthorized) {
      const adminCheck = await requireAdmin();
      if ("response" in adminCheck) {
        return adminCheck.response;
      }
    }

    const admin = createSupabaseAdminClient();
    const now = new Date();
    const nowIso = now.toISOString();

    // 1. Expire any previously sent links whose 24-hour window has elapsed
    const { data: expiredRows } = await admin
      .from("verification_queue")
      .select("id, user_id")
      .eq("status", "sent")
      .lt("link_expires_at", nowIso);

    let expiredCount = 0;
    if (expiredRows && expiredRows.length > 0) {
      const expiredIds = expiredRows.map((r) => r.id);
      const expiredUserIds = expiredRows.map((r) => r.user_id);

      await admin
        .from("verification_queue")
        .update({ status: "expired" })
        .in("id", expiredIds);

      await admin
        .from("profiles")
        .update({ verification_status: "expired" })
        .in("id", expiredUserIds)
        .eq("email_verified", false);

      expiredCount = expiredRows.length;
    }

    // 2. Fetch due queued verification emails
    const { data: dueRows, error: fetchError } = await admin
      .from("verification_queue")
      .select("id, user_id, email, full_name, token, attempts")
      .eq("status", "queued")
      .lte("scheduled_for", nowIso)
      .order("created_at", { ascending: true })
      .limit(50);

    if (fetchError) throw fetchError;

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    let sentCount = 0;
    let rescheduledCount = 0;
    let failedCount = 0;

    for (const row of dueRows ?? []) {
      const verifyUrl = `${appUrl}/auth/verify-link?token=${encodeURIComponent(row.token)}`;
      const displayName = row.full_name || "Student";

      const result = await sendBrevoEmail({
        to: row.email,
        toName: displayName,
        subject: "Verify your Skulpply account (24-hour link)",
        htmlContent: `
          <h2>Hello ${displayName},</h2>
          <p>Here is your Skulpply verification link. It is valid for <strong>24 hours</strong> from now.</p>
          <p style="margin:24px 0;">
            <a href="${verifyUrl}" style="background:#10B981;color:#0F2A4A;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">
              Verify my Skulpply email
            </a>
          </p>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break:break-all;font-size:12px;color:#475569;">${verifyUrl}</p>
          <p>This link expires 24 hours after this email was sent.</p>
        `,
      });

      if (result.ok) {
        const sentAt = new Date();
        const linkExpiresAt = computeLinkExpiry(sentAt);
        await admin
          .from("verification_queue")
          .update({
            status: "sent",
            sent_at: sentAt.toISOString(),
            link_expires_at: linkExpiresAt.toISOString(),
            attempts: row.attempts + 1,
            last_error: null,
          })
          .eq("id", row.id);
        sentCount += 1;
      } else if (result.rateLimited) {
        const nextDay = computeNextDaySchedule(new Date()).toISOString();
        await admin
          .from("verification_queue")
          .update({
            scheduled_for: nextDay,
            attempts: row.attempts + 1,
            last_error: result.error,
          })
          .eq("id", row.id);
        rescheduledCount += 1;
        // Stop processing further items once Brevo hits its limit again
        break;
      } else {
        await admin
          .from("verification_queue")
          .update({
            attempts: row.attempts + 1,
            last_error: result.error,
          })
          .eq("id", row.id);
        failedCount += 1;
      }
    }

    return NextResponse.json({
      ok: true,
      processed: (dueRows ?? []).length,
      sent: sentCount,
      rescheduled: rescheduledCount,
      failed: failedCount,
      expired: expiredCount,
    });
  } catch (error) {
    console.error("Process verification queue error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not process verification queue" },
      { status: 500 },
    );
  }
}
