/**
 * Client-side WebAuthn Passkey helpers powered directly by Supabase Auth
 * (`supabase.auth.registerPasskey()` and `supabase.auth.signInWithPasskey()`).
 */

import { createBrowserSupabaseClient } from "./supabase";

export const PASSKEY_SKIPPED_KEY = "skulpply_passkey_skipped_at";
export const PASSKEY_REMINDED_KEY = "skulpply_passkey_reminded_at";
export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.PublicKeyCredential &&
    typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable ===
      "function"
  );
}

export async function registerPasskeyForUser() {
  if (!isWebAuthnSupported()) {
    throw new Error("Passkeys are not supported on this device/browser.");
  }

  const supabase = createBrowserSupabaseClient();
  const { data, error } = await supabase.auth.registerPasskey();
  if (error) {
    throw new Error(error.message || "Could not register passkey with Supabase.");
  }

  if (typeof window !== "undefined") {
    localStorage.removeItem(PASSKEY_SKIPPED_KEY);
    localStorage.removeItem(PASSKEY_REMINDED_KEY);
  }
  return data;
}

export async function authenticateWithPasskey() {
  if (!isWebAuthnSupported()) {
    throw new Error("Passkeys are not supported on this device/browser.");
  }

  const supabase = createBrowserSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPasskey();
  if (error) {
    throw new Error(error.message || "Passkey sign-in failed.");
  }
  if (!data?.session) {
    throw new Error("No session returned from Supabase Passkey sign-in.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.session.user.id)
    .maybeSingle();

  const redirectTo =
    profile?.role === "admin"
      ? "/admin"
      : profile?.role === "intl_student"
        ? "/global"
        : "/ug/course-matches";

  return { ok: true, authenticated: true, redirectTo };
}
