import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      email?: string;
      code?: string;
    } | null;

    const email = body?.email?.trim().toLowerCase() ?? "";
    const code = body?.code?.trim() ?? "";

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { ok: false, verified: false, error: "Enter a valid 6-digit code" },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: record, error } = await admin
      .from("email_verifications")
      .select("id, user_id, code, expires_at, verified_at")
      .eq("email", email)
      .is("verified_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (
      !record ||
      record.code !== code ||
      new Date(record.expires_at).getTime() < Date.now()
    ) {
      return NextResponse.json(
        { ok: false, verified: false, error: "Invalid or expired verification code" },
        { status: 400 },
      );
    }

    const now = new Date().toISOString();
    await admin
      .from("email_verifications")
      .update({ verified_at: now })
      .eq("id", record.id);

    await admin
      .from("profiles")
      .update({ email_verified: true, verification_status: "verified" })
      .eq("id", record.user_id);

    await admin
      .from("verification_queue")
      .update({ status: "verified", verified_at: now })
      .eq("user_id", record.user_id)
      .in("status", ["queued", "sent"]);

    await admin.auth.admin.updateUserById(record.user_id, {
      email_confirm: true,
    });

    return NextResponse.json({ ok: true, verified: true });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json(
      { ok: false, verified: false, error: "Verification failed" },
      { status: 500 },
    );
  }
}
