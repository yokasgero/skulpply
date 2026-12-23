import OpportunityBrowser from "@/components/opportunities/OpportunityBrowser";
import Link from "next/link";

export default function GlobalVerifiedBasketPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">
          Region-locked listings
        </p>
        <h2 className="mt-1 text-2xl font-bold text-deep-navy">
          Verified Opportunities Basket
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Only approved opportunities eligible for your account country are
          shown. Apply links require an active subscription.
        </p>
      </div>
      <div className="rounded-xl border border-amber/20 bg-amber/5 p-5">
        <p className="text-sm text-muted-foreground">
          Subscription checkout is not configured. No payment will be taken.
        </p>
        <Link
          href="/global/subscription"
          className="mt-3 inline-flex text-sm font-semibold text-deep-navy underline"
        >
          View subscription status
        </Link>
      </div>
      <OpportunityBrowser />
    </div>
  );
}
