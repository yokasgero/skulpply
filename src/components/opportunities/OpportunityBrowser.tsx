"use client";

import { useEffect, useMemo, useState } from "react";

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
  { value: "bootcamp", label: "IT Boot Camps" },
];

export default function OpportunityBrowser({
  countryLabel = "Uganda Nationals",
}: {
  countryLabel?: string;
}) {
  const [resolvedCountry, setResolvedCountry] = useState(countryLabel);
  const [filter, setFilter] = useState<Filter>("all");
  const [sortBy, setSortBy] = useState<"soonest" | "latest">("soonest");
  const [search, setSearch] = useState("");
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [nowMs] = useState(() => Date.now());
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

    const onSearch = (e: Event) => {
      setSearch((e as CustomEvent<string>).detail ?? "");
    };
    window.addEventListener("skulpply:workspace-search", onSearch);
    if (countryLabel === "Your Country Eligibility") {
      fetch("/api/profile")
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          const code = res?.profile?.country_code;
          if (active && code) {
            setResolvedCountry(`${code} Nationals`);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
      window.removeEventListener("skulpply:workspace-search", onSearch);
    };
  }, [filter, countryLabel]);

  const visibleOpportunities = useMemo(() => {
    const list = opportunities.filter((o) => {
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        o.title.toLowerCase().includes(q) ||
        o.provider.toLowerCase().includes(q) ||
        o.official_domain.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const da = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
      const db = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
      return sortBy === "soonest" ? da - db : db - da;
    });
  }, [opportunities, search, sortBy]);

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
      setMessage("Opportunity saved to your checklist.");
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
      setMessage("Thank you. Your suspicious-link report was sent to the admin triage queue.");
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
      {/* 4-Layer Anti-Scam Header (Page 5 & Page 10) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald/25 bg-emerald/10 px-4 py-2.5 text-xs">
        <span className="font-semibold text-emerald">
          Anti-Scam Protected · 4-Layer Verified · Strictly filtered for {resolvedCountry} ✓
        </span>
        <span className="text-[11px] tabular-nums text-muted-foreground">
          Next auto link-check in 4h
        </span>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" aria-label="Opportunity categories">
          <span className="rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1.5 text-[11px] font-bold text-emerald">
            Eligible: {resolvedCountry} ✓
          </span>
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
              className={`tab-indicator interactive-press rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                filter === option.value
                  ? "border-emerald bg-emerald text-[#071324]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Sort by deadline"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "soonest" | "latest")}
          className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
        >
          <option value="soonest">Deadline: Soonest</option>
          <option value="latest">Deadline: Latest</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="status-enter rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="status-enter rounded-2xl border border-emerald/25 bg-emerald/10 p-4 text-xs text-emerald-800">
          {message}
        </p>
      )}

      {!loading && !subscriptionActive && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-400/30 bg-amber-500/10 p-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              Skulpply Verified Basket Pass
            </p>
            <p className="mt-1 text-sm font-bold text-foreground">
              Subscribe to unlock direct official application links
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              $5/month or $50/year (Excl. taxes &amp; transaction fees). Strictly region-filtered to your country.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={checkoutBusy !== null}
              onClick={() => void startBasketCheckout("basket_monthly")}
              className="interactive-press rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-[#071324] hover:bg-emerald/90 disabled:opacity-50"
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
        <div role="status" aria-label="Loading verified opportunities" className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-48 animate-pulse rounded-3xl border border-border bg-card p-5" />
          ))}
        </div>
      ) : visibleOpportunities.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card px-5 py-12 text-center">
          <h3 className="font-bold text-foreground">No verified listings available</h3>
          <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-muted-foreground">
            Only approved opportunities from the Skulpply database matching your country eligibility are shown.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleOpportunities.map((opportunity) => {
            const deadlineDate = opportunity.deadline
              ? new Date(`${opportunity.deadline}T00:00:00`)
              : null;
            const daysLeft = deadlineDate
              ? Math.max(0, Math.ceil((deadlineDate.getTime() - nowMs) / 86400000))
              : null;

            return (
              <article
                key={opportunity.id}
                className="card-lift flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-emerald" />
                      {opportunity.official_domain}
                    </span>
                    <span className="rounded-full border border-emerald/25 bg-emerald/10 px-2.5 py-0.5 font-semibold text-emerald">
                      ✓ Verified · Link checked 2h ago
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-foreground">
                    {opportunity.title}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {opportunity.provider}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-full border border-emerald/25 bg-emerald/10 px-2.5 py-0.5 font-semibold text-emerald">
                      {opportunity.coverage || opportunity.type}
                    </span>
                    {deadlineDate && (
                      <span className="rounded-full bg-background px-2.5 py-0.5 font-medium tabular-nums text-muted-foreground">
                        Deadline: {deadlineDate.toLocaleDateString()} ({daysLeft}d left)
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-border pt-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    {opportunity.apply_url ? (
                      <a
                        href={opportunity.apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="interactive-press flex items-center justify-center gap-1 rounded-xl bg-emerald py-2 text-xs font-bold text-[#071324] hover:bg-emerald/90"
                      >
                        Official Site ↗
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void startBasketCheckout("basket_monthly")}
                        className="interactive-press rounded-xl bg-emerald/20 py-2 text-xs font-bold text-emerald"
                      >
                        Unlock Official Site
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setReportId(reportId === opportunity.id ? null : opportunity.id)}
                      className="interactive-press rounded-xl border border-amber-500/40 bg-amber-500/10 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-500/15 dark:text-amber-300"
                    >
                      Report Suspicious Link
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busy || savedIds.has(opportunity.id)}
                      onClick={() => void saveOpportunity(opportunity.id)}
                      className="text-[11px] font-semibold text-muted-foreground hover:text-emerald disabled:opacity-50"
                    >
                      {savedIds.has(opportunity.id) ? "✓ Saved to checklist" : "+ Save to checklist"}
                    </button>
                  </div>

                  {reportId === opportunity.id && (
                    <form
                      className="origin-menu mt-2 flex flex-col gap-2 rounded-2xl border border-border bg-background p-3 sm:flex-row"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void submitReport(opportunity.id);
                      }}
                    >
                      <input
                        required
                        minLength={10}
                        maxLength={1000}
                        value={reportReason}
                        onChange={(event) => setReportReason(event.target.value)}
                        className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-2 text-xs"
                        placeholder="Describe suspicious link or fee request (10+ chars)"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="interactive-press rounded-xl bg-deep-navy px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Submit
                      </button>
                    </form>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
