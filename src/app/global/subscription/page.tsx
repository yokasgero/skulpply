"use client";

import { useEffect, useState } from "react";
import ProfileSettings from "@/components/auth/ProfileSettings";

interface PaymentRow {
  id: string;
  rail: string;
  purpose: string;
  amount: number;
  currency: string;
  external_ref: string;
  status: string;
  created_at: string;
}

export default function GlobalSubscriptionPage() {
  const [annual, setAnnual] = useState(false);
  const [subActive, setSubActive] = useState(false);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [busy, setBusy] = useState<"basket_monthly" | "basket_yearly" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/payments/history")
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!active || !res) return;
        setSubActive(Boolean(res.subscription_active));
        setPayments(res.payments ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function subscribe(purpose: "basket_monthly" | "basket_yearly") {
    setBusy(purpose);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose, rail: "stripe" }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not start subscription checkout.");
      if (result.checkout_url) {
        window.location.href = result.checkout_url;
      } else {
        setNotice(`Checkout session created (${result.reference}).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-2xl border border-emerald/25 bg-emerald/10 p-4 text-xs text-emerald-800">
          {notice}
        </p>
      )}

      {/* Top Two Cards (Page 12) */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Current Plan Card */}
        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-bold text-foreground">
                {subActive
                  ? "Current Plan: Verified Opportunities Basket"
                  : "Verified Opportunities Basket"}
              </h2>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  subActive
                    ? "bg-emerald/15 text-emerald"
                    : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                }`}
              >
                {subActive ? "Active" : "Optional Upgrade"}
              </span>
            </div>

            <p className="mt-4 text-4xl font-extrabold tracking-tight tabular-nums text-foreground">
              {annual ? "$50" : "$5"}{" "}
              <span className="text-base font-medium text-muted-foreground">
                / {annual ? "year" : "month"}
              </span>
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Exclusive of taxes &amp; transaction fees · Processed securely in USD / EUR / GBP
            </p>

            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={annual}
                onClick={() => setAnnual((a) => !a)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  annual ? "bg-emerald" : "bg-border"
                }`}
              >
                <span
                  className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                    annual ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </button>
              <span className="text-xs font-medium text-foreground">
                Switch to Annual ($50/yr — Save $10)
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void subscribe(annual ? "basket_yearly" : "basket_monthly")}
              className="interactive-press rounded-xl bg-emerald px-5 py-2.5 text-xs font-bold text-[#071324] hover:bg-emerald/90 disabled:opacity-50"
            >
              {busy
                ? "Starting checkout…"
                : annual
                  ? "Upgrade to Annual ($50/yr)"
                  : subActive
                    ? "Renew Monthly ($5/mo)"
                    : "Subscribe Monthly ($5/mo)"}
            </button>
          </div>
        </section>

        {/* Payment Method & Access Card */}
        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Payment Method &amp; Access
            </h2>
            <div className="mt-4 rounded-2xl border border-border bg-background p-4 text-xs">
              <p className="font-bold text-foreground">International Card Checkout</p>
              <p className="mt-0.5 text-muted-foreground">
                Processed securely (USD / EUR / GBP)
              </p>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-foreground">
              <li className="flex items-center gap-2">
                <span className="text-emerald">✓</span> Full Verified Opportunities Basket
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald">✓</span> Country-filtered anti-scam listings
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald">✓</span> Automated link &amp; deadline alerts
              </li>
            </ul>
          </div>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void subscribe(annual ? "basket_yearly" : "basket_monthly")}
            className="interactive-press mt-6 w-full rounded-xl border border-border bg-background py-2.5 text-xs font-semibold text-foreground hover:border-emerald/40"
          >
            Manage Payment Method
          </button>
        </section>
      </div>

      {/* Billing & Invoice History */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="border-b border-border px-6 py-4">
          <h3 className="text-base font-bold text-foreground">Billing &amp; Invoice History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-background/50 text-[11px] font-semibold text-muted-foreground">
                <th className="px-6 py-3">Date</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                    No billing history yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-6 py-3.5 tabular-nums text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      {p.purpose === "basket_yearly" ? "Verified Basket (Annual)" : "Verified Basket (Monthly)"}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">Card (USD)</td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-muted-foreground">
                      {p.external_ref}
                    </td>
                    <td className="px-4 py-3.5 font-bold tabular-nums text-foreground">
                      {p.currency} {p.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="rounded-full bg-emerald/15 px-2.5 py-0.5 text-[10px] font-bold capitalize text-emerald">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Account Settings */}
      <section id="settings" className="scroll-mt-20 space-y-4">
        <h3 className="text-base font-bold text-foreground">Account &amp; Preferences</h3>
        <ProfileSettings />
      </section>
    </div>
  );
}
