import Link from "next/link";

const CATEGORIES = ["All", "Scholarships", "Fellowships", "IT Boot Camps"];

export default function GlobalVerifiedBasketPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Region-locked listings</p>
          <h2 className="mt-1 text-2xl font-bold text-deep-navy">Verified Opportunities Basket</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Opportunities appear here only after admin review and link checks. Live listings are not connected yet.
          </p>
        </div>
        <span className="rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-xs font-semibold text-amber-800">
          Preview · eligibility not set
        </span>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            Eligible region
            <select className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
              <option>Select country</option>
              <option>Uganda</option>
              <option>Kenya</option>
              <option>Global</option>
            </select>
          </label>
          <p className="text-xs text-muted-foreground">A country must be selected to show eligible opportunities.</p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {CATEGORIES.map((category, index) => (
            <button
              key={category}
              type="button"
              disabled
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed ${
                index === 0
                  ? "border-deep-navy bg-deep-navy text-white"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="mt-6 rounded-xl border border-dashed border-border bg-background px-5 py-12 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-emerald/10 text-lg font-bold text-emerald">✓</span>
          <h3 className="mt-4 font-semibold text-deep-navy">No verified listings to show yet</h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            We won’t display unreviewed links. When the verified feed is connected, listings will include eligibility, deadlines, and suspicious-link reporting.
          </p>
          <Link href="/global/subscription" className="mt-5 inline-flex rounded-xl bg-deep-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep-navy/90">
            View access plans
          </Link>
        </div>
      </section>
    </div>
  );
}
