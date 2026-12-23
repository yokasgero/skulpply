import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (!/^[\da-f-]{36}$/i.test(id)) {
      return NextResponse.json(
        { ok: false, error: "Invalid opportunity ID" },
        { status: 400 },
      );
    }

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

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON" },
        { status: 400 },
      );
    }

    const reason =
      body && typeof body === "object" && "reason" in body
        ? body.reason
        : null;
    if (typeof reason !== "string" || reason.trim().length < 10 || reason.trim().length > 1000) {
      return NextResponse.json(
        { ok: false, error: "Report reason must be 10–1000 characters" },
        { status: 400 },
      );
    }

    const { data: opportunity, error: opportunityError } = await supabase
      .from("opportunities")
      .select("id")
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle();

    if (opportunityError) throw opportunityError;
    if (!opportunity) {
      return NextResponse.json(
        { ok: false, error: "Approved opportunity not found" },
        { status: 404 },
      );
    }

    const { data, error } = await supabase
      .from("flagged_links")
      .insert({
        opportunity_id: id,
        reporter_id: user.id,
        reason: reason.trim(),
      })
      .select("id, created_at")
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, report: data }, { status: 201 });
  } catch (error) {
    console.error("Opportunity report error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to submit report" },
      { status: 500 },
    );
  }
}
