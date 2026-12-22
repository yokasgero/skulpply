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

  if (code) {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  // Determine where to redirect based on whether we have a session
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const to = requestUrl.searchParams.get("to") || "/ug/grade-entry";

  if (user) {
    return NextResponse.redirect(new URL(to, requestUrl.origin));
  }

  return NextResponse.redirect(new URL("/auth/sign-in", requestUrl.origin));
}
