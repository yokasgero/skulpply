"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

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

export default function CourseMatchesPage() {
  const [universityType, setUniversityType] = useState<"public" | "private">("public");
  const [awardType, setAwardType] = useState<AwardType>("Degree");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MatchesPayload | null>(null);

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
    return () => {
      active = false;
    };
  }, []);

  const filteredMatches = useMemo(() => {
    const all = data?.matches ?? [];
    return all.filter((m) => {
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
  }, [data?.matches, universityType, awardType, search]);

  const publicTotal = (data?.matches ?? []).filter((m) => m.university_type === "public").length;
  const privateTotal = (data?.matches ?? []).filter((m) => m.university_type === "private").length;
  const topMatch = data?.matches?.[0];
  const displayWeight = topMatch?.calculated_weight ?? data?.breakdown?.total_general_weight ?? null;

  return (
    <div className="space-y-5">
      {/* Weight Summary Banner — matches PDF Page 8 Desktop Light/Dark Mockup */}
      <section
        aria-label="Admissions weight status"
        className="relative overflow-hidden rounded-[1.5rem] border border-emerald/30 bg-gradient-to-r from-[#0b1727] via-[#0f2a4a] to-[#0b3b36] p-6 text-white shadow-xl"
      >
        <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border border-emerald/20" />
        <div className="pointer-events-none absolute -right-2 -top-12 h-40 w-40 rounded-full border border-emerald/20" />
        <div className="relative grid gap-5 lg:grid-cols-[1.4fr_1fr_1fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                {data?.alevel_year ? `${data.alevel_year} Admissions` : "2026/2027 Admissions"}
              </span>
              <span className="rounded-full border border-amber-300/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-amber-200">
                Grade Status: {(data?.lock_state ?? "draft").replaceAll("_", " ")}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="text-4xl font-extrabold tabular-nums tracking-tight text-white">
                {displayWeight !== null ? `${displayWeight.toFixed(1)} pts` : "—"}
              </span>
              <span className="text-sm font-medium text-emerald-200">
                {displayWeight !== null ? "Your Calculated Weight" : "Awaiting grade entry & unlock"}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-300">
              {data?.breakdown
                ? `O-Level: ${data.breakdown.olevel_points} · Subsidiary: +${data.breakdown.subsidiary_points} · Female Bonus: +${data.breakdown.female_bonus}`
                : "Course-specific weighting uses official essential (×3), relevant (×2), and desirable (×1) subject rules."}
            </p>
          </div>

          <div className="flex items-center gap-3 border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-emerald/30 bg-emerald/15 text-base font-bold text-emerald-300">
              +{data?.breakdown?.female_bonus ?? 1.5}
            </span>
            <span>
              <span className="block text-xs font-semibold text-slate-300">Affirmative bonus</span>
              <span className="mt-0.5 block text-sm font-bold text-white">
                {data?.breakdown?.female_bonus ? "+1.5 female bonus applied" : "+1.5 where applicable"}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3 border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-emerald/30 bg-emerald/15 text-emerald-300">
              ✓
            </span>
            <span>
              <span className="block text-xs font-semibold text-slate-300">Qualification summary</span>
              <span className="mt-0.5 block text-sm font-bold tabular-nums text-white">
                {data?.ug_matching_paid
                  ? `${publicTotal} Public · ${privateTotal} Private`
                  : "Preview & unlock in Grade Entry"}
              </span>
            </span>
          </div>
        </div>
      </section>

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
                    ? "bg-emerald text-[#0f2a4a] shadow-sm"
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
              aria-label="Search verified programmes"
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
                  ? "border-emerald bg-emerald text-[#0f2a4a]"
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

      {/* Qualifying Course Cards Grid */}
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
          <Link
            href="/ug/grade-entry"
            className="text-xs font-semibold text-emerald hover:underline"
          >
            Review grades →
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-xl border border-border bg-background p-4" />
            ))}
          </div>
        ) : filteredMatches.length > 0 ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMatches.map((m) => {
              const delta =
                m.cutoff_point !== null
                  ? Math.round((m.calculated_weight - m.cutoff_point) * 10) / 10
                  : null;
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

                    <h4 className="mt-3 text-sm font-bold text-foreground">{m.course_name}</h4>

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
                              style={{ width: "100%" }}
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
                        <span>Functional fees (billed separately)</span>
                        <span className="tabular-nums">UGX {m.functional_fees_ugx.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="mt-1 flex items-center justify-between">
                      <span>Duration</span>
                      <span className="tabular-nums">{m.duration_years ? `${m.duration_years} Years` : "—"}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="px-5 py-12 text-center sm:py-16">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald/10 text-emerald">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-7 w-7">
                <path d="M3.5 20h17M5.5 20V9l6.5-5 6.5 5v11M9 20v-6h6v6M8 10h.01M12 10h.01M16 10h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h3 className="mt-4 text-base font-bold text-foreground">
              {data && !data.ug_matching_paid
                ? "Unlock your full course matches for UGX 5,000"
                : `No verified ${universityType} ${awardType} matches found`}
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              {data && !data.ug_matching_paid
                ? "Enter your grades and preview your teaser count in Grade Entry, then unlock your full qualifying list via DGateway Mobile Money."
                : "We only show programmes you strictly qualify for based on verified NCHE & university admissions data."}
            </p>
            <Link
              href="/ug/grade-entry"
              className="interactive-press mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald px-5 py-2.5 text-xs font-bold text-[#0f2a4a] hover:bg-emerald/90"
            >
              Go to Grade Entry →
            </Link>
          </div>
        )}

        {/* Production UI Disclaimer (Master Spec Page 16) */}
        <div className="border-t border-border bg-background/70 px-5 py-3 text-[11px] text-muted-foreground">
          <strong>Disclaimer:</strong> Cut-off points vary annually based on applicant pool performance and reflect the most recently published official intake. Tuition figures note whether functional fees are included or billed separately.
        </div>
      </section>
    </div>
  );
}
