import OpportunityBrowser from "@/components/opportunities/OpportunityBrowser";

export default function UgVerifiedBasketPage() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Verified Basket</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Scholarships, fellowships, and IT boot camps filtered for Uganda Nationals with automated link verification.
        </p>
      </div>
      <OpportunityBrowser countryLabel="Uganda Nationals" />
    </div>
  );
}
