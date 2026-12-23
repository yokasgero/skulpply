"use client";

import Link from "next/link";
import { useState } from "react";

const AWARD_TYPES = ["Degree", "Diploma", "HEC", "Certificate"] as const;
type AwardType = (typeof AWARD_TYPES)[number];

export default function CourseMatchesPage() {
  const [universityType, setUniversityType] = useState<"public" | "private">("public");
  const [awardType, setAwardType] = useState<AwardType>("Degree");

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#18344f] bg-[#0b1727] px-6 py-7 text-white shadow-2xl shadow-slate-950/10 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-32 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            2026/2027 admissions
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Your next step, <span className="text-emerald-300">mapped.</span>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
            Explore eligible courses from Uganda’s public universities first, then private institutions.
          </p>
        </div>
        <Link
          href="/ug/grade-entry"
          className="interactive-press inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:border-emerald-300/50 hover:bg-white/10"
        >
          Review grades
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
      </section>

      <section
        aria-label="Admissions weight status"
        className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border border-emerald/15" />
        <div className="pointer-events-none absolute -right-2 -top-12 h-40 w-40 rounded-full border border-emerald/15" />
        <div className="relative grid gap-5 lg:grid-cols-[1.3fr_1fr_1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Your calculated weight</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-deep-navy sm:text-4xl">—</span>
              <span className="text-sm font-medium text-muted-foreground">awaiting verified course rules</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Course-specific weighting needs official essential, relevant and desirable subject data.
            </p>
          </div>
          <div className="flex items-center gap-3 border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-emerald/20 bg-emerald/10 text-lg text-emerald">
              +
            </span>
            <span>
              <span className="block text-xs font-semibold text-muted-foreground">Affirmative bonus</span>
              <span className="mt-0.5 block text-sm font-bold text-deep-navy">Profile-based · +1.5 where applicable</span>
            </span>
          </div>
          <div className="flex items-center gap-3 border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-emerald/20 bg-emerald/10 text-emerald">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path d="M12 3.5 19 7v4.6c0 4-2.8 7.3-7 8.9-4.2-1.6-7-4.9-7-8.9V7l7-3.5Z" stroke="currentColor" strokeWidth="1.5" />
                <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>
              <span className="block text-xs font-semibold text-muted-foreground">Qualification status</span>
              <span className="mt-0.5 block text-sm font-bold text-deep-navy">Only verified matches will appear</span>
            </span>
          </div>
        </div>
      </section>

      <section aria-label="Course filters" className="rounded-2xl border border-border bg-card p-4 shadow-sm shadow-slate-950/[0.025] sm:p-5">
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
                    ? "bg-emerald text-deep-navy shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {type} universities
              </button>
            ))}
          </div>
          <label className="flex min-w-56 flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-muted-foreground sm:max-w-xs">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
              <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.7" />
              <path d="m15.5 15.5 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              disabled
              aria-label="Search verified programmes"
              placeholder="Search programmes or universities"
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
            />
            <span className="hidden text-[10px] sm:inline">Catalogue pending</span>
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
              className={`tab-indicator rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
                awardType === type
                  ? "border-emerald bg-emerald text-deep-navy"
                  : "border-border bg-background text-muted-foreground hover:border-emerald/40 hover:text-foreground"
              }`}
            >
              {type}
            </button>
          ))}
          <span className="ml-auto hidden text-[11px] text-muted-foreground sm:block">
            Cut-offs vary by intake year
          </span>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm shadow-slate-950/[0.025]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-deep-navy">
              {universityType === "public" ? "Public universities" : "Private universities"}
              <span className="ml-2 rounded-full bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {awardType}
              </span>
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {universityType === "public"
                ? "Ranked by verified PUJAB weight and published cut-off."
                : "Eligibility checked against verified minimum entry requirements."}
            </p>
          </div>
          <span className="rounded-full border border-amber/30 bg-amber/10 px-2.5 py-1 text-[10px] font-bold text-amber-800">
            Catalogue verification in progress
          </span>
        </div>
        <div className="px-5 py-12 text-center sm:py-16">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald/10 text-emerald">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-7 w-7">
              <path d="M3.5 20h17M5.5 20V9l6.5-5 6.5 5v11M9 20v-6h6v6M8 10h.01M12 10h.01M16 10h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h3 className="mt-4 text-base font-bold text-deep-navy">
            No verified {universityType} programme records yet
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            We won&apos;t invent university names, cut-offs, tuition or eligibility. This list will populate
            after official admissions records are sourced and reviewed.
          </p>
          <Link
            href="/ug/grade-entry"
            className="interactive-press mt-5 inline-flex items-center gap-2 rounded-xl bg-deep-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-deep-navy/90"
          >
            Complete your grade profile
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="grid border-t border-border bg-background/70 sm:grid-cols-3">
          {[
            ["Official sources", "NCHE + university admissions notices"],
            ["Qualification only", "No unqualified programme listings"],
            ["Freshness", "Cut-off intake and source shown per record"],
          ].map(([label, detail]) => (
            <div key={label} className="border-b border-border px-4 py-3 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-emerald">{label}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
