"use client";

import {
  useState,
  useCallback,
  useMemo,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";

import {
  MOCK_UNIVERSITIES,
  MOCK_COURSES,
  MOCK_UNIVERSITY_BY_ID,
  OLEVEL_GRADES_OLD,
  ALEVEL_GRADES,
  SUBSIDIARY_GRADES,
  SITTING_YEARS,
  AWARD_LEVELS,
  FEMALE_BONUS,
  computeCourseWeight,
  qualifiesFor,
} from "@/lib/mock-data";

/** -------- Types -------- */

type CurriculumType = "old" | "new";

interface GradeFormData {
  curriculum_type: CurriculumType;
  gender: "male" | "female" | "";
  sitting_year: number | "";
  olevel: Record<string, string>;
  alevel: Record<string, string>;
  subsidiary: Record<string, string>;
  alevel_year: number | "";
}

interface FormErrors {
  curriculum_type?: string;
  gender?: string;
  sitting_year?: string;
  olevel?: Record<string, string>;
  alevel?: Record<string, string>;
}

/** -------- Component -------- */

export default function GradeEntryForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [lockState, setLockState] = useState<
    "draft" | "submitted" | "locked" | "unlock_requested" | "admin_unlocked"
  >("draft");
  const [computedWeights, setComputedWeights] = useState<
    Record<string, { totalWeight: number; breakdown: string[] }> | null
  >(null);
  const [teaserCount, setTeaserCount] = useState<number>(0);
  const [paid, setPaid] = useState<boolean>(false);

  const [form, setForm] = useState<GradeFormData>({
    curriculum_type: "old",
    gender: "",
    sitting_year: "",
    olevel: {},
    alevel: {},
    subsidiary: {},
    alevel_year: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});

  /** -------- Helpers -------- */

  const OLEVEL_SUBJECTS = ["English", "Mathematics", "Biology", "Chemistry", "Physics"];
  const ALEVEL_SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "Economics", "Literature", "History", "Geography", "ICT"];
  const SUBSIDIARY_SUBJECTS = ["General Paper", "Sub-Maths", "Computer Studies"];

  const validate = useCallback((): boolean => {
    const next: FormErrors = {};
    let valid = true;

    if (!form.curriculum_type) {
      next.curriculum_type = "Select a curriculum.";
      valid = false;
    }
    if (!form.gender) {
      next.gender = "Select your gender (affects +1.5 female bonus).";
      valid = false;
    }
    if (!form.sitting_year) {
      next.sitting_year = "Select your sitting year.";
      valid = false;
    }

    // Require at least 3 O-Level and 2 A-Level entries for a meaningful teaser
    const oCount = Object.values(form.olevel).filter(Boolean).length;
    const aCount = Object.values(form.alevel).filter(Boolean).length;
    if (oCount < 3) {
      next.olevel = { _: "Enter at least 3 O-Level subjects." };
      valid = false;
    }
    if (aCount < 2) {
      next.alevel = { _: "Enter at least 2 A-Level principal subjects." };
      valid = false;
    }

    setErrors(next);
    return valid;
  }, [form]);

  const computeAllWeights = useCallback(() => {
    if (!form.sitting_year) return;
    const student: any = {
      curriculum_type: form.curriculum_type,
      gender: form.gender,
      olevel_json: form.olevel,
      alevel_json: form.alevel,
      alevel_year: Number(form.alevel_year) || undefined,
    };

    const weights: Record<string, { totalWeight: number; breakdown: string[] }> = {};
    let count = 0;

    for (const course of MOCK_COURSES) {
      const uni = MOCK_UNIVERSITY_BY_ID[course.university_id];
      const { totalWeight, breakdown } = computeCourseWeight({
        student,
        course,
      });
      const q = qualifiesFor({ student, course, university: uni });
      if (q) {
        count += 1;
        weights[course.id] = {
          totalWeight,
          breakdown: [
            ...breakdown,
            `Cut-off (govt): ${course.cutoff_govt}`,
            `Qualifies: YES (${totalWeight} ≥ ${course.cutoff_govt})`,
          ],
        };
      } else {
        weights[course.id] = {
          totalWeight,
          breakdown: [
            ...breakdown,
            `Cut-off (govt): ${course.cutoff_govt}`,
            `Qualifies: NO (${totalWeight} < ${course.cutoff_govt})`,
          ],
        };
      }
    }

    setComputedWeights(weights);
    setTeaserCount(count);
    startTransition(() => {
      setLockState("submitted");
    });
  }, [form]);

  const handlePay = useCallback(() => {
    if (!validate()) return;
    computeAllWeights();
    // Simulate DGateway UGX 5,000 payment webhook → locks grades
    startTransition(() => {
      setPaid(true);
      setLockState("locked");
    });
    router.push("/ug/course-matches");
  }, [validate, computeAllWeights, router]);

  const handlePreview = useCallback(() => {
    if (!validate()) return;
    computeAllWeights();
  }, [validate, computeAllWeights]);

  const handleReset = useCallback(() => {
    setForm({
      curriculum_type: "old",
      gender: "",
      sitting_year: "",
      olevel: {},
      alevel: {},
      subsidiary: {},
      alevel_year: "",
    });
    setErrors({});
    setComputedWeights(null);
    setTeaserCount(0);
    setPaid(false);
    setLockState("draft");
  }, []);

  const fieldValue = useCallback(
    (record: Record<string, string>, subject: string) =>
      record[subject] ?? "",
    [],
  );

  const isLocked = lockState === "locked" || lockState === "admin_unlocked";

  /** -------- Render -------- */

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">Grade Entry</h2>
        <p className="text-muted-foreground mt-1">
          Enter your O-Level and A-Level results. Skulpply calculates your PUJAB
          weight and shows only the programmes you qualify for.
        </p>
      </div>

      {/* Lock status badge */}
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            lockState === "draft"
              ? "bg-amber/10 text-amber-800 border border-amber/20"
              : lockState === "submitted"
              ? "bg-blue/10 text-blue-800 border border-blue/20"
              : lockState === "locked"
              ? "bg-emerald/10 text-emerald-800 border border-emerald/20"
              : "bg-purple/10 text-purple-800 border border-purple/20"
          }`}
        >
          <span className="w-2 h-2 rounded-full" />
          {lockState === "draft"
            ? "Grades — Draft"
            : lockState === "submitted"
            ? "Grades — Submitted (preview)"
            : lockState === "locked"
            ? "Grades — Locked (paid)"
            : lockState === "unlock_requested"
            ? "Unlock — Pending Admin"
            : "Grades — Admin Unlocked (edit window)"}
        </span>
        {isLocked && (
          <span className="text-xs text-muted-foreground">
            Grades are locked after DGateway payment. Use Request Edit to ask for
            an admin unlock.
          </span>
        )}
      </div>

      {/* Teaser preview (shown before payment) */}
      {!paid && computedWeights && (
        <div
          className="rounded-xl border border-emerald/20 bg-emerald/5 p-4 mb-6"
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-deep-navy">Teaser Preview</h3>
            <span className="text-xs font-bold text-emerald tabular-nums">
              {teaserCount} programmes you may qualify for
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Full course matches (weight vs. cut-off, tuition, duration) are
            unlocked after the UGX 5,000 DGateway payment.
          </p>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handlePay();
        }}
        className="space-y-6"
      >
        <fieldset
          disabled={isLocked}
          className="rounded-xl border border-border bg-card p-6"
        >
          <legend className="px-2 text-sm font-bold text-deep-navy">
            1. Curriculum & Personal Details
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1">
                Curriculum
              </label>
              <select
                value={form.curriculum_type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, curriculum_type: e.target.value as CurriculumType }))
                }
                disabled={isLocked}
                className="block w-full rounded-md border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
              >
                <option value="old">Old Curriculum (D1–F9)</option>
                <option value="new">New Curriculum (A–E)</option>
              </select>
              {errors.curriculum_type && (
                <p className="text-xs text-red-600 mt-1">{errors.curriculum_type}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Gender
              </label>
              <div className="flex gap-3">
                {["male", "female"].map((g) => (
                  <label key={g} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      value={g}
                      checked={form.gender === g}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, gender: e.target.value as "male" | "female" }))
                      }
                      disabled={isLocked}
                      className="rounded text-emerald focus:ring-emerald"
                    />
                    {g === "female" ? "Female (+1.5 bonus)" : "Male"}
                  </label>
                ))}
              </div>
              {errors.gender && <p className="text-xs text-red-600 mt-1">{errors.gender}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Sitting Year
              </label>
              <select
                value={String(form.sitting_year ?? "")}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sitting_year: Number(e.target.value) || "" }))
                }
                disabled={isLocked}
                className="block w-full rounded-md border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
              >
                <option value="">Select year</option>
                {SITTING_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {errors.sitting_year && (
                <p className="text-xs text-red-600 mt-1">{errors.sitting_year}</p>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset
          disabled={isLocked}
          className="rounded-xl border border-border bg-card p-6"
        >
          <legend className="px-2 text-sm font-bold text-deep-navy">
            2. O-Level Results
          </legend>
          <p className="text-xs text-muted-foreground mb-3">
            Select your best O-Level grades (Old: D1–F9). Best 8 count toward
            your weight.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {OLEVEL_SUBJECTS.map((subject) => (
              <div key={subject} className="flex flex-col gap-1">
                <label className="text-xs font-medium text-foreground">
                  {subject}
                </label>
                <select
                  value={fieldValue(form.olevel, subject)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((f) => {
                      const next = { ...f.olevel };
                      if (val) next[subject] = val;
                      else delete next[subject];
                      return { ...f, olevel: next };
                    });
                  }}
                  disabled={isLocked}
                  className="rounded-md border-border bg-background px-2 py-1.5 text-xs shadow-sm focus:border-emerald focus:ring-emerald"
                >
                  <option value="">—</option>
                  {OLEVEL_GRADES_OLD.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {errors.olevel && (
            <p className="text-xs text-red-600 mt-2">{errors.olevel._}</p>
          )}
        </fieldset>

        <fieldset
          disabled={isLocked}
          className="rounded-xl border border-border bg-card p-6"
        >
          <legend className="px-2 text-sm font-bold text-deep-navy">
            3. A-Level Principal Results
          </legend>
          <p className="text-xs text-muted-foreground mb-3">
            Select your principal-pass grades (A=6 … F=0). Best 3 count toward
            your weight.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALEVEL_SUBJECTS.map((subject) => (
              <div key={subject} className="flex flex-col gap-1">
                <label className="text-xs font-medium text-foreground">
                  {subject}
                </label>
                <select
                  value={fieldValue(form.alevel, subject)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((f) => {
                      const next = { ...f.alevel };
                      if (val) next[subject] = val;
                      else delete next[subject];
                      return { ...f, alevel: next };
                    });
                  }}
                  disabled={isLocked}
                  className="rounded-md border-border bg-background px-2 py-1.5 text-xs shadow-sm focus:border-emerald focus:ring-emerald"
                >
                  <option value="">—</option>
                  {ALEVEL_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {errors.alevel && (
            <p className="text-xs text-red-600 mt-2">{errors.alevel._}</p>
          )}
        </fieldset>

        <fieldset
          disabled={isLocked}
          className="rounded-xl border border-border bg-card p-6"
        >
          <legend className="px-2 text-sm font-bold text-deep-navy">
            4. Subsidiary Subjects (Optional)
          </legend>
          <p className="text-xs text-muted-foreground mb-3">
            General Paper, Sub-Maths, Computer Studies (+1.0 pt each, D1–C6).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SUBSIDIARY_SUBJECTS.map((subject) => (
              <div key={subject} className="flex flex-col gap-1">
                <label className="text-xs font-medium text-foreground">
                  {subject}
                </label>
                <select
                  value={fieldValue(form.subsidiary, subject)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((f) => {
                      const next = { ...f.subsidiary };
                      if (val) next[subject] = val;
                      else delete next[subject];
                      return { ...f, subsidiary: next };
                    });
                  }}
                  disabled={isLocked}
                  className="rounded-md border-border bg-background px-2 py-1.5 text-xs shadow-sm focus:border-emerald focus:ring-emerald"
                >
                  <option value="">—</option>
                  {SUBSIDIARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center justify-between pt-4">
          <button
            type="button"
            onClick={handleReset}
            disabled={isLocked}
            className="px-4 py-2 rounded-md border border-border bg-background hover:bg-muted/50 text-sm font-medium transition-colors disabled:opacity-50"
          >
            Reset
          </button>

          <div className="flex items-center gap-4">
            {!paid ? (
              <button
                type="button"
                onClick={handlePreview}
                disabled={isLocked || Object.values(form.alevel).filter(Boolean).length < 2}
                className="px-4 py-2 rounded-md border border-border bg-background hover:bg-muted/50 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Preview Matches (Free Teaser)
              </button>
            ) : null}

            <button
              type="submit"
              disabled={isLocked}
              className="px-6 py-2.5 rounded-xl bg-deep-navy text-light-canvas font-semibold shadow-lg shadow-deep-navy/20 hover:bg-deep-navy/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLocked ? "Grades Locked" : paid ? "Paid — Unlocked" : "Pay UGX 5,000 & Unlock Matches (DGateway)"}
            </button>
          </div>
        </div>
      </form>

      {paid && (
        <div className="rounded-xl border border-emerald/20 bg-emerald/5 p-4 mt-6">
          <h3 className="font-semibold text-deep-navy">Payment Complete</h3>
          <p className="text-sm text-emerald-800 mt-1">
            DGateway UGX 5,000 received. Your grades are now locked and your full
            course matches are unlocked. Go to Course Matches to view them.
          </p>
        </div>
      )}
    </div>
  );
}
