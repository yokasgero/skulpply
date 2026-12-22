/**
 * Skulpply — Mock data following the Supabase schema (supabase/schema.sql).
 * Used until real Supabase credentials are configured.
 *
 * Reflects the NCHE registry (10 public universities, PUJAB formula)
 * and the Master Specification's weighting rules.
 */

export interface MockUniversity {
  id: string;
  nche_code: string;
  name: string;
  type: "public" | "private";
  district: string;
  accreditation_status: string;
  official_url: string;
}

export interface MockCourse {
  id: string;
  university_id: string;
  name: string;
  code: string;
  award_level: "degree" | "diploma" | "hec" | "certificate";
  duration_years: number;
  tuition_ugx: number;
  functional_fees_ugx: number;
  cutoff_govt: number;
  cutoff_private: number;
  essential_subjects: string[];
  relevant_subjects: string[];
  intake_year: string;
  source_pdf_url: string;
  status: string;
}

export interface MockStudentGrade {
  id: string;
  user_id: string;
  curriculum_type: "old" | "new";
  olevel_json: Record<string, string> | null;
  alevel_json: Record<string, string> | null;
  alevel_year: number | null;
  lock_state:
    | "draft"
    | "submitted"
    | "locked"
    | "unlock_requested"
    | "admin_unlocked";
  computed_weights_json: Record<string, number> | null;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
}

/** 10 public universities (PUJAB) per NCHE registry */
export const MOCK_UNIVERSITIES: MockUniversity[] = [
  {
    id: "uni-mak",
    nche_code: "MAK",
    name: "Makerere University",
    type: "public",
    district: "Kampala",
    accreditation_status: "Accredited",
    official_url: "https://mak.ac.ug",
  },
  {
    id: "uni-must",
    nche_code: "MUST",
    name: "Mbarara University of Science and Technology",
    type: "public",
    district: "Mbarara",
    accreditation_status: "Accredited",
    official_url: "https://must.ac.ug",
  },
  {
    id: "uni-kyu",
    nche_code: "KYU",
    name: "Kyambogo University",
    type: "public",
    district: "Kampala",
    accreditation_status: "Accredited",
    official_url: "https://kyu.ac.ug",
  },
  {
    id: "uni-gu",
    nche_code: "GU",
    name: "Gulu University",
    type: "public",
    district: "Gulu",
    accreditation_status: "Accredited",
    official_url: "https://gu.ac.ug",
  },
  {
    id: "uni-bust",
    nche_code: "BUST",
    name: "Busitema University",
    type: "public",
    district: "Busia",
    accreditation_status: "Accredited",
    official_url: "https://busitema.ac.ug",
  },
  {
    id: "uni-muni",
    nche_code: "MUNI",
    name: "Muni University",
    type: "public",
    district: "Arua",
    accreditation_status: "Accredited",
    official_url: "https://muni.ac.ug",
  },
  {
    id: "uni-kab",
    nche_code: "KAB",
    name: "Kabale University",
    type: "public",
    district: "Kabale",
    accreditation_status: "Accredited",
    official_url: "https://kab.ac.ug",
  },
  {
    id: "uni-liu",
    nche_code: "LIU",
    name: "Lira University",
    type: "public",
    district: "Lira",
    accreditation_status: "Accredited",
    official_url: "https://liu.ac.ug",
  },
  {
    id: "uni-su",
    nche_code: "SU",
    name: "Soroti University",
    type: "public",
    district: "Soroti",
    accreditation_status: "Accredited",
    official_url: "https://su.ac.ug",
  },
  {
    id: "uni-mmu",
    nche_code: "MMU",
    name: "Mountains of the Moon University",
    type: "public",
    district: "Fort Portal",
    accreditation_status: "Accredited",
    official_url: "https://mmu.ac.ug",
  },
] as const;

export const MOCK_UNIVERSITY_BY_ID: Record<string, MockUniversity> =
  Object.fromEntries(
    MOCK_UNIVERSITIES.map((u) => [u.id, u]),
  );

