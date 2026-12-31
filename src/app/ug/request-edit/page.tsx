"use client";

import { useEffect, useState } from "react";

type Ticket = {
  id: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at?: string | null;
};

type GradeSummary = {
  curriculum_type?: "old" | "new";
  olevel_json?: Record<string, string>;
  alevel_json?: Record<string, string>;
  subsidiary_json?: Record<string, string>;
  lock_state?: string;
} | null;

export default function RequestEditPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [grade, setGrade] = useState<GradeSummary>(null);
  const [section, setSection] = useState("A-Level (UACE) Results");
  const [reason, setReason] = useState("");
  const [proofFile, setProofFile] = useState<{ name: string; size: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [reqRes, gradeRes] = await Promise.all([
      fetch("/api/ug/grades/unlock-request"),
      fetch("/api/ug/grades").catch(() => null),
    ]);
    const reqJson = await reqRes.json();
    if (!reqRes.ok) throw new Error(reqJson.error ?? "Could not load requests");
    setTickets(reqJson.requests ?? []);
    if (gradeRes && gradeRes.ok) {
      const gJson = await gradeRes.json();
      setGrade(gJson.grade ?? null);
    }
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [reqRes, gradeRes] = await Promise.all([
          fetch("/api/ug/grades/unlock-request"),
          fetch("/api/ug/grades").catch(() => null),
        ]);
        const reqJson = await reqRes.json();
        if (!reqRes.ok) throw new Error(reqJson.error ?? "Could not load requests");
        if (!active) return;
        setTickets(reqJson.requests ?? []);
        if (gradeRes && gradeRes.ok) {
          const gJson = await gradeRes.json();
          if (active) setGrade(gJson.grade ?? null);
        }
      } catch (e: unknown) {
        if (active) setError(e instanceof Error ? e.message : "Could not load requests");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const fullReason = `[${section}]${proofFile ? ` [Proof: ${proofFile.name}]` : ""} ${reason.trim()}`;
      const response = await fetch("/api/ug/grades/unlock-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: fullReason }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not submit request");
      setReason("");
      setProofFile(null);
      setMessage("Your unlock request was sent for admin review.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit request");
    } finally {
      setSaving(false);
    }
  }

  const pending = tickets.some((ticket) => ticket.status === "pending");
  const olevelEntries = Object.entries(grade?.olevel_json ?? {});
  const alevelEntries = Object.entries(grade?.alevel_json ?? {});

  return (
    <div className="space-y-5">
      {/* Auto-lock notice banner (Page 6) */}
      <div className="flex items-center gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
        <span aria-hidden="true" className="text-base">🔒</span>
        <p>
          {grade?.lock_state === "locked"
            ? "Your official grades were automatically locked after your UGX 5,000 payment. Changes require admin review with proof (e.g., UNEB result slip)."
            : "Your grades are currently in Draft mode. Once you complete your UGX 5,000 unlock payment, they will auto-lock and require admin review with proof to edit."}
        </p>
      </div>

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

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Submit Unlock Request */}
        <form
          onSubmit={submit}
          className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6 lg:col-span-7"
        >
          <div>
            <h2 className="text-base font-bold text-foreground">Submit Unlock Request</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Request an administrative review to edit your locked examination grades. Provide official proof.
            </p>
          </div>

          <div>
            <label htmlFor="section-edit" className="mb-1.5 block text-xs font-semibold text-foreground">
              Section to Edit
            </label>
            <select
              id="section-edit"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-medium text-foreground"
            >
              <option>A-Level (UACE) Results</option>
              <option>O-Level (UCE) Results</option>
              <option>Subsidiary / General Paper</option>
              <option>Gender Affirmative Bonus</option>
            </select>
          </div>

          <div>
            <label htmlFor="reason" className="mb-1.5 block text-xs font-semibold text-foreground">
              Reason for Correction
            </label>
            <textarea
              id="reason"
              required
              minLength={10}
              maxLength={900}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. Corrected Physics grade from C to B per amended UNEB slip"
              className="min-h-28 w-full rounded-xl border border-border bg-background p-3.5 text-xs text-foreground outline-none focus:border-emerald focus:ring-2 focus:ring-emerald/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Upload UNEB Result Slip / Proof (PDF or JPG, max 5MB)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-background/60 p-4 text-center hover:border-emerald/50">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setProofFile({
                      name: file.name,
                      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
                    });
                  }
                }}
              />
              <span className="text-xs text-muted-foreground">
                Drag and drop or click to upload
              </span>
              {proofFile && (
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-semibold text-emerald">
                  ✓ {proofFile.name} · {proofFile.size}
                </span>
              )}
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || pending}
            className="interactive-press flex w-full items-center justify-center gap-2 rounded-xl bg-emerald px-5 py-3 text-xs font-bold text-[#071324] shadow-sm hover:bg-emerald/90 disabled:opacity-50"
          >
            {saving ? "Submitting…" : pending ? "Unlock Request Pending" : "🔒 Submit Unlock Request →"}
          </button>
        </form>

        {/* Right: Current Locked Grades + Request History */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <span aria-hidden="true">{grade?.lock_state === "locked" ? "🔒" : "📝"}</span>
              {grade?.lock_state === "locked" ? "Current Locked Grades" : "Current Saved Grades (Draft)"} (
              {grade?.curriculum_type === "new" ? "New A–E" : "Old D1–F9"})
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-2xl border border-border bg-background p-3.5">
                <p className="font-bold text-foreground">O-Level (UCE)</p>
                <p className="mt-1 text-muted-foreground">
                  {olevelEntries.length > 0
                    ? olevelEntries
                        .slice(0, 4)
                        .map(([subj, val]) => `${subj} ${val}`)
                        .join(", ") +
                      (olevelEntries.length > 4 ? ` (+${olevelEntries.length - 4} more)` : "")
                    : "No O-Level grades saved yet"}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5">
                <p className="font-bold text-foreground">A-Level (UACE)</p>
                <p className="mt-1 text-muted-foreground">
                  {alevelEntries.length > 0
                    ? alevelEntries.map(([subj, val]) => `${subj} ${val}`).join(", ")
                    : "No A-Level grades saved yet"}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-bold text-foreground">Request History</h3>
            {loading ? (
              <p className="mt-3 text-xs text-muted-foreground">Loading…</p>
            ) : tickets.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">No edit requests yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {tickets.map((ticket) => (
                  <li
                    key={ticket.id}
                    className="rounded-2xl border border-border bg-background p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-foreground">
                        #REQ-{ticket.id.slice(0, 4).toUpperCase()} ·{" "}
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                          ticket.status === "approved"
                            ? "bg-emerald/15 text-emerald"
                            : ticket.status === "rejected"
                              ? "bg-red-500/15 text-red-500"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                        }`}
                      >
                        {ticket.status === "pending" ? "Pending Review" : ticket.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-muted-foreground">{ticket.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
