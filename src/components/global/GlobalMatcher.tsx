"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

const MASTER_PATHWAY_MAP: Array<{ match: RegExp; fields: string[] }> = [
  { match: /physics|astronomy/i, fields: ["Applied Physics", "Renewable Energy", "Data Science", "Medical Physics"] },
  { match: /computer|software|it|ict/i, fields: ["Artificial Intelligence", "Cybersecurity", "Cloud & Distributed Systems", "Data Engineering"] },
  { match: /biology|biochem|bio/i, fields: ["Molecular Biology", "Public Health", "Bioinformatics", "Biotechnology"] },
  { match: /chem/i, fields: ["Materials Chemistry", "Chemical Engineering", "Pharmaceutical Sciences", "Environmental Chemistry"] },
  { match: /econ|finance|business|commerce/i, fields: ["Development Economics", "Quantitative Finance", "Business Analytics", "Supply Chain Management"] },
  { match: /civil|mech|elec|eng/i, fields: ["Structural Engineering", "Sustainable Energy Systems", "Robotics & Automation", "Project Management"] },
];

export default function GlobalMatcher() {
  const [field, setField] = useState("");
  const [initialField, setInitialField] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const relatedFields = field.trim()
    ? (MASTER_PATHWAY_MAP.find((entry) => entry.match.test(field))?.fields ?? [
        `${field.trim()} (MSc)`,
        "Data Science & Analytics",
        "Public Policy & Leadership",
        "Research & Innovation",
      ])
    : [];

  async function bookmarkMasterField(masterField: string) {
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_type: "master_field", item_key: masterField }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save field.");
      setSavedFields((prev) => new Set(prev).add(masterField));
      setMessage(`Saved "${masterField}" to your Saved list.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save field.");
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/profile")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Could not load your profile.");
        const savedField = result.profile?.bachelors_field ?? "";
        if (active) {
          setField(savedField);
          setInitialField(savedField);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load your profile.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function saveField(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextField = field.trim();
    if (!nextField || nextField === initialField) return;

    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bachelors_field: nextField }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save your field.");
      const savedField = result.profile?.bachelors_field ?? nextField;
      setField(savedField);
      setInitialField(savedField);
      setMessage("Bachelor's field saved to your profile.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your field.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b1220] text-white shadow-xl shadow-slate-950/10">
        <div className="relative p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-emerald/10 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                  International student workspace
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Bachelor&apos;s-to-master&apos;s matching
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                  Start with your undergraduate field. Skulpply will only show postgraduate pathways
                  backed by verified university programme data.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-[10px] font-semibold text-amber-200">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                Programme catalogue pending
              </span>
            </div>

            <form onSubmit={(event) => void saveField(event)} className="mt-6 rounded-2xl border border-white/10 bg-white/[0.045] p-3 sm:p-4">
              <label htmlFor="bachelors-field" className="mb-2 block text-xs font-semibold text-slate-200">
                Your bachelor&apos;s degree or field
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="bachelors-field"
                  required
                  maxLength={120}
                  value={field}
                  onChange={(event) => setField(event.target.value)}
                  disabled={loading || saving}
                  placeholder="e.g. BSc Physics"
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white placeholder:text-slate-500 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={loading || saving || !field.trim() || field.trim() === initialField}
                  className="interactive-press rounded-xl bg-emerald px-5 py-3 text-sm font-bold text-deep-navy shadow-sm shadow-emerald/15 hover:bg-emerald/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save my field"}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                Your field is stored in your profile. Saving it does not imply a programme match.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Try:</span>
                {["BSc Physics", "BSc Computer Science", "BA Economics", "BSc Civil Engineering"].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setField(sample)}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald/40 hover:bg-emerald/15 hover:text-emerald-200"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </form>

            {(error || message) && (
              <p role={error ? "alert" : "status"} className={`status-enter mt-3 rounded-xl px-3 py-2.5 text-xs ${error ? "border border-red-300/20 bg-red-400/10 text-red-200" : "border border-emerald/20 bg-emerald/10 text-emerald-200"}`}>
                {error || message}
              </p>
            )}

            <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">01 · Your background</p>
                <p className="mt-1 truncate text-sm font-semibold text-white">{field || "Add your degree field"}</p>
              </div>
              <span aria-hidden="true" className="hidden text-center text-slate-500 sm:block">→</span>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">02 · Verified catalogue</p>
                <p className="mt-1 text-sm font-semibold text-amber-200">Awaiting source review</p>
              </div>
              <span aria-hidden="true" className="hidden text-center text-slate-500 sm:block">→</span>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">03 · Pathways</p>
                <p className="mt-1 text-sm font-semibold text-slate-300">No unverified results</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.025] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald">Verified programme pathways</p>
            <h3 className="mt-1 text-lg font-bold text-deep-navy">Recommended master&apos;s programmes</h3>
          </div>
          <Link href="/global/verified-basket" className="text-xs font-semibold text-deep-navy underline decoration-emerald/50 underline-offset-4">
            Browse verified opportunities
          </Link>
        </div>
        {relatedFields.length > 0 ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {relatedFields.map((masterField) => {
              const saved = savedFields.has(masterField);
              return (
                <article
                  key={masterField}
                  className="card-lift flex flex-col justify-between rounded-xl border border-border bg-background p-4"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald">
                      Matched Field
                    </span>
                    <h4 className="mt-2.5 text-sm font-bold text-foreground">{masterField}</h4>
                    <p className="mt-1 text-xs text-muted-foreground">
                      From {field.trim()}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saved}
                    onClick={() => void bookmarkMasterField(masterField)}
                    className="interactive-press mt-4 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-emerald/40 disabled:opacity-60"
                  >
                    {saved ? "Saved ✓" : "Save pathway"}
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-background px-5 py-10 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-emerald">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <path d="M4 19.5h16M6 19.5V9l6-4 6 4v10.5M9 12h.01M12 12h.01M15 12h.01M10 19.5v-4h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h4 className="mt-3 text-sm font-bold text-deep-navy">Enter your bachelor&apos;s degree above</h4>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-5 text-muted-foreground">
              Type a field such as BSc Physics, BSc Computer Science, or BA Economics to see related Master&apos;s pathways and save them.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
