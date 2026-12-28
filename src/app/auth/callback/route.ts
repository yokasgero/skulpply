/**
 * GET /auth/callback
 *
 * Handles both Supabase PKCE codes (`?code=...`) and email URL links
 * (`?token_hash=...&type=signup|email|recovery|magiclink|invite|email_change`),
 * as well as Google OAuth callbacks.
 */

import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(req: Request) {
  const requestUrl = new URL(req.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const typeParam = requestUrl.searchParams.get("type");
  const nextParam = requestUrl.searchParams.get("next");

  const signInUrl = new URL("/auth/sign-in", requestUrl.origin);
  const supabase = await createServerSupabaseClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Auth callback code exchange failed:", error);
      signInUrl.searchParams.set("error", "callback");
      return NextResponse.redirect(signInUrl);
    }
  } else if (tokenHash && typeParam && EMAIL_OTP_TYPES.has(typeParam as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: typeParam as EmailOtpType,
    });
    if (error) {
      console.error("Auth callback token_hash verification failed:", error);
      signInUrl.searchParams.set("error", "callback");
      return NextResponse.redirect(signInUrl);
    }
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    console.error("Auth callback session lookup failed:", userError);
    signInUrl.searchParams.set("error", "session");
    return NextResponse.redirect(signInUrl);
  }

  if (!user) {
    return NextResponse.redirect(signInUrl);
  }

  // Password reset / recovery links land on the reset-password form
  if (typeParam === "recovery" || nextParam === "/auth/reset-password") {
    return NextResponse.redirect(new URL("/auth/reset-password", requestUrl.origin));
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, email_verified, verification_status")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    console.error("Auth callback profile lookup failed:", profileError);
    signInUrl.searchParams.set("error", "profile");
    return NextResponse.redirect(signInUrl);
  }

  const hasAccess =
    Boolean(profile.email_verified) ||
    profile.verification_status === "queued_grace";
  if (!hasAccess) {
    signInUrl.searchParams.set("verify", "1");
    return NextResponse.redirect(signInUrl);
  }

  if (nextParam && nextParam.startsWith("/")) {
    return NextResponse.redirect(new URL(nextParam, requestUrl.origin));
  }

  const destination =
    profile.role === "admin"
      ? "/admin"
      : profile.role === "intl_student"
        ? "/global"
        : "/ug/course-matches";
  return NextResponse.redirect(new URL(destination, requestUrl.origin));
}
