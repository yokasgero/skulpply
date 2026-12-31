"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SkulpplyLogo from "@/components/SkulpplyLogo";
import WorkspaceHeader from "@/components/WorkspaceHeader";
import GradeEntryForm from "@/components/ug/GradeEntryForm";
import { getCurrentUser } from "@/lib/auth";
import type { ServerWorkspaceUser } from "@/lib/require-role";

const SIDEBAR_ITEMS = [
  { label: "Course Matches", path: "/ug/course-matches", key: "matches" },
  { label: "Verified Basket", path: "/ug/verified-basket", key: "basket" },
  { label: "Request Grade Edit", path: "/ug/request-edit", key: "edit" },
  { label: "Payments & Receipt", path: "/ug/payments", key: "payments" },
] as const;

const MOBILE_NAV_ITEMS = [
  { label: "Matches", path: "/ug/course-matches", key: "matches" },
  { label: "Basket", path: "/ug/verified-basket", key: "basket" },
  { label: "Edit", path: "/ug/request-edit", key: "edit" },
  { label: "Pay", path: "/ug/payments", key: "payments" },
] as const;

function NavIcon({ name, active }: { name: string; active?: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-emerald" : ""}`;
  switch (name) {
    case "matches":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14l-4-2.5L12 19l-4-2.5L4 19Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      );
    case "basket":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M6 8h12l-1 11H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "edit":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "payments":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
          <path d="M3 10h18M7 15h4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.2.64.78 1.08 1.45 1.09H21a2 2 0 1 1 0 4h-.09c-.67.01-1.25.45-1.51 1.09Z" stroke="currentColor" strokeWidth="1.6" />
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

export default function UgLayout({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: ServerWorkspaceUser | null;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [mustEnterGrades, setMustEnterGrades] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [lockState, setLockState] = useState<string>("draft");
  const [curriculum, setCurriculum] = useState<string>("old");
  const [displayName, setDisplayName] = useState(() => {
    if (!initialUser) return "Student";
    return (
      initialUser.full_name?.trim() ||
      (initialUser.email ? initialUser.email.split("@")[0] : "Student")
    );
  });
  const [matchesCount, setMatchesCount] = useState<number | null>(null);
  const [basketCount, setBasketCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      initialUser ? Promise.resolve(initialUser) : getCurrentUser().catch(() => null),
      fetch("/api/ug/grades").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/ug/matches").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/opportunities").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([user, gradesRes, matchesRes, oppsRes]) => {
        if (!active) return;
        if (user) {
          const fullName = (user as { full_name?: string | null }).full_name?.trim();
          setDisplayName(fullName || (user.email ? user.email.split("@")[0] : "Student"));
        }
        if (user?.role === "admin") {
          setMustEnterGrades(false);
        } else if (gradesRes) {
          const grade = gradesRes.grade;
          setLockState(grade?.lock_state ?? "draft");
          if (grade?.curriculum_type) setCurriculum(grade.curriculum_type);
          const hasOlevel =
            grade?.olevel_json && Object.keys(grade.olevel_json).length > 0;
          const hasAlevel =
            grade?.alevel_json && Object.keys(grade.alevel_json).length > 0;
          setMustEnterGrades(!grade || (!hasOlevel && !hasAlevel));
        }
        if (gradesRes?.grade?.curriculum_type) {
          setCurriculum(gradesRes.grade.curriculum_type);
        }
        if (matchesRes?.matches) {
          setMatchesCount(matchesRes.matches.length);
        }
        if (oppsRes?.opportunities) {
          setBasketCount(oppsRes.opportunities.length);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [initialUser]);

  useEffect(() => {
    const handler = () => setManualOpen(true);
    window.addEventListener("skulpply:open-grade-entry", handler);
    return () => window.removeEventListener("skulpply:open-grade-entry", handler);
  }, []);

  const showModal =
    manualOpen || (mustEnterGrades && pathname === "/ug/course-matches");
  const activeSidebar =
    SIDEBAR_ITEMS.find((item) => pathname.startsWith(item.path)) ??
    (pathname.startsWith("/ug/settings")
      ? { label: "Settings", path: "/ug/settings", key: "settings" }
      : { label: "Course Matches", path: "/ug/course-matches", key: "matches" });

  const lockLabel =
    lockState === "locked"
      ? `Grades Locked · ${curriculum === "new" ? "New A–E" : "Old D1–F9"}`
      : `Draft · ${curriculum === "new" ? "New A–E" : "Old D1–F9"}`;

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
            Uganda
          </span>
        </div>

        <nav aria-label="Uganda student pages" className="flex-1 space-y-1 p-3">
          {SIDEBAR_ITEMS.map((item) => {
            const active = pathname === item.path;
            const badgeCount =
              item.key === "matches"
                ? matchesCount
                : item.key === "basket"
                  ? basketCount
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
                {badgeCount !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-[#071324]/15 text-[#071324]"
                        : "bg-emerald/15 text-emerald"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3 space-y-1">
          {(lockState === "draft" || lockState === "admin_unlocked") && (
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="mb-2 w-full rounded-xl border border-emerald/30 bg-emerald/10 px-3 py-2 text-xs font-semibold text-emerald hover:bg-emerald/15"
            >
              Update Grades
            </button>
          )}
          <Link
            href="/ug/settings"
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              pathname === "/ug/settings"
                ? "bg-emerald text-[#071324]"
                : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            }`}
          >
            <NavIcon name="settings" />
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
              <p className="text-[10px] text-muted-foreground">Uganda Student</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceHeader
          breadcrumb="Uganda Dashboard"
          currentLabel={activeSidebar.label}
          searchPlaceholder="Search courses, universities, or receipts..."
          mobileTitle={activeSidebar.label}
          initialUser={initialUser}
          statusBadge={
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                lockState === "locked"
                  ? "border-amber-400/35 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-emerald/30 bg-emerald/10 text-emerald"
              }`}
            >
              <span aria-hidden="true">🔒</span>
              {lockLabel}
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
        aria-label="Uganda student mobile navigation"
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
            moreOpen || pathname === "/ug/settings"
              ? "bg-emerald/15 text-emerald"
              : "text-muted-foreground"
          }`}
        >
          <span className="text-sm leading-4">•••</span>
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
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
                href="/ug/settings"
                onClick={() => setMoreOpen(false)}
                className="flex flex-col gap-1 rounded-2xl border border-border bg-background p-4 text-xs font-semibold text-foreground"
              >
                <NavIcon name="settings" active />
                <span className="mt-1">Settings &amp; Security</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setHelpOpen(true);
                }}
                className="flex flex-col gap-1 rounded-2xl border border-border bg-background p-4 text-left text-xs font-semibold text-foreground"
              >
                <NavIcon name="help" active />
                <span className="mt-1">Help &amp; Support</span>
              </button>
              {(lockState === "draft" || lockState === "admin_unlocked") && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setManualOpen(true);
                  }}
                  className="col-span-2 rounded-2xl bg-emerald px-4 py-3 text-xs font-bold text-[#071324]"
                >
                  Update Grades
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ug-help-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="modal-transition my-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 id="ug-help-title" className="text-base font-bold text-foreground">
                Skulpply Uganda Support
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
              >
                Close
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-5 text-muted-foreground">
              <p>
                <strong className="text-foreground">PUJAB Weighting:</strong> Your weight is computed using official NCHE &amp; MoES subject multipliers plus the +1.5 female affirmative bonus where applicable.
              </p>
              <p>
                <strong className="text-foreground">Grade Lock &amp; Edits:</strong> Grades lock automatically after your one-time UGX 5,000 unlock payment. Use <Link href="/ug/request-edit" onClick={() => setHelpOpen(false)} className="font-semibold text-emerald underline">Request Grade Edit</Link> with your UNEB slip if a correction is needed.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Grade Entry Modal */}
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
            <div className="landscape-modal-body flex-1 overflow-y-auto p-4 sm:p-6">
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
