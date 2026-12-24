import { NextResponse } from "next/server";
import { enrichNationality } from "@/lib/country-phone-rules";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("nationalities")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) throw error;
    return NextResponse.json({
      ok: true,
      nationalities: (data ?? []).map((row) => enrichNationality(row)),
    });
  } catch (error) {
    console.error("Nationalities fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load nationalities" },
      { status: 500 },
    );
  }
}
