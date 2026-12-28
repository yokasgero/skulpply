import { createBrowserClient, isBrowser } from "@supabase/ssr";

/**
 * Skulpply — Supabase browser client.
 * Used in Client Components (auth UI, ProfileMenu, etc.).
 * Strict role separation is enforced server-side via RLS (see supabase/schema.sql).
 * Roles: ug_student | intl_student | admin
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function createBrowserSupabaseClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill in your Supabase credentials.",
    );
  }
  if (isBrowser()) {
    return createBrowserClient(supabaseUrl, supabaseAnonKey);
  }
  throw new Error("createBrowserSupabaseClient must be called in the browser.");
}

export type Role = "ug_student" | "intl_student" | "admin";
export type VerificationStatus = "pending" | "queued_grace" | "verified" | "expired";

export interface Profile {
  id: string;
  email: string;
  role: Role;
  country_code: string | null;
  gender: string | null;
  email_verified: boolean;
  verification_status?: VerificationStatus;
  verification_queued_at?: string | null;
  bachelors_field: string | null;
  ug_matching_paid: boolean;
  theme_pref: string | null;
  created_at: string;
}

export interface University {
  id: string;
  nche_code: string | null;
  name: string;
  type: "public" | "private";
  district: string | null;
  accreditation_status: string | null;
  official_url: string | null;
  created_at: string;
}

export interface Course {
  id: string;
  university_id: string;
  name: string;
  code: string | null;
  award_level: "degree" | "diploma" | "hec" | "certificate";
  duration_years: number | null;
  tuition_ugx: number | null;
  functional_fees_ugx: number | null;
  cutoff_govt: number | null;
  cutoff_private: number | null;
  essential_subjects: unknown | null;
  relevant_subjects: unknown | null;
  intake_year: string | null;
  source_pdf_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  type: "scholarship" | "fellowship" | "bootcamp";
  title: string;
  provider: string;
  official_domain: string;
  apply_url: string;
  eligible_countries: string[];
  coverage: string | null;
  deadline: string | null;
  verified_by: string | null;
  status: "pending" | "approved" | "archived";
  last_link_check: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentGrade {
  id: string;
  user_id: string;
  curriculum_type: "old" | "new";
  olevel_json: unknown | null;
  alevel_json: unknown | null;
  alevel_year: number | null;
  lock_state:
    | "draft"
    | "submitted"
    | "locked"
    | "unlock_requested"
    | "admin_unlocked";
  computed_weights_json: unknown | null;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  user_id: string;
  provider: "dgateway";
  rail: "iotec" | "relworx" | "stripe";
  purpose: "ug_matching" | "basket_monthly" | "basket_yearly";
  amount: number;
  currency: string;
  tax_and_fees: number;
  external_ref: string;
  status: "pending" | "succeeded" | "failed" | "refunded";
  created_at: string;
}
