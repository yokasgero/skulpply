/**
 * GET /api/auth/passkey/register/options
 *
 * Generates WebAuthn registration options for a user.
 * Returns a challenge, relying party info, and user info.
 * The client uses navigator.credentials.create() with these options.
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
    const userName = searchParams.get("userName") ?? "skulpply-user";
    const userEmail = searchParams.get("userEmail") ?? "";

    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "userId is required" },
        { status: 400 },
      );
    }

    // Generate a random challenge (32 bytes)
    const challenge = crypto.getRandomValues(new Uint8Array(32));

    // Store challenge in a short-lived cache for verification.
    // In production, store in Redis/Supabase with TTL (e.g., 5 minutes).
    const challengeKey = `webauthn_reg_challenge:${userId}`;
    const challengeB64 = base64urlEncode(challenge.buffer);
    // Note: We keep it in memory via a Map for demo; production uses KV/Redis.
    (globalThis as any).WEB_AUTHN_CHALLENGES =
      (globalThis as any).WEB_AUTHN_CHALLENGES ?? new Map();
    (globalThis as any).WEB_AUTHN_CHALLENGES.set(challengeKey, {
      challenge: challengeB64,
      userId,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    const options = {
      status: "ok",
      errorMessage: "",
      challenge: challengeB64,
      rp: {
        name: "Skulpply",
        id: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").hostname,
      },
      user: {
        id: base64urlEncode(
          new TextEncoder().encode(userId).buffer,
        ),
        name: userName,
        displayName: userEmail || userName,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 }, // ES256
        { type: "public-key", alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "preferred",
        requireResidentKey: false,
      },
      timeout: 60000,
      attestation: "none",
    } as const;

    return NextResponse.json(options);
  } catch (err) {
    console.error("Passkey options error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to generate options" },
      { status: 500 },
    );
  }
}