/** Sample courses per public university with cutoffs, tuition, duration */
export const MOCK_COURSES: MockCourse[] = [
  // Makerere
  {
    id: "c-mak-1",
    university_id: "uni-mak",
    name: "Bachelor of Medicine and Bachelor of Surgery",
    code: "MBChB",
    award_level: "degree",
    duration_years: 5,
    tuition_ugx: 1_250_000,
    functional_fees_ugx: 250_000,
    cutoff_govt: 32.5,
    cutoff_private: 44.0,
    essential_subjects: ["Biology", "Chemistry"],
    relevant_subjects: ["Physics", "Mathematics"],
    intake_year: "2026/2027",
    source_pdf_url: "https://mak.ac..ug/study-mak/cut-points",
    status: "active",
  },
  {
    id: "c-mak-2",
    university_id: "uni-mak",
    name: "Bachelor of Laws",
    code: "LLB",
    award_level: "degree",
    duration_years: 4,
    tuition_ugx: 1_100_000,
    functional_fees_ugx: 200_000,
    cutoff_govt: 38.0,
    cutoff_private: 47.0,
    essential_subjects: ["Literature", "English"],
    relevant_subjects: ["History", "Divinity"],
    intake_year: "2026/2027",
    source_pdf_url: "https://mak.ac.ug/study-mak/cut-points",
    status: "active",
  },
  {
    id: "c-mak-3",
    university_id: "uni-mak",
    name: "Bachelor of Computer Science",
    code: "BCS",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 950_000,
    functional_fees_ugx: 150_000,
    cutoff_govt: 34.0,
    cutoff_private: 42.0,
    essential_subjects: ["Mathematics", "Physics"],
    relevant_subjects: ["Economics", "ICT"],
    intake_year: "2026/2027",
    source_pdf_url: "https://mak.ac.ug/study-mak/cut-points",
    status: "active",
  },
  {
    id: "c-mak-4",
    university_id: "uni-mak",
    name: "Diploma in Education",
    code: "DE",
    award_level: "diploma",
    duration_years: 2,
    tuition_ugx: 600_000,
    functional_fees_ugx: 100_000,
    cutoff_govt: 24.0,
    cutoff_private: 28.0,
    essential_subjects: ["English"],
    relevant_subjects: ["Literature", "History"],
    intake_year: "2026/2027",
    source_pdf_url: "https://mak.ac.ug/study-mak/cut-points",
    status: "active",
  },
  // Kyambogo
  {
    id: "c-kyu-1",
    university_id: "uni-kyu",
    name: "Bachelor of Science in Civil Engineering",
    code: "BSCE",
    award_level: "degree",
    duration_years: 4,
    tuition_ugx: 1_050_000,
    functional_fees_ugx: 180_000,
    cutoff_govt: 33.0,
    cutoff_private: 41.0,
    essential_subjects: ["Mathematics", "Physics"],
    relevant_subjects: ["Chemistry", "Technical Drawing"],
    intake_year: "2026/2027",
    source_pdf_url: "https://kyu.ac.ug/undergraduate-fees-structures/",
    status: "active",
  },
  {
    id: "c-kyu-2",
    university_id: "uni-kyu",
    name: "Bachelor of Information Technology",
    code: "BIT",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 900_000,
    functional_fees_ugx: 150_000,
    cutoff_govt: 30.0,
    cutoff_private: 38.0,
    essential_subjects: ["Mathematics"],
    relevant_subjects: ["Physics", "ICT", "Economics"],
    intake_year: "2026/2027",
    source_pdf_url: "https://kyu.ac.ug/undergraduate-fees-structures/",
    status: "active",
  },
  {
    id: "c-kyu-3",
    university_id: "uni-kyu",
    name: "Higher Education Certificate in Business",
    code: "HECB",
    award_level: "hec",
    duration_years: 1,
    tuition_ugx: 550_000,
    functional_fees_ugx: 80_000,
    cutoff_govt: 20.0,
    cutoff_private: 24.0,
    essential_subjects: ["English", "Mathematics"],
    relevant_subjects: ["Economics", "Commerce"],
    intake_year: "2026/2027",
    source_pdf_url: "https://kyu.ac.ug/undergraduate-fees-structures/",
    status: "active",
  },
  // Muni
  {
    id: "c-muni-1",
    university_id: "uni-muni",
    name: "Bachelor of Science in Computer Science",
    code: "BSCS",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 850_000,
    functional_fees_ugx: 120_000,
    cutoff_govt: 28.0,
    cutoff_private: 36.0,
    essential_subjects: ["Mathematics", "Physics"],
    relevant_subjects: ["ICT", "Economics"],
    intake_year: "2026/2027",
    source_pdf_url: "https://muni.ac.ug",
    status: "active",
  },
  {
    id: "c-muni-2",
    university_id: "uni-muni",
    name: "Diploma in Nursing",
    code: "DN",
    award_level: "diploma",
    duration_years: 3,
    tuition_ugx: 700_000,
    functional_fees_ugx: 100_000,
    cutoff_govt: 22.0,
    cutoff_private: 28.0,
    essential_subjects: ["Biology", "Chemistry"],
    relevant_subjects: ["English"],
    intake_year: "2026/2027",
    source_pdf_url: "https://muni.ac.ug",
    status: "active",
  },
  // Gulu
  {
    id: "c-gu-1",
    university_id: "uni-gu",
    name: "Bachelor of Development Studies",
    code: "BDS",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 800_000,
    functional_fees_ugx: 120_000,
    cutoff_govt: 27.0,
    cutoff_private: 35.0,
    essential_subjects: ["English"],
    relevant_subjects: ["Economics", "Geography", "History"],
    intake_year: "2026/2027",
    source_pdf_url: "https://gu.ac.ug",
    status: "active",
  },
  // Busitema
  {
    id: "c-bust-1",
    university_id: "uni-bust",
    name: "Bachelor of Agricultural Mechanization",
    code: "BAM",
    award_level: "degree",
    duration_years: 4,
    tuition_ugx: 850_000,
    functional_fees_ugx: 130_000,
    cutoff_govt: 26.0,
    cutoff_private: 34.0,
    essential_subjects: ["Mathematics", "Physics"],
    relevant_subjects: ["Agriculture", "Chemistry"],
    intake_year: "2026/2027",
    source_pdf_url: "https://busitema.ac.ug",
    status: "active",
  },
  // Kabale
  {
    id: "c-kab-1",
    university_id: "uni-kab",
    name: "Bachelor of Education",
    code: "BED",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 750_000,
    functional_fees_ugx: 100_000,
    cutoff_govt: 25.0,
    cutoff_private: 32.0,
    essential_subjects: ["English"],
    relevant_subjects: ["Literature", "History"],
    intake_year: "2026/2027",
    source_pdf_url: "https://kab.ac.ug",
    status: "active",
  },
  // Lira
  {
    id: "c-liu-1",
    university_id: "uni-liu",
    name: "Bachelor of Nursing",
    code: "BN",
    award_level: "degree",
    duration_years: 4,
    tuition_ugx: 800_000,
    functional_fees_ugx: 110_000,
    cutoff_govt: 26.0,
    cutoff_private: 33.0,
    essential_subjects: ["Biology", "Chemistry"],
    relevant_subjects: ["English", "Mathematics"],
    intake_year: "2026/2027",
    source_pdf_url: "https://liu.ac.ug",
    status: "active",
  },
  // Soroti
  {
    id: "c-su-1",
    university_id: "uni-su",
    name: "Bachelor of Science in Computer Engineering",
    code: "BSCE",
    award_level: "degree",
    duration_years: 4,
    tuition_ugx: 850_000,
    functional_fees_ugx: 120_000,
    cutoff_govt: 29.0,
    cutoff_private: 37.0,
    essential_subjects: ["Mathematics", "Physics"],
    relevant_subjects: ["ICT"],
    intake_year: "2026/2027",
    source_pdf_url: "https://su.ac.ug",
    status: "active",
  },
  // Mountains of the Moon
  {
    id: "c-mmu-1",
    university_id: "uni-mmu",
    name: "Bachelor of Tourism Management",
    code: "BTM",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 750_000,
    functional_fees_ugx: 90_000,
    cutoff_govt: 24.0,
    cutoff_private: 30.0,
    essential_subjects: ["English"],
    relevant_subjects: ["Geography", "History", "Economics"],
    intake_year: "2026/2027",
    source_pdf_url: "https://mmu.ac.ug",
    status: "active",
  },
] as const;

