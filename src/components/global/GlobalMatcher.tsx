"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

interface PathwayProgramme {
  id: string;
  university: string;
  country: string;
  title: string;
  duration: string;
  field: string;
  scholarships: number;
  tags: string[];
  portalUrl: string;
}

const MASTER_PATHWAY_MAP: Array<{
  match: RegExp;
  fields: string[];
  programmes: PathwayProgramme[];
}> = [
  {
    match: /physics|astronomy/i,
    fields: ["Applied Physics", "Data Science", "Renewable Energy", "Medical Physics"],
    programmes: [
      {
        id: "edinburgh-acp",
        university: "University of Edinburgh · UK",
        country: "UK",
        title: "MSc Applied & Computational Physics",
        duration: "1 Year · Eligible from BSc Physics",
        field: "Applied Physics",
        scholarships: 2,
        tags: ["Full-Time", "On-Campus", "Sep Intake"],
        portalUrl: "https://www.ed.ac.uk/studying/postgraduate",
      },
      {
        id: "tudelft-energy",
        university: "TU Delft · Netherlands",
        country: "Netherlands",
        title: "MSc Applied Physics (Energy Track)",
        duration: "2 Years · Eligible from BSc Physics",
        field: "Renewable Energy",
        scholarships: 3,
        tags: ["Full-Time", "On-Campus", "Sep Intake"],
        portalUrl: "https://www.tudelft.nl/en/education/programmes/masters",
      },
      {
        id: "ethz-quantum",
        university: "ETH Zurich · Switzerland",
        country: "Switzerland",
        title: "MSc Physics & Quantum Science",
        duration: "2 Years · Eligible from BSc Physics",
        field: "Applied Physics",
        scholarships: 1,
        tags: ["Full-Time", "On-Campus", "Sep Intake"],
        portalUrl: "https://ethz.ch/en/studies/master.html",
      },
    ],
  },
  {
    match: /computer|software|it|ict|data/i,
    fields: ["Artificial Intelligence", "Cybersecurity", "Cloud & Distributed Systems", "Data Engineering"],
    programmes: [
      {
        id: "tum-ai",
        university: "TU Munich · Germany",
        country: "Germany",
        title: "MSc Informatics & Artificial Intelligence",
        duration: "2 Years · Eligible from BSc CS/IT",
        field: "Artificial Intelligence",
        scholarships: 3,
        tags: ["Full-Time", "On-Campus", "Oct Intake"],
        portalUrl: "https://www.tum.de/en/studies/degree-programs",
      },
      {
        id: "ox-sec",
        university: "University of Oxford · UK",
        country: "UK",
        title: "MSc Software & Systems Security",
        duration: "1 Year · Eligible from BSc CS/IT",
        field: "Cybersecurity",
        scholarships: 2,
        tags: ["Full-Time", "On-Campus", "Oct Intake"],
        portalUrl: "https://www.ox.ac.uk/admissions/graduate",
      },
      {
        id: "kth-cloud",
        university: "KTH Royal Institute · Sweden",
        country: "Sweden",
        title: "MSc Cloud & Distributed Systems",
        duration: "2 Years · Eligible from BSc CS/IT",
        field: "Cloud & Distributed Systems",
        scholarships: 2,
        tags: ["Full-Time", "On-Campus", "Aug Intake"],
        portalUrl: "https://www.kth.se/en/studies/master",
      },
    ],
  },
];

