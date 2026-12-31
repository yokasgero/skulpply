"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getCurrentUser, signOut } from "@/lib/auth";
import { useTheme } from "@/components/ThemeProvider";
import PasskeyReminderModal from "@/components/auth/PasskeyReminderModal";
import type { ServerWorkspaceUser } from "@/lib/require-role";

interface WorkspaceHeaderProps {
  breadcrumb: string;
  currentLabel: string;
  searchPlaceholder: string;
  statusBadge?: React.ReactNode;
  mobileTitle?: string;
  initialUser?: ServerWorkspaceUser | null;
}

type AccountUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string | null;
  email_verified: boolean | null;
};

export default function WorkspaceHeader({
  breadcrumb,
  currentLabel,
  searchPlaceholder,
  statusBadge,
  mobileTitle,
  initialUser = null,
}: WorkspaceHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme } = useTheme();
  const [user, setUser] = useState<AccountUser | null>(
    initialUser
      ? {
          id: initialUser.id,
          email: initialUser.email,
          full_name: initialUser.full_name,
          role: initialUser.role,
          email_verified: initialUser.email_verified,
        }
      : null,
  );
  const [darkMode, setDarkMode] = useState(false);
  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const raf = requestAnimationFrame(() => {
      if (!active) return;
      const isDark =
        document.documentElement.dataset.theme === "dark" ||
        (!document.documentElement.dataset.theme &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      setDarkMode(isDark);
    });

    if (!initialUser) {
      getCurrentUser()
        .then((u) => {
          if (!active || !u) return;
          setUser({
            id: u.id,
            email: u.email,
            full_name: (u as { full_name?: string | null }).full_name ?? null,
            role: u.role,
            email_verified: u.email_verified,
          });
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, [initialUser]);

  useEffect(() => {
    function handlePointerDown(e: PointerEvent) {
      if (!(e.target instanceof Node)) return;
      if (!profileRef.current?.contains(e.target)) setProfileOpen(false);
      if (!notifRef.current?.contains(e.target)) setNotifOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const toggleTheme = () => {
    const isCurrentlyDark =
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    const next = isCurrentlyDark ? "light" : "dark";
    setTheme(next);
    setDarkMode(next === "dark");
  };

  async function handleSignOut() {
    await signOut();
    router.replace("/auth/sign-in");
  }

  const displayName =
    user?.full_name?.trim() ||
    (user?.email ? user.email.split("@")[0] : "Student");
  const initials = displayName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const isAdmin = user?.role === "admin";
  const settingsHref =
    pathname.startsWith("/admin")
      ? "/admin?tab=settings"
      : pathname.startsWith("/global")
        ? "/global/subscription"
        : "/ug/settings";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        {/* Left: Breadcrumb (desktop) / Single-line title (mobile) */}
        <div className="min-w-0 shrink-0">
          <p className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground md:flex">
            <span>{breadcrumb}</span>
            <span className="text-border">/</span>
            <span className="font-semibold text-foreground">{currentLabel}</span>
          </p>
          <p className="truncate text-base font-bold tracking-tight text-foreground md:hidden">
            {mobileTitle ?? currentLabel}
          </p>
        </div>

        {/* Center: Search bar (desktop) */}
        <div className="hidden min-w-0 max-w-xs flex-1 lg:block xl:max-w-sm">
          <label className="flex h-9 items-center gap-2 rounded-xl border border-border bg-background px-3 text-muted-foreground transition focus-within:border-emerald/50 focus-within:ring-2 focus-within:ring-emerald/10">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
              <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.7" />
              <path d="m15.5 15.5 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                const val = e.target.value;
                setSearch(val);
                window.dispatchEvent(
                  new CustomEvent("skulpply:workspace-search", { detail: val }),
                );
              }}
              placeholder={searchPlaceholder}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:ring-0"
            />
          </label>
        </div>

        {/* Right: Admin-only preview switcher + Status pill + Theme toggle + Bell + Avatar */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
          {isAdmin && (
            <nav
              aria-label="Admin Profile Preview Switcher"
              className="hidden items-center gap-0.5 rounded-full border border-border bg-background p-0.5 md:inline-flex"
            >
              <span className="hidden px-2 text-[10px] font-semibold text-muted-foreground xl:inline">
                Preview:
              </span>
              {[
                { label: "Admin", href: "/admin", active: pathname.startsWith("/admin") },
                { label: "UG", href: "/ug/course-matches", active: pathname.startsWith("/ug") },
                { label: "Global", href: "/global", active: pathname.startsWith("/global") },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    item.active
                      ? "bg-emerald text-[#071324]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          {statusBadge && <div className="hidden lg:block">{statusBadge}</div>}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title="Toggle Light / Dark theme"
            className="interactive-press grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-background text-foreground hover:border-emerald/40"
          >
            {darkMode ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>

          <div ref={notifRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              className="interactive-press relative grid h-8 w-8 place-items-center rounded-full border border-border bg-background text-foreground hover:border-emerald/40"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <path
                  d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0h6Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald" />
            </button>
            {notifOpen && (
              <div className="origin-menu absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-border bg-card p-3 shadow-2xl">
                <p className="text-xs font-bold text-foreground">Notifications</p>
                <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">
                  Your account is verified and synced with the latest 2026/2027 admissions and opportunities updates.
                </p>
              </div>
            )}
          </div>

          <div ref={profileRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              aria-label="Account menu"
              className="interactive-press flex items-center gap-2 rounded-full border border-border bg-background p-1 hover:border-emerald/40 sm:py-1 sm:pl-1 sm:pr-2.5"
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald/15 text-[10px] font-bold text-emerald">
                {initials}
              </span>
              <span className="hidden max-w-24 truncate text-xs font-semibold text-foreground sm:inline">
                {displayName}
              </span>
            </button>

            {profileOpen && (
              <div className="origin-menu absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-border bg-card p-2 shadow-2xl">
                <div className="border-b border-border px-3 py-2">
                  <p className="truncate text-xs font-bold text-foreground">{displayName}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{user?.email ?? ""}</p>
                </div>
                {isAdmin && (
                  <div className="border-b border-border p-1.5 md:hidden">
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Preview Workspace
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      <Link
                        href="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold hover:bg-muted/50"
                      >
                        Admin
                      </Link>
                      <Link
                        href="/ug/course-matches"
                        onClick={() => setProfileOpen(false)}
                        className="rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold hover:bg-muted/50"
                      >
                        UG
                      </Link>
                      <Link
                        href="/global"
                        onClick={() => setProfileOpen(false)}
                        className="rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold hover:bg-muted/50"
                      >
                        Global
                      </Link>
                    </div>
                  </div>
                )}
                <Link
                  href={settingsHref}
                  onClick={() => setProfileOpen(false)}
                  className="mt-1 block rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/50"
                >
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {user && user.email && (
        <PasskeyReminderModal userId={user.id} userEmail={user.email} />
      )}
    </header>
  );
}
