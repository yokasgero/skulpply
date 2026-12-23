"use client";

import { useCallback, useEffect, useState } from "react";

type UnlockRequest = { id: string; reason: string; created_at: string; student_email: string };
type Overview = { metrics: { pending_university_updates: number | null; verified_opportunities: number; suspicious_link_reports: number; grade_unlock_requests: number }; requests: UnlockRequest[]; payments: { id: string; rail: string; purpose: string; amount: number; currency: string; status: string; external_ref: string; created_at: string }[] };

export default function AdminDashboardPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/overview");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Could not load dashboard");
    setData(result);
  }, []);
  useEffect(() => { load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load dashboard")); }, [load]);
  async function review(id: string, action: "approve" | "reject") {
    setBusy(id); setError("");
    try {
      const response = await fetch(`/api/admin/unlock-requests/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Review failed");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Review failed"); }
    finally { setBusy(""); }
  }
  const metrics = [
    ["Pending university updates", data?.metrics.pending_university_updates ?? "—"],
    ["Verified opportunities", data?.metrics.verified_opportunities ?? "—"],
    ["Suspicious-link reports", data?.metrics.suspicious_link_reports ?? "—"],
    ["Grade unlock requests", data?.metrics.grade_unlock_requests ?? "—"],
  ];
  return <div className="space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Operations</p><h2 className="mt-1 text-2xl font-bold text-deep-navy sm:text-3xl">Admin &amp; Verification Dashboard</h2><p className="mt-2 text-sm text-muted-foreground">Review student edit requests and monitor connected records.</p></header>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    <section id="overview" aria-label="Operations overview" className="grid scroll-mt-32 gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, value]) => <article key={label} className="card-lift rounded-2xl border border-border bg-card p-5"><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className="mt-3 text-3xl font-bold tabular-nums text-deep-navy">{value}</p></article>)}</section>
    <section id="unlock-requests" className="rounded-2xl border border-border bg-card"><header className="border-b border-border p-5"><h3 className="font-bold text-deep-navy">Grade unlock requests</h3><p className="mt-1 text-xs text-muted-foreground">Approval grants exactly one correction window.</p></header>{!data ? <p className="p-6 text-sm text-muted-foreground">Loading requests…</p> : data.requests.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No requests waiting for review.</p> : <ul className="divide-y divide-border">{data.requests.map((item) => <li key={item.id} className="p-5"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-semibold text-deep-navy">{item.student_email || "Student"}</p><time className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString()}</time></div><p className="mt-3 text-sm leading-6 text-foreground">{item.reason}</p><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} onClick={() => review(item.id, "approve")} className="rounded-lg bg-emerald px-4 py-2 text-xs font-bold text-deep-navy disabled:opacity-50">{busy === item.id ? "Saving…" : "Approve edit"}</button><button disabled={Boolean(busy)} onClick={() => review(item.id, "reject")} className="rounded-lg border border-border px-4 py-2 text-xs font-semibold disabled:opacity-50">Reject</button></div></li>)}</ul>}</section>
    <section id="payments-audit" className="rounded-2xl border border-border bg-card"><header className="border-b border-border p-5"><h3 className="font-bold text-deep-navy">Recent payment ledger</h3></header>{!data?.payments.length ? <p className="p-6 text-sm text-muted-foreground">No payment records found.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-background text-muted-foreground"><tr>{["Date", "Purpose", "Rail", "Amount", "Status", "Reference"].map((title) => <th key={title} className="px-4 py-3 font-semibold">{title}</th>)}</tr></thead><tbody>{data.payments.map((payment) => <tr key={payment.id} className="border-t border-border"><td className="px-4 py-3">{new Date(payment.created_at).toLocaleDateString()}</td><td className="px-4 py-3">{payment.purpose}</td><td className="px-4 py-3">{payment.rail}</td><td className="px-4 py-3">{payment.currency} {payment.amount}</td><td className="px-4 py-3">{payment.status}</td><td className="px-4 py-3">{payment.external_ref}</td></tr>)}</tbody></table></div>}</section>
  </div>;
}
