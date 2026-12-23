/**
 * PUJAB Weighting & Course Qualification Engine (Master Spec Section 2 & 3).
 *
 * Reads configurable rules from `weighting_rules` (Admin -> Rules Config) so
 * MoES 2027/2028 NLSC A-E formulas go live with zero code deploys.
 */

export interface WeightingRuleRow {
  curriculum_type: "old" | "new";
  level: string; // 'olevel' | 'alevel' | 'subsidiary' | 'bonus'
  grade_code: string;
  weight_value: number;
  female_bonus: number;
  is_active: boolean;
}

export interface CourseRow {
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
  essential_subjects: string[] | null;
  relevant_subjects: string[] | null;
  intake_year: string | null;
  source_pdf_url: string | null;
  status: string;
  universities?: {
    id: string;
    name: string;
    nche_code: string | null;
    type: "public" | "private";
    district: string | null;
  } | null;
}

export interface StudentGradePayload {
  curriculum_type: "old" | "new";
  gender: "male" | "female" | string;
  olevel_json: Record<string, string>;
  alevel_json: Record<string, string>;
  subsidiary_json: Record<string, string>;
}

export interface WeightBreakdown {
  olevel_points: number;
  subsidiary_points: number;
  female_bonus: number;
  alevel_base_points: number;
  total_general_weight: number;
  principal_passes_count: number;
  subsidiary_passes_count: number;
}

const DEFAULT_ALEVEL_POINTS: Record<string, number> = {
  A: 6,
  B: 5,
  C: 4,
  D: 3,
  E: 2,
  O: 1,
  F: 0,
};

const DEFAULT_OLEVEL_OLD_POINTS: Record<string, number> = {
  D1: 0.3,
  D2: 0.3,
  C3: 0.2,
  C4: 0.2,
  C5: 0.2,
  C6: 0.2,
  P7: 0.1,
  P8: 0.1,
  "9": 0.0,
};

const DEFAULT_SUBSIDIARY_POINTS: Record<string, number> = {
  D1: 1.0,
  D2: 1.0,
  C3: 1.0,
  C4: 1.0,
  C5: 1.0,
  C6: 1.0,
};

export function buildWeightMaps(
  rules: WeightingRuleRow[],
  curriculum: "old" | "new",
) {
  const active = rules.filter(
    (r) => r.curriculum_type === curriculum && r.is_active,
  );

  const alevel: Record<string, number> = { ...DEFAULT_ALEVEL_POINTS };
  const olevel: Record<string, number> =
    curriculum === "old" ? { ...DEFAULT_OLEVEL_OLD_POINTS } : {};
  const subsidiary: Record<string, number> = { ...DEFAULT_SUBSIDIARY_POINTS };
  let femaleBonus = 1.5;

  for (const row of active) {
    if (row.level === "alevel") alevel[row.grade_code] = Number(row.weight_value);
    if (row.level === "olevel") olevel[row.grade_code] = Number(row.weight_value);
    if (row.level === "subsidiary") {
      subsidiary[row.grade_code] = Number(row.weight_value);
    }
    if (row.level === "bonus" && row.grade_code === "female") {
      femaleBonus = Number(row.female_bonus);
    }
  }

  return { alevel, olevel, subsidiary, femaleBonus };
}

function isPrincipalPass(grade: string): boolean {
  return ["A", "B", "C", "D", "E"].includes(grade);
}

export function computeGeneralBreakdown(
  grade: StudentGradePayload,
  rules: WeightingRuleRow[],
): WeightBreakdown {
  const { alevel, olevel, subsidiary, femaleBonus } = buildWeightMaps(
    rules,
    grade.curriculum_type,
  );

  const olevelPoints = Object.values(grade.olevel_json ?? {}).reduce(
    (sum, code) => sum + (olevel[code] ?? 0),
    0,
  );

  const subsidiaryEntries = Object.values(grade.subsidiary_json ?? {});
  const subsidiaryPoints = subsidiaryEntries.reduce(
    (sum, code) => sum + (subsidiary[code] ?? 0),
    0,
  );
  const subsidiaryPassesCount = subsidiaryEntries.filter(
    (code) => (subsidiary[code] ?? 0) > 0,
  ).length;

  const alevelEntries = Object.entries(grade.alevel_json ?? {});
  const principalPassesCount = alevelEntries.filter(([, g]) =>
    isPrincipalPass(g),
  ).length;

  // Standard 3-subject unweighted sum (x2 for essential/relevant approximation when
  // a course has no custom essential/relevant subject list)
  const alevelBasePoints = alevelEntries.reduce(
    (sum, [, g]) => sum + (alevel[g] ?? 0),
    0,
  );

  const bonus = grade.gender === "female" ? femaleBonus : 0;
  const roundedOlevel = Math.round(olevelPoints * 10) / 10;

  return {
    olevel_points: roundedOlevel,
    subsidiary_points: Math.round(subsidiaryPoints * 10) / 10,
    female_bonus: bonus,
    alevel_base_points: alevelBasePoints,
    total_general_weight:
      Math.round((alevelBasePoints * 2.5 + roundedOlevel + subsidiaryPoints + bonus) * 10) / 10,
    principal_passes_count: principalPassesCount,
    subsidiary_passes_count: subsidiaryPassesCount,
  };
}

