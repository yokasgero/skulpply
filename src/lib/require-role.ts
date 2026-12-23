import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "@/lib/supabase-server";
import type { Role } from "@/lib/supabase";

function isRole(value: unknown): value is Role {
  return value === "ug_student" || value === "intl_student" || value === "admin";
}

const DASHBOARD_BY_ROLE: Record<Role, string> = {
  ug_student: "/ug/grade-entry",
  intl_student: "/global",
  admin: "/admin",
};

export async function requireRole(requiredRole: Role) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) redirect("/auth/sign-in");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, email_verified")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;
  if (!profile) throw new Error("Authenticated user has no Skulpply profile.");
  if (!profile.email_verified) redirect("/auth/sign-in?verify=1");
  if (profile.role !== requiredRole) {
    if (isRole(profile.role)) {
      redirect(DASHBOARD_BY_ROLE[profile.role]);
    }
    redirect("/auth/sign-in?error=role");
  }

  return user;
}
