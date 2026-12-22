/**
 * GET /api/auth/passkey/authenticate/options
 *
 * Generates WebAuthn authentication (assertion) options.
 * Returns a challenge and allowed credential IDs for the user.
 */

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function base64urlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "userId is required" },
        { status: 400 },
      );
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const challengeKey = `webauthn_auth_challenge:${userId}`;
    const challengeB64 = base64urlEncode(challenge.buffer);
    (globalThis as any).WEB_AUTHN_CHALLENGES =
      (globalThis as any).WEB_AUTHN_CHALLENGES ?? new Map();
    (globalThis as any).WEB_AUTHN_CHALLENGES.set(challengeKey, {
      challenge: challengeB64,
      userId,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    const options = {
      status: "ok",
      challenge: challengeB64,
      allowCredentials: [], // populated from stored credentials in production
      userVerification: "preferred",
      timeout: 60000,
    } as const;

    return NextResponse.json(options);
  } catch (err) {
    console.error("Passkey auth options error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to generate options" },
      { status: 500 },
    );
  }
}
