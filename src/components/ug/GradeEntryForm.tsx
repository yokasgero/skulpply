"use client";

import {
  useState,
  useCallback,
  useEffect,
} from "react";

import {
  OLEVEL_GRADES_OLD,
  ALEVEL_GRADES,
  SUBSIDIARY_GRADES,
  SITTING_YEARS,
} from "@/lib/grade-scales";

/** -------- Types -------- */

type CurriculumType = "old" | "new";

interface GradeFormData {
  curriculum_type: CurriculumType;
  gender: "male" | "female" | "";
  sitting_year: number | "";
  olevel: Record<string, string>;
  alevel: Record<string, string>;
  subsidiary: Record<string, string>;
}

interface FormErrors {
  curriculum_type?: string;
  gender?: string;
  sitting_year?: string;
  olevel?: Record<string, string>;
  alevel?: Record<string, string>;
}

/** -------- Component -------- */

export default function GradeEntryForm({
  onCompleted,
  isModal = false,
}: {
  onCompleted?: () => void;
  isModal?: boolean;
} = {}) {
  const [lockState, setLockState] = useState<
    "draft" | "submitted" | "locked" | "unlock_requested" | "admin_unlocked"
  >("draft");
  const [form, setForm] = useState<GradeFormData>({
    curriculum_type: "old",
    gender: "",
    sitting_year: "",
    olevel: {},
    alevel: {},
    subsidiary: {},
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [teaser, setTeaser] = useState<{
    teaser_count: number;
    public_count: number;
    private_count: number;
    ug_matching_paid: boolean;
    weight_preview: {
      total_general_weight: number;
      olevel_points: number;
      subsidiary_points: number;
      female_bonus: number;
      principal_passes_count: number;
    };
  } | null>(null);
  const [rail, setRail] = useState<"iotec" | "relworx">("iotec");
  const [phone, setPhone] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/ug/grades")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error ?? "Could not load saved grades.");
        }
        return result;
      })
      .then((result) => {
        if (!active) return;
        if (result.grade) {
          setForm({
            curriculum_type: result.grade.curriculum_type,
            gender: result.gender ?? "",
            sitting_year: result.grade.alevel_year ?? "",
            olevel: result.grade.olevel_json ?? {},
            alevel: result.grade.alevel_json ?? {},
            subsidiary: result.grade.subsidiary_json ?? {},
          });
          setLockState(result.grade.lock_state);
        } else {
          setForm((current) => ({
            ...current,
            curriculum_type: result.education_type === "new" ? "new" : "old",
            gender: result.gender ?? "",
          }));
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setErrorMessage(
            loadError instanceof Error
              ? loadError.message
              : "Could not load saved grades.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  /** -------- Helpers -------- */

  const OLEVEL_SUBJECTS = [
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
  ];
  const ALEVEL_SUBJECTS = [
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
  ];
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

    setErrors(next);
    return valid;
  }, [form]);

  const handleTeaserPreview = async () => {
    setErrorMessage("");
    setPreviewLoading(true);
    try {
      const res = await fetch("/api/ug/calculate-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          curriculum_type: form.curriculum_type,
          gender: form.gender,
          alevel_year: Number(form.sitting_year || 2026),
          olevel_json: form.olevel,
          alevel_json: form.alevel,
          subsidiary_json: form.subsidiary,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not calculate preview.");
      setTeaser(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not calculate preview.",
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleCheckout = async () => {
    setErrorMessage("");
    setSuccessMessage("");
    setCheckoutBusy(true);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "ug_matching",
          rail,
          phone,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not start Mobile Money checkout.");
      if (result.checkout_url) {
        window.location.href = result.checkout_url;
      } else {
        setSuccessMessage(
          `Payment request created (${result.reference}). Complete the Mobile Money prompt on ${phone} to unlock and lock your grades.`,
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not start Mobile Money checkout.",
      );
    } finally {
      setCheckoutBusy(false);
    }
  };

  const handleSave = useCallback(async () => {
    if (!validate()) return;
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch("/api/ug/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          curriculum_type: form.curriculum_type,
          gender: form.gender,
          alevel_year: Number(form.sitting_year),
          olevel_json: form.olevel,
          alevel_json: form.alevel,
          subsidiary_json: form.subsidiary,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save grades.");
      setLockState(result.grade.lock_state);
      setSuccessMessage("Your draft grades have been saved to your account.");
      onCompleted?.();
    } catch (saveError) {
      setErrorMessage(
        saveError instanceof Error ? saveError.message : "Could not save grades.",
      );
    } finally {
      setSaving(false);
    }
  }, [form, validate, onCompleted]);

  const fieldValue = useCallback(
    (record: Record<string, string>, subject: string) =>
      record[subject] ?? "",
    [],
  );

  const isLocked =
    lockState === "locked" ||
    lockState === "submitted" ||
    lockState === "unlock_requested";
  const olevelGrades =
    form.curriculum_type === "old"
      ? OLEVEL_GRADES_OLD
      : ["A", "B", "C", "D", "E"];

  /** -------- Render -------- */

  return (
    <div className={isModal ? "space-y-6" : "space-y-8"}>
      {/* Header */}
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">
          Uganda Student · 2026/2027
        </p>
        <h2 className="mt-1 text-3xl font-bold tracking-tight text-deep-navy sm:text-4xl">
          Grade Entry
        </h2>
        <p className="mt-2 max-w-3xl leading-7 text-muted-foreground">
          Save your O-Level and A-Level results securely to your account.
          Matching will be enabled once official course data and the required
          admission rules are verified.
        </p>
      </div>

      <section className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm shadow-slate-950/[0.025] sm:grid-cols-3 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald/10 text-emerald">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
              <path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v14H3.5V6A1.5 1.5 0 0 1 5 4.5Z" stroke="currentColor" strokeWidth="1.5" />
              <path d="M7.5 8h9M7.5 12h9M7.5 16h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          <span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Grade profile</span>
            <span className="mt-0.5 block text-sm font-bold capitalize text-deep-navy">
              {lockState.replaceAll("_", " ")}
            </span>
          </span>
        </div>
        <div className="flex items-center gap-3 border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber/10 text-amber-700">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
              <path d="M12 3.5v17m-7-3.5 7 3.5 7-3.5M5 7l7-3.5L19 7l-7 3.5L5 7Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </span>
          <span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Matching weight</span>
            <span className="mt-0.5 block text-sm font-bold text-deep-navy">Calculated per course</span>
          </span>
        </div>
        <div className="flex items-center gap-3 border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald/10 text-emerald">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
              <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </span>
          <span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Female affirmative bonus</span>
            <span className="mt-0.5 block text-sm font-bold text-deep-navy">+1.5 where applicable</span>
          </span>
        </div>
      </section>

      {loading && (
        <div role="status" aria-label="Loading saved grades" className="animate-pulse rounded-2xl border border-border bg-card p-5">
          <div className="h-4 w-36 rounded bg-muted/30" />
          <div className="mt-4 h-10 rounded-xl bg-muted/20" />
          <div className="mt-3 h-3 w-2/3 rounded bg-muted/20" />
        </div>
      )}
      {errorMessage && (
        <p role="alert" className="status-enter rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p role="status" className="status-enter rounded-xl border border-emerald/20 bg-emerald/5 p-4 text-sm text-emerald-800">
          {successMessage}
        </p>
      )}

      {/* Lock status badge */}
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            lockState === "draft"
              ? "bg-amber/10 text-amber-800 border border-amber/20"
              : lockState === "submitted"
              ? "bg-blue/10 text-blue-800 border border-blue/20"
                : lockState === "locked" || lockState === "admin_unlocked"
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
            ? "Grades — Locked"
            : lockState === "unlock_requested"
            ? "Unlock — Pending Admin"
            : lockState === "admin_unlocked"
            ? "Grades — One edit approved"
            : "Grades — Draft"}
        </span>
        {isLocked && (
          <span className="text-xs text-muted-foreground">
            These grades cannot be changed in this state. Use Request Edit to
            ask an administrator for a review.
          </span>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSave();
        }}
        className="space-y-6"
      >
        <fieldset
          disabled={isLocked || loading || saving}
          className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.025] sm:p-7"
        >
          <legend className="px-2 text-sm font-bold text-deep-navy">
            1. Curriculum & Personal Details
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Curriculum
              </label>
              <select
                value={form.curriculum_type}
                onChange={(event) => {
                  const curriculumType = event.target.value;
                  if (curriculumType === "old" || curriculumType === "new") {
                    setForm((f) => ({
                      ...f,
                      curriculum_type: curriculumType,
                      olevel: {},
                    }));
                  }
                }}
                disabled={isLocked}
                className="block h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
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
                Sitting Year
              </label>
              <select
                value={String(form.sitting_year ?? "")}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sitting_year: Number(e.target.value) || "" }))
                }
                disabled={isLocked}
                className="block h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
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

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1">
                Gender
              </label>
              <div className="flex flex-wrap gap-2">
                {["male", "female"].map((g) => (
                  <label key={g} className={`interactive-press flex min-h-11 flex-1 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 text-sm transition-colors ${form.gender === g ? "border-emerald/50 bg-emerald/5 text-foreground" : "border-border bg-background text-muted-foreground"}`}>
                    <input
                      type="radio"
                      name="gender"
                      value={g}
                      checked={form.gender === g}
                      onChange={(event) => {
                        const gender = event.target.value;
                        if (gender === "male" || gender === "female") {
                          setForm((f) => ({ ...f, gender }));
                        }
                      }}
                      disabled={isLocked}
                      className="rounded text-emerald focus:ring-emerald"
                    />
                    {g === "female" ? "Female (+1.5 bonus)" : "Male"}
                  </label>
                ))}
              </div>
              {errors.gender && <p className="text-xs text-red-600 mt-1">{errors.gender}</p>}
            </div>
          </div>
        </fieldset>

        <fieldset
          disabled={isLocked || loading || saving}
          className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.025] sm:p-7"
        >
          <legend className="px-2 text-sm font-bold text-deep-navy">
            2. O-Level Results
          </legend>
          <p className="text-xs text-muted-foreground mb-3">
            {form.curriculum_type === "old"
              ? "Old curriculum grade scale: D1–F9."
              : "New curriculum grade scale: A–E. Official conversion weights are not yet published."}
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
                  className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs shadow-sm focus:border-emerald focus:ring-emerald"
                >
                  <option value="">—</option>
                  {olevelGrades.map((g) => (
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
          disabled={isLocked || loading || saving}
          className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.025] sm:p-7"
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
                  className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs shadow-sm focus:border-emerald focus:ring-emerald"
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
          disabled={isLocked || loading || saving}
          className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.025] sm:p-7"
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
                  className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs shadow-sm focus:border-emerald focus:ring-emerald"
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

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
          <span className="text-sm text-muted-foreground">
            {isLocked ? "Editing is not available in this grade status." : "Save your grades as a private draft or preview your match count."}
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading || previewLoading}
              onClick={() => void handleTeaserPreview()}
              className="interactive-press rounded-xl border border-emerald/40 bg-emerald/10 px-5 py-3 text-sm font-bold text-emerald hover:bg-emerald/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {previewLoading ? "Calculating…" : "Preview Teaser Count"}
            </button>
            <button
              type="submit"
              disabled={isLocked || loading || saving}
              className="interactive-press rounded-xl bg-deep-navy px-6 py-3 font-semibold text-light-canvas shadow-lg shadow-deep-navy/20 hover:bg-deep-navy/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Grades"}
            </button>
          </div>
        </div>
      </form>

      {teaser && (
        <section className="status-enter rounded-2xl border border-emerald/30 bg-card p-5 shadow-md sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald">
                Teaser Match Preview
              </p>
              <h3 className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                {teaser.teaser_count} qualifying programmes found
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {teaser.public_count} public university programmes · {teaser.private_count} private university programmes
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background px-4 py-2.5 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Est. General Weight
              </p>
              <p className="text-xl font-bold tabular-nums text-emerald">
                {teaser.weight_preview.total_general_weight.toFixed(1)} pts
              </p>
            </div>
          </div>

          {!teaser.ug_matching_paid && lockState !== "locked" && (
            <div className="mt-5 rounded-xl border border-border bg-background p-4">
              <p className="text-xs font-semibold text-foreground">
                Unlock Full Course Matches (UGX 5,000 one-time · Mobile Money)
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Grades auto-lock upon payment confirmation to prevent account sharing. Standard processing fees apply at checkout.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr_auto]">
                <select
                  aria-label="Mobile money network"
                  value={rail}
                  onChange={(e) => setRail(e.target.value as "iotec" | "relworx")}
                  className="rounded-xl border border-border bg-card px-3 py-2.5 text-xs font-semibold"
                >
                  <option value="iotec">MTN Mobile Money</option>
                  <option value="relworx">Airtel Money</option>
                </select>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 256770000000"
                  className="rounded-xl border border-border bg-card px-3 py-2.5 text-xs"
                />
                <button
                  type="button"
                  disabled={checkoutBusy}
                  onClick={() => void handleCheckout()}
                  className="interactive-press rounded-xl bg-emerald px-5 py-2.5 text-xs font-bold text-[#0f2a4a] shadow-lg shadow-emerald/20 hover:bg-emerald/90 disabled:opacity-50"
                >
                  {checkoutBusy ? "Starting…" : "Pay UGX 5,000 via Mobile Money"}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      <p className="text-xs text-muted-foreground">
        Saving stores your grades securely to your Skulpply account. It does not submit an admission
        application or take payment.
      </p>
    </div>
  );
}
