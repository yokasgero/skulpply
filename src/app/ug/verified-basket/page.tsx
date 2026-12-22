"use client";

import Link from "next/link";

export default function VerifiedBasketPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">Verified Opportunities Basket</h2>
        <p className="text-muted-foreground mt-1">
          Region-locked, official-domain-verified scholarships, fellowships, and
          IT boot camps. Anti-scams checked before students see them.
        </p>
      </div>

      <div className="rounded-xl border border-amber/20 bg-amber/5 p-8 text-center">
        <h3 className="text-lg font-bold text-deep-navy mb-2">Basket Access — Paid</h3>
        <p className="text-sm text-muted-foreground mb-4">
          The Verified Opportunities Basket is DGateway-gated:
          <span className="font-semibold">$5/mo or $50/yr + taxes &amp; fees
            (Stripe card rail)</span>.
        </p>
        <Link
          href="/ug/settings"
          className="inline-flex items-center gap-2 rounded-xl bg-deep-navy px-5 py-2.5 text-light-canvas font-semibold hover:bg-deep-navy/90 transition-colors"
        >
          Subscribe to Basket →
        </Link>
      </div>

      <div className="grid gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-5 opacity-50">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-foreground">Opportunity Card {i}</h4>
              <span className="text-xs font-bold text-emerald border border-emerald/20 bg-emerald/10 px-2 py-0.5 rounded">
                Coming Soon
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Provider · Eligible countries: UG · Deadline TBD · Apply link (hidden until paid)
            </p>
            <div className="flex gap-2">
              <button className="flex-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted/50 disabled:opacity-50" disabled>
                Apply
              </button>
              <button className="rounded-md border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted/50 disabled:opacity-50" disabled>
                Report
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Categories: All · Scholarships · Fellowships · IT Boot Camps. Strictly
        filtered to UG-eligible opportunities.
      </p>
    </div>
  );
}
