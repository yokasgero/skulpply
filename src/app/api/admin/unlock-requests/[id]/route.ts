/**
 * POST /api/admin/unlock-requests/:id
 *
 * Admin approval/rejection of a student's grade unlock request.
 * Triggers Brevo email notification to the student.
 * State machine: unlock_requested → admin_unlocked (approve) or stays locked (reject).
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
}

async function sendBrevoEmail({
  to,
  subject,
  body,
}: {
  to: string;
  subject: string;
  body: string;
}) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.log("[Brevo] (no key) would email", to, ":", subject);
    return;
  }
  try {
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Skulpply", email: process.env.BREVO_FROM_EMAIL ?? "noreply@skulpply.ug" },
        to: [{ email: to }],
        subject,
        htmlContent: `<p>${escapeHtml(body)}</p>`,
      }),
    });
  } catch (err) {
    console.error("Brevo email failed:", err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();

    // Verify admin role
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Auth required" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Admin only" },
        { status: 403 },
      );
    }

    const body = (await req.json()) as {
      action: "approve" | "reject";
      reason?: string;
    };
    if (body.action !== "approve" && body.action !== "reject") {
      return NextResponse.json({ ok: false, error: "Action must be approve or reject" }, { status: 400 });
    }

    // Fetch the unlock request
    const { data: request, error: reqError } = await supabase
      .from("grade_unlock_requests")
      .select("*, student_grades(user_id, id, lock_state), profiles(email)")
      .eq("id", id)
      .eq("status", "pending")
      .single();

    if (reqError || !request) {
      return NextResponse.json({ ok: false, error: "Request not found" }, { status: 404 });
    }

    const studentEmail = (request.profiles as { email?: string | null } | null)?.email;
    if (!studentEmail) {
      throw new Error("Student email is missing for the unlock request");
    }

    const newStatus = body.action === "approve" ? "approved" : "rejected";

    // Update the request
    const { error: updateError } = await supabase
      .from("grade_unlock_requests")
      .update({
        status: newStatus,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) throw updateError;

    if (body.action === "approve") {
      // Grant one edit window: set grade lock_state to admin_unlocked
      const adminSupabase = createSupabaseAdminClient();
      const { error: gradeError } = await adminSupabase
        .from("student_grades")
        .update({ lock_state: "admin_unlocked", updated_at: new Date().toISOString() })
        .eq("id", request.grade_id)
        .eq("lock_state", "unlock_requested");

      if (gradeError) throw gradeError;

      // Notify student via Brevo
      await sendBrevoEmail({
        to: studentEmail,
        subject: "Skulpply — Grade Unlock Approved",
        body: `Your grade unlock request has been approved. You now have one edit window to correct your grades. After editing, your grades will be re-locked. Reason: ${body.reason ?? "—"}`,
      });
    } else {
      const adminSupabase = createSupabaseAdminClient();
      const { error: gradeError } = await adminSupabase
        .from("student_grades")
        .update({ lock_state: "locked", updated_at: new Date().toISOString() })
        .eq("id", request.grade_id)
        .eq("lock_state", "unlock_requested");
      if (gradeError) throw gradeError;
      // Notify student of rejection
      await sendBrevoEmail({
        to: studentEmail,
        subject: "Skulpply — Grade Unlock Rejected",
        body: `Your grade unlock request was rejected. Your grades remain locked. Reason: ${body.reason ?? "—"}`,
      });
    }

    return NextResponse.json({ ok: true, status: newStatus });
  } catch (err) {
    console.error("Unlock request error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to process unlock request" },
      { status: 500 },
    );
  }
}
