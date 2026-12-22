export default function SavedPage() {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">Your shortlist</p>
      <h2 className="mt-1 text-2xl font-bold text-deep-navy">Saved</h2>
      <div className="mt-7 rounded-xl border border-dashed border-border bg-background px-5 py-12 text-center">
        <h3 className="font-semibold text-deep-navy">Nothing saved yet</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          Saved master’s fields and approved opportunities will appear here with deadline reminders.
          Saving is not connected in this preview.
        </p>
      </div>
    </section>
  );
}
