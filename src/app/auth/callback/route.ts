/**
 * GET /auth/callback
 *
 * OAuth callback handler (Google). After Supabase redirects here, we read the
 * session from the URL and establish cookies, then redirect to the
 * appropriate dashboard based on the user's role.
 */

import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const requestUrl = new URL(req.url);
  const code = requestUrl.searchParams.get("code");
  const signInUrl = new URL("/auth/sign-in", requestUrl.origin);
  const supabase = await createServerSupabaseClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Auth callback code exchange failed:", error);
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

  const destination =
    profile.role === "admin"
      ? "/admin"
      : profile.role === "intl_student"
        ? "/global"
        : "/ug/grade-entry";
  return NextResponse.redirect(new URL(destination, requestUrl.origin));
}
