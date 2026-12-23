import SavedItems from "@/components/opportunities/SavedItems";

export default function SavedPage() {
  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">
          Your shortlist
        </p>
        <h2 className="mt-1 text-2xl font-bold text-deep-navy">Saved</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Saved items are stored in your account and can be removed at any time.
        </p>
      </div>
      <SavedItems />
    </section>
  );
}
