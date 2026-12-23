"use client";

import { useEffect, useState } from "react";

type OpportunityType = "scholarship" | "fellowship" | "bootcamp";
type Filter = "all" | OpportunityType;

interface Opportunity {
  id: string;
  type: OpportunityType;
  title: string;
  provider: string;
  official_domain: string;
  apply_url: string | null;
  eligible_countries: string[];
  coverage: string | null;
  deadline: string | null;
  verified: boolean;
}

interface OpportunityResponse {
  opportunities: Opportunity[];
  subscription_active: boolean;
}

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "scholarship", label: "Scholarships" },
  { value: "fellowship", label: "Fellowships" },
  { value: "bootcamp", label: "IT boot camps" },
];

export default function OpportunityBrowser() {
  const [filter, setFilter] = useState<Filter>("all");
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [reportId, setReportId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState<"basket_monthly" | "basket_yearly" | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function startBasketCheckout(purpose: "basket_monthly" | "basket_yearly") {
    setCheckoutBusy(purpose);
    setError("");
    setMessage("");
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
        setMessage(`Checkout session created (${result.reference}).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
    } finally {
      setCheckoutBusy(null);
    }
  }

  useEffect(() => {
    let active = true;
    const query = filter === "all" ? "" : `?type=${filter}`;
    fetch(`/api/opportunities${query}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error ?? "Could not load opportunities.");
        }
        return result as OpportunityResponse;
      })
      .then((data) => {
        if (active) {
          setOpportunities(data.opportunities);
          setSubscriptionActive(data.subscription_active);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load opportunities.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filter]);

  async function saveOpportunity(id: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_type: "opportunity", item_key: id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save opportunity.");
      setSavedIds((current) => new Set(current).add(id));
      setMessage("Opportunity saved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save opportunity.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitReport(id: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/opportunities/${id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not submit report.");
      setReportId(null);
      setReportReason("");
      setMessage("Thank you. Your report was sent for review.");
    } catch (reportError) {
      setError(
        reportError instanceof Error
          ? reportError.message
          : "Could not submit report.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" aria-label="Opportunity categories">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                if (filter !== option.value) {
                  setLoading(true);
                  setError("");
                  setFilter(option.value);
                }
              }}
              aria-pressed={filter === option.value}
              className={`tab-indicator interactive-press rounded-full border px-3 py-1.5 text-xs font-semibold ${
                filter === option.value
                  ? "border-deep-navy bg-deep-navy text-white"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
          {subscriptionActive ? "Subscription active" : "Apply links require subscription"}
        </span>
      </div>

      {error && (
        <p role="alert" className="status-enter rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="status-enter rounded-xl border border-emerald/20 bg-emerald/5 p-4 text-sm text-emerald-800">
          {message}
        </p>
      )}

      {!loading && !subscriptionActive && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300/30 bg-amber-500/10 p-4 sm:p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
              DGateway · Stripe Card Rail
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              Subscribe to unlock direct official application links
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              $5/month or $50/year (+ taxes &amp; fees added at checkout). Strictly region-filtered to your country.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={checkoutBusy !== null}
              onClick={() => void startBasketCheckout("basket_monthly")}
              className="interactive-press rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#0f2a4a] hover:bg-emerald/90 disabled:opacity-50"
            >
              {checkoutBusy === "basket_monthly" ? "Starting…" : "Subscribe $5/mo"}
            </button>
            <button
              type="button"
              disabled={checkoutBusy !== null}
              onClick={() => void startBasketCheckout("basket_yearly")}
              className="interactive-press rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-muted/50 disabled:opacity-50"
            >
              {checkoutBusy === "basket_yearly" ? "Starting…" : "Subscribe $50/yr"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div role="status" aria-label="Loading verified opportunities" className="grid gap-4">
          {[0, 1, 2].map((item) => (
            <div key={item} className="animate-pulse rounded-2xl border border-border bg-card p-5">
              <div className="h-3 w-24 rounded bg-muted/30" />
              <div className="mt-4 h-5 w-2/3 rounded bg-muted/30" />
              <div className="mt-3 h-3 w-1/3 rounded bg-muted/30" />
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="h-10 rounded-lg bg-muted/20" />
                <div className="h-10 rounded-lg bg-muted/20" />
                <div className="h-10 rounded-lg bg-muted/20" />
              </div>
            </div>
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background px-5 py-12 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-emerald">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.75 19.5 7.5v4.875c0 4.1-3.1 7.425-7.5 8.625-4.4-1.2-7.5-4.525-7.5-8.625V7.5L12 3.75Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <h3 className="font-semibold text-deep-navy">No verified listings available</h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Only approved opportunities from the Skulpply database are shown.
            No sample or unreviewed listings are displayed.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {opportunities.map((opportunity) => (
            <article
              key={opportunity.id}
              className="card-lift rounded-2xl border border-border bg-card p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald">
                    {opportunity.type}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-deep-navy sm:text-xl">
                    {opportunity.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {opportunity.provider} · {opportunity.official_domain}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald/10 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                  Admin verified
                </span>
              </div>

              <dl className="mt-5 grid gap-3 rounded-xl bg-background/70 p-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Eligible countries</dt>
                  <dd className="font-medium text-foreground">
                    {opportunity.eligible_countries.join(", ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Coverage</dt>
                  <dd className="font-medium text-foreground">
                    {opportunity.coverage || "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Deadline</dt>
                  <dd className="font-medium text-foreground">
                    {opportunity.deadline
                      ? new Date(`${opportunity.deadline}T00:00:00`).toLocaleDateString()
                      : "Not specified"}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap gap-2">
                {opportunity.apply_url ? (
                  <a
                    href={opportunity.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-press rounded-xl bg-deep-navy px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-deep-navy/15 hover:bg-deep-navy/90"
                  >
                    Apply on official site
                  </a>
                ) : (
                  <span className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground">
                    Apply link locked · subscription required
                  </span>
                )}
                <button
                  type="button"
                  disabled={busy || savedIds.has(opportunity.id)}
                  onClick={() => void saveOpportunity(opportunity.id)}
                  className="interactive-press rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:border-emerald/40 hover:bg-emerald/5 disabled:opacity-50"
                >
                  {savedIds.has(opportunity.id) ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setReportId(reportId === opportunity.id ? null : opportunity.id)}
                  className="interactive-press rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:border-emerald/40 hover:bg-emerald/5"
                >
                  Report link
                </button>
              </div>

              {reportId === opportunity.id && (
                <form
                  className="origin-menu mt-4 flex flex-col gap-2 rounded-2xl border border-border bg-background p-4 sm:flex-row"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submitReport(opportunity.id);
                  }}
                >
                  <label className="sr-only" htmlFor={`report-${opportunity.id}`}>
                    Why are you reporting this link?
                  </label>
                  <input
                    id={`report-${opportunity.id}`}
                    required
                    minLength={10}
                    maxLength={1000}
                    value={reportReason}
                    onChange={(event) => setReportReason(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
                    placeholder="Describe the issue (10–1000 characters)"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="interactive-press rounded-xl bg-deep-navy px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Submit report
                  </button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
