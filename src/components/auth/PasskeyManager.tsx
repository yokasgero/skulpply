"use client";

import { useState } from "react";
import {
  authenticateWithPasskey,
  isWebAuthnSupported,
  registerPasskeyForUser,
} from "@/lib/passkey-client";

interface PasskeyManagerProps {
  userId: string;
  userName: string;
  userEmail: string;
  onRegistered: () => void;
  onAuthenticated: () => void;
}

export default function PasskeyManager({
  onRegistered,
  onAuthenticated,
}: PasskeyManagerProps) {
  const [registering, setRegistering] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);
  const [regStatus, setRegStatus] = useState<"idle" | "success" | "error">("idle");
  const [authStatus, setAuthStatus] = useState<"idle" | "success" | "error">("idle");
  const [regMessage, setRegMessage] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  const webAuthnAvailable = isWebAuthnSupported();

  const handleRegister = async () => {
    if (!webAuthnAvailable) {
      setRegMessage("Passkeys not supported in this browser.");
      setRegStatus("error");
      return;
    }
    setRegistering(true);
    setRegStatus("idle");

    try {
      await registerPasskeyForUser();
      setRegStatus("success");
      setRegMessage("Passkey registered with Supabase.");
      onRegistered();
    } catch (err) {
      setRegStatus("error");
      setRegMessage(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  const handleAuthenticate = async () => {
    if (!webAuthnAvailable) {
      setAuthMessage("Passkeys not supported in this browser.");
      setAuthStatus("error");
      return;
    }
    setAuthenticating(true);
    setAuthStatus("idle");

    try {
      await authenticateWithPasskey();
      setAuthStatus("success");
      setAuthMessage("Passkey authentication successful.");
      onAuthenticated();
    } catch (err) {
      setAuthStatus("error");
      setAuthMessage(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setAuthenticating(false);
    }
  };

  if (!webAuthnAvailable) {
    return null;
  }

  return (
    <div className="mt-8 border-t border-border pt-6">
      <h3 className="mb-4 text-sm font-bold text-deep-navy">Passkeys (WebAuthn)</h3>
      <p className="mb-4 text-xs text-muted-foreground">
        Passwordless sign-in with your device&apos;s fingerprint, Face ID, or
        Windows Hello.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void handleRegister()}
          disabled={registering}
          className="interactive-press flex items-center justify-center gap-2 rounded-xl border border-emerald/25 bg-emerald/10 px-4 py-3 text-sm font-semibold text-emerald hover:bg-emerald/15 disabled:opacity-60"
        >
          {registering ? "Registering…" : "Register Passkey"}
        </button>

        <button
          type="button"
          onClick={() => void handleAuthenticate()}
          disabled={authenticating}
          className="interactive-press flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted/50 disabled:opacity-60"
        >
          {authenticating ? "Authenticating…" : "Sign in with Passkey"}
        </button>
      </div>

      {regStatus === "success" && (
        <div className="mt-3 rounded-md border border-emerald-100 bg-emerald-50 p-2 text-xs text-emerald-700">
          {regMessage}
        </div>
      )}
      {regStatus === "error" && (
        <div className="mt-3 rounded-md border border-red-100 bg-red-50 p-2 text-xs text-red-700">
          {regMessage}
        </div>
      )}
      {authStatus === "success" && (
        <div className="mt-3 rounded-md border border-emerald-100 bg-emerald-50 p-2 text-xs text-emerald-700">
          {authMessage}
        </div>
      )}
      {authStatus === "error" && (
        <div className="mt-3 rounded-md border border-red-100 bg-red-50 p-2 text-xs text-red-700">
          {authMessage}
        </div>
      )}
    </div>
  );
}
