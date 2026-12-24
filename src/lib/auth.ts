/**
 * Skulpply — Authentication helpers.
 *
 * Built last per Master Specification Section 10.
 * Auth: Email/Password + Google OAuth + Passkeys (WebAuthn).
 * Backend role separation enforced via Supabase RLS (see supabase/schema.sql).
 * Roles: ug_student | intl_student | admin
 */

import { createBrowserSupabaseClient } from "./supabase";

import type { Role } from "./supabase";
export type { Role } from "./supabase";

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
    throw new Error("Supabase authentication is not configured.");
  }

  const supabase = createBrowserSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    if (error.name === "AuthSessionMissingError" || error.status === 400) {
      return null;
    }
    throw error;
  }
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, country_code, email_verified, ug_matching_paid")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;
  if (!profile) {
    throw new Error("Your Skulpply profile could not be loaded.");
  }

  return {
    id: user.id,
    email: user.email ?? null,
    role: profile.role,
    country_code: profile.country_code,
    email_verified: profile.email_verified,
    ug_matching_paid: profile.ug_matching_paid,
  };
}

/** Sign up with email + password. Sends a Brevo verification email. */
export async function signUpWithEmail({
  email,
  password,
  role,
  country_code,
  full_name,
  phone,
  education_type,
}: {
  email: string;
  password: string;
  role: Role;
  country_code?: string;
  full_name?: string;
  phone?: string;
  education_type?: "old" | "new";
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
        full_name: full_name ?? null,
        phone: phone ?? null,
        education_type: education_type ?? "old",
      },
      emailRedirectTo:
        typeof window === "undefined"
          ? undefined
          : `${window.location.origin}/auth/callback`,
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
      redirectTo: `${window.location.origin}/auth/callback`,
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
