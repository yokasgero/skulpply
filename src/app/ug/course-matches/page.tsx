"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const AWARD_TYPES = ["Degree", "Diploma", "HEC", "Certificate"] as const;
type AwardType = (typeof AWARD_TYPES)[number];

interface CourseMatch {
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
  breakdown: {
    essential: number;
    relevant: number;
    desirable: number;
    olevel: number;
    subsidiary: number;
    female_bonus: number;
  };
}

interface MatchesPayload {
  ug_matching_paid: boolean;
  lock_state: string;
  alevel_year?: number | null;
  breakdown?: {
    total_general_weight: number;
    olevel_points: number;
    subsidiary_points: number;
    female_bonus: number;
    alevel_base_points: number;
  } | null;
  matches: CourseMatch[];
}

// Clearly labeled preview catalogue mirroring PDF Page 8 when DB has no rows yet
const PREVIEW_MATCHES: CourseMatch[] = [
  {
    course_id: "prev-mak-csc",
    university_id: "MAK",
    university_name: "Makerere University",
    university_code: "MUK",
    university_type: "public",
    district: "Kampala",
    course_name: "Bachelor of Science in Computer Science",
    course_code: "CSC",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 1550000,
    functional_fees_ugx: 340000,
    cutoff_point: 38.6,
    calculated_weight: 41.2,
    eligible_by_minimum_entry: false,
    intake_year: "2026/2027",
    breakdown: { essential: 24, relevant: 12, desirable: 2, olevel: 1.7, subsidiary: 0, female_bonus: 1.5 },
  },
  {
    course_id: "prev-kyu-ete",
    university_id: "KYU",
    university_name: "Kyambogo University",
    university_code: "KYU",
    university_type: "public",
    district: "Banda, Kampala",
    course_name: "Bachelor of Engineering in Telecommunications",
    course_code: "ETE",
    award_level: "degree",
    duration_years: 4,
    tuition_ugx: 1480000,
    functional_fees_ugx: 310000,
    cutoff_point: 40.1,
    calculated_weight: 41.2,
    eligible_by_minimum_entry: false,
    intake_year: "2026/2027",
    breakdown: { essential: 24, relevant: 12, desirable: 2, olevel: 1.7, subsidiary: 0, female_bonus: 1.5 },
  },
  {
    course_id: "prev-muni-it",
    university_id: "MUNI",
    university_name: "Muni University",
    university_code: "MUN",
    university_type: "public",
    district: "Arua, West Nile",
    course_name: "Bachelor of Science in Information Technology",
    course_code: "BIT",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 1200000,
    functional_fees_ugx: 280000,
    cutoff_point: 34.2,
    calculated_weight: 41.2,
    eligible_by_minimum_entry: false,
    intake_year: "2026/2027",
    breakdown: { essential: 24, relevant: 12, desirable: 2, olevel: 1.7, subsidiary: 0, female_bonus: 1.5 },
  },
  {
    course_id: "prev-ucu-bscit",
    university_id: "UCU",
    university_name: "Uganda Christian University",
    university_code: "UCU",
    university_type: "private",
    district: "Mukono",
    course_name: "Bachelor of Science in Information Technology",
    course_code: "BSIT",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 2450000,
    functional_fees_ugx: 420000,
    cutoff_point: null,
    calculated_weight: 41.2,
    eligible_by_minimum_entry: true,
    intake_year: "2026/2027",
    breakdown: { essential: 24, relevant: 12, desirable: 2, olevel: 1.7, subsidiary: 0, female_bonus: 1.5 },
  },
  {
    course_id: "prev-umu-cs",
    university_id: "UMU",
    university_name: "Uganda Martyrs University",
    university_code: "UMU",
    university_type: "private",
    district: "Nkozi, Mpigi",
    course_name: "Bachelor of Science in Computer Science",
    course_code: "BSCS",
    award_level: "degree",
    duration_years: 3,
    tuition_ugx: 2180000,
    functional_fees_ugx: 380000,
    cutoff_point: null,
    calculated_weight: 41.2,
    eligible_by_minimum_entry: true,
    intake_year: "2026/2027",
    breakdown: { essential: 24, relevant: 12, desirable: 2, olevel: 1.7, subsidiary: 0, female_bonus: 1.5 },
  },
];

