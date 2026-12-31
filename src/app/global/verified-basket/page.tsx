import OpportunityBrowser from "@/components/opportunities/OpportunityBrowser";

export default function GlobalVerifiedBasketPage() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Verified Opportunities Basket</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Paid access · Strictly filtered by your country eligibility and official domain checks.
        </p>
      </div>
      <OpportunityBrowser countryLabel="Your Country Eligibility" />
    </div>
  );
}
