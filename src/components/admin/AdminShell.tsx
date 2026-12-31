"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import SkulpplyLogo from "@/components/SkulpplyLogo";
import WorkspaceHeader from "@/components/WorkspaceHeader";
import { getCurrentUser } from "@/lib/auth";
import type { ServerWorkspaceUser } from "@/lib/require-role";

const ADMIN_MODULES = [
  { id: "overview", label: "Overview", href: "/admin" },
  { id: "scraper", label: "AI Scraper Queue", href: "/admin?tab=scraper" },
  { id: "opportunities", label: "Opportunities", href: "/admin?tab=opportunities" },
  { id: "flagged", label: "Flagged Links", href: "/admin?tab=flagged" },
  { id: "unlocks", label: "Grade Unlocks", href: "/admin?tab=unlocks" },
  { id: "payments", label: "Payments", href: "/admin?tab=payments" },
  { id: "email-queue", label: "Email Queue", href: "/admin?tab=email-queue" },
  { id: "rules", label: "Weighting Rules", href: "/admin?tab=rules" },
] as const;

const MOBILE_NAV = [
  { id: "overview", label: "Overview", href: "/admin" },
  { id: "scraper", label: "Scraper", href: "/admin?tab=scraper" },
  { id: "opportunities", label: "Opps", href: "/admin?tab=opportunities" },
  { id: "unlocks", label: "Unlocks", href: "/admin?tab=unlocks" },
] as const;

function AdminIcon({ id, active }: { id: string; active?: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-emerald" : ""}`;
  switch (id) {
    case "overview":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.75" />
          <rect x="13" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.75" />
          <rect x="3" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.75" />
          <rect x="13" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      );
    case "scraper":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12 3v3m0 12v3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M3 12h3m12 0h3M4.9 19.1 7 17m10-10 2.1-2.1" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      );
    case "opportunities":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12 3 14.8 8.6 21 9.5l-4.5 4.4 1.1 6.2L12 17.2 6.4 20.1l1.1-6.2L3 9.5l6.2-.9L12 3Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      );
    case "flagged":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M5 21V4h12l-2 4 2 4H5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "unlocks":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="4" y="11" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.75" />
          <path d="M8 11V7a4 4 0 0 1 7.5-2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case "payments":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
          <path d="M3 10h18M7 15h4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case "email-queue":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
          <path d="m3 7 9 6 9-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case "rules":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="9" cy="7" r="2" fill="currentColor" />
          <circle cx="15" cy="12" r="2" fill="currentColor" />
          <circle cx="10" cy="17" r="2" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.2.64.78 1.08 1.45 1.09H21a2 2 0 1 1 0 4h-.09c-.67.01-1.25.45-1.51 1.09Z" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
  }
}

