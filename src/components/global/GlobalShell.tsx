"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { label: "Master's Match", path: "/global" },
  { label: "Verified Basket", path: "/global/verified-basket" },
  { label: "Saved", path: "/global/saved" },
  { label: "Subscription & Settings", path: "/global/subscription" },
] as const;

export default function GlobalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const current = TABS.find((tab) => tab.path === pathname);
  const statusLabel = pathname === "/global"
    ? "Programme data pending verification"
    : pathname === "/global/verified-basket"
      ? "Country-eligible listings"
      : pathname === "/global/subscription"
        ? "Checkout unavailable"
        : "Saved for your account";

  return (
    <div className="mt-14 min-h-[calc(100svh-3.5rem)] bg-background text-foreground md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0f2a4a] text-white md:flex md:flex-col">
          <div className="border-b border-white/10 px-5 py-5">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-300/30 bg-emerald-300/10 text-sm font-black text-emerald-200">S</span>
            <span className="text-sm font-extrabold tracking-tight text-white">Skulpply</span>
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald">
            International
          </p>
          <h1 className="mt-1 text-lg font-bold text-white">Student Platform</h1>
        </div>
        <nav aria-label="International student pages" className="flex-1 space-y-1 p-3">
          {TABS.map((tab) => {
            const active = pathname === tab.path;
            return (
              <Link
                key={tab.path}
                href={tab.path}
                aria-current={active ? "page" : undefined}
                className={`tab-indicator block rounded-xl px-3 py-2.5 text-sm font-medium ${
                  active
                  ? "bg-emerald/15 text-emerald-200 shadow-sm shadow-emerald/5"
                  : "text-white/65 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <p className="text-xs font-semibold text-white">Account workspace</p>
          <p className="mt-1 text-[11px] leading-5 text-white/55">
            Country and preferences are stored in your profile.
          </p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-14 z-20 border-b border-border bg-card/90 shadow-sm shadow-slate-950/[0.02] backdrop-blur-xl">
          <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">International Student <span className="mx-1 text-border">/</span> {current?.label}</p>
              <p className="mt-0.5 text-sm font-semibold text-deep-navy">Global Opportunities</p>
            </div>
            <span className="hidden rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-[11px] font-semibold text-amber-800 sm:inline-flex">
              {statusLabel}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-8">
          <div key={pathname} className="page-transition">
            {children}
          </div>
        </main>
        <nav
          aria-label="International student pages"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(15,42,74,0.07)] backdrop-blur-xl md:hidden"
        >
          {TABS.map((tab) => {
            const active = pathname === tab.path;
            return (
              <Link
                key={tab.path}
                href={tab.path}
                aria-current={active ? "page" : undefined}
                className={`tab-indicator truncate rounded-xl px-1 py-2 text-center text-[10px] font-medium ${
                  active ? "bg-emerald/10 text-emerald" : "text-muted-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
