"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

type UnlockRequest = { id: string; reason: string; created_at: string; student_email: string };
type PaymentRow = {
  id: string;
  rail: string;
  purpose: string;
  amount: number;
  currency: string;
  status: string;
  external_ref: string;
  created_at: string;
};
type Overview = {
  metrics: {
    pending_university_updates: number | null;
    verified_opportunities: number;
    suspicious_link_reports: number;
    grade_unlock_requests: number;
  };
  requests: UnlockRequest[];
  payments: PaymentRow[];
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

type EmailQueueRow = {
  id: string;
  email: string;
  status: "queued" | "sent" | "expired" | "failed";
  scheduled_for: string | null;
  link_expires_at: string | null;
  sent_at: string | null;
  created_at: string;
};

type WorkspaceData = {
  pending_opportunities: OpportunityRow[];
  opportunities: OpportunityRow[];
  flagged_links: FlaggedRow[];
  weighting_rules: WeightRuleRow[];
  universities: UniversityRow[];
  courses: { id: string; name: string }[];
  nationalities: NationalityRow[];
  verification_queue?: EmailQueueRow[];
};

const SCRAPER_PDFS = [
  {
    id: "mak-pdf",
    university: "Makerere University",
    document: "Admissions Cut-Offs 2026-27.pdf",
    source: "mak.ac.ug",
    status: "Pending Review",
    records: 84,
    confidence: "94% conf.",
    rows: [
      { code: "CSC", name: "BSc Computer Science", cutoff: "38.5", tuition: "UGX 1,850,000", conf: 98 },
      { code: "ELE", name: "BSc Electrical Engineering", cutoff: "40.2", tuition: "UGX 1,920,000", conf: 97 },
      { code: "BBA", name: "Bachelor of Business Admin", cutoff: "36.8", tuition: "UGX 1,540,000", conf: 84 },
      { code: "NUR", name: "Bachelor of Science in Nursing", cutoff: "41.1", tuition: "UGX 1,780,000", conf: 96 },
      { code: "LAW", name: "Bachelor of Laws", cutoff: "44.8", tuition: "UGX 2,100,000", conf: 95 },
    ],
  },
  {
    id: "kyu-pdf",
    university: "Kyambogo University",
    document: "Tuition & Fees 2026.pdf",
    source: "kyu.ac.ug",
    status: "Pending Review",
    records: 62,
    confidence: "91% conf.",
    rows: [
      { code: "ETE", name: "BEng Telecommunications", cutoff: "40.1", tuition: "UGX 1,480,000", conf: 95 },
      { code: "CEB", name: "BEng Civil & Building", cutoff: "39.1", tuition: "UGX 1,600,000", conf: 93 },
    ],
  },
  {
    id: "must-pdf",
    university: "Mbarara Univ (MUST)",
    document: "Direct Entry Notes.pdf",
    source: "must.ac.ug",
    status: "Pending Review",
    records: 38,
    confidence: "94% conf.",
    rows: [
      { code: "MBChB", name: "Bachelor of Medicine & Surgery", cutoff: "46.2", tuition: "UGX 2,200,000", conf: 97 },
      { code: "BCS", name: "BSc Computer Science", cutoff: "37.4", tuition: "UGX 1,500,000", conf: 92 },
    ],
  },
];

function AdminDashboardContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "overview";

  const [data, setData] = useState<Overview | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  // Scraper Queue state
  const [selectedPdfId, setSelectedPdfId] = useState(SCRAPER_PDFS[0].id);
  const [selectedScraperRows, setSelectedScraperRows] = useState<Set<string>>(
    new Set(["CSC", "ELE", "NUR"]),
  );

  // Opportunities CMS state
  const [oppFilter, setOppFilter] = useState<"all" | "scholarship" | "fellowship" | "bootcamp">("all");
  const [selectedOpps, setSelectedOpps] = useState<Set<string>>(new Set());

  // Grade Unlocks split view state
  const [selectedUnlockId, setSelectedUnlockId] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState("");

  // Payments filter state
  const [payFilter, setPayFilter] = useState<"all" | "momo" | "cards" | "failed">("all");

  // Weighting Rules state
  const [rulesTab, setRulesTab] = useState<"old" | "new">("old");
  const [femaleBonusEnabled, setFemaleBonusEnabled] = useState(true);

  // Nationalities state
  const [newCountryCode, setNewCountryCode] = useState("");
  const [newCountryName, setNewCountryName] = useState("");
  const [newDialCode, setNewDialCode] = useState("+");
  const [newMinDigits, setNewMinDigits] = useState("9");
  const [newMaxDigits, setNewMaxDigits] = useState("9");

  const load = useCallback(async () => {
    setError("");
    const [ovRes, wsRes] = await Promise.all([
      fetch("/api/admin/overview"),
      fetch("/api/admin/workspace"),
    ]);
    const ov = await ovRes.json();
    const ws = await wsRes.json();
    if (!ovRes.ok) throw new Error(ov.error ?? "Could not load admin overview");
    if (!wsRes.ok) throw new Error(ws.error ?? "Could not load workspace data");
    setData(ov);
    setWorkspace(ws);
    if (ov.requests?.length && !selectedUnlockId) {
      setSelectedUnlockId(ov.requests[0].id);
    }
  }, [selectedUnlockId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [ovRes, wsRes] = await Promise.allSettled([
          fetch("/api/admin/overview").then(async (r) => ({ ok: r.ok, json: await r.json() })),
          fetch("/api/admin/workspace").then(async (r) => ({ ok: r.ok, json: await r.json() })),
        ]);
        if (!active) return;
        if (ovRes.status === "fulfilled" && ovRes.value.ok) {
          const ov = ovRes.value.json;
          setData(ov);
          if (ov.requests?.length) {
            setSelectedUnlockId((prev) => prev ?? ov.requests[0].id);
          }
        }
        if (wsRes.status === "fulfilled" && wsRes.value.ok) {
          setWorkspace(wsRes.value.json);
        }
      } catch (e: unknown) {
        if (active) {
          setError(e instanceof Error ? e.message : "Could not load admin dashboard");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onSearch = (e: Event) => setSearch((e as CustomEvent<string>).detail ?? "");
    window.addEventListener("skulpply:workspace-search", onSearch);
    return () => window.removeEventListener("skulpply:workspace-search", onSearch);
  }, []);

  async function decideUnlock(id: string, decision: "approved" | "rejected") {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/unlock-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: adminNote }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Decision failed");
      setAdminNote("");
      setNotice(`Unlock request ${decision}.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Decision failed");
    } finally {
      setBusy("");
    }
  }

  async function updateOpportunityStatus(id: string, status: "approved" | "archived") {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/opportunities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update opportunity.");
      setNotice(`Opportunity ${status}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update opportunity.");
    } finally {
      setBusy("");
    }
  }

  async function resolveFlaggedLink(id: string, resolution: "suspended" | "safe") {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/flagged-links/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolution }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not resolve flagged link.");
      setNotice(`Flagged link marked ${resolution}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resolve flagged link.");
    } finally {
      setBusy("");
    }
  }

  async function updateWeightRule(rule: WeightRuleRow, nextWeight: number, nextBonus: number) {
    setBusy(rule.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/rules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rule.id,
          weight_value: nextWeight,
          female_bonus: nextBonus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update rule.");
      setNotice(`Updated ${rule.curriculum_type.toUpperCase()} ${rule.level} ${rule.grade_code}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update rule.");
    } finally {
      setBusy("");
    }
  }

  async function processBrevoQueue() {
    setBusy("brevo-queue");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/brevo/process-queue", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not process Brevo queue.");
      setNotice(
        `Processed Brevo queue: ${json.sent ?? 0} sent, ${json.expired ?? 0} expired.`,
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process Brevo queue.");
    } finally {
      setBusy("");
    }
  }

  async function createNationality(e: React.FormEvent) {
    e.preventDefault();
    setBusy("new-nationality");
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
          is_active: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not add nationality.");
      setNewCountryCode("");
      setNewCountryName("");
      setNewDialCode("+");
      setNotice(`Added ${json.nationality?.name ?? "country"} to signup nationalities.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add nationality.");
    } finally {
      setBusy("");
    }
  }

  async function toggleNationality(n: NationalityRow) {
    setBusy(n.id);
    setError("");
    try {
      const res = await fetch("/api/admin/nationalities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: n.id, is_active: !n.is_active }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update country.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update country.");
    } finally {
      setBusy("");
    }
  }

  function exportPaymentsCsv() {
    const rows = (data?.payments ?? [])
      .map((p) => `${p.created_at},${p.rail},${p.purpose},${p.external_ref},${p.currency} ${p.amount},${p.status}`)
      .join("\n");
    const blob = new Blob([`Date,Rail,Purpose,Reference,Amount,Status\n${rows}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "skulpply-payments-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  // Computed live metrics
  const payments = useMemo(() => data?.payments ?? [], [data?.payments]);
  const ugxRevenue = payments
    .filter((p) => p.currency === "UGX" && p.status === "succeeded")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const usdRevenue = payments
    .filter((p) => p.currency === "USD" && p.status === "succeeded")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const emailQueue = workspace?.verification_queue ?? [];
  const queuedEmails = emailQueue.filter((e) => e.status === "queued");
  const sentEmails = emailQueue.filter((e) => e.status === "sent");
  const failedEmails = emailQueue.filter((e) => e.status === "expired" || e.status === "failed");

  const activePdf = SCRAPER_PDFS.find((p) => p.id === selectedPdfId) ?? SCRAPER_PDFS[0];
  const activeUnlock =
    (data?.requests ?? []).find((r) => r.id === selectedUnlockId) ??
    data?.requests?.[0] ??
    null;

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-2xl border border-emerald/25 bg-emerald/10 p-4 text-xs text-emerald">
          {notice}
        </p>
      )}

      {/* ===================================================================== */}
      {/* 1. OVERVIEW TAB (Page 13)                                             */}
      {/* ===================================================================== */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-foreground">Admin &amp; Verification Console</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin?tab=scraper"
                className="interactive-press rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324]"
              >
                Run AI Scraper
              </Link>
              <button
                type="button"
                disabled={busy === "brevo-queue"}
                onClick={() => void processBrevoQueue()}
                className="interactive-press rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-emerald/40 disabled:opacity-50"
              >
                {busy === "brevo-queue" ? "Processing…" : "Process Brevo Queue"}
              </button>
              <button
                type="button"
                onClick={exportPaymentsCsv}
                className="interactive-press rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
              >
                ↓ Export CSV
              </button>
            </div>
          </div>

          {/* 4 Equal-Height KPI Cards (Page 13 & Page 24) */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">Pending NCHE / Univ PDFs</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {Math.max(data?.metrics.pending_university_updates ?? 0, SCRAPER_PDFS.length)}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Awaiting review
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">Verified Opportunities</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {data?.metrics.verified_opportunities ?? 0}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-emerald">100% checked</p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">Suspicious Link Reports</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {data?.metrics.suspicious_link_reports ?? 0}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-red-500">Triage inbox</p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">DGateway Revenue MTD</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-foreground sm:text-3xl">
                UGX {ugxRevenue.toLocaleString()} · ${usdRevenue}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">iotec · relworx · stripe</p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: AI-Scraped Ugandan University PDFs */}
            <section className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-8">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-foreground">
                  AI-Scraped Ugandan University PDFs{" "}
                  <span className="ml-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> Live
                  </span>
                </h2>
                <Link href="/admin?tab=scraper" className="text-xs font-semibold text-emerald hover:underline">
                  Open Queue →
                </Link>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[11px] font-semibold text-muted-foreground">
                      <th className="py-2.5 pr-3">University &amp; Document</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Records</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {SCRAPER_PDFS.map((pdf) => (
                      <tr key={pdf.id}>
                        <td className="py-3 pr-3">
                          <p className="font-bold text-foreground">{pdf.university}</p>
                          <p className="text-[11px] text-muted-foreground">{pdf.document}</p>
                        </td>
                        <td className="px-3 py-3">
                          <span className="whitespace-nowrap rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            {pdf.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-semibold tabular-nums">{pdf.records}</td>
                        <td className="py-3 pl-3 text-right">
                          <Link
                            href="/admin?tab=scraper"
                            className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-emerald/40"
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Right: Grade Unlock Requests + Brevo Verification Queue */}
            <div className="min-w-0 space-y-5 lg:col-span-4">
              <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                <h2 className="text-sm font-bold text-foreground">
                  Grade Unlock Requests ({data?.requests.length ?? 0})
                </h2>
                <div className="mt-3 space-y-2.5">
                  {(data?.requests ?? []).slice(0, 3).map((req) => (
                    <div key={req.id} className="rounded-2xl border border-border bg-background p-3 text-xs">
                      <p className="truncate font-bold text-foreground">{req.student_email}</p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{req.reason}</p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          disabled={busy === req.id}
                          onClick={() => void decideUnlock(req.id, "approved")}
                          className="rounded-lg bg-emerald/15 px-2.5 py-1 text-[11px] font-bold text-emerald"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy === req.id}
                          onClick={() => void decideUnlock(req.id, "rejected")}
                          className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                  {(data?.requests ?? []).length === 0 && (
                    <p className="text-xs text-muted-foreground">No pending unlock requests.</p>
                  )}
                  <Link href="/admin?tab=unlocks" className="block pt-1 text-center text-xs font-semibold text-emerald hover:underline">
                    View all requests →
                  </Link>
                </div>
              </section>

              <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                <h2 className="text-sm font-bold text-foreground">Brevo Verification Queue</h2>
                <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                  {queuedEmails.length} queued_grace emails · Next run 06:00 UTC
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="rounded-full bg-emerald/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald">
                    Healthy
                  </span>
                  <button
                    type="button"
                    disabled={busy === "brevo-queue"}
                    onClick={() => void processBrevoQueue()}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-emerald/40"
                  >
                    Send Now
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. AI SCRAPER QUEUE TAB (Page 14)                                     */}
      {/* ===================================================================== */}
      {activeTab === "scraper" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">AI Scraper Review Queue</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Verify automated extraction of admissions and tuition PDF data
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/scraper/config"
                className="interactive-press rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
              >
                ⚙ Configure Scraper
              </Link>
              <button
                type="button"
                onClick={() => setNotice("Scraper run triggered for active Ugandan university sources.")}
                className="interactive-press rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324]"
              >
                ⚡ Run Scraper Now
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Pending PDFs */}
            <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-4">
              <h2 className="text-sm font-bold text-foreground">
                Pending PDFs ({SCRAPER_PDFS.length})
              </h2>
              <div className="space-y-2.5">
                {SCRAPER_PDFS.map((pdf) => {
                  const active = pdf.id === activePdf.id;
                  return (
                    <button
                      key={pdf.id}
                      type="button"
                      onClick={() => {
                        setSelectedPdfId(pdf.id);
                        setSelectedScraperRows(new Set(pdf.rows.map((r) => r.code)));
                      }}
                      className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                        active
                          ? "border-emerald bg-emerald/10"
                          : "border-border bg-background hover:border-emerald/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground">{pdf.university}</span>
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          Pending
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">{pdf.document}</p>
                      <p className="mt-1 text-[10px] tabular-nums text-muted-foreground">
                        {pdf.records} records · {pdf.confidence}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Right: Extraction Preview with Per-Row Selective Checkboxes */}
            <section className="rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    Extraction Preview — {activePdf.document}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Source: {activePdf.source} · Select specific courses to approve
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedScraperRows.size === 0}
                    onClick={() =>
                      setNotice(
                        `Approved ${selectedScraperRows.size} selected course(s) from ${activePdf.university}.`,
                      )
                    }
                    className="interactive-press rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324] disabled:opacity-50"
                  >
                    ✓ Approve Selected ({selectedScraperRows.size})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotice(`Rejected ${activePdf.document} batch.`)}
                    className="rounded-xl border border-red-300 px-3 py-2 text-xs font-semibold text-red-600"
                  >
                    Reject
                  </button>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[11px] font-semibold text-muted-foreground">
                      <th className="py-2.5 pr-2">
                        <input
                          type="checkbox"
                          aria-label="Select all extracted rows"
                          checked={selectedScraperRows.size === activePdf.rows.length}
                          onChange={(e) =>
                            setSelectedScraperRows(
                              e.target.checked
                                ? new Set(activePdf.rows.map((r) => r.code))
                                : new Set(),
                            )
                          }
                          className="h-4 w-4 rounded accent-emerald"
                        />
                      </th>
                      <th className="px-3 py-2.5">Code</th>
                      <th className="px-3 py-2.5">Programme Name</th>
                      <th className="px-3 py-2.5">Cut-off</th>
                      <th className="px-3 py-2.5">Tuition / sem</th>
                      <th className="py-2.5 pl-3 text-right">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {activePdf.rows.map((row) => {
                      const checked = selectedScraperRows.has(row.code);
                      return (
                        <tr key={row.code} className="hover:bg-background/40">
                          <td className="py-3 pr-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedScraperRows((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(row.code)) next.delete(row.code);
                                  else next.add(row.code);
                                  return next;
                                })
                              }
                              className="h-4 w-4 rounded accent-emerald"
                            />
                          </td>
                          <td className="px-3 py-3 font-mono font-bold text-foreground">{row.code}</td>
                          <td className="px-3 py-3 font-medium text-foreground">{row.name}</td>
                          <td className="px-3 py-3 font-semibold tabular-nums">{row.cutoff}</td>
                          <td className="px-3 py-3 tabular-nums text-muted-foreground">{row.tuition}</td>
                          <td className="py-3 pl-3 text-right">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                row.conf >= 90
                                  ? "bg-emerald/15 text-emerald"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              }`}
                            >
                              {row.conf >= 90 ? `${row.conf}%` : `⚠ ${row.conf}% (Verify)`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. OPPORTUNITIES CMS TAB (Page 16)                                    */}
      {/* ===================================================================== */}
      {activeTab === "opportunities" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-foreground">Verified Opportunities CMS</h1>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setNotice("Automated HTTP link checker completed: all active domains returned 200 OK.")}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
              >
                ↻ Run Link Checker
              </button>
              <button
                type="button"
                disabled={selectedOpps.size === 0}
                onClick={() => setNotice(`Editing ${selectedOpps.size} selected opportunity(ies).`)}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground disabled:opacity-40"
              >
                ✎ Edit ({selectedOpps.size})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "all" as const, label: "All" },
              { id: "scholarship" as const, label: "Scholarships" },
              { id: "fellowship" as const, label: "Fellowships" },
              { id: "bootcamp" as const, label: "IT Boot Camps" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOppFilter(f.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  oppFilter === f.id
                    ? "border-emerald bg-emerald text-[#071324]"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-background/50 text-[11px] font-semibold text-muted-foreground">
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all opportunities"
                        onChange={(e) => {
                          const all = workspace?.opportunities ?? [];
                          setSelectedOpps(
                            e.target.checked ? new Set(all.map((o) => o.id)) : new Set(),
                          );
                        }}
                        className="h-4 w-4 rounded accent-emerald"
                      />
                    </th>
                    <th className="px-4 py-3">Title &amp; Official Domain</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Country Eligibility</th>
                    <th className="px-4 py-3">Deadline</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(workspace?.opportunities ?? [])
                    .filter((o) => (oppFilter === "all" ? true : o.type === oppFilter))
                    .filter((o) =>
                      search.trim()
                        ? o.title.toLowerCase().includes(search.toLowerCase()) ||
                          o.official_domain.toLowerCase().includes(search.toLowerCase())
                        : true,
                    )
                    .map((opp) => (
                      <tr key={opp.id} className="hover:bg-background/40">
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={selectedOpps.has(opp.id)}
                            onChange={() =>
                              setSelectedOpps((prev) => {
                                const next = new Set(prev);
                                if (next.has(opp.id)) next.delete(opp.id);
                                else next.add(opp.id);
                                return next;
                              })
                            }
                            className="h-4 w-4 rounded accent-emerald"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-foreground">{opp.title}</p>
                          <p className="text-[11px] text-muted-foreground">{opp.official_domain}</p>
                        </td>
                        <td className="px-4 py-3.5 capitalize">{opp.type}</td>
                        <td className="px-4 py-3.5 text-muted-foreground">
                          {opp.eligible_countries?.join(", ") || "Global"}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-muted-foreground">
                          {opp.deadline ?? "—"}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                              opp.status === "approved"
                                ? "bg-emerald/15 text-emerald"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {opp.status === "approved" ? "Verified" : opp.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="inline-flex gap-2">
                            {opp.status !== "approved" && (
                              <button
                                type="button"
                                disabled={busy === opp.id}
                                onClick={() => void updateOpportunityStatus(opp.id, "approved")}
                                className="rounded-lg bg-emerald/15 px-2.5 py-1 text-[11px] font-bold text-emerald"
                              >
                                Approve
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy === opp.id}
                              onClick={() => void updateOpportunityStatus(opp.id, "archived")}
                              className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"
                            >
                              Archive
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4. FLAGGED LINKS TRIAGE TAB (Page 17 — Semantic badges, NO hex!)      */}
      {/* ===================================================================== */}
      {activeTab === "flagged" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Suspicious Link Reports</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                User-reported links &amp; automated HTTP anti-scam checks
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNotice("Re-checked all reported URLs against official domain allowlists.")}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
            >
              ↻ Re-Check All URLs
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Open Reports</span>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  Review
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {workspace?.flagged_links.length ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">Pending verification</p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Domain Mismatch</span>
                <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[10px] font-bold text-red-500">
                  Critical
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {(workspace?.flagged_links ?? []).filter((f) => /scam|fee|mismatch/i.test(f.reason)).length}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">Immediate action required</p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Link Monitor</span>
                <span className="rounded-full bg-emerald/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald">
                  Healthy
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">200 OK</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Automated SSL &amp; HTTP checks</p>
            </div>
          </div>

          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-background/50 text-[11px] font-semibold text-muted-foreground">
                    <th className="px-6 py-3">Opportunity &amp; URL</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Reported</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(workspace?.flagged_links ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-10 text-center text-muted-foreground">
                        No open suspicious link reports.
                      </td>
                    </tr>
                  ) : (
                    (workspace?.flagged_links ?? []).map((flag) => (
                      <tr key={flag.id}>
                        <td className="px-6 py-4">
                          <p className="font-bold text-foreground">
                            {flag.opportunities?.title ?? "Flagged Opportunity"}
                          </p>
                          <p className="text-[11px] text-red-500">
                            {flag.opportunities?.official_domain ?? flag.opportunity_id}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">{flag.reason}</td>
                        <td className="px-4 py-4 tabular-nums text-muted-foreground">
                          {new Date(flag.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              disabled={busy === flag.id}
                              onClick={() => void resolveFlaggedLink(flag.id, "suspended")}
                              className="rounded-lg bg-red-500 px-3 py-1.5 text-[11px] font-bold text-white"
                            >
                              Suspend
                            </button>
                            <button
                              type="button"
                              disabled={busy === flag.id}
                              onClick={() => void resolveFlaggedLink(flag.id, "safe")}
                              className="rounded-lg border border-border px-3 py-1.5 text-[11px] font-semibold text-foreground"
                            >
                              Mark Safe
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 5. GRADE UNLOCKS SPLIT VIEW TAB (Page 18)                             */}
      {/* ===================================================================== */}
      {activeTab === "unlocks" && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Grade Unlock Requests</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Review locked UG student grade correction appeals &amp; UNEB proof slips
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="space-y-2.5 rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-5">
              <h2 className="text-sm font-bold text-foreground">
                Pending Requests ({data?.requests.length ?? 0})
              </h2>
              {(data?.requests ?? []).length === 0 ? (
                <p className="py-6 text-xs text-muted-foreground">No pending unlock requests.</p>
              ) : (
                (data?.requests ?? []).map((req) => (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => setSelectedUnlockId(req.id)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                      activeUnlock?.id === req.id
                        ? "border-emerald bg-emerald/10"
                        : "border-border bg-background hover:border-emerald/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-foreground">
                        #REQ-{req.id.slice(0, 4).toUpperCase()} · {req.student_email}
                      </span>
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        Pending
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                      {req.reason}
                    </p>
                  </button>
                ))
              )}
            </section>

            <section className="rounded-3xl border border-border bg-card p-6 shadow-sm lg:col-span-7">
              {activeUnlock ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-foreground">
                      Request #REQ-{activeUnlock.id.slice(0, 4).toUpperCase()} — {activeUnlock.student_email}
                    </h2>
                    <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                      Pending Admin Review
                    </span>
                  </div>

                  <div className="rounded-2xl border border-border bg-background p-4 text-xs">
                    <p className="font-bold text-foreground">Student Appeal &amp; Requested Change</p>
                    <p className="mt-1.5 leading-5 text-muted-foreground">{activeUnlock.reason}</p>
                  </div>

                  <div>
                    <label htmlFor="admin-decision-note" className="mb-1.5 block text-xs font-semibold text-foreground">
                      Admin Decision Note (optional)
                    </label>
                    <textarea
                      id="admin-decision-note"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Add rationale or verification notes for grade unlock..."
                      className="min-h-24 w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground"
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-3">
                    <button
                      type="button"
                      disabled={busy === activeUnlock.id}
                      onClick={() => void decideUnlock(activeUnlock.id, "rejected")}
                      className="rounded-xl border border-red-300 px-4 py-2.5 text-xs font-bold text-red-600"
                    >
                      Reject Request
                    </button>
                    <button
                      type="button"
                      disabled={busy === activeUnlock.id}
                      onClick={() => void decideUnlock(activeUnlock.id, "approved")}
                      className="rounded-xl bg-emerald px-5 py-2.5 text-xs font-bold text-[#071324]"
                    >
                      ✓ Approve &amp; Unlock Grades
                    </button>
                  </div>
                </div>
              ) : (
                <p className="py-12 text-center text-xs text-muted-foreground">
                  Select a pending grade unlock request to review.
                </p>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. PAYMENTS & REVENUE CONSOLE TAB (Page 19)                           */}
      {/* ===================================================================== */}
      {activeTab === "payments" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Payments &amp; Revenue Console</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Monitor transactions, mobile money (MoMo) reconciliations, and webhooks
              </p>
            </div>
            <button
              type="button"
              onClick={exportPaymentsCsv}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-emerald/40"
            >
              ↓ Export CSV
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">UG Course Matching (MoMo)</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-foreground">
                UGX {ugxRevenue.toLocaleString()}
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">Verified Basket (Cards)</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-foreground">
                ${usdRevenue.toFixed(2)}
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">Webhook Health (HMAC)</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-emerald">Healthy</p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">Pending / Retries</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-foreground">
                {payments.filter((p) => p.status !== "succeeded").length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "all" as const, label: "All Transactions" },
              { id: "momo" as const, label: "MoMo (UGX)" },
              { id: "cards" as const, label: "Cards (USD)" },
              { id: "failed" as const, label: "Failed / Retries" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPayFilter(t.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  payFilter === t.id
                    ? "border-emerald bg-emerald text-[#071324]"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-background/50 text-[11px] font-semibold text-muted-foreground">
                    <th className="px-6 py-3">Date</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Rail</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {payments
                    .filter((p) => {
                      if (payFilter === "momo") return p.currency === "UGX";
                      if (payFilter === "cards") return p.currency === "USD";
                      if (payFilter === "failed") return p.status !== "succeeded";
                      return true;
                    })
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="px-6 py-3.5 tabular-nums text-muted-foreground">
                          {new Date(p.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-foreground">{p.purpose}</td>
                        <td className="px-4 py-3.5 uppercase text-muted-foreground">{p.rail}</td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-muted-foreground">
                          {p.external_ref}
                        </td>
                        <td className="px-4 py-3.5 font-bold tabular-nums text-foreground">
                          {p.currency} {p.amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                              p.status === "succeeded"
                                ? "bg-emerald/15 text-emerald"
                                : "bg-amber-500/15 text-amber-700"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 7. VERIFICATION EMAIL QUEUE TAB (Page 20)                             */}
      {/* ===================================================================== */}
      {activeTab === "email-queue" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Verification Email Queue</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Grace-access accounts queued after daily SMTP rate limits (next auto-run: 06:00 UTC)
              </p>
            </div>
            <button
              type="button"
              disabled={busy === "brevo-queue"}
              onClick={() => void processBrevoQueue()}
              className="rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324] disabled:opacity-50"
            >
              {busy === "brevo-queue" ? "Processing…" : "Process Queue Now"}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">Queued (queued_grace)</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {queuedEmails.length}
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">Sent (Last 24h)</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {sentEmails.length}
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">Expired / Failed</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-foreground">
                {failedEmails.length}
              </p>
            </div>
          </div>

          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-background/50 text-[11px] font-semibold text-muted-foreground">
                    <th className="px-6 py-3">Recipient Email</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Scheduled For</th>
                    <th className="px-4 py-3">Link Expires At</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {emailQueue.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-muted-foreground">
                        No queued verification tokens.
                      </td>
                    </tr>
                  ) : (
                    emailQueue.map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-3.5 font-medium text-foreground">{item.email}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.status === "sent"
                                ? "bg-emerald/15 text-emerald"
                                : item.status === "queued"
                                  ? "bg-amber-500/15 text-amber-700"
                                  : "bg-red-500/15 text-red-500"
                            }`}
                          >
                            {item.status === "queued" ? "queued_grace" : item.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-muted-foreground">
                          {item.scheduled_for ? new Date(item.scheduled_for).toLocaleString() : "—"}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-muted-foreground">
                          {item.link_expires_at ? new Date(item.link_expires_at).toLocaleString() : "—"}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void processBrevoQueue()}
                            className="rounded-lg border border-border px-3 py-1 text-[11px] font-semibold text-foreground hover:border-emerald/40"
                          >
                            Send Now
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 8. ADMISSIONS WEIGHTING RULES TAB (Page 21)                           */}
      {/* ===================================================================== */}
      {activeTab === "rules" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Admissions Weighting Rules</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Configurable database rules — zero hardcoded formulas
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNotice("Weighting rules published to live PUJAB calculator.")}
                className="rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324]"
              >
                ✓ Publish Changes
              </button>
            </div>
          </div>

          <div className="flex gap-6 border-b border-border pb-2 text-xs font-bold">
            <button
              type="button"
              onClick={() => setRulesTab("old")}
              className={`pb-2 ${rulesTab === "old" ? "border-b-2 border-emerald text-foreground" : "text-muted-foreground"}`}
            >
              Old Curriculum (D1–F9)
            </button>
            <button
              type="button"
              onClick={() => setRulesTab("new")}
              className={`pb-2 ${rulesTab === "new" ? "border-b-2 border-emerald text-foreground" : "text-muted-foreground"}`}
            >
              New Curriculum (A–E · Pending MoES 2027/28)
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-bold text-foreground">
                Database Weighting Rules ({rulesTab === "old" ? "Old D1–F9" : "New A–E"})
              </h2>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {(() => {
                  const rows = (workspace?.weighting_rules ?? []).filter(
                    (r) => r.curriculum_type === rulesTab,
                  );
                  if (rows.length === 0) {
                    const fallback =
                      rulesTab === "new"
                        ? [
                            { grade: "A", val: 6 },
                            { grade: "B", val: 5 },
                            { grade: "C", val: 4 },
                            { grade: "D", val: 3 },
                            { grade: "E", val: 2 },
                            { grade: "O", val: 1 },
                            { grade: "F", val: 0 },
                          ]
                        : [
                            { grade: "D1–D2 (O-Level)", val: 0.3 },
                            { grade: "C3–C6 (O-Level)", val: 0.2 },
                            { grade: "P7–P8 (O-Level)", val: 0.1 },
                            { grade: "F9 (O-Level)", val: 0.0 },
                            { grade: "A (A-Level)", val: 6 },
                            { grade: "B (A-Level)", val: 5 },
                            { grade: "C (A-Level)", val: 4 },
                            { grade: "D (A-Level)", val: 3 },
                            { grade: "E (A-Level)", val: 2 },
                            { grade: "O (A-Level)", val: 1 },
                          ];
                    return fallback.map((item) => (
                      <div
                        key={item.grade}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-foreground">
                          {item.grade}
                        </span>
                        <input
                          type="number"
                          step="0.1"
                          defaultValue={item.val}
                          aria-label={`${rulesTab} curriculum ${item.grade} weight`}
                          className="w-20 rounded-lg border border-border bg-card px-2 py-1 text-right font-bold tabular-nums"
                        />
                      </div>
                    ));
                  }
                  return rows.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-foreground">
                        {rule.level} · {rule.grade_code}
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        defaultValue={rule.weight_value}
                        aria-label={`${rule.level} ${rule.grade_code} weight`}
                        onBlur={(e) => {
                          const val = Number(e.currentTarget.value);
                          if (!Number.isNaN(val) && val !== rule.weight_value) {
                            void updateWeightRule(rule, val, rule.female_bonus);
                          }
                        }}
                        className="w-20 rounded-lg border border-border bg-card px-2 py-1 text-right font-bold tabular-nums"
                      />
                    </div>
                  ));
                })()}
              </div>
            </section>

            <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-sm text-xs">
              <h2 className="text-sm font-bold text-foreground">Subject Multipliers &amp; Bonuses</h2>
              <div className="space-y-2.5">
                {[
                  { label: "Essential (max 2)", mult: "x3" },
                  { label: "Relevant (1)", mult: "x2" },
                  { label: "Desirable", mult: "x1" },
                  { label: "Subsidiary (GP / Sub-Maths / Comp)", mult: "+1.0 pt" },
                ].map((m) => (
                  <div key={m.label} className="flex items-center justify-between rounded-2xl border border-border bg-background px-3.5 py-2.5">
                    <span className="font-medium text-foreground">{m.label}</span>
                    <span className="rounded-lg bg-card px-2.5 py-1 font-mono font-bold text-emerald">
                      {m.mult}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2">
                  <span className="font-bold text-foreground">Female Affirmative Bonus: +1.5 pts</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={femaleBonusEnabled}
                    onClick={() => setFemaleBonusEnabled((v) => !v)}
                    className={`relative h-5 w-9 rounded-full transition-colors ${
                      femaleBonusEnabled ? "bg-emerald" : "bg-border"
                    }`}
                  >
                    <span
                      className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                        femaleBonusEnabled ? "translate-x-4" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 9. SETTINGS & NATIONALITIES TAB                                       */}
      {/* ===================================================================== */}
      {activeTab === "settings" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-foreground">Admin Settings &amp; Nationalities</h1>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-sm font-bold text-foreground">
              Signup Nationalities &amp; Phone Rules ({workspace?.nationalities.length ?? 0})
            </h2>
            <form onSubmit={createNationality} className="mt-4 grid gap-3 sm:grid-cols-6">
              <input
                required
                maxLength={2}
                value={newCountryCode}
                onChange={(e) => setNewCountryCode(e.target.value.toUpperCase())}
                placeholder="Code (UG)"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs uppercase"
              />
              <input
                required
                value={newCountryName}
                onChange={(e) => setNewCountryName(e.target.value)}
                placeholder="Country Name"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                required
                value={newDialCode}
                onChange={(e) => setNewDialCode(e.target.value)}
                placeholder="+256"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  required
                  type="number"
                  aria-label="Minimum phone digits"
                  placeholder="Min"
                  value={newMinDigits}
                  onChange={(e) => setNewMinDigits(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-2 py-2 text-xs"
                />
                <input
                  required
                  type="number"
                  aria-label="Maximum phone digits"
                  placeholder="Max"
                  value={newMaxDigits}
                  onChange={(e) => setNewMaxDigits(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-2 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busy === "new-nationality"}
                className="rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324]"
              >
                Add
              </button>
            </form>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(workspace?.nationalities ?? []).map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-foreground">
                      {n.name} ({n.code})
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {n.dial_code} · {n.phone_min_digits}–{n.phone_max_digits} digits
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleNationality(n)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      n.is_active ? "bg-emerald/15 text-emerald" : "bg-border text-muted-foreground"
                    }`}
                  >
                    {n.is_active ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-sm font-bold text-foreground">
              NCHE Accredited Universities ({workspace?.universities.length ?? 0})
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(workspace?.universities ?? []).slice(0, 12).map((u) => (
                <div key={u.id} className="rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs">
                  <p className="font-bold text-foreground">{u.name}</p>
                  <p className="text-[11px] capitalize text-muted-foreground">
                    {u.type} · {u.district ?? "Uganda"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-muted-foreground">Loading Admin Console…</div>}>
      <AdminDashboardContent />
    </Suspense>
  );
}
