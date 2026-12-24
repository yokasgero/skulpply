import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      id?: string;
      rawId?: string;
      userId?: string;
      response?: {
        clientDataJSON?: string;
        attestationObject?: string;
      };
    } | null;

    if (!body?.id || !body?.response?.attestationObject || !body?.response?.clientDataJSON) {
      return NextResponse.json(
        { ok: false, error: "Missing attestation response" },
        { status: 400 },
      );
    }

    const clientDataText = atob(
      body.response.clientDataJSON.replace(/-/g, "+").replace(/_/g, "/"),
    );
    const clientData = JSON.parse(clientDataText) as { challenge?: string };
    const challenge = clientData.challenge;

    if (!challenge) {
      return NextResponse.json(
        { ok: false, error: "Missing WebAuthn challenge" },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    let userId: string | null = body.userId ?? null;

    const { data: row, error: lookupErr } = await admin
      .from("webauthn_challenges")
      .select("id, user_id, expires_at")
      .eq("challenge", challenge)
      .eq("flow", "register")
      .maybeSingle();

    if (!lookupErr && row) {
      if (new Date(row.expires_at).getTime() < Date.now()) {
        return NextResponse.json(
          { ok: false, error: "Challenge expired" },
          { status: 400 },
        );
      }
      userId = row.user_id ?? userId;
      await admin.from("webauthn_challenges").delete().eq("id", row.id);
    } else {
      const g = globalThis as unknown as {
        WEB_AUTHN_CHALLENGES?: Map<string, { challenge: string; userId: string; expiresAt: number }>;
      };
      const mem = g.WEB_AUTHN_CHALLENGES?.get(`reg:${challenge}`);
      if (!mem || Date.now() >= mem.expiresAt) {
        return NextResponse.json(
          { ok: false, error: "Challenge not found or expired" },
          { status: 400 },
        );
      }
      userId = mem.userId;
      g.WEB_AUTHN_CHALLENGES?.delete(`reg:${challenge}`);
    }

    if (!userId) {
      const supabase = await createServerSupabaseClient();
      const { data: authData } = await supabase.auth.getUser();
      userId = authData.user?.id ?? null;
    }

    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "Could not associate passkey with a user." },
        { status: 400 },
      );
    }

    const { error: saveErr } = await admin.from("user_passkeys").upsert(
      {
        user_id: userId,
        credential_id: body.id,
        public_key: body.response.attestationObject,
        sign_count: 0,
      },
      { onConflict: "credential_id" },
    );

    if (saveErr) throw saveErr;

    return NextResponse.json({ ok: true, registered: true });
  } catch (err) {
    console.error("Passkey register verify error:", err);
    return NextResponse.json(
      { ok: false, error: "Passkey verification failed" },
      { status: 500 },
    );
  }
}
