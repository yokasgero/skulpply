"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ROUTES = [
  { role: "ug_student", label: "Uganda", path: "/ug" },
  { role: "intl_student", label: "International", path: "/global" },
  { role: "admin", label: "Admin", path: "/admin" },
] as const;

export default function ProfileSwitcher() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Preview profile navigation"
      className="sticky top-0 z-50 border-b border-emerald/30 bg-deep-navy text-light-canvas"
    >
      <div className="mx-auto flex min-h-12 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-emerald/50 text-sm font-black text-emerald">
            S
          </span>
          <span className="text-sm font-bold tracking-wide">Skulpply</span>
        </Link>

        <div className="flex items-center gap-1 rounded-xl bg-light-canvas/10 p-1">
          {ROUTES.map((route) => {
            const active = pathname === route.path || pathname.startsWith(`${route.path}/`);

            return (
              <Link
                key={route.role}
                href={route.path}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                  active
                    ? "bg-emerald text-dark-canvas shadow-sm"
                    : "text-light-canvas/75 hover:bg-light-canvas/15 hover:text-light-canvas"
                }`}
              >
                {route.label}
              </Link>
            );
          })}
        </div>

        <span className="hidden text-[11px] text-light-canvas/55 md:block">
          Preview navigation · sign-in not enabled
        </span>
      </div>
    </nav>
  );
}
