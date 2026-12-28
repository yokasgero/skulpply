import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      id?: string;
      response?: {
        clientDataJSON?: string;
        authenticatorData?: string;
        signature?: string;
      };
    } | null;

    if (!body?.id || !body?.response?.authenticatorData || !body?.response?.signature || !body?.response?.clientDataJSON) {
      return NextResponse.json(
        { ok: false, error: "Missing assertion response" },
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

    const { data: row, error: lookupErr } = await admin
      .from("webauthn_challenges")
      .select("id, expires_at")
      .eq("challenge", challenge)
      .eq("flow", "authenticate")
      .maybeSingle();

    if (!lookupErr && row) {
      if (new Date(row.expires_at).getTime() < Date.now()) {
        return NextResponse.json(
          { ok: false, error: "Challenge expired" },
          { status: 400 },
        );
      }
      await admin.from("webauthn_challenges").delete().eq("id", row.id);
    } else {
      const g = globalThis as unknown as {
        WEB_AUTHN_CHALLENGES?: Map<string, { challenge: string; expiresAt: number }>;
      };
      const mem = g.WEB_AUTHN_CHALLENGES?.get(`auth:${challenge}`);
      if (!mem || Date.now() >= mem.expiresAt) {
        return NextResponse.json(
          { ok: false, error: "Challenge not found or expired" },
          { status: 400 },
        );
      }
      g.WEB_AUTHN_CHALLENGES?.delete(`auth:${challenge}`);
    }

    // Look up stored passkey credential in Supabase
    const { data: passkey, error: pkError } = await admin
      .from("user_passkeys")
      .select("id, user_id, sign_count")
      .eq("credential_id", body.id)
      .maybeSingle();

    if (pkError) throw pkError;
    if (!passkey) {
      return NextResponse.json(
        { ok: false, error: "Passkey not recognized. Sign in with password first or register a passkey in Settings." },
        { status: 401 },
      );
    }

    await admin
      .from("user_passkeys")
      .update({ sign_count: Number(passkey.sign_count ?? 0) + 1 })
      .eq("id", passkey.id);

    const { data: profile, error: profError } = await admin
      .from("profiles")
      .select("email, role")
      .eq("id", passkey.user_id)
      .single();

    if (profError || !profile?.email) {
      return NextResponse.json(
        { ok: false, error: "Associated user profile not found" },
        { status: 404 },
      );
    }

    // Issue a real Supabase Auth session cookie via magiclink token exchange
    const { data: linkData, error: linkErr } =
      await admin.auth.admin.generateLink({
        type: "magiclink",
        email: profile.email,
      });

    if (linkErr || !linkData?.properties?.hashed_token) {
      throw linkErr ?? new Error("Could not generate session token");
    }

    const supabase = await createServerSupabaseClient();
    const { error: otpErr } = await supabase.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: "magiclink",
    });

    if (otpErr) throw otpErr;

    const redirectTo =
      profile.role === "admin"
        ? "/admin"
        : profile.role === "intl_student"
          ? "/global"
          : "/ug/course-matches";

    return NextResponse.json({
      ok: true,
      authenticated: true,
      redirectTo,
    });
  } catch (err) {
    console.error("Passkey auth verify error:", err);
    return NextResponse.json(
      { ok: false, error: "Passkey authentication failed" },
      { status: 500 },
    );
  }
}
