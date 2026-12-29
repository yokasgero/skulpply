"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import SkulpplyLogo from "@/components/SkulpplyLogo";

const SECTIONS = [
  { label: "Overview", id: "overview" },
  { label: "AI Scraper Queue", id: "scraper-queue" },
  { label: "Universities & Courses", id: "universities-courses" },
  { label: "Opportunities", id: "opportunities" },
  { label: "Flagged Links", id: "flagged-links" },
  { label: "Grade Unlock Requests", id: "unlock-requests" },
  { label: "Rules Config", id: "rules-config" },
  { label: "Payments & Audit Log", id: "payments-audit" },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mt-14 min-h-[calc(100svh-3.5rem)] bg-background text-foreground md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-deep-navy text-white md:flex md:flex-col">
        <div className="border-b border-white/10 px-5 py-5">
          <div className="mb-5">
            <SkulpplyLogo variant="dark" size={32} subtitle="Admin Portal" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">Admin Portal</p>
          <h1 className="mt-1 text-lg font-bold">Verification</h1>
        </div>
        <nav aria-label="Admin dashboard sections" className="flex-1 space-y-1 p-3">
          {SECTIONS.map((section) => (
            <Link
              key={section.id}
              href={`${pathname}#${section.id}`}
              className={`tab-indicator block rounded-xl px-3 py-2.5 text-sm font-medium ${
                  section.id === "overview"
                  ? "bg-white/10 text-white shadow-sm shadow-black/10"
                  : "text-white/65 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"
              }`}
            >
              {section.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-white/80">AI Pipeline Status</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[94%] rounded-full bg-emerald" />
            </div>
            <p className="mt-1.5 font-mono text-[10px] text-white/50">v2.4.1 · NCHE &amp; MoES sync</p>
          </div>
          <p className="text-[11px] leading-5 text-white/55">Open requests and payment records in one place.</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-14 z-20 border-b border-border bg-card/90 shadow-sm shadow-slate-950/[0.02] backdrop-blur-xl">
          <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Admin <span className="mx-1 text-border">/</span> Verification Dashboard</p>
              <p className="mt-0.5 text-sm font-semibold text-deep-navy">Review before publication</p>
            </div>
            <span className="rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-xs font-semibold text-amber-800">
              Admin operations
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-8">
          <div key={pathname} className="page-transition">
            {children}
          </div>
        </main>
        <nav aria-label="Admin dashboard sections" className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 flex gap-2 overflow-x-auto border-t border-border bg-card/95 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,42,74,0.07)] backdrop-blur-xl md:hidden">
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