/** Old curriculum (D1–F9) O-Level weights per spec */
export const OLEVEL_OLD_WEIGHTS: Record<string, number> = {
  D1: 0.3,
  D2: 0.3,
  C3: 0.2,
  C4: 0.2,
  C5: 0.2,
  C6: 0.2,
  P7: 0.1,
  P8: 0.1,
  "9": 0.0,
} as const;

/** A-Level principal weights per spec */
export const ALEVEL_WEIGHTS: Record<string, number> = {
  A: 6,
  B: 5,
  C: 4,
  D: 3,
  E: 2,
  O: 1,
  F: 0,
} as const;

export const SUBSIDIARY_WEIGHTS: Record<string, number> = {
  D1: 1.0,
  D2: 1.0,
  C3: 1.0,
  C4: 1.0,
  C5: 1.0,
  C6: 1.0,
} as const;

export const FEMALE_BONUS = 1.5;

export const OLEVEL_GRADES_OLD = ["D1", "D2", "C3", "C4", "C5", "C6", "P7", "P8", "9"];
export const ALEVEL_GRADES = ["A", "B", "C", "D", "E", "O", "F"];
export const SUBSIDIARY_GRADES = ["D1", "D2", "C3", "C4", "C5", "C6"];
export const SITTING_YEARS = [2022, 2023, 2024, 2025, 2026];
export const AWARD_LEVELS = [
  { value: "degree", label: "Degree" },
  { value: "diploma", label: "Diploma" },
  { value: "hec", label: "HEC" },
  { value: "certificate", label: "Certificate" },
] as const;

