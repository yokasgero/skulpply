/**
 * POST /api/auth/passkey/register/verify
 *
 * Verifies a WebAuthn registration response from the client.
 * In production, validate the attestation signature against the stored
 * challenge and save the credential public key to the user's profile.
 */

import { NextResponse } from "next/server";

function base64urlDecode(input: string): Uint8Array {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function POST(req: Request) {
  try {
    const {
      id,
      rawId,
      response,
      type,
      clientExtensionResults,
    } = await req.json();

    if (!response || !response.attestationObject) {
      return NextResponse.json(
        { ok: false, error: "Missing attestation response" },
        { status: 400 },
      );
    }

    // Retrieve and validate the stored challenge
    const challenges: Map<string, { challenge: string; userId: string; expiresAt: number }> =
      (globalThis as any).WEB_AUTHN_CHALLENGES ?? new Map();

    // In a real flow we'd match by credential ID / user handle. Here we find
    // any non-expired challenge for demo purposes.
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

    // In production: verify the attestation signature here using the
    // authenticator data + client data JSON, then store:
    //   - credential ID
    //   - public key (COSE format)
    //   - sign count
    //   - user handle
    return NextResponse.json({ ok: true, registered: true });
  } catch (err) {
    console.error("Passkey verify error:", err);
    return NextResponse.json(
      { ok: false, error: "Verification failed" },
      { status: 500 },
    );
  }
}
