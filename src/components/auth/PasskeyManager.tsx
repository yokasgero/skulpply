"use client";

import { useState } from "react";

/**
 * PasskeyManager — WebAuthn passkey registration & authentication UI.
 *
 * Per Master Specification Section 5: Passkeys (WebAuthn) are supported
 * alongside Email/Password and Google Auth.
 *
 * Flow:
 *   1. Register: request options → navigator.credentials.create() → verify
 *   2. Sign in: request options → navigator.credentials.get() → verify
 *
 * Gracefully degrades: hidden if WebAuthn is not available (older browsers,
 * incognito, or prefers-reduced-security environments).
 */

interface PasskeyManagerProps {
  userId: string;
  userName: string;
  userEmail: string;
  onRegistered: () => void;
  onAuthenticated: () => void;
}

export default function PasskeyManager({
  userId,
  userName,
  userEmail,
  onRegistered,
  onAuthenticated,
}: PasskeyManagerProps) {
  const [registering, setRegistering] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);
  const [regStatus, setRegStatus] = useState<"idle" | "success" | "error">("idle");
  const [authStatus, setAuthStatus] = useState<"idle" | "success" | "error">("idle");
  const [regMessage, setRegMessage] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  const webAuthnAvailable =
    typeof window !== "undefined" &&
    !!window.PublicKeyCredential &&
    typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function";

  const arrayBufferToBase64url = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };

  const base64urlToBuffer = (str: string): Uint8Array => {
    const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
    const binary = atob(base64 + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  };

  const handleRegister = async () => {
    if (!webAuthnAvailable) {
      setRegMessage("Passkeys not supported in this browser.");
      setRegStatus("error");
      return;
    }
    setRegistering(true);
    setRegStatus("idle");

    try {
      // 1. Get registration options from server
      const res = await fetch(
        `/api/auth/passkey/register/options?userId=${encodeURIComponent(userId)}&userName=${encodeURIComponent(userName)}&userEmail=${encodeURIComponent(userEmail)}`
      );
      const options = await res.json();
      if (!options.ok) throw new Error(options.error ?? "Failed to get options");

      // 2. Create credential
      const publicKey: PublicKeyCredentialCreationOptions = {
        ...options,
        challenge: base64urlToBuffer(options.challenge),
        user: {
          ...options.user,
          id: base64urlToBuffer(options.user.id),
        },
      };

      const credential = (await navigator.credentials.create({
        publicKey,
      })) as PublicKeyCredential;

      if (!credential) throw new Error("No credential returned");

      // 3. Send to server for verification
      const clientDataJSON = (credential.response as AuthenticatorAttestationResponse).clientDataJSON;
      const attestationObject = (credential.response as AuthenticatorAttestationResponse).attestationObject;

      const verifyRes = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: credential.id,
          rawId: arrayBufferToBase64url(credential.rawId),
          type: credential.type,
          response: {
            clientDataJSON: arrayBufferToBase64url(clientDataJSON),
            attestationObject: arrayBufferToBase64url(attestationObject),
          },
        }),
      });

      const verifyResult = await verifyRes.json();
      if (!verifyResult.ok) throw new Error(verifyResult.error ?? "Verification failed");

      setRegStatus("success");
      setRegMessage("Passkey registered successfully.");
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
      // 1. Get authentication options from server
      const res = await fetch(
        `/api/auth/passkey/authenticate/options?userId=${encodeURIComponent(userId)}`
      );
      const options = await res.json();
      if (!options.ok) throw new Error(options.error ?? "Failed to get options");

      // 2. Get assertion
      const publicKey: PublicKeyCredentialRequestOptions = {
        ...options,
        challenge: base64urlToBuffer(options.challenge),
        allowCredentials: (options.allowCredentials ?? []).map((c: any) => ({
          ...c,
          id: base64urlToBuffer(c.id),
        })),
      };

      const credential = (await navigator.credentials.get({
        publicKey,
      })) as PublicKeyCredential;

      if (!credential) throw new Error("No credential returned");

      // 3. Send to server for verification
      const clientDataJSON = (credential.response as AuthenticatorAssertionResponse).clientDataJSON;
      const authenticatorData = (credential.response as AuthenticatorAssertionResponse).authenticatorData;
      const signature = (credential.response as AuthenticatorAssertionResponse).signature;
      const userHandle = (credential.response as AuthenticatorAssertionResponse).userHandle;

      const verifyRes = await fetch("/api/auth/passkey/authenticate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: credential.id,
          rawId: arrayBufferToBase64url(credential.rawId),
          type: credential.type,
          response: {
            clientDataJSON: arrayBufferToBase64url(clientDataJSON),
            authenticatorData: arrayBufferToBase64url(authenticatorData),
            signature: arrayBufferToBase64url(signature),
            userHandle: userHandle ? arrayBufferToBase64url(userHandle) : null,
          },
        }),
      });

      const verifyResult = await verifyRes.json();
      if (!verifyResult.ok) throw new Error(verifyResult.error ?? "Verification failed");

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
    <div className="mt-8 pt-6 border-t border-border">
      <h3 className="text-sm font-bold text-deep-navy mb-4">Passkeys (WebAuthn)</h3>
      <p className="text-xs text-muted-foreground mb-4">
        Passwordless sign-in with your device's fingerprint, Face ID, or
        Windows Hello.
      </p>

      <div className="grid gap-3">
        <button
          onClick={handleRegister}
          disabled={registering}
          className="flex items-center justify-center gap-2 py-3 rounded-xl border border-emerald/20 bg-emerald/5 px-4 text-sm font-semibold text-emerald-700 hover:bg-emerald/10 disabled:opacity-60 transition-colors"
        >
          {registering ? "Registering…" : "Register Passkey"}
        </button>

        <button
          onClick={handleAuthenticate}
          disabled={authenticating}
          className="flex items-center justify-center gap-2 py-3 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted/50 disabled:opacity-60 transition-colors"
        >
          {authenticating ? "Authenticating…" : "Sign in with Passkey"}
        </button>
      </div>

      {regStatus === "success" && (
        <div className="mt-3 rounded-md bg-emerald-50 p-2 text-xs text-emerald-700 border border-emerald-100">
          {regMessage}
        </div>
      )}
      {regStatus === "error" && (
        <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 border border-red-100">
          {regMessage}
        </div>
      )}
      {authStatus === "success" && (
        <div className="mt-3 rounded-md bg-emerald-50 p-2 text-xs text-emerald-700 border border-emerald-100">
          {authMessage}
        </div>
      )}
      {authStatus === "error" && (
        <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 border border-red-100">
          {authMessage}
        </div>
      )}
    </div>
  );
}
