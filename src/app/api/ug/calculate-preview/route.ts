import { NextResponse } from "next/server";

import { parseGradeInput } from "@/lib/grade-input";
import {
  computeGeneralBreakdown,
  evaluateCoursesForStudent,
  type CourseRow,
  type WeightingRuleRow,
} from "@/lib/pujab-matching";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/ug/calculate-preview
 *
 * Per Master Spec Section 9:
 * Returns teaser count only before DGateway UGX 5,000 payment.
 * Unpaid clients never receive full unlocked course lists from API responses.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { ok: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, gender, ug_matching_paid")
      .eq("id", user.id)
      .single();

    if (
      profileError ||
      !profile ||
      (profile.role !== "ug_student" && profile.role !== "admin")
    ) {
      return NextResponse.json(
        { ok: false, error: "Uganda student account required" },
        { status: 403 },
      );
    }

    let body: unknown = null;
    try {
      body = await request.json();
    } catch {
      body = null;
    }

    const parsed = body ? parseGradeInput(body) : null;
    let gradePayload: {
      curriculum_type: "old" | "new";
      gender: string;
      olevel_json: Record<string, string>;
      alevel_json: Record<string, string>;
      subsidiary_json: Record<string, string>;
    } | null = null;

    if (parsed) {
      gradePayload = {
        curriculum_type: parsed.curriculum_type,
        gender: parsed.gender,
        olevel_json: parsed.olevel_json,
        alevel_json: parsed.alevel_json,
        subsidiary_json: parsed.subsidiary_json,
      };
    } else {
      const { data: savedGrade } = await supabase
        .from("student_grades")
        .select("curriculum_type, olevel_json, alevel_json, subsidiary_json")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (savedGrade) {
        gradePayload = {
          curriculum_type: savedGrade.curriculum_type as "old" | "new",
          gender: profile.gender ?? "male",
          olevel_json: (savedGrade.olevel_json ?? {}) as Record<string, string>,
          alevel_json: (savedGrade.alevel_json ?? {}) as Record<string, string>,
          subsidiary_json: (savedGrade.subsidiary_json ?? {}) as Record<
            string,
            string
          >,
        };
      }
    }

    if (!gradePayload) {
      return NextResponse.json(
        { ok: false, error: "Enter valid grades to calculate a preview" },
        { status: 400 },
      );
    }

    const [rulesResult, coursesResult] = await Promise.all([
      supabase
        .from("weighting_rules")
        .select(
          "curriculum_type, level, grade_code, weight_value, female_bonus, is_active",
        )
        .eq("is_active", true),
      supabase
        .from("courses")
        .select(
          "id, university_id, name, code, award_level, duration_years, tuition_ugx, functional_fees_ugx, cutoff_govt, cutoff_private, essential_subjects, relevant_subjects, intake_year, source_pdf_url, status, universities(id, name, nche_code, type, district)",
        )
        .eq("status", "active"),
    ]);

    if (rulesResult.error) throw rulesResult.error;
    if (coursesResult.error) throw coursesResult.error;

    const rules = (rulesResult.data ?? []) as WeightingRuleRow[];
    const courses = (coursesResult.data ?? []) as unknown as CourseRow[];

    const breakdown = computeGeneralBreakdown(gradePayload, rules);
    const matches = evaluateCoursesForStudent(gradePayload, rules, courses);

    const publicCount = matches.filter(
      (m) => m.university_type === "public",
    ).length;
    const privateCount = matches.filter(
      (m) => m.university_type === "private",
    ).length;

    return NextResponse.json({
      ok: true,
      teaser_count: matches.length,
      public_count: publicCount,
      private_count: privateCount,
      total_catalog_courses: courses.length,
      ug_matching_paid: Boolean(profile.ug_matching_paid),
      weight_preview: {
        total_general_weight: breakdown.total_general_weight,
        olevel_points: breakdown.olevel_points,
        subsidiary_points: breakdown.subsidiary_points,
        female_bonus: breakdown.female_bonus,
        principal_passes_count: breakdown.principal_passes_count,
      },
    });
  } catch (error) {
    console.error("Calculate preview error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not calculate preview" },
      { status: 500 },
    );
  }
}
