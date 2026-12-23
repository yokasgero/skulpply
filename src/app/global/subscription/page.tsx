"use client";

import { useState } from "react";
import ProfileSettings from "@/components/auth/ProfileSettings";

const plans = [
  { name: "Monthly", price: "$5", term: "per month", purpose: "basket_monthly" as const },
  { name: "Annual", price: "$50", term: "per year", purpose: "basket_yearly" as const },
];

export default function GlobalSubscriptionPage() {
  const [busy, setBusy] = useState<"basket_monthly" | "basket_yearly" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Account &amp; billing</p>
        <h2 className="mt-1 text-2xl font-bold text-deep-navy">Subscription &amp; Settings</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Verified Opportunities Basket access via DGateway (Stripe card rail in USD/EUR/GBP). Prices exclude taxes &amp; transaction fees — checkout adds them automatically.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl border border-emerald/20 bg-emerald/10 p-4 text-xs text-emerald-800">
          {notice}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map((plan) => (
          <article key={plan.name} className="card-lift rounded-2xl border border-border bg-card p-6 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald">{plan.name}</span>
            <p className="mt-3 text-4xl font-bold tabular-nums text-deep-navy">{plan.price}</p>
            <p className="mt-1 text-sm text-muted-foreground">{plan.term} · + taxes &amp; fees</p>
            <ul className="mt-5 space-y-2 text-sm text-foreground">
              <li>• Region-eligible verified opportunities</li>
              <li>• Scholarships, fellowships and IT boot camps</li>
              <li>• Official-domain &amp; manual admin verification</li>
            </ul>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void subscribe(plan.purpose)}
              className="interactive-press mt-6 w-full rounded-xl bg-emerald px-4 py-3 text-sm font-bold text-[#0f2a4a] shadow-sm hover:bg-emerald/90 disabled:opacity-50"
            >
              {busy === plan.purpose ? "Starting checkout…" : `Subscribe ${plan.price} ${plan.term}`}
            </button>
          </article>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h3 className="font-semibold text-deep-navy">Region &amp; preferences</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Your country, Light/Dark theme, Passkeys, and Google Auth preferences are saved to your Skulpply account.
        </p>
        <div className="mt-5">
          <ProfileSettings />
        </div>
      </section>
    </div>
  );
}