export const DGATEWAY_UGX_5000 = 5000;

/**
 * Compute PUJAB-style weight for a student against a course.
 * Returns { totalWeight, breakdown }.
 * Public universities use weight vs cutoff_govt; private use cutoff_private.
 */
export function computeCourseWeight({
  student,
  course,
}: {
  student: MockStudentGrade & { gender?: string };
  course: MockCourse;
}): { totalWeight: number; breakdown: string[] } {
  const breakdown: string[] = [];
  let total = 0;

  if (student.curriculum_type === "old") {
    // A-Level principals: best 3, essential x3, relevant x2, desirable x1
    const alevel = student.alevel_json ?? {};
    const subjects = Object.entries(alevel);
    // Sum top principals as base
    const principalScores = subjects
      .map(([_, grade]) => ALEVEL_WEIGHTS[grade] ?? 0)
      .sort((a, b) => b - a);
    const base = principalScores.slice(0, 3).reduce((a, b) => a + b, 0);
    total += base;
    breakdown.push(`A-Level base (best 3): +${base}`);

    // O-Level: sum of best grades
    const olevel = student.olevel_json ?? {};
    const olevelScores = Object.values(olevel)
      .map((g) => OLEVEL_OLD_WEIGHTS[g] ?? 0)
      .sort((a, b) => b - a);
    const olevelSum = olevelScores.slice(0, 8).reduce((a, b) => a + b, 0);
    total += olevelSum;
    breakdown.push(`O-Level (best 8): +${olevelSum.toFixed(1)}`);

    // Subsidiaries
    // (simplified: one subsidiary counted if present)
    breakdown.push("Subsidiary: +0 (enter Sub-Maths/GP/ICS in detailed view)");
  } else {
    // New curriculum A–E placeholder (MoES formula pending)
    const alevel = student.alevel_json ?? {};
    const scores = Object.values(alevel)
      .map((g) => {
        const m: Record<string, number> = { A: 6, B: 5, C: 4, D: 3, E: 2 };
        return m[g] ?? 0;
      })
      .sort((a, b) => b - a);
    const base = scores.slice(0, 3).reduce((a, b) => a + b, 0);
    total += base;
    breakdown.push(`New Curriculum A-Level base: +${base}`);
  }

  // Female affirmative bonus
  if (student.gender === "female") {
    total += FEMALE_BONUS;
    breakdown.push(`Female bonus: +${FEMALE_BONUS}`);
  }

  return { totalWeight: Math.round(total * 10) / 10, breakdown };
}

/** Qualification check: student qualifies if weight >= cutoff (govt for public) */
export function qualifiesFor({
  student,
  course,
  university,
}: {
  student: MockStudentGrade & { gender?: string };
  course: MockCourse;
  university: MockUniversity;
}): boolean {
  const { totalWeight } = computeCourseWeight({ student, course });
  const cutoff = university.type === "public" ? course.cutoff_govt : course.cutoff_private;
  return totalWeight >= cutoff;
}
