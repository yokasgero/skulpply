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
      status?: "approved" | "archived" | "pending";
    } | null;

    if (
      body?.status !== "approved" &&
      body?.status !== "archived" &&
      body?.status !== "pending"
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid opportunity status" },
        { status: 400 },
      );
    }

    const { error } = await auth.supabase
      .from("opportunities")
      .update({
        status: body.status,
        verified_by: auth.user.id,
      })
      .eq("id", id);

    if (error) throw error;
    return NextResponse.json({ ok: true, id, status: body.status });
  } catch (error) {
    console.error("Opportunity review error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update opportunity" },
      { status: 500 },
    );
  }
}
