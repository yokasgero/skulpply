"use client";

import { usePathname } from "next/navigation";

/**
 * Weight summary banner — shown on Course Matches page after payment.
 * Displays total weight, bonus breakdown, and lock status.
 */
interface WeightingBannerProps {
  totalWeight: number;
  breakdown: string[];
  lockState: "draft" | "submitted" | "locked" | "unlock_requested" | "admin_unlocked";
}

export default function WeightingBanner({
  totalWeight,
  breakdown,
  lockState,
}: WeightingBannerProps) {
  const pathname = usePathname();
  const showDetails = pathname.includes("course-matches");

  return (
    <div className="rounded-xl border border-emerald/20 bg-emerald/5 p-5 mb-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-deep-navy">Weight Summary</h2>
          <p className="text-sm text-muted-foreground">
            PUJAB weight for public universities · {"minimum entry" + " for private"}
          </p>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold tabular-nums text-deep-navy">
            {totalWeight}
          </span>
          <span className="text-sm font-semibold text-emerald">
            pts
          </span>
        </div>

        <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-emerald/30 bg-emerald/10">
          <span className="w-2 h-2 rounded-full bg-emerald" />
          <span className={`text-xs font-semibold ${
            lockState === "locked" || lockState === "admin_unlocked"
              ? "text-emerald-800"
              : "text-emerald-600"
          }`}>
            {lockState === "locked"
              ? "Grades Locked"
              : lockState === "admin_unlocked"
              ? "Edit Window Open"
              : lockState === "unlock_requested"
              ? "Unlock Pending"
              : "Draft"}
          </span>
        </div>
      </div>

      {showDetails && breakdown.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {breakdown.map((b, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-background text-xs text-foreground"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald" />
              {b}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
