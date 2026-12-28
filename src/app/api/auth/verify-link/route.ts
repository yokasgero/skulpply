import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

/**
 * POST /api/auth/verify-link
 *
 * Verifies a 24-hour queued email verification token sent the day after
 * Brevo hit its rate/daily limit.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      token?: string;
    } | null;

    const token = body?.token?.trim() ?? "";
    if (!token) {
      return NextResponse.json(
        { ok: false, error: "Verification token is required." },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: entry, error: lookupError } = await admin
      .from("verification_queue")
      .select("id, user_id, email, status, sent_at, link_expires_at, verified_at")
      .eq("token", token)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!entry) {
      return NextResponse.json(
        { ok: false, status: "invalid", error: "Verification link is invalid." },
        { status: 404 },
      );
    }

    if (entry.status === "verified") {
      return NextResponse.json({
        ok: true,
        status: "verified",
        email: entry.email,
        message: "Your email is already verified.",
      });
    }

    const now = new Date();
    if (
      entry.status === "expired" ||
      (entry.link_expires_at && new Date(entry.link_expires_at).getTime() < now.getTime())
    ) {
      await admin
        .from("verification_queue")
        .update({ status: "expired" })
        .eq("id", entry.id);

      await admin
        .from("profiles")
        .update({ verification_status: "expired" })
        .eq("id", entry.user_id)
        .eq("email_verified", false);

      return NextResponse.json(
        {
          ok: false,
          status: "expired",
          error:
            "This 24-hour verification link has expired. Please request a new verification code from your sign-in page.",
        },
        { status: 410 },
      );
    }

    const nowIso = now.toISOString();
    await admin
      .from("verification_queue")
      .update({ status: "verified", verified_at: nowIso })
      .eq("id", entry.id);

    await admin
      .from("profiles")
      .update({ email_verified: true, verification_status: "verified" })
      .eq("id", entry.user_id);

    await admin.auth.admin.updateUserById(entry.user_id, {
      email_confirm: true,
    });

    return NextResponse.json({
      ok: true,
      status: "verified",
      email: entry.email,
      message: "Your email has been verified!",
    });
  } catch (error) {
    console.error("Verify link error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not verify link." },
      { status: 500 },
    );
  }
}