export interface QualifiedCourseMatch {
  course_id: string;
  university_id: string;
  university_name: string;
  university_code: string | null;
  university_type: "public" | "private";
  district: string | null;
  course_name: string;
  course_code: string | null;
  award_level: "degree" | "diploma" | "hec" | "certificate";
  duration_years: number | null;
  tuition_ugx: number | null;
  functional_fees_ugx: number | null;
  cutoff_point: number | null;
  calculated_weight: number;
  eligible_by_minimum_entry: boolean;
  intake_year: string | null;
  source_pdf_url: string | null;
  breakdown: {
    essential: number;
    relevant: number;
    desirable: number;
    olevel: number;
    subsidiary: number;
    female_bonus: number;
  };
}

export function evaluateCoursesForStudent(
  grade: StudentGradePayload,
  rules: WeightingRuleRow[],
  courses: CourseRow[],
): QualifiedCourseMatch[] {
  const { alevel } = buildWeightMaps(rules, grade.curriculum_type);
  const general = computeGeneralBreakdown(grade, rules);
  const alevelMap = grade.alevel_json ?? {};
  const matches: QualifiedCourseMatch[] = [];

  for (const course of courses) {
    if (course.status !== "active" || !course.universities) continue;
    const uni = course.universities;

    const essentials = (course.essential_subjects ?? []).map((s) =>
      s.toLowerCase(),
    );
    const relevants = (course.relevant_subjects ?? []).map((s) =>
      s.toLowerCase(),
    );

    // Essential subjects require principal passes (A-E) when specified
    const hasAllEssentials =
      essentials.length === 0 ||
      essentials.every((req) =>
        Object.entries(alevelMap).some(
          ([subj, g]) => subj.toLowerCase() === req && isPrincipalPass(g),
        ),
      );
    if (!hasAllEssentials) continue;

    let essentialScore = 0;
    let relevantScore = 0;
    let desirableScore = 0;
    let essentialCount = 0;
    let relevantCount = 0;

    for (const [subj, g] of Object.entries(alevelMap)) {
      const pts = alevel[g] ?? 0;
      const lower = subj.toLowerCase();
      if (essentials.includes(lower) && essentialCount < 2) {
        essentialScore += pts * 3;
        essentialCount += 1;
      } else if (relevants.includes(lower) && relevantCount < 1) {
        relevantScore += pts * 2;
        relevantCount += 1;
      } else {
        desirableScore += pts * 1;
      }
    }

    // Fallback if course didn't specify essential/relevant arrays
    if (essentials.length === 0 && relevants.length === 0) {
      const sorted = Object.values(alevelMap)
        .map((g) => alevel[g] ?? 0)
        .sort((a, b) => b - a);
      essentialScore = ((sorted[0] ?? 0) + (sorted[1] ?? 0)) * 3;
      relevantScore = (sorted[2] ?? 0) * 2;
      desirableScore = sorted.slice(3).reduce((s, p) => s + p, 0);
    }

    const totalWeight =
      Math.round(
        (essentialScore +
          relevantScore +
          desirableScore +
          general.olevel_points +
          general.subsidiary_points +
          general.female_bonus) *
          10,
      ) / 10;

    const cutoff = course.cutoff_govt ?? course.cutoff_private;
    let qualified = false;
    let eligibleByMinimumEntry = false;

    if (uni.type === "public") {
      if (cutoff !== null && cutoff !== undefined) {
        qualified = totalWeight >= Number(cutoff);
      } else {
        qualified = general.principal_passes_count >= 2;
      }
    } else {
      // Private universities admit on minimum entry requirements:
      // Degree: 2 principal passes; Diploma: 1 principal + 2 subsidiaries; HEC/Cert: O-level/1 pass
      if (course.award_level === "degree") {
        qualified = general.principal_passes_count >= 2;
      } else if (course.award_level === "diploma") {
        qualified =
          general.principal_passes_count >= 1 &&
          general.subsidiary_passes_count >= 2;
      } else {
        qualified =
          general.principal_passes_count >= 1 ||
          Object.keys(grade.olevel_json ?? {}).length >= 5;
      }
      if (cutoff !== null && cutoff !== undefined) {
        qualified = qualified && totalWeight >= Number(cutoff);
      } else {
        eligibleByMinimumEntry = qualified;
      }
    }

    if (!qualified) continue;

    matches.push({
      course_id: course.id,
      university_id: uni.id,
      university_name: uni.name,
      university_code: uni.nche_code,
      university_type: uni.type,
      district: uni.district,
      course_name: course.name,
      course_code: course.code,
      award_level: course.award_level,
      duration_years: course.duration_years,
      tuition_ugx: course.tuition_ugx,
      functional_fees_ugx: course.functional_fees_ugx,
      cutoff_point: cutoff !== null && cutoff !== undefined ? Number(cutoff) : null,
      calculated_weight: totalWeight,
      eligible_by_minimum_entry: eligibleByMinimumEntry,
      intake_year: course.intake_year,
      source_pdf_url: course.source_pdf_url,
      breakdown: {
        essential: essentialScore,
        relevant: relevantScore,
        desirable: desirableScore,
        olevel: general.olevel_points,
        subsidiary: general.subsidiary_points,
        female_bonus: general.female_bonus,
      },
    });
  }

  // Public-First Ranking Rule (Master Spec Section 2)
  matches.sort((a, b) => {
    if (a.university_type !== b.university_type) {
      return a.university_type === "public" ? -1 : 1;
    }
    return b.calculated_weight - a.calculated_weight;
  });

  return matches;
}
