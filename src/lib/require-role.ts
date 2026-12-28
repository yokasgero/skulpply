import { NextResponse } from "next/server";
import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "@/lib/supabase-server";
import type { Role } from "@/lib/supabase";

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

export async function requireRole(requiredRole: Role) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    if (process.env.NODE_ENV === "development") {
      return { id: "dev-preview", email: "preview@skulpply.ug" };
    }
    redirect("/auth/sign-in");
  }
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    if (authError.name === "AuthSessionMissingError" || authError.status === 400) {
      redirect("/auth/sign-in");
    }
    throw authError;
  }
  if (!user) redirect("/auth/sign-in");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, email_verified, verification_status")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;
  if (!profile) throw new Error("Authenticated user has no Skulpply profile.");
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

  return user;
}
