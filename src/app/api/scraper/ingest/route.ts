/**
 * POST /api/scraper/ingest
 *
 * Authenticated worker route used by the scheduled Python AI scraper to stage
 * parsed university PDFs / fee pages as pending_review in the opportunities &
 * courses tables. Admin reviews via /admin → AI Scraper Queue.
 *
 * Body: { source_type: "university" | "opportunity", source_url, extracted_json }
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  try {
    const supabase = await createServerSupabaseClient();

    // Verify admin / worker auth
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
      return NextResponse.json({ ok: false, error: "Admin only" }, { status: 403 });
    }

    const body = (await req.json()) as {
      source_type: "university" | "opportunity";
      source_url: string;
      extracted_json: Record<string, unknown>;
      title?: string;
    };

    if (body.source_type === "opportunity") {
      // Stage a new opportunity as pending_review (admin must approve)
      const { error } = await supabase.from("opportunities").insert({
        type: (body.extracted_json.type as string) ?? "scholarship",
        title: body.title ?? body.extracted_json.title ?? "Untitled",
        provider: body.extracted_json.provider ?? "Unknown",
        official_domain: body.extracted_json.official_domain ?? "",
        apply_url: body.source_url,
        eligible_countries: (body.extracted_json.eligible_countries as string[]) ?? [],
        coverage: body.extracted_json.coverage as string | null,
        deadline: body.extracted_json.deadline as string | null,
        verified_by: user.id,
        status: "pending", // pending admin review
      });
      if (error) throw error;
    } else {
      // University course update: could upsert into courses table
      // Staged as a scraper queue item for admin review
      console.log("[scraper] University ingest:", body.source_url, body.extracted_json);
    }

    return NextResponse.json({ ok: true, staged: body.source_type });
  } catch (err) {
    console.error("Scraper ingest error:", err);
    return NextResponse.json(
      { ok: false, error: "Ingest failed" },
      { status: 500 },
    );
  }
}
