"use client";

import { useEffect, useState } from "react";

interface SavedItem {
  id: string;
  item_type: "opportunity" | "master_field";
  item_key: string;
  created_at: string;
}

export default function SavedItems() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/saved")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error ?? "Could not load saved items.");
        }
        return result.items as SavedItem[];
      })
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load saved items.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function removeItem(item: SavedItem) {
    setBusyId(item.id);
    setError("");
    try {
      const response = await fetch("/api/saved", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_type: item.item_type,
          item_key: item.item_key,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not remove saved item.");
      setItems((current) => current.filter(({ id }) => id !== item.id));
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Could not remove saved item.",
      );
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <p role="status" className="py-12 text-center text-sm text-muted-foreground">Loading saved items…</p>;
  }

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="status-enter rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background px-5 py-12 text-center">
          <h3 className="font-semibold text-deep-navy">Nothing saved yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            Saved opportunities and pathways will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="card-lift flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald">
                  {item.item_type === "master_field" ? "Master's field" : "Opportunity"}
                </p>
                <p className="mt-1 break-all font-medium text-deep-navy">
                  {item.item_key}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Saved {new Date(item.created_at).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => void removeItem(item)}
                className="interactive-press rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:border-emerald/40 hover:bg-emerald/5 disabled:opacity-50"
              >
                {busyId === item.id ? "Removing…" : "Remove"}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
