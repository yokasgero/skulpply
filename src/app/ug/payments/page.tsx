"use client";

import { useEffect, useState } from "react";

interface PaymentRow {
  id: string;
  rail: string;
  purpose: "ug_matching" | "basket_monthly" | "basket_yearly";
  amount: number;
  currency: string;
  tax_and_fees: number | null;
  external_ref: string;
  status: string;
  created_at: string;
}

function formatMethodLabel(rail: string): string {
  if (rail === "iotec") return "Mobile Money (MTN)";
  if (rail === "relworx") return "Mobile Money (Airtel)";
  if (rail === "stripe") return "Card (USD)";
  return "Skulpply Pay";
}

function formatPurposeLabel(purpose: string): string {
  if (purpose === "ug_matching") return "Uganda Course Matching (One-Time)";
  if (purpose === "basket_yearly") return "Verified Opportunities Basket (Annual)";
  return "Verified Opportunities Basket (Monthly)";
}

function downloadReceipt(payment: PaymentRow) {
  const lines = [
    "SKULPPLY OFFICIAL PAYMENT RECEIPT",
    "==================================",
    `Reference: ${payment.external_ref}`,
    `Date: ${new Date(payment.created_at).toLocaleString()}`,
    `Description: ${formatPurposeLabel(payment.purpose)}`,
    `Payment Method: ${formatMethodLabel(payment.rail)}`,
    `Amount: ${payment.currency} ${payment.amount.toLocaleString()}`,
    `Status: ${payment.status.toUpperCase()}`,
    "",
    "Thank you for using Skulpply.",
  ].join("\n");
  const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Skulpply-Receipt-${payment.external_ref}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function UgPaymentsPage() {
  const [ugPaid, setUgPaid] = useState(false);
  const [subActive, setSubActive] = useState(false);
  const [subPurpose, setSubPurpose] = useState<string | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [rail, setRail] = useState<"iotec" | "relworx">("iotec");
  const [phone, setPhone] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/payments/history")
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!active || !res) return;
        setUgPaid(Boolean(res.ug_matching_paid));
        setSubActive(Boolean(res.subscription_active));
        setSubPurpose(res.subscription_purpose ?? null);
        setPayments(res.payments ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function startCheckout(purpose: "ug_matching" | "basket_monthly" | "basket_yearly") {
    setBusy(purpose);
    setError("");
    setNotice("");
    try {
      const payload =
        purpose === "ug_matching"
          ? { purpose, rail, phone }
          : { purpose, rail: "stripe" };
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not start checkout.");
      if (result.checkout_url) {
        window.location.href = result.checkout_url;
      } else {
        setNotice(`Payment initiated (${result.reference}). Follow the prompt to complete.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
    } finally {
      setBusy(null);
    }
  }

  const ugPayment = payments.find(
    (p) => p.purpose === "ug_matching" && p.status === "succeeded",
  );
  const filteredPayments = payments.filter((p) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      p.external_ref.toLowerCase().includes(q) ||
      formatPurposeLabel(p.purpose).toLowerCase().includes(q) ||
      formatMethodLabel(p.rail).toLowerCase().includes(q)
    );
  });

  const subBadge = subActive
    ? subPurpose === "basket_yearly"
      ? "Active · Annual"
      : "Active · Monthly"
    : "Optional Upgrade";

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

      {/* Top Two Billing Cards (Page 7) */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Card 1: Uganda Course Matching */}
        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-bold text-foreground">Uganda Course Matching</h2>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  ugPaid
                    ? "bg-emerald/15 text-emerald"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {ugPaid ? "Paid · One-Time" : "One-Time Unlock"}
              </span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
              UGX 5,000
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              {ugPayment
                ? `Receipt #${ugPayment.external_ref} · Grades auto-locked`
                : "One-time Mobile Money unlock · Grades auto-lock upon confirmation"}
            </p>
          </div>

          {ugPaid ? (
            <button
              type="button"
              onClick={() => {
                if (ugPayment) {
                  downloadReceipt(ugPayment);
                } else {
                  downloadReceipt({
                    id: "ug-unlock",
                    rail: "iotec",
                    purpose: "ug_matching",
                    amount: 5000,
                    currency: "UGX",
                    tax_and_fees: 400,
                    external_ref: "SK-UG-PAID",
                    status: "succeeded",
                    created_at: new Date().toISOString(),
                  });
                }
              }}
              className="interactive-press mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background py-2.5 text-xs font-bold text-foreground hover:border-emerald/40"
            >
              ↓ Download Receipt
            </button>
          ) : (
            <div className="mt-5 grid gap-2 sm:grid-cols-[130px_1fr_auto]">
              <select
                aria-label="Mobile money network"
                value={rail}
                onChange={(e) => setRail(e.target.value as "iotec" | "relworx")}
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold"
              >
                <option value="iotec">MTN Money</option>
                <option value="relworx">Airtel Money</option>
              </select>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="256770000000"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void startCheckout("ug_matching")}
                className="interactive-press rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324] disabled:opacity-50"
              >
                {busy === "ug_matching" ? "Starting…" : "Pay UGX 5,000"}
              </button>
            </div>
          )}
        </section>

        {/* Card 2: Verified Opportunities Basket */}
        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-bold text-foreground">
                Verified Opportunities Basket
              </h2>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  subActive
                    ? "bg-emerald/15 text-emerald"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {subBadge}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
                {billingCycle === "monthly" ? "$5 / month" : "$50 / year"}
              </p>
              <div className="inline-flex rounded-xl border border-border bg-background p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={`rounded-lg px-3 py-1 ${
                    billingCycle === "monthly"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle("annual")}
                  className={`rounded-lg px-3 py-1 ${
                    billingCycle === "annual"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground"
                  }`}
                >
                  Annual
                </button>
              </div>
            </div>

            <p className="mt-2 text-xs font-medium text-muted-foreground">
              $50 / year (Save $10) · Excl. taxes &amp; transaction fees · Skulpply Card Rail
            </p>
          </div>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              void startCheckout(
                billingCycle === "monthly" ? "basket_monthly" : "basket_yearly",
              )
            }
            className="interactive-press mt-6 w-full rounded-xl bg-emerald py-2.5 text-xs font-bold text-[#071324] hover:bg-emerald/90 disabled:opacity-50"
          >
            {busy?.startsWith("basket")
              ? "Starting checkout…"
              : subActive
                ? "Manage Subscription"
                : `Subscribe ${billingCycle === "monthly" ? "$5/mo" : "$50/yr"}`}
          </button>
        </section>
      </div>

      {/* Transaction History Table (Page 7) */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h3 className="text-base font-bold text-foreground">Transaction History</h3>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference..."
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs outline-none"
            />
            <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold tabular-nums text-muted-foreground">
              {filteredPayments.length} total
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-background/50 text-[11px] font-semibold text-muted-foreground">
                <th className="px-6 py-3">Date</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-muted-foreground">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-background/40">
                    <td className="whitespace-nowrap px-6 py-3.5 tabular-nums text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      {formatPurposeLabel(p.purpose)}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {formatMethodLabel(p.rail)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-muted-foreground">
                      {p.external_ref}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold tabular-nums text-foreground">
                      {p.currency} {p.amount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                          p.status === "succeeded"
                            ? "bg-emerald/15 text-emerald"
                            : p.status === "failed"
                              ? "bg-red-500/15 text-red-500"
                              : "bg-amber-500/15 text-amber-600"
                        }`}
                      >
                        {p.status === "succeeded" ? "✓ Succeeded" : p.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => downloadReceipt(p)}
                        className="font-semibold text-emerald hover:underline"
                      >
                        ↓ Receipt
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
  );
}
