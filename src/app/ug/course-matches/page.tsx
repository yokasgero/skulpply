"use client";

import Link from "next/link";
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
  official_url?: string | null;
  study_mode?: string | null;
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

export default function CourseMatchesPage() {
  const [universityType, setUniversityType] = useState<"public" | "private">("public");
  const [awardType, setAwardType] = useState<AwardType>("Degree");
  const [sortBy, setSortBy] = useState<"cutoff" | "tuition">("cutoff");
  const [entryMode, setEntryMode] = useState<"all" | "direct" | "weighted">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MatchesPayload | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<CourseMatch | null>(null);
  const [showMobileBreakdown, setShowMobileBreakdown] = useState(false);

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
    const onWorkspaceSearch = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail ?? "";
      setSearch(detail);
    };
    window.addEventListener("skulpply:grades-updated", onUpdated);
    window.addEventListener("skulpply:workspace-search", onWorkspaceSearch);
    return () => {
      active = false;
      window.removeEventListener("skulpply:grades-updated", onUpdated);
      window.removeEventListener("skulpply:workspace-search", onWorkspaceSearch);
    };
  }, [fetchMatches]);

  const sourceMatches = useMemo(() => data?.matches ?? [], [data?.matches]);

  const filteredMatches = useMemo(() => {
    const list = sourceMatches.filter((m) => {
      if (m.university_type !== universityType) return false;
      if (m.award_level !== awardType.toLowerCase()) return false;
      if (universityType === "private" && entryMode !== "all") {
        if (entryMode === "direct" && !m.eligible_by_minimum_entry) return false;
        if (entryMode === "weighted" && m.eligible_by_minimum_entry) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          m.course_name.toLowerCase().includes(q) ||
          m.university_name.toLowerCase().includes(q) ||
          (m.university_code ?? "").toLowerCase().includes(q) ||
          (m.course_code ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "tuition") {
        return (a.tuition_ugx ?? Number.MAX_SAFE_INTEGER) - (b.tuition_ugx ?? Number.MAX_SAFE_INTEGER);
      }
      return (b.cutoff_point ?? 0) - (a.cutoff_point ?? 0);
    });
  }, [sourceMatches, universityType, awardType, entryMode, search, sortBy]);

  const publicTotal = sourceMatches.filter((m) => m.university_type === "public").length;
  const privateTotal = sourceMatches.filter((m) => m.university_type === "private").length;

  const firstMatch = sourceMatches[0];
  const displayWeight =
    data?.breakdown?.total_general_weight ??
    firstMatch?.calculated_weight ??
    0;
  const femaleBonus = data?.breakdown?.female_bonus ?? firstMatch?.breakdown?.female_bonus ?? 0;
  const essentialPts = firstMatch?.breakdown?.essential ?? data?.breakdown?.alevel_base_points ?? 0;
  const relevantPts = firstMatch?.breakdown?.relevant ?? 0;
  const desirablePts = firstMatch?.breakdown?.desirable ?? 0;
  const olevelPts = data?.breakdown?.olevel_points ?? firstMatch?.breakdown?.olevel ?? 0;
  const subPts = data?.breakdown?.subsidiary_points ?? firstMatch?.breakdown?.subsidiary ?? 0;
  const isPaid = Boolean(data?.ug_matching_paid || data?.lock_state === "locked");

  return (
    <div className="space-y-5">
      {/* Hero PUJAB Weight Banner (Pages 2, 3, 22) */}
      <section
        aria-label="Admissions weight status"
        className="relative overflow-hidden rounded-3xl border border-emerald/25 bg-gradient-to-r from-[#0F766E] via-[#0B4F4A] to-[#0F2A4A] p-5 text-white shadow-lg sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                {displayWeight.toFixed(1)} pts
              </span>
              {isPaid && (
                <span className="rounded-full bg-emerald/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  Verified · UGX 5,000 Paid
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-emerald-100/90">
              Your Calculated PUJAB Weight
              {femaleBonus > 0 ? ` (includes +${femaleBonus} female bonus)` : ""}
            </p>

            {/* Mobile progressive disclosure */}
            <button
              type="button"
              onClick={() => setShowMobileBreakdown((s) => !s)}
              className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white sm:hidden"
            >
              {showMobileBreakdown ? "Hide breakdown" : "View breakdown >"}
            </button>

            {/* Breakdown pills */}
            <div
              className={`mt-3 flex-wrap items-center gap-2 ${
                showMobileBreakdown ? "flex" : "hidden sm:flex"
              }`}
            >
              {[
                { label: "Essential", val: essentialPts.toFixed(1) },
                { label: "Relevant", val: relevantPts.toFixed(1) },
                { label: "Desirable", val: desirablePts.toFixed(1) },
                { label: "O-Level", val: olevelPts.toFixed(1) },
                { label: "Sub", val: subPts.toFixed(1) },
              ].map((pill) => (
                <span
                  key={pill.label}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tabular-nums text-white"
                >
                  {pill.label}: <strong className="font-bold">{pill.val}</strong>
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            {isPaid ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3.5 py-1.5 text-xs font-bold text-[#92400E]">
                ✓ Paid · UGX 5,000
              </span>
            ) : (
              <Link
                href="/ug/payments"
                className="interactive-press inline-flex items-center gap-1.5 rounded-full bg-emerald px-4 py-2 text-xs font-bold text-[#071324] shadow-md hover:bg-emerald/90"
              >
                Unlock Full Matches · UGX 5,000
              </Link>
            )}
            <p className="text-[11px] text-white/75">
              PUJAB {data?.alevel_year ? `${data.alevel_year}/${data.alevel_year + 1}` : "2026/2027"} Application
            </p>
          </div>
        </div>
      </section>

      {/* Public First / Private Second Tabs + Award Filter Pills */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2">
          <div className="flex items-center gap-6" role="tablist" aria-label="University type">
            {(["public", "private"] as const).map((type) => {
              const active = universityType === type;
              const count = type === "public" ? publicTotal : privateTotal;
              return (
                <button
                  key={type}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setUniversityType(type)}
                  className={`relative pb-2 text-xs font-bold capitalize transition-colors sm:text-sm ${
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {type === "public" ? "Public Universities" : "Private Universities"} (
                  <span className="tabular-nums">{count}</span>)
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[9px] h-0.5 rounded-full bg-emerald" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("skulpply:open-grade-entry"))}
            className="text-xs font-semibold text-emerald hover:underline"
          >
            Review grades →
          </button>
        </div>

        {universityType === "private" && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald/25 bg-emerald/10 px-4 py-2.5 text-xs text-foreground">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald/20 text-[11px] font-bold text-emerald">
              i
            </span>
            <span>
              <strong className="tabular-nums">{privateTotal}</strong> Private University Matches · Qualifying under &ge; 2 Principal Passes &amp; relevant subjects (weighted or direct entry)
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {AWARD_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={awardType === type}
                onClick={() => setAwardType(type)}
                className={`tab-indicator rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  awardType === type
                    ? "border-emerald bg-emerald text-[#071324]"
                    : "border-border bg-card text-muted-foreground hover:border-emerald/40 hover:text-foreground"
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {universityType === "private" && (
              <select
                aria-label="Entry mode filter"
                value={entryMode}
                onChange={(e) => setEntryMode(e.target.value as "all" | "direct" | "weighted")}
                className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
              >
                <option value="all">Entry Mode: All</option>
                <option value="direct">Direct Entry</option>
                <option value="weighted">Weighted</option>
              </select>
            )}
            <select
              aria-label="Sort courses"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "cutoff" | "tuition")}
              className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
            >
              <option value="cutoff">Sort by Cut-off</option>
              <option value="tuition">Sort by Tuition</option>
            </select>
          </div>
        </div>
      </div>

      {/* Course Cards */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-3xl border border-border bg-card p-5" />
          ))}
        </div>
      ) : filteredMatches.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMatches.map((m) => {
            const delta =
              m.cutoff_point !== null
                ? Math.round((m.calculated_weight - m.cutoff_point) * 10) / 10
                : null;
            const barPct =
              m.cutoff_point !== null
                ? Math.min(100, Math.round((m.calculated_weight / (m.cutoff_point * 1.15)) * 100))
                : 100;
            const initials = (m.university_code ?? m.university_name.slice(0, 3)).toUpperCase();

            return (
              <article
                key={m.course_id}
                className="card-lift flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald/15 text-xs font-extrabold text-emerald">
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground">
                        {m.university_name} {m.university_code ? `(${m.university_code})` : ""}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {m.district ?? "Uganda"}
                      </p>
                    </div>
                  </div>

                  <h3 className="mt-3.5 text-sm font-bold leading-snug text-foreground">
                    {m.course_name} {m.course_code ? `(${m.course_code})` : ""}
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full bg-background px-2.5 py-0.5 font-semibold capitalize text-muted-foreground">
                      {m.award_level}
                    </span>
                    {m.duration_years && (
                      <span className="rounded-full bg-background px-2.5 py-0.5 font-semibold tabular-nums text-muted-foreground">
                        {m.duration_years} Years
                      </span>
                    )}
                    <span className="rounded-full bg-background px-2.5 py-0.5 font-semibold text-muted-foreground">
                      {m.eligible_by_minimum_entry ? "Direct Entry (≥2 Principal Passes)" : m.study_mode ?? "Day & Evening"}
                    </span>
                  </div>

                  {/* Weight vs Cut-off or Minimum Entry */}
                  <div className="mt-4">
                    {m.eligible_by_minimum_entry ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-semibold text-emerald">
                        ✓ Qualified · Relevant Subjects Met
                      </span>
                    ) : (
                      <div>
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-muted-foreground">
                            Your Weight: <strong className="text-foreground">{m.calculated_weight}</strong> vs Cut-off:{" "}
                            <strong className="text-foreground">{m.cutoff_point ?? "—"}</strong>
                          </span>
                          <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[10px] font-bold text-emerald">
                            {delta !== null ? (delta >= 0 ? `+${delta} pts Eligible` : `${delta} pts`) : "Eligible"}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
                          <div
                            className="h-full rounded-full bg-emerald"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 border-t border-border pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-extrabold tabular-nums text-foreground">
                      {m.tuition_ugx ? `UGX ${m.tuition_ugx.toLocaleString()} / sem` : "See official notice"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Functional fees separate
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMatch(m)}
                      className="interactive-press rounded-xl border border-border bg-background py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
                    >
                      View Requirements
                    </button>
                    <a
                      href={m.official_url || "#"}
                      onClick={(e) => {
                        if (!m.official_url) {
                          e.preventDefault();
                          setSelectedMatch(m);
                        }
                      }}
                      target={m.official_url ? "_blank" : undefined}
                      rel={m.official_url ? "noopener noreferrer" : undefined}
                      className="interactive-press flex items-center justify-center gap-1 rounded-xl bg-emerald py-2 text-xs font-bold text-[#071324] hover:bg-emerald/90"
                    >
                      Official Portal ↗
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <h3 className="text-base font-bold text-foreground">
            {sourceMatches.length === 0
              ? "No qualifying courses matched yet"
              : `No ${universityType} ${awardType} matches for this filter`}
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-muted-foreground">
            {sourceMatches.length === 0
              ? "Enter or update your O-Level & A-Level grades to compute your PUJAB weight and load qualifying programmes from the NCHE registry."
              : "Try switching between Public and Private universities, changing the award pill, or clearing your search."}
          </p>
          {sourceMatches.length === 0 && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("skulpply:open-grade-entry"))}
              className="mt-4 rounded-xl bg-emerald px-5 py-2.5 text-xs font-bold text-[#071324]"
            >
              Enter Grades
            </button>
          )}
        </div>
      )}

      {/* Course Details Modal */}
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
            <div className="landscape-modal-body flex-1 space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-border bg-background p-3.5">
                  <p className="text-muted-foreground">Your Weight</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald">
                    {selectedMatch.calculated_weight} pts
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-background p-3.5">
                  <p className="text-muted-foreground">Previous Cut-off</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
                    {selectedMatch.cutoff_point !== null ? `${selectedMatch.cutoff_point} pts` : "Minimum Entry"}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-background p-4">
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

              <div className="rounded-2xl border border-border bg-background p-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tuition / Semester</span>
                  <span className="font-bold tabular-nums text-foreground">
                    {selectedMatch.tuition_ugx ? `UGX ${selectedMatch.tuition_ugx.toLocaleString()}` : "See official notice"}
                  </span>
                </div>
                {selectedMatch.functional_fees_ugx !== null && (
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-muted-foreground">Functional Fees (separate)</span>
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
