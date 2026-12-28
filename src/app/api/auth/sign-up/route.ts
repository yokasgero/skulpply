import { NextResponse } from "next/server";
import { enrichNationality } from "@/lib/country-phone-rules";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

/**
 * POST /api/auth/sign-up
 *
 * Creates the Supabase Auth user via Admin API with `email_confirm: false` so
 * verification runs 100% through Brevo OTP (`send-otp` -> `verify-otp`).
 * Validates national phone digits strictly against the country's rules in
 * `public.nationalities` and composes `${dial_code}${nationalDigits}`.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      email?: string;
      password?: string;
      full_name?: string;
      phone_local?: string;
      country_code?: string;
      education_type?: "old" | "new";
    } | null;

    const email = body?.email?.trim().toLowerCase() ?? "";
    const password = body?.password ?? "";
    const fullName = body?.full_name?.trim() ?? "";
    const rawLocal = (body?.phone_local ?? "").replace(/\D/g, "").replace(/^0+/, "");
    const countryCode = body?.country_code?.trim().toUpperCase() ?? "UG";
    const educationType = body?.education_type === "new" ? "new" : "old";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid email address." },
        { status: 400 },
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Password must be at least 8 characters." },
        { status: 400 },
      );
    }
    if (fullName.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Enter your full names." },
        { status: 400 },
      );
    }
    if (!/^[A-Z]{2}$/.test(countryCode)) {
      return NextResponse.json(
        { ok: false, error: "Select a valid country." },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();

    // Look up country dial code & phone digit length rules from DB (with fallback)
    const { data: rawCountry, error: countryError } = await admin
      .from("nationalities")
      .select("*")
      .eq("code", countryCode)
      .maybeSingle();

    if (countryError) throw countryError;
    if (!rawCountry || !rawCountry.is_active) {
      return NextResponse.json(
        { ok: false, error: "Selected country is not active." },
        { status: 400 },
      );
    }
    const countryRule = enrichNationality(rawCountry);

    if (
      rawLocal.length < countryRule.phone_min_digits ||
      rawLocal.length > countryRule.phone_max_digits
    ) {
      const rangeLabel =
        countryRule.phone_min_digits === countryRule.phone_max_digits
          ? `${countryRule.phone_min_digits}`
          : `${countryRule.phone_min_digits}–${countryRule.phone_max_digits}`;
      return NextResponse.json(
        {
          ok: false,
          error: `Enter ${rangeLabel} national digits for ${countryRule.name} (without ${countryRule.dial_code}).`,
        },
        { status: 400 },
      );
    }

    const fullPhone = `${countryRule.dial_code}${rawLocal}`;
    const role = countryCode === "UG" ? "ug_student" : "intl_student";

    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: false,
        user_metadata: {
          role,
          country_code: countryCode,
          full_name: fullName,
          phone: fullPhone,
          education_type: educationType,
        },
      });

    let userId = created?.user?.id ?? null;

    if (createError) {
      // If the user previously started sign-up but never verified, allow resuming
      const { data: existingProfile } = await admin
        .from("profiles")
        .select("id, email_verified, verification_status")
        .eq("email", email)
        .maybeSingle();

      if (
        existingProfile &&
        !existingProfile.email_verified &&
        existingProfile.verification_status !== "queued_grace"
      ) {
        await admin.auth.admin.updateUserById(existingProfile.id, {
          password,
          user_metadata: {
            role,
            country_code: countryCode,
            full_name: fullName,
            phone: fullPhone,
            education_type: educationType,
          },
        });
        userId = existingProfile.id;
      } else {
        return NextResponse.json(
          { ok: false, error: createError.message },
          { status: 400 },
        );
      }
    }

    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "Could not create user account." },
        { status: 500 },
      );
    }

    const { error: profileError } = await admin.from("profiles").upsert(
      {
        id: userId,
        email,
        role,
        full_name: fullName,
        phone: fullPhone,
        country_code: countryCode,
        education_type: educationType,
        email_verified: false,
      },
      { onConflict: "id" },
    );

    if (profileError) throw profileError;

    return NextResponse.json({
      ok: true,
      user_id: userId,
      email,
      phone: fullPhone,
      role,
    });
  } catch (error) {
    console.error("Sign-up error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not complete sign-up" },
      { status: 500 },
    );
  }
}