function AdminShellInner({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: ServerWorkspaceUser | null;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [adminName, setAdminName] = useState(() => {
    if (!initialUser) return "Admin";
    return (
      initialUser.full_name?.trim() ||
      (initialUser.email ? initialUser.email.split("@")[0] : "Admin")
    );
  });
  const [counts, setCounts] = useState({
    scraper: 0,
    flagged: 0,
    unlocks: 0,
    email: 0,
  });

  const isConfigRoute = pathname.startsWith("/admin/scraper/config");
  const activeTab = isConfigRoute ? "scraper" : (searchParams.get("tab") ?? "overview");

  useEffect(() => {
    let active = true;
    Promise.all([
      initialUser ? Promise.resolve(initialUser) : getCurrentUser().catch(() => null),
      fetch("/api/admin/overview").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/admin/workspace").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([user, ov, ws]) => {
        if (!active) return;
        if (user) {
          const full = (user as { full_name?: string | null }).full_name?.trim();
          setAdminName(full || (user.email ? user.email.split("@")[0] : "Admin"));
        }
        const queuedEmail = (ws?.verification_queue ?? []).filter(
          (q: { status: string }) => q.status === "queued",
        ).length;
        setCounts({
          scraper: ov?.metrics?.pending_university_updates ?? 0,
          flagged: ov?.metrics?.suspicious_link_reports ?? 0,
          unlocks: ov?.metrics?.grade_unlock_requests ?? 0,
          email: queuedEmail,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [initialUser]);

  const currentModule =
    isConfigRoute
      ? { label: "Configure AI Scraper" }
      : ADMIN_MODULES.find((m) => m.id === activeTab) ??
        (activeTab === "settings" ? { label: "Settings" } : ADMIN_MODULES[0]);

  function getBadgeCount(id: string): number | null {
    if (id === "scraper") return counts.scraper;
    if (id === "flagged") return counts.flagged;
    if (id === "unlocks") return counts.unlocks;
    if (id === "email-queue") return counts.email;
    return null;
  }

  return (
    <div className="min-h-dvh bg-background text-foreground md:flex">
      {/* Fixed Deep Navy Gradient Sidebar (Pages 13–21) */}
      <aside
        className="relative hidden w-64 shrink-0 overflow-hidden border-r border-white/10 text-white md:flex md:flex-col"
        style={{
          background:
            "radial-gradient(circle at 18% 8%, rgba(16, 185, 129, 0.22) 0%, transparent 42%), linear-gradient(180deg, #0F2A4A 0%, #0B1F38 52%, #071324 100%)",
        }}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <SkulpplyLogo variant="dark" size={28} />
          <span className="rounded-full bg-emerald/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
            Admin
          </span>
        </div>

        <nav aria-label="Admin Console modules" className="flex-1 space-y-1 p-3">
          {ADMIN_MODULES.map((mod) => {
            const active = activeTab === mod.id;
            const badge = getBadgeCount(mod.id);
            return (
              <Link
                key={mod.id}
                href={mod.href}
                aria-current={active ? "page" : undefined}
                className={`tab-indicator flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                  active
                    ? "border border-emerald/30 bg-gradient-to-r from-emerald/25 to-white/10 text-white shadow-sm"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <AdminIcon id={mod.id} active={active} />
                  <span>{mod.label}</span>
                </span>
                {badge !== null && badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      mod.id === "flagged"
                        ? "bg-red-500 text-white"
                        : mod.id === "unlocks" || mod.id === "email-queue"
                          ? "bg-amber-500 text-[#071324]"
                          : "bg-white/20 text-white"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-1">
          <Link
            href="/admin?tab=settings"
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              activeTab === "settings"
                ? "bg-white/15 text-white"
                : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <AdminIcon id="settings" active={activeTab === "settings"} />
            <span>Settings</span>
          </Link>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-white/70 hover:bg-white/10 hover:text-white"
          >
            <span className="grid h-4 w-4 place-items-center rounded-full border border-white/40 text-[10px]">
              ?
            </span>
            <span>Help &amp; Support</span>
          </button>

          <div className="mt-2 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2.5">
            <p className="truncate text-xs font-bold text-white">{adminName} · Admin</p>
            <p className="text-[10px] text-white/55">Verification Console</p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceHeader
          breadcrumb={isConfigRoute ? "Admin / AI Scraper Queue" : "Admin"}
          currentLabel={currentModule.label}
          searchPlaceholder="Search Ugandan universities, PDFs, students, or URLs..."
          mobileTitle={currentModule.label}
          initialUser={initialUser}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-32 sm:px-6 lg:px-8 md:pb-8">
          <div key={`${pathname}-${activeTab}`} className="page-transition">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile PWA Floating Frosted-Glass Pill Bottom Nav (5 items: Overview | Scraper | Opps | Unlocks | More) */}
      <nav
        aria-label="Admin mobile navigation"
        className="floating-pill-nav fixed inset-x-3 bottom-3 z-40 mx-auto grid max-w-md grid-cols-5 items-center rounded-full border border-border/80 px-2 py-1.5 shadow-2xl shadow-slate-950/20 md:hidden"
      >
        {MOBILE_NAV.map((item) => {
          const active = activeTab === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors ${
                active ? "bg-emerald/15 text-emerald" : "text-muted-foreground"
              }`}
            >
              <AdminIcon id={item.id} active={active} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold ${
            drawerOpen ? "bg-emerald/15 text-emerald" : "text-muted-foreground"
          }`}
        >
          <span className="text-sm leading-4">•••</span>
          <span>More</span>
        </button>
      </nav>

      {/* Mobile 2-Column Icon Tile Grid for ALL 8 Admin Modules + Settings (Page 24 & Page 28) */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All 8 Admin Modules"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border-t border-border bg-card p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-foreground">All 8 Admin Modules</p>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {ADMIN_MODULES.map((mod) => {
                const badge = getBadgeCount(mod.id);
                const active = activeTab === mod.id;
                return (
                  <Link
                    key={mod.id}
                    href={mod.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-xs font-semibold ${
                      active
                        ? "border-emerald bg-emerald/10 text-emerald"
                        : "border-border bg-background text-foreground"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <AdminIcon id={mod.id} active={active} />
                      <span className="truncate">{mod.label}</span>
                    </span>
                    {badge !== null && badge > 0 && (
                      <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[10px] font-bold tabular-nums text-emerald">
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
              <Link
                href="/admin?tab=settings"
                onClick={() => setDrawerOpen(false)}
                className="col-span-2 flex items-center gap-2 rounded-2xl border border-border bg-background p-3.5 text-xs font-semibold text-foreground"
              >
                <AdminIcon id="settings" />
                <span>Settings &amp; Nationalities</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="modal-transition w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">Admin Console Help</h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
              >
                Close
              </button>
            </div>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Use the Admin Console to review AI-scraped university PDFs, moderate Opportunities CMS &amp; Flagged Links, approve UNEB Grade Unlock appeals, monitor DGateway webhooks &amp; Brevo queued_grace emails, and configure Old/New PUJAB weighting rules.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: ServerWorkspaceUser | null;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <AdminShellInner initialUser={initialUser}>{children}</AdminShellInner>
    </Suspense>
  );
}
