#!/usr/bin/env node
/**
 * Seeds the 3 Skulpply test accounts into Supabase Auth + profiles:
 *   • ug@skulpply.ug      (ug_student)   — Password123
 *   • global@skulpply.ug  (intl_student) — Password123
 *   • admin@skulpply.ug   (admin)        — Password123
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment
 * (e.g. `node --env-file=.env.local scripts/seed_demo_users.mjs`).
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const USERS = [
  {
    email: "ug@skulpply.ug",
    password: "Password123",
    role: "ug_student",
    country_code: "UG",
    gender: "female",
  },
  {
    email: "global@skulpply.ug",
    password: "Password123",
    role: "intl_student",
    country_code: "KE",
    gender: "male",
  },
  {
    email: "admin@skulpply.ug",
    password: "Password123",
    role: "admin",
    country_code: "UG",
    gender: "male",
  },
];

for (const u of USERS) {
  const { data: created, error: createError } =
    await supabase.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { role: u.role, country_code: u.country_code },
    });

  let userId = created?.user?.id;
  if (createError) {
    // If the user already exists, look up their ID and update password
    const { data: list } = await supabase.auth.admin.listUsers();
    const existing = list?.users?.find((item) => item.email === u.email);
    if (!existing) {
      console.error(`Failed for ${u.email}:`, createError.message);
      continue;
    }
    userId = existing.id;
    await supabase.auth.admin.updateUserById(userId, {
      password: u.password,
      email_confirm: true,
    });
  }

  if (userId) {
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: userId,
          email: u.email,
          role: u.role,
          country_code: u.country_code,
          gender: u.gender,
          email_verified: true,
        },
        { onConflict: "id" },
      );
    if (profileError) {
      console.error(`Profile update failed for ${u.email}:`, profileError.message);
    } else {
      console.log(`Seeded ${u.email} (${u.role})`);
    }
  }
}
