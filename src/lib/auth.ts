/**
 * Skulpply — Authentication helpers.
 *
 * Built last per Master Specification Section 10.
 * Auth: Email/Password + Google OAuth + Passkeys (WebAuthn).
 * Backend role separation enforced via Supabase RLS (see supabase/schema.sql).
 * Roles: ug_student | intl_student | admin
 */

import { createBrowserSupabaseClient } from "./supabase";

export type Role = "ug_student" | "intl_student" | "admin";

export interface AuthUser {
  id: string;
  email: string | null;
  role: Role | null;
  country_code: string | null;
  email_verified: boolean | null;
  ug_matching_paid: boolean | null;
}

/** Get the current authenticated user (browser). */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }
  try {
    const supabase = createBrowserSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, country_code, email_verified, ug_matching_paid")
      .eq("id", user.id)
      .single();

    return {
      id: user.id,
      email: user.email ?? null,
      role: (profile?.role as Role) ?? null,
      country_code: profile?.country_code ?? null,
      email_verified: profile?.email_verified ?? null,
      ug_matching_paid: profile?.ug_matching_paid ?? null,
    };
  } catch {
    return null;
  }
}

/** Sign up with email + password. Sends a Brevo verification email. */
export async function signUpWithEmail({
  email,
  password,
  role,
  country_code,
}: {
  email: string;
  password: string;
  role: Role;
  country_code?: string;
}) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { data: null, error: new Error("Supabase not configured") };
  }
  const supabase = createBrowserSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role,
        country_code: country_code ?? null,
      },
    },
  });
  return { data, error };
}

/** Sign in with email + password. */
export async function signInWithEmail({
  email,
  password,
}: {
  email: string;
  password: string;
}) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { data: null, error: new Error("Supabase not configured") };
  }
  const supabase = createBrowserSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
}

/** Sign in with Google OAuth. */
export async function signInWithGoogle() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { data: null, error: new Error("Supabase not configured") };
  }
  const supabase = createBrowserSupabaseClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });
  return { data, error };
}

/** Sign out. */
export async function signOut() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { error: new Error("Supabase not configured") };
  }
  const supabase = createBrowserSupabaseClient();
  const { error } = await supabase.auth.signOut();
  return { error };
}

/** Send a Brevo verification email (used after sign-up and for unlock decisions). */
export async function sendVerificationEmail({
  to,
  name,
  code,
}: {
  to: string;
  name: string;
  code: string;
}) {
  const res = await fetch("/api/brevo/send-verification", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, name, code }),
  });
  return res.ok;
}
