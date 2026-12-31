import { NextResponse } from "next/server";
import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "@/lib/supabase-server";
import type { Role } from "@/lib/supabase";

export interface ServerWorkspaceUser {
  id: string;
  email: string | null;
  full_name: string | null;
  role: Role;
  country_code: string | null;
  email_verified: boolean;
  theme_pref: "light" | "dark" | "system";
}

export async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      response: NextResponse.json(
        { ok: false, error: "Authentication required" },
        { status: 401 },
      ),
    };
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") {
    return {
      response: NextResponse.json(
        { ok: false, error: "Admin only" },
        { status: 403 },
      ),
    };
  }
  return { supabase, user };
}

function isRole(value: unknown): value is Role {
  return value === "ug_student" || value === "intl_student" || value === "admin";
}

const DASHBOARD_BY_ROLE: Record<Role, string> = {
  ug_student: "/ug/course-matches",
  intl_student: "/global",
  admin: "/admin",
};

export async function requireRole(requiredRole: Role): Promise<ServerWorkspaceUser> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    if (process.env.NODE_ENV === "development") {
      return {
        id: "dev-preview",
        email: "preview@skulpply.ug",
        full_name: "Preview User",
        role: requiredRole,
        country_code: requiredRole === "ug_student" ? "UG" : "KE",
        email_verified: true,
        theme_pref: "system",
      };
    }
    redirect("/auth/sign-in");
  }

  const supabase = await createServerSupabaseClient();

  let user = null;
  let authError: { name?: string; status?: number; message?: string } | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await supabase.auth.getUser();
      user = res.data.user;
      authError = res.error;
      if (!authError || authError.name !== "AuthRetryableFetchError") break;
    } catch (err) {
      authError = err as { name?: string; message?: string };
    }
  }

  if (authError) {
    // Gracefully redirect to sign-in on missing session or transient network failure instead of crashing SSR with 500
    redirect("/auth/sign-in");
  }
  if (!user) redirect("/auth/sign-in");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name, country_code, email_verified, verification_status, theme_pref")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    redirect("/auth/sign-in");
  }

  const hasAccess =
    Boolean(profile.email_verified) ||
    profile.verification_status === "queued_grace";
  if (!hasAccess) redirect("/auth/sign-in?verify=1");

  // Admins can preview any student workspace (/ug/* and /global/*)
  if (profile.role !== requiredRole && profile.role !== "admin") {
    if (isRole(profile.role)) {
      redirect(DASHBOARD_BY_ROLE[profile.role]);
    }
    redirect("/auth/sign-in?error=role");
  }

  const resolvedRole: Role = isRole(profile.role) ? profile.role : requiredRole;

  return {
    id: user.id,
    email: user.email ?? null,
    full_name: profile.full_name ?? null,
    role: resolvedRole,
    country_code: profile.country_code ?? null,
    email_verified: Boolean(profile.email_verified),
    theme_pref:
      profile.theme_pref === "light" || profile.theme_pref === "dark"
        ? profile.theme_pref
        : "system",
  };
}
