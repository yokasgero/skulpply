"use client";

import { useEffect, useState } from "react";

type Ticket = { id: string; reason: string; status: "pending" | "approved" | "rejected"; created_at: string; reviewed_at?: string | null };

export default function RequestEditPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    const response = await fetch("/api/ug/grades/unlock-request");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Could not load requests");
    setTickets(result.requests ?? []);
  }
  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load requests")).finally(() => setLoading(false));
  }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/ug/grades/unlock-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not submit request");
      setReason(""); setMessage("Your request was sent for admin review."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit request"); }
    finally { setSaving(false); }
  }
  const pending = tickets.some((ticket) => ticket.status === "pending");
  return <div className="mx-auto max-w-3xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Grade security</p><h2 className="mt-1 text-2xl font-bold text-deep-navy">Request a grade edit</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">If you found a typo in grades already locked after payment, explain what needs correcting. Approval grants one edit window.</p></header>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-emerald/20 bg-emerald/5 p-4 text-sm text-emerald-800">{message}</p>}
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <label htmlFor="reason" className="block text-sm font-semibold text-deep-navy">Correction explanation</label>
      <textarea id="reason" required minLength={10} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Tell us which subject or result is incorrect and what the correct entry should be." className="min-h-32 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-emerald focus:ring-2 focus:ring-emerald/20" />
      <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{reason.length}/1000 characters · requests require a paid locked profile</span><button disabled={saving || pending} className="rounded-xl bg-deep-navy px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Sending…" : pending ? "Request pending" : "Submit request"}</button></div>
    </form>
    <section className="rounded-2xl border border-border bg-card p-5"><h3 className="font-bold text-deep-navy">Request history</h3>{loading ? <p className="mt-3 text-sm text-muted-foreground">Loading…</p> : tickets.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No edit requests yet.</p> : <ul className="mt-4 space-y-3">{tickets.map((ticket) => <li key={ticket.id} className="rounded-xl border border-border bg-background p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{new Date(ticket.created_at).toLocaleString()}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${ticket.status === "approved" ? "bg-emerald/10 text-emerald-800" : ticket.status === "rejected" ? "bg-red-50 text-red-700" : "bg-amber/10 text-amber-800"}`}>{ticket.status}</span></div><p className="mt-2 text-sm text-foreground">{ticket.reason}</p></li>)}</ul>}</section>
  </div>;
}
