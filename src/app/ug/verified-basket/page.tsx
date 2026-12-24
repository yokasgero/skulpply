import OpportunityBrowser from "@/components/opportunities/OpportunityBrowser";

export default function VerifiedBasketPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">
          UG-eligible opportunities
        </p>
        <h2 className="mt-1 text-2xl font-bold text-deep-navy">
          Verified Opportunities Basket
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Approved scholarships, fellowships, and IT boot camps open to Ugandan nationals.
          Direct official apply links unlock with an active DGateway subscription.
        </p>
      </div>
      <OpportunityBrowser />
    </div>
  );
}
