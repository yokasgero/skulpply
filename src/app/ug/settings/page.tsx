"use client";

import { useState } from "react";
import ProfileSettings from "@/components/auth/ProfileSettings";

export default function SettingsPage() {
  const [rail, setRail] = useState<"iotec" | "relworx">("iotec");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function startUgCheckout() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "ug_matching", rail, phone }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not start DGateway checkout.");
      if (result.checkout_url) {
        window.location.href = result.checkout_url;
      } else {
        setNotice(`Payment initiated (${result.reference}). Confirm the Mobile Money prompt on ${phone}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">
          Account &amp; billing
        </p>
        <h2 className="mt-1 text-2xl font-bold text-deep-navy">Settings &amp; Payments</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your theme, Brevo verification status, Google Auth, Passkeys, and DGateway UGX 5,000 course-matching unlock.
        </p>
      </div>

      <ProfileSettings />

      <section className="rounded-2xl border border-emerald/25 bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald">
              DGateway · Mobile Money
            </p>
            <h3 className="mt-1 text-lg font-bold text-deep-navy">
              Ugandan Course Matching — UGX 5,000
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              One-time fee via iotec (MTN) or relworx (Airtel). Unlocks all qualifying public &amp; private university matches and locks your grades.
            </p>
          </div>
          <span className="rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-xs font-bold text-emerald">
            +8% fee at checkout
          </span>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-4 rounded-xl border border-emerald/20 bg-emerald/10 p-3 text-xs text-emerald-800">
            {notice}
          </p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-[150px_1fr_auto]">
          <select
            aria-label="Mobile money rail"
            value={rail}
            onChange={(e) => setRail(e.target.value as "iotec" | "relworx")}
            className="rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-semibold"
          >
            <option value="iotec">MTN (iotec)</option>
            <option value="relworx">Airtel (relworx)</option>
          </select>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 256770000000"
            className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void startUgCheckout()}
            className="interactive-press rounded-xl bg-emerald px-5 py-2.5 text-xs font-bold text-[#0f2a4a] shadow-sm hover:bg-emerald/90 disabled:opacity-50"
          >
            {busy ? "Starting…" : "Pay UGX 5,000"}
          </button>
        </div>
      </section>
    </div>
  );
}
