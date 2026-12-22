"use client";

import { useState } from "react";

/**
 * Temporary top-bar Profile Switcher.
 * Per spec: enables navigation between ug_student / intl_student / admin
 * until built-in Auth (Email/Password + Google + Passkeys) ships last.
 * Production: remove this component so backend RLS controls routing.
 */
const ROUTES = [
  { role: "ug_student" as const, label: "Uganda (/ug)", path: "/ug" },
  { role: "intl_student" as const, label: "International (/global)", path: "/global" },
  { role: "admin" as const, label: "Admin (/admin)", path: "/admin" },
] as const;

export default function ProfileSwitcher() {
  const [activeRole, setActiveRole] = useState<"ug_student" | "intl_student" | "admin">(
    "ug_student",
  );

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-deep-navy text-light-canvas border-b border-emerald/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-12">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-emerald/40">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald" />
              PROFILE SWITCHER (TEMP)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground hidden sm:block">
              Switch interface:
            </span>
            <div className="flex items-center gap-1 bg-light-canvas/10 backdrop-blur rounded-xl px-1">
              {ROUTES.map((route) => {
                const active = activeRole === route.role;
                return (
                  <button
                    key={route.role}
                    onClick={() => setActiveRoute(route.role)}
                    role="button"
                    aria-pressed={active}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-emerald text-dark-canvas shadow-sm"
                        : "text-light-canvas/70 hover:text-light-canvas hover:bg-light-canvas/20"
                    }`}
                  >
                    {route.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  function setActiveRoute(role: (typeof ROUTES)[number]["role"]) {
    setActiveRole(role);
    // Navigation hook handled by consuming layout; expose via data attribute
    document.documentElement.dataset.skulpplyRole = role;
    window.dispatchEvent(
      new CustomEvent("skulpply:role-switch", { detail: { role, path: ROUTES.find((r) => r.role === role)!.path } }),
    );
  }
}
