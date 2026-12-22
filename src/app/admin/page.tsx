const metrics = [
  { label: "Pending university updates", value: "—", note: "Database not connected" },
  { label: "Verified opportunities", value: "—", note: "Database not connected" },
  { label: "Suspicious-link reports", value: "—", note: "Database not connected" },
  { label: "Grade unlock requests", value: "—", note: "Database not connected" },
];

const panels = [
  {
    id: "scraper-queue",
    title: "AI-scraped university documents",
    text: "New PDFs and fee updates will appear here for review before any course information is published.",
  },
  {
    id: "opportunities",
    title: "Opportunities manager",
    text: "Create and review scholarships, fellowships and boot camps with country eligibility and official source links.",
  },
  {
    id: "flagged-links",
    title: "Flagged links",
    text: "Student reports and link-health alerts will be listed here for investigation.",
  },
  {
    id: "unlock-requests",
    title: "Grade unlock requests",
    text: "Review correction reasons and grant at most one edit window per approved request.",
  },
  {
    id: "rules-config",
    title: "Rules configuration",
    text: "Manage curriculum grades, weighting rules and the female affirmative bonus without a code release.",
  },
  {
    id: "payments-audit",
    title: "Payments & audit log",
    text: "Payment transactions and timestamped admin decisions will appear here when the database is connected.",
  },
];

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <section id="overview">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Operations</p>
          <h2 className="mt-1 text-2xl font-bold text-deep-navy">Admin &amp; Verification Dashboard</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Nothing is published to students until it has passed the required review checks.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <article key={metric.label} className="rounded-2xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">{metric.label}</p>
              <p className="mt-3 text-3xl font-bold tabular-nums text-deep-navy">{metric.value}</p>
              <p className="mt-2 text-xs text-muted-foreground">{metric.note}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <article className="rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h3 className="font-bold text-deep-navy">AI Scraper Queue</h3>
              <p className="mt-1 text-xs text-muted-foreground">Review source documents before publication</p>
            </div>
            <button disabled className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted-foreground opacity-60">
              Run scraper
            </button>
          </div>
          <div id="scraper-queue" className="p-5">
            <div className="rounded-xl border border-dashed border-border bg-background px-5 py-10 text-center">
              <h4 className="font-semibold text-deep-navy">Queue not connected</h4>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                Scraped documents will show their source, extracted fields and pending-review status here.
              </p>
            </div>
          </div>
        </article>

        <article id="unlock-requests" className="rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <h3 className="font-bold text-deep-navy">Grade Unlock Requests</h3>
            <p className="mt-1 text-xs text-muted-foreground">Student correction requests</p>
          </div>
          <div className="p-5">
            <div className="rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center">
              <p className="font-semibold text-deep-navy">No connected requests</p>
              <p className="mt-2 text-sm text-muted-foreground">Requests will appear here when the review API is wired to the dashboard.</p>
            </div>
          </div>
        </article>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {panels.filter((panel) => !["scraper-queue", "unlock-requests"].includes(panel.id)).map((panel) => (
          <article id={panel.id} key={panel.id} className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-semibold text-deep-navy">{panel.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{panel.text}</p>
            <span className="mt-4 inline-flex rounded-full bg-amber/10 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              Not connected
            </span>
          </article>
        ))}
      </section>
    </div>
  );
}