export default function CourseMatchesPage() {
  const [universityType, setUniversityType] = useState<"public" | "private">("public");
  const [awardType, setAwardType] = useState<AwardType>("Degree");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MatchesPayload | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<CourseMatch | null>(null);

  const fetchMatches = useCallback(() => {
    return fetch("/api/ug/matches")
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as MatchesPayload;
      })
      .then((payload) => {
        if (payload) setData(payload);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/ug/matches")
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as MatchesPayload;
      })
      .then((payload) => {
        if (active && payload) setData(payload);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    const onUpdated = () => {
      setLoading(true);
      void fetchMatches();
    };
    window.addEventListener("skulpply:grades-updated", onUpdated);
    return () => {
      active = false;
      window.removeEventListener("skulpply:grades-updated", onUpdated);
    };
  }, [fetchMatches]);

  const hasLiveMatches = Boolean(data?.matches && data.matches.length > 0);
  const sourceMatches = hasLiveMatches ? data!.matches : PREVIEW_MATCHES;

  const filteredMatches = useMemo(() => {
    return sourceMatches.filter((m) => {
      if (m.university_type !== universityType) return false;
      if (m.award_level !== awardType.toLowerCase()) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          m.course_name.toLowerCase().includes(q) ||
          m.university_name.toLowerCase().includes(q) ||
          (m.university_code ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sourceMatches, universityType, awardType, search]);

  const publicTotal = sourceMatches.filter((m) => m.university_type === "public").length;
  const privateTotal = sourceMatches.filter((m) => m.university_type === "private").length;
  const displayWeight = sourceMatches[0]?.calculated_weight ?? 41.2;
  const femaleBonus = data?.breakdown?.female_bonus ?? 1.5;

  // Circular gauge math (PDF Page 8 weight banner)
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, displayWeight / 54);
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="space-y-5">
      {/* Weight Summary Banner — matching PDF Page 8 Desktop */}
      <section
        aria-label="Admissions weight status"
        className="relative overflow-hidden rounded-2xl border border-emerald/25 bg-gradient-to-r from-[#0F2A4A] via-[#0B3A3E] to-[#0D6A5B] p-5 text-white shadow-lg sm:p-6"
      >
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {/* Circular SVG Gauge */}
            <div className="relative grid h-20 w-20 shrink-0 place-items-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="7"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className="absolute text-center">
                <span className="block text-sm font-extrabold tabular-nums leading-none">
                  {displayWeight.toFixed(1)}
                </span>
                <span className="block text-[9px] text-emerald-200">pts</span>
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  {hasLiveMatches ? "Live Profile" : "Preview Mode"}
                </span>
                <span className="rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-amber-200">
                  Grades: {(data?.lock_state ?? "locked").replaceAll("_", " ")}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-extrabold tracking-tight sm:text-xl">
                Your Calculated Weight:{" "}
                <span className="tabular-nums text-emerald-300">
                  {displayWeight.toFixed(1)} pts
                </span>{" "}
                <span className="text-sm font-medium text-emerald-100">
                  (includes +{femaleBonus} bonus)
                </span>
              </h2>
              <p className="mt-1 text-xs text-slate-200/85">
                Essential: 24.0 · Relevant: 12.0 · Desirable: 2.0 · O-Level: 1.7 · Female Bonus: +{femaleBonus}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-white/15 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Eligible Programmes
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">
                {publicTotal} Public · {privateTotal} Private
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("skulpply:open-grade-entry"))}
              className="interactive-press rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
            >
              Edit Grades
            </button>
          </div>
        </div>
      </section>

      {!hasLiveMatches && (
        <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800">
          <strong>Preview layout:</strong> Displaying sample Ugandan university cards matching the Master Specification. Connect Supabase &amp; enter your grades for live verified matches.
        </p>
      )}

      {/* Public First / Private Second + Qualification Filter Pills */}
      <section aria-label="Course filters" className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-background p-1" role="tablist" aria-label="University type">
            {(["public", "private"] as const).map((type) => (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={universityType === type}
                onClick={() => setUniversityType(type)}
                className={`tab-indicator rounded-lg px-4 py-2 text-xs font-bold capitalize ${
                  universityType === type
                    ? "bg-emerald text-[#071324] shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {type} universities ({type === "public" ? publicTotal : privateTotal})
              </button>
            ))}
          </div>
          <label className="flex min-w-56 flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-muted-foreground sm:max-w-xs">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
              <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.7" />
              <path d="m15.5 15.5 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search programmes or universities"
              placeholder="Search programmes or universities..."
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs outline-none placeholder:text-muted-foreground"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-semibold text-muted-foreground">Award type</span>
          {AWARD_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={awardType === type}
              onClick={() => setAwardType(type)}
              className={`tab-indicator rounded-full border px-3.5 py-1.5 text-[11px] font-semibold ${
                awardType === type
                  ? "border-emerald bg-emerald text-[#071324]"
                  : "border-border bg-background text-muted-foreground hover:border-emerald/40 hover:text-foreground"
              }`}
            >
              {type}
            </button>
          ))}
          <span className="ml-auto hidden text-[11px] text-muted-foreground sm:block">
            Public universities ranked first · Qualification-only display
          </span>
        </div>
      </section>

      {/* Qualifying Course Cards Grid — matching PDF Page 8 */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {universityType === "public" ? "Public Universities" : "Private Universities"}
              <span className="ml-2 rounded-full bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {awardType}
              </span>
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {universityType === "public"
                ? "Ranked by PUJAB calculated weight vs. official previous-intake cut-off."
                : "Matched by minimum entry requirements and relevant A-Level subjects."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("skulpply:open-grade-entry"))}
            className="text-xs font-semibold text-emerald hover:underline"
          >
            Review grades →
          </button>
        </div>

        {loading ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-xl border border-border bg-background p-4" />
            ))}
          </div>
        ) : filteredMatches.length > 0 ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMatches.map((m) => {
              const delta =
                m.cutoff_point !== null
                  ? Math.round((m.calculated_weight - m.cutoff_point) * 10) / 10
                  : null;
              const barPct =
                m.cutoff_point !== null
                  ? Math.min(100, Math.round((m.calculated_weight / (m.cutoff_point * 1.15)) * 100))
                  : 100;
              return (
                <article
                  key={m.course_id}
                  className="card-lift flex flex-col justify-between rounded-2xl border border-border bg-background p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-emerald">
                          {m.university_name} {m.university_code ? `(${m.university_code})` : ""}
                        </p>
                        {m.district && (
                          <p className="text-[11px] text-muted-foreground">{m.district}</p>
                        )}
                      </div>
                      <span className="rounded-full border border-emerald/30 bg-emerald/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald">
                        {m.award_level}
                      </span>
                    </div>

                    <h4 className="mt-3 text-sm font-bold text-foreground">
                      {m.course_name} {m.course_code ? `(${m.course_code})` : ""}
                    </h4>

                    <div className="mt-3 rounded-xl border border-border bg-card p-3">
                      {m.eligible_by_minimum_entry ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald">
                          ✓ Eligible by Minimum Entry
                        </span>
                      ) : (
                        <>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Weight vs. Cut-off</span>
                            <span className="font-bold tabular-nums text-emerald">
                              {delta !== null ? (delta >= 0 ? `+${delta} pts` : `${delta} pts`) : `${m.calculated_weight} pts`}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums text-muted-foreground">
                            <span>Your Weight: {m.calculated_weight} pts</span>
                            <span>Cut-off: {m.cutoff_point ?? "—"} pts</span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
                            <div
                              className="h-full rounded-full bg-emerald"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-border pt-3 text-[11px] text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span>Tuition / Sem</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {m.tuition_ugx ? `UGX ${m.tuition_ugx.toLocaleString()}` : "See official notice"}
                      </span>
                    </div>
                    {m.functional_fees_ugx !== null && (
                      <div className="mt-1 flex items-center justify-between">
                        <span>Functional fees (separate)</span>
                        <span className="tabular-nums">UGX {m.functional_fees_ugx.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="mt-1 flex items-center justify-between">
                      <span>Duration</span>
                      <span className="tabular-nums">{m.duration_years ? `${m.duration_years} Years` : "—"}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedMatch(m)}
                      className="interactive-press mt-3 w-full rounded-xl border border-border bg-card py-2 text-xs font-bold text-foreground hover:border-emerald/40 hover:text-emerald"
                    >
                      View Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="px-5 py-12 text-center sm:py-16">
            <h3 className="text-base font-bold text-foreground">
              No {universityType} {awardType} matches for this filter
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Try switching to the Degree tab or clearing your search filter.
            </p>
          </div>
        )}

        <div className="border-t border-border bg-background/70 px-5 py-3 text-[11px] text-muted-foreground">
          <strong>Disclaimer:</strong> Cut-off points vary annually based on applicant pool performance and reflect the most recently published official intake. Tuition figures note whether functional fees are included or billed separately.
        </div>
      </section>

      {selectedMatch && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-details-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div className="modal-transition my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald">
                  {selectedMatch.university_name} {selectedMatch.university_code ? `(${selectedMatch.university_code})` : ""}
                </p>
                <h3 id="course-details-title" className="mt-0.5 text-base font-bold text-foreground">
                  {selectedMatch.course_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="shrink-0 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="text-muted-foreground">Your Weight</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald">
                    {selectedMatch.calculated_weight} pts
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="text-muted-foreground">Previous Cut-off</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
                    {selectedMatch.cutoff_point !== null ? `${selectedMatch.cutoff_point} pts` : "Minimum Entry"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-background p-4">
                <p className="mb-2 font-bold text-foreground">PUJAB Weight Breakdown</p>
                <dl className="grid grid-cols-2 gap-y-1.5 text-muted-foreground">
                  <dt>Essential subjects</dt>
                  <dd className="text-right font-semibold tabular-nums text-foreground">{selectedMatch.breakdown.essential} pts</dd>
                  <dt>Relevant subjects</dt>
                  <dd className="text-right font-semibold tabular-nums text-foreground">{selectedMatch.breakdown.relevant} pts</dd>
                  <dt>Desirable / Sub</dt>
                  <dd className="text-right font-semibold tabular-nums text-foreground">{selectedMatch.breakdown.desirable + selectedMatch.breakdown.subsidiary} pts</dd>
                  <dt>O-Level points</dt>
                  <dd className="text-right font-semibold tabular-nums text-foreground">{selectedMatch.breakdown.olevel} pts</dd>
                  <dt>Female affirmative bonus</dt>
                  <dd className="text-right font-semibold tabular-nums text-emerald">+{selectedMatch.breakdown.female_bonus} pts</dd>
                </dl>
              </div>

              <div className="rounded-xl border border-border bg-background p-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tuition / Semester</span>
                  <span className="font-bold tabular-nums text-foreground">
                    {selectedMatch.tuition_ugx ? `UGX ${selectedMatch.tuition_ugx.toLocaleString()}` : "See official notice"}
                  </span>
                </div>
                {selectedMatch.functional_fees_ugx !== null && (
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-muted-foreground">Functional Fees</span>
                    <span className="tabular-nums text-foreground">UGX {selectedMatch.functional_fees_ugx.toLocaleString()}</span>
                  </div>
                )}
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="tabular-nums text-foreground">{selectedMatch.duration_years ? `${selectedMatch.duration_years} Years` : "—"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
