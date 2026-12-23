import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-role";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAdmin();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const body = (await req.json().catch(() => null)) as {
      resolution?: "suspended" | "safe" | "banned_domain";
      opportunity_id?: string;
    } | null;

    const resolution = body?.resolution;
    if (
      resolution !== "suspended" &&
      resolution !== "safe" &&
      resolution !== "banned_domain"
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid resolution action" },
        { status: 400 },
      );
    }

    const { error: flagError } = await auth.supabase
      .from("flagged_links")
      .update({
        resolution,
        resolved_by: auth.user.id,
      })
      .eq("id", id);

    if (flagError) throw flagError;

    if (
      (resolution === "suspended" || resolution === "banned_domain") &&
      body?.opportunity_id
    ) {
      const { error: oppError } = await auth.supabase
        .from("opportunities")
        .update({ status: "archived" })
        .eq("id", body.opportunity_id);
      if (oppError) throw oppError;
    }

    return NextResponse.json({ ok: true, id, resolution });
  } catch (error) {
    console.error("Flagged link review error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not resolve flagged link" },
      { status: 500 },
    );
  }
}
