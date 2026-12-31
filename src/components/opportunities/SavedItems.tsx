"use client";

import { useEffect, useMemo, useState } from "react";

interface SavedItem {
  id: string;
  item_type: "opportunity" | "master_field";
  item_key: string;
  created_at: string;
}

export default function SavedItems() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, "Applying" | "Saved">>({});
  const [filter, setFilter] = useState<"all" | "soon" | "applying" | "saved">("all");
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

  function exportCsv() {
    const header = "Title,Category,Status,Saved Date\n";
    const rows = items
      .map((item) => {
        const status = statusMap[item.id] ?? "Saved";
        const cat = item.item_type === "master_field" ? "Master's Field" : "Opportunity";
        return `"${item.item_key.replaceAll('"', '""')}","${cat}","${status}","${new Date(item.created_at).toLocaleDateString()}"`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "skulpply-saved-checklist.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      const status = statusMap[item.id] ?? "Saved";
      if (filter === "applying") return status === "Applying";
      if (filter === "saved") return status === "Saved";
      return true;
    });
  }, [items, filter, statusMap]);

  if (loading) {
    return <p role="status" className="py-12 text-center text-xs text-muted-foreground">Loading saved items…</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all" as const, label: `All (${items.length})` },
            { id: "soon" as const, label: "Deadline Soon" },
            { id: "applying" as const, label: "Applying" },
            { id: "saved" as const, label: "Saved" },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === pill.id
                  ? "border-emerald bg-emerald text-[#071324]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={items.length === 0}
          className="interactive-press rounded-xl border border-emerald/35 bg-emerald/10 px-4 py-2 text-xs font-bold text-emerald hover:bg-emerald/15 disabled:opacity-40"
        >
          ↓ Export Checklist (CSV)
        </button>
      </div>

      {error && (
        <p role="alert" className="status-enter rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}

      {visibleItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card px-5 py-12 text-center">
          <h3 className="font-bold text-foreground">Nothing saved yet</h3>
          <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-muted-foreground">
            Saved opportunities and Master&apos;s pathways will appear here with application status tracking.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-background/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-6 py-3.5">Opportunity / Pathway</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Saved On</th>
                  <th className="px-4 py-3.5">Application Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleItems.map((item) => {
                  const status = statusMap[item.id] ?? "Saved";
                  return (
                    <tr key={item.id} className="hover:bg-background/40">
                      <td className="px-6 py-4">
                        <p className="font-bold text-foreground">{item.item_key}</p>
                        <p className="mt-0.5 text-[11px] text-emerald">✓ Verified</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-full bg-background px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                          {item.item_type === "master_field" ? "Master's Field" : "Opportunity"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 tabular-nums text-muted-foreground">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-4">
                        <select
                          aria-label={`Application status for ${item.item_key}`}
                          value={status}
                          onChange={(e) =>
                            setStatusMap((prev) => ({
                              ...prev,
                              [item.id]: e.target.value as "Applying" | "Saved",
                            }))
                          }
                          className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground"
                        >
                          <option value="Applying">Applying</option>
                          <option value="Saved">Saved</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void removeItem(item)}
                          className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:border-red-400/50 hover:text-red-500 disabled:opacity-50"
                        >
                          {busyId === item.id ? "Removing…" : "Remove"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
