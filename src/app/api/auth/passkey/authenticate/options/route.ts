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
    const email = searchParams.get("email")?.trim().toLowerCase();
    const userIdParam = searchParams.get("userId")?.trim();

    const admin = createSupabaseAdminClient();
    let userId: string | null = userIdParam ?? null;

    if (!userId && email) {
      const { data: profile } = await admin
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();
      userId = profile?.id ?? null;
    }

    let allowCredentials: Array<{ id: string; type: "public-key" }> = [];
    if (userId) {
      const { data: keys } = await admin
        .from("user_passkeys")
        .select("credential_id")
        .eq("user_id", userId);
      allowCredentials = (keys ?? []).map((k) => ({
        id: k.credential_id,
        type: "public-key" as const,
      }));
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const challengeB64 = base64urlEncode(challenge.buffer);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    const { error: dbErr } = await admin.from("webauthn_challenges").insert({
      challenge: challengeB64,
      user_id: userId,
      flow: "authenticate",
      expires_at: expiresAt,
    });

    if (dbErr) {
      const g = globalThis as unknown as {
        WEB_AUTHN_CHALLENGES?: Map<string, { challenge: string; userId: string | null; expiresAt: number }>;
      };
      g.WEB_AUTHN_CHALLENGES = g.WEB_AUTHN_CHALLENGES ?? new Map();
      g.WEB_AUTHN_CHALLENGES.set(`auth:${challengeB64}`, {
        challenge: challengeB64,
        userId,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
    }

    const reqUrl = new URL(req.url);

    return NextResponse.json({
      ok: true,
      challenge: challengeB64,
      rpId: reqUrl.hostname,
      allowCredentials,
      userVerification: "preferred",
      timeout: 60000,
    });
  } catch (err) {
    console.error("Passkey auth options error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to generate passkey options" },
      { status: 500 },
    );
  }
}
