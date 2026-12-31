import { NextResponse } from "next/server";

import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

async function getAuthenticatedProfile() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return {
      response: NextResponse.json(
        { ok: true, profile: null },
        { status: 200 },
      ),
    };
  }
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) {
    return {
      response: NextResponse.json(
        { ok: false, error: "Authentication required" },
        { status: 401 },
      ),
    };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, education_type, role, country_code, gender, email_verified, bachelors_field, theme_pref")
    .eq("id", user.id)
    .single();

  if (error) throw error;
  if (!profile) throw new Error("Authenticated user has no Skulpply profile.");
  return { supabase, user, profile };
}

export async function GET() {
  try {
    const result = await getAuthenticatedProfile();
    if ("response" in result) return result.response;
    return NextResponse.json({ ok: true, profile: result.profile });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch profile" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const result = await getAuthenticatedProfile();
    if ("response" in result) return result.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON" },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { ok: false, error: "Invalid profile update" },
        { status: 400 },
      );
    }

    const input = body as Record<string, unknown>;
    const allowedFields = new Set([
      "full_name",
      "country_code",
      "gender",
      "bachelors_field",
      "theme_pref",
    ]);
    const keys = Object.keys(input);
    if (
      keys.length === 0 ||
      keys.some((key) => !allowedFields.has(key))
    ) {
      return NextResponse.json(
        { ok: false, error: "Unsupported or empty profile update" },
        { status: 400 },
      );
    }

    const updates: Record<string, string | null> = {};
    for (const key of keys) {
      const value = input[key];
      if (key === "full_name") {
        if (typeof value !== "string" || value.trim().length < 2 || value.trim().length > 100) {
          return NextResponse.json(
            { ok: false, error: "Full name must be 2–100 characters" },
            { status: 400 },
          );
        }
        updates.full_name = value.trim();
      } else if (key === "country_code") {
        if (typeof value !== "string" || !/^[A-Za-z]{2}$/.test(value.trim())) {
          return NextResponse.json(
            { ok: false, error: "Country must be a two-letter code" },
            { status: 400 },
          );
        }
        updates.country_code = value.trim().toUpperCase();
      } else if (key === "gender") {
        if (value !== null && value !== "male" && value !== "female") {
          return NextResponse.json(
            { ok: false, error: "Gender must be male, female, or null" },
            { status: 400 },
          );
        }
        updates.gender = value;
      } else if (key === "bachelors_field") {
        if (
          value !== null &&
          (typeof value !== "string" ||
            value.trim().length === 0 ||
            value.trim().length > 120)
        ) {
          return NextResponse.json(
            { ok: false, error: "Bachelor's field must be 1–120 characters" },
            { status: 400 },
          );
        }
        updates.bachelors_field =
          typeof value === "string" ? value.trim() : null;
      } else {
        if (value !== "light" && value !== "dark" && value !== "system") {
          return NextResponse.json(
            { ok: false, error: "Theme must be light, dark, or system" },
            { status: 400 },
          );
        }
        updates.theme_pref = value;
      }
    }

    const { data: profile, error } = await result.supabase
      .from("profiles")
      .update(updates)
      .eq("id", result.user.id)
      .select("id, email, full_name, phone, education_type, role, country_code, gender, email_verified, bachelors_field, theme_pref")
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update profile" },
      { status: 500 },
    );
  }
}
