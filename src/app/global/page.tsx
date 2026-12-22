"use client";

import { useState } from "react";

const FIELD_MATCHES: Record<string, string[]> = {
  Physics: ["Applied Physics", "Data Science", "Renewable Energy", "Medical Physics"],
  "Computer Science": ["Artificial Intelligence", "Data Science", "Cybersecurity", "Software Engineering"],
  Biology: ["Biotechnology", "Public Health", "Bioinformatics", "Environmental Science"],
};

const FIELDS = Object.keys(FIELD_MATCHES);

export default function GlobalMatchPage() {
  const [field, setField] = useState("Physics");

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-deep-navy p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
          International student platform
        </p>
        <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Find your next field</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-200">
          Explore related master’s study areas based on your bachelor’s degree.
          This preview is illustrative; live programme data is not connected.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label htmlFor="bachelors-field" className="text-sm font-semibold text-deep-navy">
              Your bachelor’s field
            </label>
            <p className="mt-1 text-xs text-muted-foreground">
              Select a field to preview related master’s pathways.
            </p>
          </div>
          <span className="rounded-full bg-amber/10 px-3 py-1 text-xs font-semibold text-amber-800">
            Sample matches
          </span>
        </div>
        <select
          id="bachelors-field"
          value={field}
          onChange={(event) => setField(event.target.value)}
          className="mt-4 w-full max-w-lg rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground"
        >
          {FIELDS.map((option) => (
            <option key={option} value={option}>
              BSc {option}
            </option>
          ))}
        </select>

        <div className="my-7 flex flex-wrap items-center gap-3">
          <span className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium">
            BSc {field}
          </span>
          <span aria-hidden="true" className="text-emerald">→</span>
          <span className="text-xs text-muted-foreground">Related master’s fields</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {FIELD_MATCHES[field].map((match, index) => (
            <article key={match} className="rounded-xl border border-border bg-background p-4">
              <span className="text-xs font-bold text-emerald">0{index + 1}</span>
              <h3 className="mt-3 font-semibold text-deep-navy">{match}</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Related pathway · programme eligibility not verified
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-border bg-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald">Verified opportunities</p>
          <h3 className="mt-2 text-lg font-bold text-deep-navy">Funding, fellowships &amp; boot camps</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Browse approved opportunities filtered to your country or region.
          </p>
        </article>
        <article className="rounded-2xl border border-border bg-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald">Saved</p>
          <h3 className="mt-2 text-lg font-bold text-deep-navy">Keep useful pathways close</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Save master’s fields and track upcoming opportunity deadlines.
          </p>
        </article>
      </section>
    </div>
  );
}
