"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SECTIONS = [
  { label: "Overview", id: "overview" },
  { label: "AI Scraper Queue", id: "scraper-queue" },
  { label: "Opportunities", id: "opportunities" },
  { label: "Flagged Links", id: "flagged-links" },
  { label: "Grade Unlock Requests", id: "unlock-requests" },
  { label: "Rules Config", id: "rules-config" },
  { label: "Payments & Audit Log", id: "payments-audit" },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-[calc(100vh-3rem)] bg-background text-foreground md:flex">
      <aside className="hidden w-60 shrink-0 border-r border-border bg-deep-navy text-white md:flex md:flex-col">
        <div className="border-b border-white/10 px-5 py-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">Admin Portal</p>
          <h1 className="mt-1 text-lg font-bold">Verification</h1>
        </div>
        <nav aria-label="Admin dashboard sections" className="flex-1 space-y-1 p-3">
          {SECTIONS.map((section) => (
            <Link
              key={section.id}
              href={`${pathname}#${section.id}`}
              className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                section.id === "overview"
                  ? "bg-white/10 text-white"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              }`}
            >
              {section.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <p className="text-xs font-semibold text-white">Preview workspace</p>
          <p className="mt-1 text-[11px] leading-5 text-white/55">Actions are disabled until admin data is connected.</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-12 z-20 border-b border-border bg-card/95 backdrop-blur">
          <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div>
              <p className="text-[11px] text-muted-foreground">Admin / Verification Dashboard</p>
              <p className="text-sm font-semibold text-deep-navy">Review before publication</p>
            </div>
            <span className="rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-xs font-semibold text-amber-800">
              Demo view · no live data
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-8">
          {children}
        </main>
        <nav aria-label="Admin dashboard sections" className="fixed inset-x-0 bottom-0 z-30 flex gap-2 overflow-x-auto border-t border-border bg-card p-2 md:hidden">
          {SECTIONS.map((section) => (
            <Link key={section.id} href={`${pathname}#${section.id}`} className="shrink-0 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground">
              {section.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
