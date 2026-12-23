import ProfileSettings from "@/components/auth/ProfileSettings";

const plans = [
  { name: "Monthly", price: "$5", term: "per month" },
  { name: "Annual", price: "$50", term: "per year" },
];

export default function GlobalSubscriptionPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Account &amp; billing</p>
        <h2 className="mt-1 text-2xl font-bold text-deep-navy">Subscription &amp; Settings</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Basket access is paid; prices exclude taxes and payment fees.
          Checkout is not configured, so subscriptions cannot currently be purchased.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map((plan) => (
          <article key={plan.name} className="card-lift rounded-2xl border border-border bg-card p-6 shadow-sm shadow-slate-950/[0.025]">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald">{plan.name}</span>
            <p className="mt-3 text-4xl font-bold text-deep-navy">{plan.price}</p>
            <p className="mt-1 text-sm text-muted-foreground">{plan.term} · plus taxes and fees</p>
            <ul className="mt-5 space-y-2 text-sm text-foreground">
              <li>• Region-eligible verified opportunities</li>
              <li>• Scholarships, fellowships and IT boot camps</li>
              <li>• Official links reviewed before publication</li>
            </ul>
            <button disabled className="mt-6 w-full rounded-xl bg-deep-navy px-4 py-3 text-sm font-semibold text-white opacity-60">
              Checkout unavailable in preview
            </button>
          </article>
        ))}
      </div>
      <section className="rounded-2xl border border-border bg-card p-5">
        <h3 className="font-semibold text-deep-navy">Region &amp; preferences</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Your country and preferences are saved to your Skulpply account.
        </p>
        <div className="mt-5">
          <ProfileSettings />
        </div>
      </section>
    </div>
  );
}
