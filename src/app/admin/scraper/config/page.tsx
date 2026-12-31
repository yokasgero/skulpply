"use client";

import Link from "next/link";
import { useState } from "react";

interface ScraperSource {
  id: string;
  institution: string;
  url: string;
  type: string;
  lastRun: string;
  active: boolean;
}

const INITIAL_SOURCES: ScraperSource[] = [
  {
    id: "mak",
    institution: "Makerere University",
    url: "mak.ac.ug/study-mak/cut-points",
    type: "PDF / HTML",
    lastRun: "2h ago",
    active: true,
  },
  {
    id: "kyu",
    institution: "Kyambogo University",
    url: "kyu.ac.ug/undergraduate-fees",
    type: "PDF",
    lastRun: "2h ago",
    active: true,
  },
  {
    id: "nche",
    institution: "NCHE Registry",
    url: "unche.or.ug/all-academic-programs",
    type: "CSV / HTML",
    lastRun: "1d ago",
    active: true,
  },
  {
    id: "muni",
    institution: "Muni University",
    url: "muni.ac.ug/admissions",
    type: "PDF",
    lastRun: "1d ago",
    active: true,
  },
];

export default function ConfigureAiScraperPage() {
  const [sources, setSources] = useState<ScraperSource[]>(INITIAL_SOURCES);
  const [adding, setAdding] = useState(false);
  const [newInst, setNewInst] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [frequency, setFrequency] = useState("Weekly");
  const [runTime, setRunTime] = useState("02:00 UTC");
  const [maxPages, setMaxPages] = useState(25);
  const [autoPause, setAutoPause] = useState(true);
  const [confidence, setConfidence] = useState(90);
  const [requireApproval, setRequireApproval] = useState(true);
  const [extractedFields, setExtractedFields] = useState({
    cutoffs: true,
    tuition: true,
    duration: true,
    entryRules: true,
  });
  const [notice, setNotice] = useState("");

  function addSource(e: React.FormEvent) {
    e.preventDefault();
    if (!newInst.trim() || !newUrl.trim()) return;
    setSources((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        institution: newInst.trim(),
        url: newUrl.trim(),
        type: "PDF / HTML",
        lastRun: "Pending",
        active: true,
      },
    ]);
    setNewInst("");
    setNewUrl("");
    setAdding(false);
    setNotice("Target source added to scraper configuration.");
  }

  return (
    <div className="space-y-6">
      {/* Header (Page 15) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin?tab=scraper"
              className="text-xs font-semibold text-emerald hover:underline"
            >
              ← Back to AI Scraper Queue
            </Link>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Configure AI Scraper</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Manage automated scraping sources, extraction rules, and validation triggers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNotice("Test URL check passed (200 OK · Valid PDF/HTML structure).")}
            className="interactive-press rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
          >
            Test Single URL
          </button>
          <button
            type="button"
            onClick={() => setNotice("Scraper configuration saved.")}
            className="interactive-press rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324] hover:bg-emerald/90"
          >
            Save Configuration
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="rounded-2xl border border-emerald/30 bg-emerald/10 px-4 py-3 text-xs font-medium text-emerald">
          {notice}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Target Sources & URLs */}
        <section className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-foreground">Target Sources &amp; URLs</h2>
            <button
              type="button"
              onClick={() => setAdding((a) => !a)}
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-emerald/40"
            >
              + Add Source
            </button>
          </div>

          {adding && (
            <form onSubmit={addSource} className="mt-4 grid gap-2 rounded-2xl border border-border bg-background p-3 sm:grid-cols-[1fr_1fr_auto]">
              <input
                required
                value={newInst}
                onChange={(e) => setNewInst(e.target.value)}
                placeholder="Institution name"
                className="rounded-xl border border-border bg-card px-3 py-2 text-xs"
              />
              <input
                required
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="Source URL"
                className="rounded-xl border border-border bg-card px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324]"
              >
                Add
              </button>
            </form>
          )}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold text-muted-foreground">
                  <th className="py-2.5 pr-3">Institution / Source</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Last Run</th>
                  <th className="py-2.5 pl-3 text-right">Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sources.map((src) => (
                  <tr key={src.id}>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-foreground">{src.institution}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{src.url}</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className="whitespace-nowrap rounded-full bg-background px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {src.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 tabular-nums text-muted-foreground">
                      {src.lastRun}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={src.active}
                        onClick={() =>
                          setSources((prev) =>
                            prev.map((s) => (s.id === src.id ? { ...s, active: !s.active } : s)),
                          )
                        }
                        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                          src.active ? "bg-emerald" : "bg-border"
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                            src.active ? "translate-x-4" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Showing {sources.length} configured sources
          </p>
        </section>

        {/* Right: Schedule & Automation + Extraction & Review Rules */}
        <div className="min-w-0 space-y-5 lg:col-span-5">
          <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-sm text-xs">
            <h2 className="text-sm font-bold text-foreground">Schedule &amp; Automation</h2>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground"
              >
                <option>Manual</option>
                <option>Daily</option>
                <option>Weekly</option>
                <option>Monthly</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                Run Time
              </label>
              <input
                value={runTime}
                onChange={(e) => setRunTime(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                Max Pages / Run
              </label>
              <input
                type="number"
                value={maxPages}
                onChange={(e) => setMaxPages(Number(e.target.value))}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold tabular-nums text-foreground"
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="font-medium text-foreground">
                Pause Source on 3 Consecutive Errors
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={autoPause}
                onClick={() => setAutoPause((v) => !v)}
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                  autoPause ? "bg-emerald" : "bg-border"
                }`}
              >
                <span
                  className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                    autoPause ? "translate-x-4" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-sm text-xs">
            <h2 className="text-sm font-bold text-foreground">Extraction &amp; Review Rules</h2>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-foreground">
                  Confidence Threshold: {confidence}% (Flag below)
                </span>
                <span className="rounded-lg border border-border bg-background px-2 py-0.5 font-mono text-[11px] tabular-nums">
                  {confidence}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={99}
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                className="w-full accent-emerald"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">Require Manual Admin Approval</span>
              <button
                type="button"
                role="switch"
                aria-checked={requireApproval}
                onClick={() => setRequireApproval((v) => !v)}
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                  requireApproval ? "bg-emerald" : "bg-border"
                }`}
              >
                <span
                  className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                    requireApproval ? "translate-x-4" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            <div>
              <p className="mb-2 font-semibold text-muted-foreground">Data Extracted</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "cutoffs" as const, label: "Cut-off Points" },
                  { key: "tuition" as const, label: "Tuition / Sem" },
                  { key: "duration" as const, label: "Duration" },
                  { key: "entryRules" as const, label: "Entry Rules" },
                ].map((f) => (
                  <label key={f.key} className="flex items-center gap-2 font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={extractedFields[f.key]}
                      onChange={() =>
                        setExtractedFields((prev) => ({ ...prev, [f.key]: !prev[f.key] }))
                      }
                      className="h-4 w-4 rounded accent-emerald"
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
