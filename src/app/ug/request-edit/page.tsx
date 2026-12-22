export default function RequestEditPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">Request Grade Edit</h2>
        <p className="mt-1 text-muted-foreground">
          This preview does not accept grade edit requests. No request will be
          submitted from this page.
        </p>
      </div>

      <section
        aria-labelledby="request-unavailable-title"
        className="rounded-xl border border-amber/30 bg-amber/10 p-6"
      >
        <h3 id="request-unavailable-title" className="font-semibold text-deep-navy">
          Request workflow unavailable
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The specification requires an authenticated account and a saved,
          payment-verified grade submission before an edit request can be
          reviewed. Those workflows are not connected yet, so this page cannot
          create or track a request.
        </p>
      </section>

      <section
        aria-labelledby="ticket-status-title"
        className="rounded-xl border border-border bg-card p-6"
      >
        <h3 id="ticket-status-title" className="mb-3 text-sm font-bold text-deep-navy">
          Ticket Status
        </h3>
        <p className="text-sm font-medium text-muted-foreground">
          Not connected — no request was created.
        </p>
      </section>
    </div>
  );
}
