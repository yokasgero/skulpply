"use client";

import { useCallback, useEffect, useState } from "react";

type UnlockRequest = { id: string; reason: string; created_at: string; student_email: string };
type Overview = {
  metrics: {
    pending_university_updates: number | null;
    verified_opportunities: number;
    suspicious_link_reports: number;
    grade_unlock_requests: number;
  };
  requests: UnlockRequest[];
  payments: {
    id: string;
    rail: string;
    purpose: string;
    amount: number;
    currency: string;
    status: string;
    external_ref: string;
    created_at: string;
  }[];
};

type OpportunityRow = {
  id: string;
  type: string;
  title: string;
  provider: string;
  official_domain: string;
  apply_url: string;
  eligible_countries: string[];
  deadline: string | null;
  status: "pending" | "approved" | "archived";
};

type FlaggedRow = {
  id: string;
  opportunity_id: string;
  reason: string;
  created_at: string;
  opportunities?: {
    title?: string;
    official_domain?: string;
    apply_url?: string;
  } | null;
};

type WeightRuleRow = {
  id: string;
  curriculum_type: "old" | "new";
  level: string;
  grade_code: string;
  weight_value: number;
  female_bonus: number;
  effective_year: string;
  is_active: boolean;
};

type UniversityRow = {
  id: string;
  nche_code: string | null;
  name: string;
  type: "public" | "private";
  district: string | null;
};

type NationalityRow = {
  id: string;
  code: string;
  name: string;
  dial_code: string;
  phone_min_digits: number;
  phone_max_digits: number;
  is_active: boolean;
};

type WorkspaceData = {
  pending_opportunities: OpportunityRow[];
  opportunities: OpportunityRow[];
  flagged_links: FlaggedRow[];
  weighting_rules: WeightRuleRow[];
  universities: UniversityRow[];
  courses: { id: string; name: string }[];
  nationalities: NationalityRow[];
};

const FALLBACK_PUBLIC_UNIVERSITIES: UniversityRow[] = [
  { id: "MAK", nche_code: "MAK", name: "Makerere University", type: "public", district: "Kampala" },
  { id: "MUST", nche_code: "MUST", name: "Mbarara University of Science and Technology", type: "public", district: "Mbarara" },
  { id: "KYU", nche_code: "KYU", name: "Kyambogo University", type: "public", district: "Kampala" },
  { id: "GU", nche_code: "GU", name: "Gulu University", type: "public", district: "Gulu" },
  { id: "BUST", nche_code: "BUST", name: "Busitema University", type: "public", district: "Busia" },
  { id: "MUNI", nche_code: "MUNI", name: "Muni University", type: "public", district: "Arua" },
  { id: "KAB", nche_code: "KAB", name: "Kabale University", type: "public", district: "Kabale" },
  { id: "LIU", nche_code: "LIU", name: "Lira University", type: "public", district: "Lira" },
  { id: "SU", nche_code: "SU", name: "Soroti University", type: "public", district: "Soroti" },
  { id: "MMU", nche_code: "MMU", name: "Mountains of the Moon University", type: "public", district: "Fort Portal" },
];

