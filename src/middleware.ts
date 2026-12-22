/**
 * Skulpply — Middleware (route protection).
 *
 * Per Master Specification Section 5 & 9:
 *   • Backend roles (ug_student, intl_student, admin) are enforced via Supabase RLS.
 *   • This middleware handles client-side route redirection so unauthenticated
 *     users hit /auth/sign-in and authenticated users reach their dashboard.
 *   • Auth (Email/Password + Google + Passkeys) is built last; until credentials
 *     are configured, routes remain accessible.
 */

import { createServerSupabaseClient } from "./lib/supabase-server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_ROUTES = ["/auth/sign-in", "/auth/sign-up", "/auth/callback", "/"];
const DASHBOARD_BY_ROLE: Record<string, string> = {
  ug_student: "/ug/grade-entry",
  intl_student: "/global",
  admin: "/admin",
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public assets and API/webhook routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // If Supabase isn't configured yet, allow all routes (development mode)
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next();
  }

  let supabase;
  try {
    supabase = await createServerSupabaseClient();
  } catch {
    return NextResponse.next();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);
  const isAuthRoute = pathname.startsWith("/auth");

  // Not signed in
  if (!user) {
    if (isPublicRoute || isAuthRoute) {
      return NextResponse.next();
    }
    // Redirect to sign-in, preserving intended destination
    const signInUrl = new URL("/auth/sign-in", request.url);
    signInUrl.searchParams.set("to", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Signed in: fetch profile role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role;
  const dashboard = role ? DASHBOARD_BY_ROLE[role] : "/ug/grade-entry";

  // If on an auth route while signed in, redirect to dashboard
  if (isAuthRoute) {
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  // If on root while signed in, redirect to dashboard
  if (pathname === "/") {
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  // Role-based route access:
  //   /ug*        -> ug_student or admin
  //   /global*    -> intl_student or admin
  //   /admin*     -> admin only
  if (pathname.startsWith("/admin")) {
    if (role !== "admin") {
      return NextResponse.redirect(new URL(dashboard, request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/ug")) {
    if (role === "ug_student" || role === "admin") {
      return NextResponse.next();
    }
    if (role === "intl_student") {
      return NextResponse.redirect(new URL("/global", request.url));
    }
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  if (pathname.startsWith("/global")) {
    if (role === "intl_student" || role === "admin") {
      return NextResponse.next();
    }
    if (role === "ug_student") {
      return NextResponse.redirect(new URL("/ug/grade-entry", request.url));
    }
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
