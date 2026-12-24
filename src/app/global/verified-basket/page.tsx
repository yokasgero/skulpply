import OpportunityBrowser from "@/components/opportunities/OpportunityBrowser";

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
          Only approved scholarships, fellowships, and IT boot camps eligible for your
          selected country are shown. Direct official apply links unlock with an active subscription.
        </p>
      </div>
      <OpportunityBrowser />
    </div>
  );
}
