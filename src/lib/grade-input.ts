import {
  ALEVEL_GRADES,
  OLEVEL_GRADES_OLD,
  SUBSIDIARY_GRADES,
} from "./grade-scales";

const OLD_OLEVEL_GRADE_SET = new Set<string>(OLEVEL_GRADES_OLD);
const NEW_OLEVEL_GRADE_SET = new Set(["A", "B", "C", "D", "E"]);
const ALEVEL_GRADE_SET = new Set<string>(ALEVEL_GRADES);
const SUBSIDIARY_GRADE_SET = new Set<string>(SUBSIDIARY_GRADES);
const OLEVEL_SUBJECTS = new Set([
  "English",
  "Mathematics",
  "Biology",
  "Chemistry",
  "Physics",
  "Geography",
  "History",
  "Literature",
  "Agriculture",
  "Commerce",
  "ICT",
  "Religious Education",
]);
const ALEVEL_SUBJECTS = new Set([
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Economics",
  "Literature",
  "History",
  "Geography",
  "ICT",
  "Agriculture",
  "Fine Art",
  "Divinity",
]);
const SUBSIDIARY_SUBJECTS = new Set([
  "General Paper",
  "Sub-Maths",
  "Computer Studies",
]);

export type CurriculumType = "old" | "new";
export type GradeMap = Record<string, string>;

export interface GradeInput {
  curriculum_type: CurriculumType;
  olevel_json: GradeMap;
  alevel_json: GradeMap;
  subsidiary_json: GradeMap;
  alevel_year: number;
  gender: "male" | "female";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseGradeMap(
  value: unknown,
  allowedSubjects: Set<string>,
  allowedGrades: Set<string>,
): GradeMap | null {
  if (!isRecord(value) || Object.keys(value).length > allowedSubjects.size) {
    return null;
  }
  const parsed: GradeMap = {};
  for (const [subject, grade] of Object.entries(value)) {
    if (
      !allowedSubjects.has(subject) ||
      typeof grade !== "string" ||
      !allowedGrades.has(grade)
    ) {
      return null;
    }
    parsed[subject] = grade;
  }
  return parsed;
}

export function parseGradeInput(value: unknown): GradeInput | null {
  if (!isRecord(value)) return null;
  const curriculum = value.curriculum_type;
  if (curriculum !== "old" && curriculum !== "new") return null;

  const olevel = parseGradeMap(
    value.olevel_json,
    OLEVEL_SUBJECTS,
    curriculum === "old" ? OLD_OLEVEL_GRADE_SET : NEW_OLEVEL_GRADE_SET,
  );
  const alevel = parseGradeMap(
    value.alevel_json,
    ALEVEL_SUBJECTS,
    ALEVEL_GRADE_SET,
  );
  const subsidiary = parseGradeMap(
    value.subsidiary_json,
    SUBSIDIARY_SUBJECTS,
    SUBSIDIARY_GRADE_SET,
  );
  const year = value.alevel_year;
  const currentYear = new Date().getFullYear();

  if (
    !olevel ||
    !alevel ||
    !subsidiary ||
    typeof year !== "number" ||
    !Number.isInteger(year) ||
    year < 1950 ||
    year > currentYear + 1 ||
    (value.gender !== "male" && value.gender !== "female")
  ) {
    return null;
  }

  return {
    curriculum_type: curriculum,
    olevel_json: olevel,
    alevel_json: alevel,
    subsidiary_json: subsidiary,
    alevel_year: year,
    gender: value.gender,
  };
}