export default function GlobalMatcher() {
  const [field, setField] = useState("BSc Physics");
  const [initialField, setInitialField] = useState("");
  const [nationality, setNationality] = useState("Uganda Nationals");
  const [region, setRegion] = useState("Europe, UK, Global");
  const [activeFieldPill, setActiveFieldPill] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());
  const [selectedProg, setSelectedProg] = useState<PathwayProgramme | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/profile")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Could not load your profile.");
        const savedField = result.profile?.bachelors_field ?? "";
        if (active && savedField) {
          setField(savedField);
          setInitialField(savedField);
        }
        if (active && result.profile?.country_code) {
          setNationality(`${result.profile.country_code} Nationals`);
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

    const onSearch = (e: Event) => setSearch((e as CustomEvent<string>).detail ?? "");
    window.addEventListener("skulpply:workspace-search", onSearch);
    return () => {
      active = false;
      window.removeEventListener("skulpply:workspace-search", onSearch);
    };
  }, []);

  const matchedCluster = useMemo(() => {
    const q = field.trim();
    if (!q) return MASTER_PATHWAY_MAP[0];
    return (
      MASTER_PATHWAY_MAP.find((entry) => entry.match.test(q)) ?? {
        match: /.*/,
        fields: [`${q} (MSc)`, "Data Science & Analytics", "Public Policy & Leadership", "Research & Innovation"],
        programmes: MASTER_PATHWAY_MAP[0].programmes,
      }
    );
  }, [field]);

  const visibleProgrammes = useMemo(() => {
    return matchedCluster.programmes.filter((p) => {
      if (activeFieldPill !== "All" && p.field !== activeFieldPill) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.university.toLowerCase().includes(q) ||
          p.field.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [matchedCluster, activeFieldPill, search]);

  async function saveField(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextField = field.trim();
    if (!nextField) return;
    if (nextField === initialField) {
      setMessage("Matched Master's pathways updated.");
      return;
    }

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
      setMessage("Bachelor's field saved and pathways matched.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your field.");
    } finally {
      setSaving(false);
    }
  }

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
      setMessage(`Saved "${masterField}" to your Saved checklist.`);
      window.dispatchEvent(new Event("skulpply:saved-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save field.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Find Eligible Master's Pathways Card (Page 9) */}
      <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-bold text-foreground">
          Find Eligible Master&apos;s Pathways
        </h2>
        <form onSubmit={(e) => void saveField(e)} className="mt-4 grid gap-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <div>
            <label htmlFor="bachelors-field" className="mb-1.5 block text-[11px] font-semibold text-muted-foreground">
              Your Bachelor&apos;s Degree
            </label>
            <input
              id="bachelors-field"
              required
              maxLength={120}
              value={field}
              onChange={(e) => setField(e.target.value)}
              disabled={loading || saving}
              placeholder="e.g. BSc Physics"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-medium text-foreground"
            />
          </div>
          <div>
            <label htmlFor="nationality-input" className="mb-1.5 block text-[11px] font-semibold text-muted-foreground">
              Nationality / Eligibility
            </label>
            <input
              id="nationality-input"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-medium text-foreground"
            />
          </div>
          <div>
            <label htmlFor="region-input" className="mb-1.5 block text-[11px] font-semibold text-muted-foreground">
              Preferred Region
            </label>
            <input
              id="region-input"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-medium text-foreground"
            />
          </div>
          <button
            type="submit"
            disabled={loading || saving || !field.trim()}
            className="interactive-press rounded-xl bg-emerald px-5 py-2.5 text-xs font-bold text-[#071324] hover:bg-emerald/90 disabled:opacity-50"
          >
            {saving ? "Matching…" : "Match Fields →"}
          </button>
        </form>
      </section>

      {error && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-2xl border border-emerald/25 bg-emerald/10 p-4 text-xs text-emerald-800">
          {message}
        </p>
      )}

      {/* Clickable Matched Field Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveFieldPill("All")}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            activeFieldPill === "All"
              ? "border-emerald bg-emerald text-[#071324]"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          All Fields ({matchedCluster.programmes.length})
        </button>
        {matchedCluster.fields.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFieldPill(f)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeFieldPill === f
                ? "border-emerald bg-emerald text-[#071324]"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Matched Programmes Grid (Page 9) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-foreground">
            Matched Programmes{" "}
            <span className="ml-1 rounded-full border border-border bg-card px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
              {visibleProgrammes.length}
            </span>
          </h3>
          <Link
            href="/global/verified-basket"
            className="text-xs font-semibold text-emerald hover:underline"
          >
            Browse Verified Scholarships →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleProgrammes.map((prog) => (
            <article
              key={prog.id}
              className="card-lift flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-sm"
            >
              <div>
                <p className="text-xs font-semibold text-muted-foreground">
                  {prog.university}
                </p>
                <h4 className="mt-2 text-base font-bold leading-snug text-foreground">
                  {prog.title}
                </h4>

                <div className="mt-3 space-y-2 text-[11px]">
                  <div className="rounded-xl border border-border bg-background px-3 py-1.5 text-muted-foreground">
                    {prog.duration}
                  </div>
                  <div className="rounded-xl border border-emerald/25 bg-emerald/10 px-3 py-1.5 font-semibold text-emerald">
                    Matches {prog.scholarships} verified{" "}
                    {prog.scholarships === 1 ? "scholarship" : "scholarships"}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {prog.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-background px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-border pt-3.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProg(prog)}
                    className="interactive-press rounded-xl border border-border bg-background py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
                  >
                    View Requirements
                  </button>
                  <a
                    href={prog.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-press flex items-center justify-center gap-1 rounded-xl bg-emerald py-2 text-xs font-bold text-[#071324] hover:bg-emerald/90"
                  >
                    Official Portal ↗
                  </a>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savedFields.has(prog.title)}
                    onClick={() => void bookmarkMasterField(prog.title)}
                    className="text-[11px] font-semibold text-muted-foreground hover:text-emerald disabled:opacity-50"
                  >
                    {savedFields.has(prog.title) ? "✓ Saved" : "+ Save Pathway"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {selectedProg && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedProg(null)}
        >
          <div
            className="modal-transition w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald">
                  {selectedProg.university}
                </p>
                <h3 className="mt-1 text-base font-bold text-foreground">
                  {selectedProg.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProg(null)}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
              >
                Close
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-muted-foreground">
              <p>
                <strong className="text-foreground">Eligibility:</strong> {selectedProg.duration}
              </p>
              <p>
                <strong className="text-foreground">Funding:</strong> Matches {selectedProg.scholarships} verified scholarships in the Verified Opportunities Basket for {nationality}.
              </p>
              <a
                href={selectedProg.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex w-full items-center justify-center rounded-xl bg-emerald py-2.5 text-xs font-bold text-[#071324]"
              >
                Open Official University Portal ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
