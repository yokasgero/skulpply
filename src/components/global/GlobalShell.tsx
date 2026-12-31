"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import SkulpplyLogo from "@/components/SkulpplyLogo";
import WorkspaceHeader from "@/components/WorkspaceHeader";
import { getCurrentUser } from "@/lib/auth";
import type { ServerWorkspaceUser } from "@/lib/require-role";

const SIDEBAR_ITEMS = [
  { label: "Master's Match", path: "/global", key: "match" },
  { label: "Verified Basket", path: "/global/verified-basket", key: "basket" },
  { label: "Saved", path: "/global/saved", key: "saved" },
  { label: "Subscription", path: "/global/subscription", key: "plan" },
] as const;

const MOBILE_NAV_ITEMS = [
  { label: "Match", path: "/global", key: "match" },
  { label: "Basket", path: "/global/verified-basket", key: "basket" },
  { label: "Saved", path: "/global/saved", key: "saved" },
  { label: "Plan", path: "/global/subscription", key: "plan" },
] as const;

function NavIcon({ name, active }: { name: string; active?: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-emerald" : ""}`;
  switch (name) {
    case "match":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12 3 2 8l10 5 10-5-10-5Zm-6 7.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "basket":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M6 8h12l-1 11H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "saved":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      );
    case "plan":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
          <path d="M3 10h18M7 15h4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
          <path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17.5h.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
  }
}

export default function GlobalLayout({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: ServerWorkspaceUser | null;
}) {
  const pathname = usePathname();
  const [basketCount, setBasketCount] = useState<number | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [subActive, setSubActive] = useState(false);
  const [displayName, setDisplayName] = useState(() => {
    if (!initialUser) return "Student";
    return (
      initialUser.full_name?.trim() ||
      (initialUser.email ? initialUser.email.split("@")[0] : "Student")
    );
  });
  const [countryCode, setCountryCode] = useState(
    initialUser?.country_code ?? "Global",
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      initialUser ? Promise.resolve(initialUser) : getCurrentUser().catch(() => null),
      fetch("/api/opportunities").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/saved").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/profile").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([user, oppsRes, savedRes, profileRes]) => {
        if (!active) return;
        if (user) {
          const fullName = (user as { full_name?: string | null }).full_name?.trim();
          setDisplayName(fullName || (user.email ? user.email.split("@")[0] : "Student"));
        }
        if (profileRes?.profile?.country_code) {
          setCountryCode(profileRes.profile.country_code);
        }
        if (oppsRes) {
          setBasketCount((oppsRes.opportunities ?? []).length);
          setSubActive(Boolean(oppsRes.subscription_active));
        }
        if (savedRes?.items) {
          setSavedCount(savedRes.items.length);
        }
      })
      .catch(() => {});

    const refreshSaved = () => {
      fetch("/api/saved")
        .then((r) => (r.ok ? r.json() : null))
        .then((savedRes) => {
          if (active && savedRes?.items) {
            setSavedCount(savedRes.items.length);
          }
        })
        .catch(() => {});
    };
    window.addEventListener("skulpply:saved-updated", refreshSaved);

    return () => {
      active = false;
      window.removeEventListener("skulpply:saved-updated", refreshSaved);
    };
  }, [initialUser]);

  const current = SIDEBAR_ITEMS.find((tab) => tab.path === pathname) ?? SIDEBAR_ITEMS[0];
  const initials = displayName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-background text-foreground md:flex">
      {/* Desktop Sidebar */}
      <aside
        className="hidden w-64 shrink-0 border-r border-border md:flex md:flex-col"
        style={{ background: "var(--app-sidebar-bg)" }}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <SkulpplyLogo variant="auto" size={28} />
          <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[10px] font-bold text-emerald">
            Global
          </span>
        </div>

        <nav aria-label="International student pages" className="flex-1 space-y-1 p-3">
          {SIDEBAR_ITEMS.map((item) => {
            const active = pathname === item.path;
            const badge =
              item.key === "basket"
                ? basketCount
                : item.key === "saved"
                  ? savedCount
                  : null;
            return (
              <Link
                key={item.path}
                href={item.path}
                aria-current={active ? "page" : undefined}
                className={`tab-indicator flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                  active
                    ? "bg-emerald text-[#071324] shadow-sm shadow-emerald/15"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <NavIcon name={item.key} />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-[#071324]/15 text-[#071324]"
                        : "bg-emerald/15 text-emerald"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3 space-y-1">
          <Link
            href="/global/subscription#settings"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted/40 hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.2.64.78 1.08 1.45 1.09H21a2 2 0 1 1 0 4h-.09c-.67.01-1.25.45-1.51 1.09Z" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <span>Settings</span>
          </Link>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-muted-foreground hover:bg-muted/40 hover:text-foreground"
          >
            <NavIcon name="help" />
            <span>Help &amp; Support</span>
          </button>

          <div className="mt-2 flex items-center gap-2.5 rounded-2xl border border-border bg-background/60 p-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald/15 text-xs font-bold text-emerald">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-foreground">{displayName}</p>
              <p className="text-[10px] text-muted-foreground">{countryCode} · Global</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceHeader
          breadcrumb="Global"
          currentLabel={current.label}
          searchPlaceholder="Search Master's programmes, scholarships, or deadlines..."
          mobileTitle={current.label}
          initialUser={initialUser}
          statusBadge={
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                subActive
                  ? "border-emerald/30 bg-emerald/10 text-emerald"
                  : "border-amber-400/35 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              }`}
            >
              {subActive ? "Active · $5/mo ($50/yr)" : "Skulpply Pass · $5/mo"}
            </span>
          }
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-32 sm:px-6 lg:px-8 md:pb-8">
          <div key={pathname} className="page-transition">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile PWA Floating Frosted-Glass Pill Bottom Nav (5 items) */}
      <nav
        aria-label="International student mobile navigation"
        className="floating-pill-nav fixed inset-x-3 bottom-3 z-40 mx-auto grid max-w-md grid-cols-5 items-center rounded-full border border-border/80 px-2 py-1.5 shadow-2xl shadow-slate-950/20 md:hidden"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const active = pathname === item.path;
          return (
            <Link
              key={item.path}
              href={item.path}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors ${
                active ? "bg-emerald/15 text-emerald" : "text-muted-foreground"
              }`}
            >
              <NavIcon name={item.key} active={active} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold ${
            moreOpen ? "bg-emerald/15 text-emerald" : "text-muted-foreground"
          }`}
        >
          <span className="text-sm leading-4">•••</span>
          <span>More</span>
        </button>
      </nav>

      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border-t border-border bg-card p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-foreground">More Options</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/global/subscription#settings"
                onClick={() => setMoreOpen(false)}
                className="flex flex-col gap-1 rounded-2xl border border-border bg-background p-4 text-xs font-semibold text-foreground"
              >
                <span>Account Settings</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setHelpOpen(true);
                }}
                className="flex flex-col gap-1 rounded-2xl border border-border bg-background p-4 text-left text-xs font-semibold text-foreground"
              >
                <span>Help &amp; Support</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="global-help-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="modal-transition my-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 id="global-help-title" className="text-base font-bold text-foreground">
                Skulpply Global Support
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
              >
                Close
              </button>
            </div>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Every listing in the Verified Opportunities Basket is filtered by your country eligibility and checked for official domain authenticity. Use &ldquo;Report Suspicious Link&rdquo; on any card to flag an issue for immediate admin review.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
