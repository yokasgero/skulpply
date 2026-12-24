import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-role";

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if ("response" in auth) return auth.response;

    const body = (await req.json().catch(() => null)) as {
      code?: string;
      name?: string;
      dial_code?: string;
      phone_min_digits?: number;
      phone_max_digits?: number;
    } | null;

    const code = body?.code?.trim().toUpperCase() ?? "";
    const name = body?.name?.trim() ?? "";
    const rawDial = body?.dial_code?.trim() ?? "";
    const dialCode = rawDial.startsWith("+") ? rawDial : `+${rawDial}`;
    const minDigits = Number(body?.phone_min_digits ?? 9);
    const maxDigits = Number(body?.phone_max_digits ?? 10);

    if (!/^[A-Z]{2}$/.test(code) || name.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Provide a 2-letter ISO code and country name." },
        { status: 400 },
      );
    }
    if (!/^\+\d{1,4}$/.test(dialCode)) {
      return NextResponse.json(
        { ok: false, error: "Provide a valid dial code (e.g. +256)." },
        { status: 400 },
      );
    }
    if (
      !Number.isInteger(minDigits) ||
      !Number.isInteger(maxDigits) ||
      minDigits < 4 ||
      maxDigits > 15 ||
      minDigits > maxDigits
    ) {
      return NextResponse.json(
        { ok: false, error: "Provide valid min/max national phone digit lengths (4–15)." },
        { status: 400 },
      );
    }

    const { data, error } = await auth.supabase
      .from("nationalities")
      .upsert(
        {
          code,
          name,
          dial_code: dialCode,
          phone_min_digits: minDigits,
          phone_max_digits: maxDigits,
          is_active: true,
        },
        { onConflict: "code" },
      )
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, nationality: data });
  } catch (error) {
    console.error("Add nationality error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not save nationality" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireAdmin();
    if ("response" in auth) return auth.response;

    const body = (await req.json().catch(() => null)) as {
      id?: string;
      is_active?: boolean;
    } | null;

    if (!body?.id || typeof body.is_active !== "boolean") {
      return NextResponse.json(
        { ok: false, error: "Nationality id and is_active boolean required." },
        { status: 400 },
      );
    }

    const { error } = await auth.supabase
      .from("nationalities")
      .update({ is_active: body.is_active })
      .eq("id", body.id);

    if (error) throw error;
    return NextResponse.json({ ok: true, id: body.id, is_active: body.is_active });
  } catch (error) {
    console.error("Toggle nationality error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update nationality" },
      { status: 500 },
    );
  }
}
