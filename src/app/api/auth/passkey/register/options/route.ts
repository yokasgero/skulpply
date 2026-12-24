import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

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
    const userId = searchParams.get("userId")?.trim();
    const userName = searchParams.get("userName") ?? "skulpply-user";
    const userEmail = searchParams.get("userEmail") ?? "";

    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "userId is required" },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    let resolvedUserId = userId;
    if (!/^[0-9a-f-]{36}$/i.test(userId) && userEmail) {
      const { data: profile } = await admin
        .from("profiles")
        .select("id")
        .eq("email", userEmail.toLowerCase())
        .maybeSingle();
      if (profile?.id) resolvedUserId = profile.id;
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const challengeB64 = base64urlEncode(challenge.buffer);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    // Store in Supabase (with memory fallback if migration not yet applied)
    const { error: dbErr } = await admin.from("webauthn_challenges").insert({
      challenge: challengeB64,
      user_id: /^[0-9a-f-]{36}$/i.test(resolvedUserId) ? resolvedUserId : null,
      flow: "register",
      expires_at: expiresAt,
    });

    if (dbErr) {
      const g = globalThis as unknown as {
        WEB_AUTHN_CHALLENGES?: Map<string, { challenge: string; userId: string; expiresAt: number }>;
      };
      g.WEB_AUTHN_CHALLENGES = g.WEB_AUTHN_CHALLENGES ?? new Map();
      g.WEB_AUTHN_CHALLENGES.set(`reg:${challengeB64}`, {
        challenge: challengeB64,
        userId: resolvedUserId,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
    }

    const reqUrl = new URL(req.url);
    const rpId = reqUrl.hostname;

    return NextResponse.json({
      ok: true,
      challenge: challengeB64,
      rp: {
        name: "Skulpply",
        id: rpId,
      },
      user: {
        id: base64urlEncode(new TextEncoder().encode(resolvedUserId).buffer),
        name: userEmail || userName,
        displayName: userName || userEmail,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        userVerification: "preferred",
        residentKey: "preferred",
        requireResidentKey: false,
      },
      timeout: 60000,
      attestation: "none",
    });
  } catch (err) {
    console.error("Passkey register options error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to generate passkey options" },
      { status: 500 },
    );
  }
}
