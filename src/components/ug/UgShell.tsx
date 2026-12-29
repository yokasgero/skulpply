"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SkulpplyLogo from "@/components/SkulpplyLogo";
import GradeEntryForm from "@/components/ug/GradeEntryForm";
import { getCurrentUser } from "@/lib/auth";

const TABS = [
  { label: "Course Matches", path: "/ug/course-matches", icon: "⌕" },
  { label: "Verified Basket", path: "/ug/verified-basket", icon: "◇" },
  { label: "Request Edit", path: "/ug/request-edit", icon: "↗" },
  { label: "Settings & Payments", path: "/ug/settings", icon: "⚙" },
] as const;

export default function UgLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeTab = TABS.find((tab) => tab.path === pathname);
  const statusLabel =
    pathname === "/ug/course-matches"
      ? "Course matches & weights"
      : "Uganda student workspace";

  const [mustEnterGrades, setMustEnterGrades] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [lockState, setLockState] = useState<string>("draft");

  useEffect(() => {
    let active = true;
    Promise.all([
      getCurrentUser().catch(() => null),
      fetch("/api/ug/grades").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([user, gradesRes]) => {
        if (!active) return;
        if (user?.role === "admin") {
          setMustEnterGrades(false);
          return;
        }
        if (gradesRes) {
          const grade = gradesRes.grade;
          setLockState(grade?.lock_state ?? "draft");
          const hasOlevel =
            grade?.olevel_json && Object.keys(grade.olevel_json).length > 0;
          const hasAlevel =
            grade?.alevel_json && Object.keys(grade.alevel_json).length > 0;
          setMustEnterGrades(!grade || (!hasOlevel && !hasAlevel));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handler = () => setManualOpen(true);
    window.addEventListener("skulpply:open-grade-entry", handler);
    return () => window.removeEventListener("skulpply:open-grade-entry", handler);
  }, []);

  const showModal = mustEnterGrades || manualOpen;

  return (
    <div className="mt-14 min-h-[calc(100svh-3.5rem)] bg-background text-foreground md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card md:flex md:flex-col">
        <div className="border-b border-border px-5 py-5">
          <div className="mb-5">
            <SkulpplyLogo variant="auto" size={32} subtitle="Uganda Portal" />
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
                <span
                  className={`grid h-7 w-7 place-items-center rounded-lg text-[10px] font-bold transition-colors ${
                    active
                      ? "bg-emerald text-deep-navy"
                      : "bg-background text-emerald group-hover:bg-emerald/10"
                  }`}
                >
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
          {(lockState === "draft" || lockState === "admin_unlocked") && (
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="mt-3 w-full rounded-xl border border-emerald/30 bg-emerald/10 px-3 py-2 text-xs font-semibold text-emerald hover:bg-emerald/15"
            >
              Update Grades
            </button>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-14 z-20 border-b border-border bg-card/90 shadow-sm shadow-slate-950/[0.02] backdrop-blur-xl">
          <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                Uganda Student <span className="mx-1 text-border">/</span>{" "}
                {activeTab?.label ?? "Dashboard"}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-deep-navy">
                2026/2027 Admissions
              </p>
            </div>
            <div className="flex items-center gap-2">
              {lockState === "locked" ? (
                <span className="hidden items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1.5 text-[11px] font-semibold text-emerald sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                  Locked Grades · Verified
                </span>
              ) : (
                <span className="hidden items-center gap-2 rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-[11px] font-semibold text-amber-800 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  {statusLabel}
                </span>
              )}
            </div>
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
        className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(15,42,74,0.07)] backdrop-blur-xl md:hidden"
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
              <span
                aria-hidden="true"
                className="grid h-5 w-5 place-items-center rounded-md text-[10px] font-bold"
              >
                {tab.icon}
              </span>
              <span className="max-w-full truncate">{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="grade-onboarding-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-3 backdrop-blur-md sm:p-6"
        >
          <div className="modal-transition my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
            <div
              className="flex shrink-0 items-center justify-between gap-4 px-5 py-4 text-white sm:px-6 sm:py-5"
              style={{
                background:
                  "linear-gradient(135deg, #070D19 0%, #0F2A4A 54%, #0D6A5B 100%)",
              }}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                  {mustEnterGrades
                    ? "Required Step · Complete Your Profile"
                    : "Update Your Grades"}
                </p>
                <h2 id="grade-onboarding-title" className="mt-1 text-lg font-bold sm:text-xl">
                  Enter Your O-Level &amp; A-Level Grades
                </h2>
                <p className="mt-1 text-xs text-white/75">
                  {mustEnterGrades
                    ? "Fill in your academic results below to calculate your PUJAB weights and unlock your dashboard."
                    : "Edit your draft grades below and save to refresh your course matches."}
                </p>
              </div>
              {!mustEnterGrades && (
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="shrink-0 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                >
                  Close
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <GradeEntryForm
                isModal
                onCompleted={() => {
                  setMustEnterGrades(false);
                  setManualOpen(false);
                  router.refresh();
                  window.dispatchEvent(new Event("skulpply:grades-updated"));
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
