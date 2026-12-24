/**
 * Client-side WebAuthn Passkey helpers shared by SignInForm and PasskeyReminderModal.
 */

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

function arrayBufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlToBuffer(str: string): ArrayBuffer {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function registerPasskeyForUser({
  userId,
  userName,
  userEmail,
}: {
  userId: string;
  userName: string;
  userEmail: string;
}) {
  if (!isWebAuthnSupported()) {
    throw new Error("Passkeys are not supported on this device/browser.");
  }

  const res = await fetch(
    `/api/auth/passkey/register/options?userId=${encodeURIComponent(userId)}&userName=${encodeURIComponent(userName)}&userEmail=${encodeURIComponent(userEmail)}`,
  );
  const options = await res.json();
  if (!res.ok || !options.ok) {
    throw new Error(options.error ?? "Could not start passkey setup.");
  }

  const credential = (await navigator.credentials.create({
    publicKey: {
      ...options,
      challenge: base64urlToBuffer(options.challenge),
      user: {
        ...options.user,
        id: base64urlToBuffer(options.user.id),
      },
    },
  })) as PublicKeyCredential | null;

  if (!credential) throw new Error("Passkey setup was cancelled.");

  const response = credential.response as AuthenticatorAttestationResponse;
  const verifyRes = await fetch("/api/auth/passkey/register/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: credential.id,
      rawId: arrayBufferToBase64url(credential.rawId),
      type: credential.type,
      response: {
        clientDataJSON: arrayBufferToBase64url(response.clientDataJSON),
        attestationObject: arrayBufferToBase64url(response.attestationObject),
      },
    }),
  });
  const verified = await verifyRes.json();
  if (!verifyRes.ok || !verified.ok) {
    throw new Error(verified.error ?? "Passkey verification failed.");
  }

  if (typeof window !== "undefined") {
    localStorage.removeItem(PASSKEY_SKIPPED_KEY);
    localStorage.removeItem(PASSKEY_REMINDED_KEY);
  }
  return verified;
}

export async function authenticateWithPasskey() {
  if (!isWebAuthnSupported()) {
    throw new Error("Passkeys are not supported on this device/browser.");
  }

  const res = await fetch("/api/auth/passkey/authenticate/options");
  const options = await res.json();
  if (!res.ok || !options.ok) {
    throw new Error(options.error ?? "Could not start passkey sign-in.");
  }

  const assertion = (await navigator.credentials.get({
    publicKey: {
      ...options,
      challenge: base64urlToBuffer(options.challenge),
      allowCredentials: (options.allowCredentials ?? []).map(
        (c: { id: string; type: PublicKeyCredentialType }) => ({
          ...c,
          id: base64urlToBuffer(c.id),
        }),
      ),
    },
  })) as PublicKeyCredential | null;

  if (!assertion) throw new Error("Passkey sign-in was cancelled.");

  const response = assertion.response as AuthenticatorAssertionResponse;
  const verifyRes = await fetch("/api/auth/passkey/authenticate/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: assertion.id,
      rawId: arrayBufferToBase64url(assertion.rawId),
      type: assertion.type,
      response: {
        clientDataJSON: arrayBufferToBase64url(response.clientDataJSON),
        authenticatorData: arrayBufferToBase64url(response.authenticatorData),
        signature: arrayBufferToBase64url(response.signature),
        userHandle: response.userHandle
          ? arrayBufferToBase64url(response.userHandle)
          : null,
      },
    }),
  });
  const verified = await verifyRes.json();
  if (!verifyRes.ok || !verified.ok) {
    throw new Error(verified.error ?? "Passkey authentication failed.");
  }
  return verified;
}
