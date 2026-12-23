"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { label: "Course Matches", path: "/ug/course-matches", icon: "⌕" },
  { label: "Grade Entry", path: "/ug/grade-entry", icon: "▤" },
  { label: "Verified Basket", path: "/ug/verified-basket", icon: "◇" },
  { label: "Request Edit", path: "/ug/request-edit", icon: "↗" },
  { label: "Settings & Payments", path: "/ug/settings", icon: "⚙" },
] as const;

export default function UgLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const activeTab = TABS.find((tab) => tab.path === pathname);
  const statusLabel = pathname === "/ug/course-matches" ? "Course data pending verification" : "Uganda student workspace";

  return (
    <div className="mt-14 min-h-[calc(100svh-3.5rem)] bg-background text-foreground md:flex">
        <aside className="hidden w-64 shrink-0 border-r border-border bg-card md:flex md:flex-col">
          <div className="border-b border-border px-5 py-5">
            <div className="mb-5 flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-deep-navy text-sm font-black text-white shadow-lg shadow-deep-navy/15">S</span>
              <span className="text-sm font-extrabold tracking-tight text-deep-navy">Skulpply</span>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald">
              Uganda Student
            </p>
            <h1 className="mt-1 text-lg font-bold text-deep-navy">Dashboard</h1>
          </div>
          <nav aria-label="Uganda student pages" className="flex-1 space-y-1 p-3">
            {TABS.map((tab) => {
              const active = pathname === tab.path;
              return (
                <Link
                  key={tab.path}
                  href={tab.path}
                  aria-current={active ? "page" : undefined}
                  className={`tab-indicator group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-emerald/10 text-deep-navy shadow-sm shadow-emerald/5"
                      : "text-muted-foreground hover:translate-x-0.5 hover:bg-muted/40 hover:text-foreground"
                  }`}
                >
                  <span className={`grid h-7 w-7 place-items-center rounded-lg text-[10px] font-bold transition-colors ${active ? "bg-emerald text-deep-navy" : "bg-background text-emerald group-hover:bg-emerald/10"}`}>
                    {tab.icon}
                  </span>
                  {tab.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-border p-4">
            <p className="text-xs font-semibold text-deep-navy">Account workspace</p>
            <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
              Grade drafts are saved privately to your account.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-14 z-20 border-b border-border bg-card/90 shadow-sm shadow-slate-950/[0.02] backdrop-blur-xl">
            <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">Uganda Student <span className="mx-1 text-border">/</span> {activeTab?.label ?? "Dashboard"}</p>
                <p className="mt-0.5 text-sm font-semibold text-deep-navy">2026/2027 Admissions</p>
              </div>
              <span className="hidden items-center gap-2 rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-[11px] font-semibold text-amber-800 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                {statusLabel}
              </span>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-8">
            <div key={pathname} className="page-transition">
              {children}
            </div>
          </main>
        </div>

        <nav
          aria-label="Uganda student pages"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(15,42,74,0.07)] backdrop-blur-xl md:hidden"
        >
          {TABS.map((tab) => {
            const active = pathname === tab.path;
            return (
              <Link
                key={tab.path}
                href={tab.path}
                aria-current={active ? "page" : undefined}
                className={`tab-indicator flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-center text-[10px] font-medium ${
                  active ? "bg-emerald/10 text-emerald" : "text-muted-foreground"
                }`}
              >
                <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-md text-[10px] font-bold">{tab.icon}</span>
                <span className="max-w-full truncate">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
    </div>
  );
}
