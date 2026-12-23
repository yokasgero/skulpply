import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-role";

export async function PATCH(req: Request) {
  try {
    const auth = await requireAdmin();
    if ("response" in auth) return auth.response;

    const body = (await req.json().catch(() => null)) as {
      id?: string;
      weight_value?: number;
      female_bonus?: number;
      is_active?: boolean;
    } | null;

    if (!body?.id) {
      return NextResponse.json(
        { ok: false, error: "Rule id is required" },
        { status: 400 },
      );
    }

    const updates: Record<string, unknown> = {};
    if (typeof body.weight_value === "number" && Number.isFinite(body.weight_value)) {
      updates.weight_value = body.weight_value;
    }
    if (typeof body.female_bonus === "number" && Number.isFinite(body.female_bonus)) {
      updates.female_bonus = body.female_bonus;
    }
    if (typeof body.is_active === "boolean") {
      updates.is_active = body.is_active;
    }

    const { error } = await auth.supabase
      .from("weighting_rules")
      .update(updates)
      .eq("id", body.id);

    if (error) throw error;
    return NextResponse.json({ ok: true, id: body.id });
  } catch (error) {
    console.error("Weighting rule update error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update weighting rule" },
      { status: 500 },
    );
  }
}
