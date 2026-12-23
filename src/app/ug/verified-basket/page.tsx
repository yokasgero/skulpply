import OpportunityBrowser from "@/components/opportunities/OpportunityBrowser";
import Link from "next/link";

export default function VerifiedBasketPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">
          Verified Opportunities Basket
        </h2>
        <p className="mt-1 text-muted-foreground">
          Approved scholarships, fellowships, and boot camps eligible for your
          country. Apply links are provided only to active subscribers.
        </p>
      </div>
      <div className="rounded-xl border border-amber/20 bg-amber/5 p-5">
        <p className="text-sm text-muted-foreground">
          Subscription checkout is not configured. You can review approved
          listings, but links and saving remain restricted until access is
          active.
        </p>
        <Link
          href="/ug/settings"
          className="mt-3 inline-flex text-sm font-semibold text-deep-navy underline"
        >
          View account and payment status
        </Link>
      </div>
      <OpportunityBrowser />
    </div>
  );
}