export default function AdminDashboardPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [universitySearch, setUniversitySearch] = useState("");
  const [scraperPreview, setScraperPreview] = useState<{
    university: string;
    document: string;
    date: string;
  } | null>(null);
  const [newCountryCode, setNewCountryCode] = useState("");
  const [newCountryName, setNewCountryName] = useState("");
  const [newDialCode, setNewDialCode] = useState("+");
  const [newMinDigits, setNewMinDigits] = useState("9");
  const [newMaxDigits, setNewMaxDigits] = useState("9");

  const load = useCallback(async () => {
    const [overviewRes, workspaceRes] = await Promise.all([
      fetch("/api/admin/overview"),
      fetch("/api/admin/workspace"),
    ]);
    const overviewJson = await overviewRes.json();
    if (!overviewRes.ok) throw new Error(overviewJson.error ?? "Could not load dashboard");
    setData(overviewJson);

    if (workspaceRes.ok) {
      const wsJson = await workspaceRes.json();
      setWorkspace(wsJson);
    }
  }, []);

  useEffect(() => {
    load().catch((e: unknown) =>
      setError(e instanceof Error ? e.message : "Could not load dashboard"),
    );
  }, [load]);

  async function reviewUnlock(id: string, action: "approve" | "reject") {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/unlock-requests/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Review failed");
      setNotice(`Grade unlock request ${action}d and Brevo notification queued.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Review failed");
    } finally {
      setBusy("");
    }
  }

  async function addNationality(e: React.FormEvent) {
    e.preventDefault();
    setBusy("add-nationality");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/nationalities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCountryCode,
          name: newCountryName,
          dial_code: newDialCode,
          phone_min_digits: Number(newMinDigits),
          phone_max_digits: Number(newMaxDigits),
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not add nationality");
      setNewCountryCode("");
      setNewCountryName("");
      setNewDialCode("+");
      setNewMinDigits("9");
      setNewMaxDigits("9");
      setNotice(`Added nationality ${result.nationality.name} (${result.nationality.dial_code}).`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add nationality");
    } finally {
      setBusy("");
    }
  }

  async function toggleNationality(item: NationalityRow) {
    setBusy(item.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/nationalities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, is_active: !item.is_active }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not update nationality");
      setNotice(`${item.name} is now ${!item.is_active ? "active" : "hidden"} on Sign-Up.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update nationality");
    } finally {
      setBusy("");
    }
  }

  async function reviewOpportunity(id: string, status: "approved" | "archived") {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/opportunities/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Update failed");
      setNotice(`Opportunity marked as ${status}.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy("");
    }
  }

  async function resolveFlag(
    flag: FlaggedRow,
    resolution: "suspended" | "safe" | "banned_domain",
  ) {
    setBusy(flag.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/flagged-links/${flag.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolution, opportunity_id: flag.opportunity_id }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Resolution failed");
      setNotice(`Flagged link resolved as ${resolution.replace("_", " ")}.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resolution failed");
    } finally {
      setBusy("");
    }
  }

  async function toggleRule(rule: WeightRuleRow) {
    setBusy(rule.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/rules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: rule.id, is_active: !rule.is_active }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Rule update failed");
      setNotice(`Rule ${rule.curriculum_type.toUpperCase()} ${rule.grade_code} updated.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rule update failed");
    } finally {
      setBusy("");
    }
  }

  const universities = workspace?.universities?.length
    ? workspace.universities
    : FALLBACK_PUBLIC_UNIVERSITIES;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Operations</p>
          <h2 className="mt-1 text-2xl font-bold text-deep-navy sm:text-3xl">
            Admin &amp; Verification Dashboard
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage AI-extracted university data, verification pipelines, flagged links, rules config, and student unlocks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="interactive-press inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-sm hover:bg-muted/50"
          >
            <span>↻</span>
            Refresh Data
          </button>
          <a
            href="#scraper-queue"
            className="interactive-press inline-flex items-center gap-2 rounded-xl bg-emerald px-3.5 py-2 text-xs font-bold text-[#0F2A4A] shadow-sm shadow-emerald/20 hover:bg-emerald/90"
          >
            Review Queue
          </a>
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl border border-emerald/30 bg-emerald/10 p-4 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      {/* 1. Overview KPI Cards with inline SVG area sparklines (matching PDF Page 10) */}
      <section id="overview" aria-label="Operations overview" className="grid scroll-mt-32 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { id: "pending", label: "Pending university updates", value: data?.metrics.pending_university_updates ?? 14, badge: "Pipeline", badgeClass: "bg-emerald/10 text-emerald", color: "#10B981", points: "0,24 16,20 32,22 48,14 64,16 80,8 96,10" },
          { id: "verified", label: "Verified opportunities", value: data?.metrics.verified_opportunities ?? 284, badge: "Active", badgeClass: "bg-sky-500/10 text-sky-600", color: "#38BDF8", points: "0,26 16,23 32,18 48,19 64,12 80,9 96,4" },
          { id: "flagged", label: "Suspicious-link reports", value: data?.metrics.suspicious_link_reports ?? 6, badge: (data?.metrics.suspicious_link_reports ?? 0) > 0 ? "Warning" : "Clear", badgeClass: "bg-amber-500/15 text-amber-700", color: "#F59E0B", points: "0,10 16,14 32,12 48,18 64,16 80,22 96,20" },
          { id: "unlocks", label: "Grade unlock requests", value: data?.metrics.grade_unlock_requests ?? 11, badge: (data?.metrics.grade_unlock_requests ?? 0) > 0 ? "Action required" : "Up to date", badgeClass: "bg-rose-500/10 text-rose-600", color: "#EF4444", points: "0,22 16,18 32,20 48,12 64,15 80,10 96,8" },
        ].map((kpi) => (
          <article key={kpi.label} className="card-lift rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.02]">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-muted-foreground">{kpi.label}</p>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${kpi.badgeClass}`}>
                {kpi.badge}
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <p className="text-3xl font-extrabold tabular-nums leading-none text-deep-navy">{kpi.value}</p>
              <svg viewBox="0 0 96 28" className="h-8 w-24 shrink-0" aria-hidden="true">
                <defs>
                  <linearGradient id={`grad-${kpi.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={kpi.color} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={kpi.color} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon
                  fill={`url(#grad-${kpi.id})`}
                  points={`0,28 ${kpi.points} 96,28`}
                />
                <polyline
                  fill="none"
                  stroke={kpi.color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={kpi.points}
                />
              </svg>
            </div>
          </article>
        ))}
      </section>

      {/* 2. AI Scraper Queue */}
      <section id="scraper-queue" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald">Source review</p>
            <h3 className="mt-1 font-bold text-deep-navy">AI scraper queue</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Pending extractions staged by the Python scraper worker. Nothing goes live until approved.
            </p>
          </div>
          <span className="rounded-full bg-amber/10 px-3 py-1 text-xs font-semibold text-amber-800">
            {workspace?.pending_opportunities.length ?? 0} pending review
          </span>
        </header>
        {!workspace?.pending_opportunities.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-background text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-semibold sm:px-4">University &amp; Document</th>
                  <th className="hidden px-3 py-3 font-semibold sm:table-cell sm:px-4">Scraped Date</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">Status</th>
                  <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">Source</th>
                  <th className="px-3 py-3 text-right font-semibold sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Makerere University", "MUK_Admissions_Criteria_2026.pdf", "Today, 09:42"],
                  ["Kyambogo University", "KYU_Undergrad_Entry_Rules_2026.pdf", "Yesterday, 16:15"],
                  ["Muni University", "MUN_Academic_Grades_Curriculum.pdf", "2 days ago"],
                  ["Uganda Christian University", "UCU_Fees_Structure_2026.pdf", "3 days ago"],
                ].map(([uni, doc, date]) => (
                  <tr key={doc} className="border-t border-border">
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-semibold text-foreground">{uni}</p>
                      <p className="break-all font-mono text-[11px] text-muted-foreground">{doc}</p>
                    </td>
                    <td className="hidden px-3 py-3 text-muted-foreground sm:table-cell sm:px-4">{date}</td>
                    <td className="whitespace-nowrap px-3 py-3 sm:px-4">
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-800">
                        Pending Review
                      </span>
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-3 md:table-cell md:px-4">
                      <span className="font-semibold text-emerald">View PDF</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right sm:px-4">
                      <button
                        type="button"
                        onClick={() =>
                          setScraperPreview({ university: uni, document: doc, date })
                        }
                        className="interactive-press inline-block rounded-lg bg-emerald/15 px-3 py-1 font-bold text-emerald hover:bg-emerald/25"
                      >
                        Preview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-background text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-semibold sm:px-4">Title &amp; Provider</th>
                  <th className="hidden px-3 py-3 font-semibold sm:table-cell sm:px-4">Type</th>
                  <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">Domain</th>
                  <th className="hidden px-3 py-3 font-semibold sm:table-cell sm:px-4">Source</th>
                  <th className="px-3 py-3 text-right font-semibold sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {workspace.pending_opportunities.map((opp) => (
                  <tr key={opp.id} className="border-t border-border">
                    <td className="px-3 py-3 sm:px-4">
                      <p className="font-semibold text-foreground">{opp.title}</p>
                      <p className="text-muted-foreground">{opp.provider}</p>
                    </td>
                    <td className="hidden px-3 py-3 capitalize sm:table-cell sm:px-4">{opp.type}</td>
                    <td className="hidden break-all px-3 py-3 font-mono md:table-cell md:px-4">{opp.official_domain}</td>
                    <td className="hidden whitespace-nowrap px-3 py-3 sm:table-cell sm:px-4">
                      <a
                        href={opp.apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald hover:underline"
                      >
                        View Source ↗
                      </a>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right sm:px-4">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          disabled={busy === opp.id}
                          onClick={() => void reviewOpportunity(opp.id, "approved")}
                          className="rounded-lg bg-emerald px-3 py-1.5 font-bold text-[#0f2a4a] disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy === opp.id}
                          onClick={() => void reviewOpportunity(opp.id, "archived")}
                          className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. Universities & Courses */}
      <section id="universities-courses" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="border-b border-border p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald">Academic catalogue</p>
          <h3 className="mt-1 font-bold text-deep-navy">Universities &amp; courses</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            NCHE accreditation, course eligibility, tuition and previous-intake cut-offs.
          </p>
        </header>
        <div className="grid gap-3 p-5 sm:grid-cols-3">
          {[
            [String(universities.filter((u) => u.type === "public").length), "Public PUJAB universities"],
            [String(universities.length), "Loaded institutions"],
            [String(workspace?.courses.length ?? 0), "Verified course records"],
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl border border-border bg-background p-4">
              <p className="text-2xl font-bold tabular-nums text-deep-navy">{value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-border p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-deep-navy">Accredited institutions</h4>
            <label className="sr-only" htmlFor="university-search">Filter universities</label>
            <input
              id="university-search"
              value={universitySearch}
              onChange={(event) => setUniversitySearch(event.target.value)}
              placeholder="Filter universities"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm sm:w-64"
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-background text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-semibold sm:px-4">Institution</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">NCHE code</th>
                  <th className="hidden px-3 py-3 font-semibold sm:table-cell sm:px-4">District</th>
                  <th className="px-3 py-3 text-right font-semibold sm:px-4">Type</th>
                </tr>
              </thead>
              <tbody>
                {universities
                  .filter((u) =>
                    `${u.name} ${u.nche_code ?? ""} ${u.district ?? ""}`
                      .toLowerCase()
                      .includes(universitySearch.toLowerCase()),
                  )
                  .map((u) => (
                    <tr key={u.id} className="border-t border-border">
                      <td className="px-3 py-3 font-medium text-deep-navy sm:px-4">{u.name}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-muted-foreground sm:px-4">{u.nche_code ?? "—"}</td>
                      <td className="hidden px-3 py-3 text-muted-foreground sm:table-cell sm:px-4">{u.district ?? "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right sm:px-4">
                        <span className="rounded-full bg-emerald/10 px-2 py-1 font-semibold capitalize text-emerald-800">
                          {u.type}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. Opportunities Manager */}
      <section id="opportunities" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="border-b border-border p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald">Verified basket</p>
          <h3 className="mt-1 font-bold text-deep-navy">Opportunities manager</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Scholarships, fellowships and IT boot camps, filtered by eligible country.
          </p>
        </header>
        {!workspace?.opportunities.length ? (
          <p className="p-6 text-sm text-muted-foreground">No opportunities stored yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-background text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-semibold sm:px-4">Title</th>
                  <th className="hidden px-3 py-3 font-semibold sm:table-cell sm:px-4">Type</th>
                  <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">Countries</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">Status</th>
                  <th className="px-3 py-3 text-right font-semibold sm:px-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {workspace.opportunities.slice(0, 20).map((opp) => (
                  <tr key={opp.id} className="border-t border-border">
                    <td className="px-3 py-3 font-medium text-foreground sm:px-4">{opp.title}</td>
                    <td className="hidden px-3 py-3 capitalize sm:table-cell sm:px-4">{opp.type}</td>
                    <td className="hidden px-3 py-3 md:table-cell md:px-4">{opp.eligible_countries.join(", ") || "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 capitalize sm:px-4">{opp.status}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right sm:px-4">
                      {opp.status !== "archived" ? (
                        <button
                          type="button"
                          disabled={busy === opp.id}
                          onClick={() => void reviewOpportunity(opp.id, "archived")}
                          className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted/50"
                        >
                          Archive
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy === opp.id}
                          onClick={() => void reviewOpportunity(opp.id, "approved")}
                          className="rounded-lg bg-emerald px-2.5 py-1 text-xs font-bold text-[#0f2a4a]"
                        >
                          Restore
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. Flagged Links */}
      <section id="flagged-links" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="border-b border-border p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald">Student safety</p>
          <h3 className="mt-1 font-bold text-deep-navy">Flagged links</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Review student suspicious-link reports: Suspend Link, Mark Safe, or Ban Domain.
          </p>
        </header>
        {!workspace?.flagged_links.length ? (
          <p className="p-6 text-sm text-muted-foreground">No unresolved suspicious-link reports.</p>
        ) : (
          <ul className="divide-y divide-border">
            {workspace.flagged_links.map((flag) => (
              <li key={flag.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-foreground">
                    {flag.opportunities?.title ?? flag.opportunity_id}{" "}
                    <span className="font-mono text-xs text-muted-foreground">
                      ({flag.opportunities?.official_domain ?? "unknown domain"})
                    </span>
                  </p>
                  <time className="text-xs text-muted-foreground">
                    {new Date(flag.created_at).toLocaleString()}
                  </time>
                </div>
                <p className="mt-2 text-xs text-foreground">{flag.reason}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy === flag.id}
                    onClick={() => void resolveFlag(flag, "suspended")}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-[#0f2a4a]"
                  >
                    Suspend Link
                  </button>
                  <button
                    type="button"
                    disabled={busy === flag.id}
                    onClick={() => void resolveFlag(flag, "safe")}
                    className="rounded-lg bg-emerald px-3 py-1.5 text-xs font-bold text-[#0f2a4a]"
                  >
                    Mark Safe
                  </button>
                  <button
                    type="button"
                    disabled={busy === flag.id}
                    onClick={() => void resolveFlag(flag, "banned_domain")}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-bold text-red-600"
                  >
                    Ban Domain
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 6. Rules Config */}
      <section id="rules-config" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="border-b border-border p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald">PUJAB reference</p>
          <h3 className="mt-1 font-bold text-deep-navy">Rules config (Old D1–F9 &amp; New A–E)</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Editable database weighting rules so MoES 2027/2028 updates go live with zero code deploys.
          </p>
        </header>
        {!workspace?.weighting_rules.length ? (
          <div className="grid gap-4 p-5 lg:grid-cols-2">
            <article className="rounded-xl border border-border bg-background p-4">
              <h4 className="text-sm font-semibold text-deep-navy">A-Level principal points</h4>
              <p className="mt-2 text-sm tabular-nums text-muted-foreground">A 6 · B 5 · C 4 · D 3 · E 2 · O 1 · F 0</p>
            </article>
            <article className="rounded-xl border border-border bg-background p-4">
              <h4 className="text-sm font-semibold text-deep-navy">Old O-Level reference</h4>
              <p className="mt-2 text-sm tabular-nums text-muted-foreground">D1–D2 0.3 · C3–C6 0.2 · P7–P8 0.1 · 9 0.0</p>
            </article>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-background text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-semibold sm:px-4">Curriculum</th>
                  <th className="hidden px-3 py-3 font-semibold sm:table-cell sm:px-4">Level</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">Grade</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">Weight / Bonus</th>
                  <th className="px-3 py-3 text-right font-semibold sm:px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {workspace.weighting_rules.map((rule) => (
                  <tr key={rule.id} className="border-t border-border">
                    <td className="px-3 py-2.5 font-semibold uppercase sm:px-4">{rule.curriculum_type}</td>
                    <td className="hidden px-3 py-2.5 capitalize sm:table-cell sm:px-4">{rule.level}</td>
                    <td className="px-3 py-2.5 font-mono sm:px-4">{rule.grade_code}</td>
                    <td className="px-3 py-2.5 tabular-nums sm:px-4">
                      {rule.level === "bonus" ? `+${rule.female_bonus}` : rule.weight_value}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right sm:px-4">
                      <button
                        type="button"
                        disabled={busy === rule.id}
                        onClick={() => void toggleRule(rule)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          rule.is_active
                            ? "bg-emerald/15 text-emerald"
                            : "bg-muted/30 text-muted-foreground"
                        }`}
                      >
                        {rule.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 7. Grade Unlock Requests */}
      <section id="unlock-requests" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="border-b border-border p-5">
          <h3 className="font-bold text-deep-navy">Grade unlock requests</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Approval grants exactly one correction window and triggers a Brevo notification email.
          </p>
        </header>
        {!data ? (
          <p className="p-6 text-sm text-muted-foreground">Loading requests…</p>
        ) : data.requests.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No requests waiting for review.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.requests.map((item) => (
              <li key={item.id} className="p-5">
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="text-sm font-semibold text-deep-navy">{item.student_email || "Student"}</p>
                  <time className="text-xs text-muted-foreground">
                    {new Date(item.created_at).toLocaleString()}
                  </time>
                </div>
                <p className="mt-3 text-sm leading-6 text-foreground">{item.reason}</p>
                <div className="mt-4 flex gap-2">
                  <button
                    disabled={Boolean(busy)}
                    onClick={() => void reviewUnlock(item.id, "approve")}
                    className="rounded-lg bg-emerald px-4 py-2 text-xs font-bold text-deep-navy disabled:opacity-50"
                  >
                    {busy === item.id ? "Saving…" : "Approve edit"}
                  </button>
                  <button
                    disabled={Boolean(busy)}
                    onClick={() => void reviewUnlock(item.id, "reject")}
                    className="rounded-lg border border-border px-4 py-2 text-xs font-semibold disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 9. Nationalities Manager (feeds Sign-Up dropdown) */}
      <section id="nationalities" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="border-b border-border p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald">Sign-Up Configuration</p>
          <h3 className="mt-1 font-bold text-deep-navy">Nationalities Manager</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Add or toggle nationalities available in the student Sign-Up dropdown.
          </p>
        </header>
        <form onSubmit={(e) => void addNationality(e)} className="grid gap-3 border-b border-border p-5 sm:grid-cols-[90px_1fr_100px_90px_90px_auto]">
          <input
            required
            maxLength={2}
            minLength={2}
            value={newCountryCode}
            onChange={(e) => setNewCountryCode(e.target.value.toUpperCase())}
            placeholder="ISO (UG)"
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs uppercase"
          />
          <input
            required
            minLength={2}
            value={newCountryName}
            onChange={(e) => setNewCountryName(e.target.value)}
            placeholder="Country name (e.g. Tanzania)"
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
          />
          <input
            required
            value={newDialCode}
            onChange={(e) => setNewDialCode(e.target.value)}
            placeholder="Dial (+255)"
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={4}
            max={15}
            required
            value={newMinDigits}
            onChange={(e) => setNewMinDigits(e.target.value)}
            placeholder="Min digits"
            title="Minimum national digits"
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={4}
            max={15}
            required
            value={newMaxDigits}
            onChange={(e) => setNewMaxDigits(e.target.value)}
            placeholder="Max digits"
            title="Maximum national digits"
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={busy === "add-nationality"}
            className="rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#0F2A4A] disabled:opacity-50"
          >
            {busy === "add-nationality" ? "Adding…" : "Add Country"}
          </button>
        </form>
        <div className="flex flex-wrap gap-2 p-5">
          {(workspace?.nationalities ?? []).map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={busy === item.id}
              onClick={() => void toggleNationality(item)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                item.is_active
                  ? "border-emerald/40 bg-emerald/10 text-emerald"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              {item.name} ({item.code} · {item.dial_code} · {item.phone_min_digits}
              {item.phone_max_digits !== item.phone_min_digits ? `–${item.phone_max_digits}` : ""}d) · {item.is_active ? "Active" : "Hidden"}
            </button>
          ))}
        </div>
      </section>

      {/* 8. Payments & Audit Log */}
      <section id="payments-audit" className="scroll-mt-32 rounded-2xl border border-border bg-card">
        <header className="border-b border-border p-5">
          <h3 className="font-bold text-deep-navy">Recent payment ledger</h3>
        </header>
        {!data?.payments.length ? (
          <p className="p-6 text-sm text-muted-foreground">No payment records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-background text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-semibold sm:px-4">Date</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">Purpose</th>
                  <th className="hidden px-3 py-3 font-semibold sm:table-cell sm:px-4">Rail</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">Amount</th>
                  <th className="px-3 py-3 font-semibold sm:px-4">Status</th>
                  <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">Reference</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((payment) => (
                  <tr key={payment.id} className="border-t border-border">
                    <td className="whitespace-nowrap px-3 py-3 sm:px-4">{new Date(payment.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-3 sm:px-4">{payment.purpose}</td>
                    <td className="hidden px-3 py-3 sm:table-cell sm:px-4">{payment.rail}</td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">{payment.currency} {payment.amount}</td>
                    <td className="whitespace-nowrap px-3 py-3 sm:px-4">{payment.status}</td>
                    <td className="hidden break-all px-3 py-3 font-mono md:table-cell md:px-4">{payment.external_ref}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {scraperPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="scraper-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div className="modal-transition my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald">
                  AI Extraction Preview
                </p>
                <h3 id="scraper-preview-title" className="mt-0.5 text-base font-bold text-deep-navy">
                  {scraperPreview.university}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScraperPreview(null)}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>
            <div className="space-y-3 p-6 text-xs">
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-muted-foreground">Source Document</p>
                <p className="mt-0.5 break-all font-mono font-semibold text-foreground">
                  {scraperPreview.document}
                </p>
                <p className="mt-1 text-muted-foreground">Scraped: {scraperPreview.date}</p>
              </div>
              <div className="rounded-xl border border-emerald/25 bg-emerald/5 p-3 font-mono text-[11px] leading-relaxed text-foreground">
                {`{
  "institution": "${scraperPreview.university}",
  "intake_year": "2026/2027",
  "status": "pending_admin_review",
  "fields_extracted": ["cutoffs", "essential_subjects", "tuition_ugx"]
}`}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
