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

  return (
    <div className="min-h-[calc(100vh-3rem)] bg-background text-foreground md:flex">
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card md:flex md:flex-col">
        <div className="border-b border-border px-5 py-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald">
            International
          </p>
          <h1 className="mt-1 text-lg font-bold text-deep-navy">Student Platform</h1>
        </div>
        <nav aria-label="International student pages" className="flex-1 space-y-1 p-3">
          {TABS.map((tab) => {
            const active = pathname === tab.path;
            return (
              <Link
                key={tab.path}
                href={tab.path}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald/10 text-deep-navy"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-4">
          <p className="text-xs font-semibold text-deep-navy">Preview workspace</p>
          <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
            Matching and subscription data is not connected yet.
          </p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-12 z-20 border-b border-border bg-card/95 backdrop-blur">
          <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div>
              <p className="text-[11px] text-muted-foreground">International Student / {current?.label}</p>
              <p className="text-sm font-semibold text-deep-navy">Global Opportunities</p>
            </div>
            <span className="rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-xs font-semibold text-amber-800">
              Preview · no active subscription
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-8">
          {children}
        </main>
        <nav
          aria-label="International student pages"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card px-1 py-2 md:hidden"
        >
          {TABS.map((tab) => {
            const active = pathname === tab.path;
            return (
              <Link
                key={tab.path}
                href={tab.path}
                aria-current={active ? "page" : undefined}
                className={`truncate px-1 text-center text-[10px] font-medium ${
                  active ? "text-emerald" : "text-muted-foreground"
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
