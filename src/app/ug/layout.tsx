"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { StudentProvider } from "@/components/ug/StudentContext";

/**
 * /ug layout — Uganda Student Platform tab navigation shell.
 * Per Master Spec Section 6.A: tabs are Grade Entry, Course Matches,
 * Verified Basket, Request Edit, Settings & Payments.
 *
 * Wraps children in StudentProvider so grade state persists across tabs.
 */
const TABS = [
  { key: "grade-entry", label: "Grade Entry", path: "/ug/grade-entry" },
  { key: "course-matches", label: "Course Matches", path: "/ug/course-matches" },
  { key: "verified-basket", label: "Verified Basket", path: "/ug/verified-basket" },
  { key: "request-edit", label: "Request Edit", path: "/ug/request-edit" },
  { key: "settings", label: "Settings & Payments", path: "/ug/settings" },
] as const;

export default function UgLayout({
  children,
}: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeKey = TABS.find((t) => pathname === t.path)?.key ?? "grade-entry";

  function goTo(path: string) {
    router.push(path);
  }

  return (
    <StudentProvider>
      <div className="flex flex-col h-full min-h-screen bg-background text-foreground">
        {/* Tab bar */}
        <nav className="border-b border-border bg-card sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex h-11 items-center justify-between border-b border-border">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-wider text-deep-navy uppercase">
                  Skulpply /ug
                </span>
                <span className="w-px h-4 bg-border mx-2 hidden sm:block" />
                <span className="text-xs font-medium text-muted-foreground">
                  Uganda Student Interface
                </span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
                {TABS.map((tab) => {
                  const active = activeKey === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => goTo(tab.path)}
                      className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                        active
                          ? "bg-emerald/5 text-emerald border-b-emerald"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </nav>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </StudentProvider>
  );
}
