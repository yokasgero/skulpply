"use client";

import { useState } from "react";

export default function RequestEditPage() {
  const [status, setStatus] = useState<
    "idle" | "submitting" | "submitted"
  >("idle");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">Request Grade Edit</h2>
        <p className="text-muted-foreground mt-1">
          Your grades are locked after DGateway payment. Submit a typo/error
          explanation to request an admin unlock (one edit window).
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setStatus("submitting");
            setTimeout(() => setStatus("submitted"), 1000);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Explanation for grade correction
            </label>
            <textarea
              rows={4}
              className="block w-full rounded-md border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
              placeholder="e.g., I accidentally selected C3 instead of C2 for Mathematics..."
            />
          </div>

          <button
            type="submit"
            disabled={status !== "idle"}
            className="px-4 py-2 rounded-xl bg-deep-navy text-light-canvas font-semibold shadow-lg disabled:opacity-50 hover:bg-deep-navy/90 transition-colors"
          >
            {status === "submitting" ? "Submitting…" : status === "submitted" ? "Submitted" : "Submit Request"}
          </button>
        </form>
      </div>

      {status === "submitted" && (
        <div className="rounded-xl border border-emerald/20 bg-emerald/5 p-5">
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald mt-0.5" />
            <div>
              <h3 className="font-semibold text-deep-navy">Request Submitted</h3>
              <p className="text-sm text-emerald-800 mt-1">
                Your unlock request is <span className="font-semibold">Pending</span>.
                An admin will review and notify you via Brevo email. Approval
                grants a single edit window, after which grades re-lock.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-sm font-bold text-deep-navy mb-3">Ticket Status</h3>
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-deep-navy">Latest Request</span>
            <span className={`text-xs font-medium ${
              status === "submitted" ? "text-emerald-700" : "text-muted-foreground"
            }`}>
              {status === "submitted" ? "Pending Admin Review" : "No requests"}
            </span>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
              status === "submitted"
                ? "border-emerald/20 bg-emerald/10 text-emerald-700"
                : "border-border bg-background text-muted-foreground"
            }`}
          >
            {status === "submitted" ? "Pending" : "—"}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Statuses: Pending → Approved (edit window) | Rejected. Admin decisions
          trigger automated Brevo notification emails.
        </p>
      </div>
    </div>
  );
}
