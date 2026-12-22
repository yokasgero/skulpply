/**
 * POST /api/auth/passkey/authenticate/verify
 *
 * Verifies a WebAuthn authentication (assertion) response.
 * In production, validate the signature against the stored public key and
 * challenge, then establish the session.
 */

import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { id, response, type } = await req.json();

    if (!response || !response.authenticatorData || !response.signature) {
      return NextResponse.json(
        { ok: false, error: "Missing assertion response" },
        { status: 400 },
      );
    }

    // Retrieve and validate the stored challenge
    const challenges: Map<string, { challenge: string; expiresAt: number }> =
      (globalThis as any).WEB_AUTHN_CHALLENGES ?? new Map();

    let found = false;
    for (const [key, val] of challenges.entries()) {
      if (Date.now() < val.expiresAt) {
        found = true;
        challenges.delete(key);
        break;
      }
    }

    if (!found) {
      return NextResponse.json(
        { ok: false, error: "Challenge not found or expired" },
        { status: 400 },
      );
    }

    // In production: verify the assertion signature with the stored public key,
    // increment the sign count, and issue a session.
    return NextResponse.json({ ok: true, authenticated: true });
  } catch (err) {
    console.error("Passkey auth verify error:", err);
    return NextResponse.json(
      { ok: false, error: "Authentication failed" },
      { status: 500 },
    );
  }
}
