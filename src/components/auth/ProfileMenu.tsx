"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getCurrentUser, signOut } from "@/lib/auth";
import { useTheme } from "@/components/ThemeProvider";
import { SkulpplyMark } from "@/components/SkulpplyLogo";

type AccountUser = {
  id: string;
  email: string | null;
  role: string | null;
  email_verified: boolean | null;
};

const WORKSPACE_LINKS: Record<string, Array<{ label: string; href: string }>> = {
  ug_student: [
    { label: "Grade entry", href: "/ug/grade-entry" },
    { label: "Course matches", href: "/ug/course-matches" },
    { label: "Verified basket", href: "/ug/verified-basket" },
    { label: "Request grade edit", href: "/ug/request-edit" },
    { label: "Settings & payments", href: "/ug/settings" },
  ],
  intl_student: [
    { label: "Master's match", href: "/global" },
    { label: "Verified basket", href: "/global/verified-basket" },
    { label: "Saved opportunities", href: "/global/saved" },
    { label: "Subscription & settings", href: "/global/subscription" },
  ],
  admin: [{ label: "Admin overview", href: "/admin" }],
};
const NO_WORKSPACE_LINKS: Array<{ label: string; href: string }> = [];

function BrandMark() {
  return <SkulpplyMark size={32} />;
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.7" />
      <path d="m15.5 15.5 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export default function ProfileMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const { setTheme } = useTheme();
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const searchRootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const currentUser = await getCurrentUser();
        if (mounted) {
          setUser(
            currentUser
              ? {
                  id: currentUser.id,
                  email: currentUser.email,
                  role: currentUser.role,
                  email_verified: currentUser.email_verified,
                }
              : null,
          );
        }
      } catch (error) {
        console.error("Could not load authenticated profile:", error);
        if (mounted) {
          setLoadError(
            error instanceof Error ? error.message : "Could not load your profile.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (!profileMenuRef.current?.contains(event.target)) setProfileOpen(false);
      if (!searchRootRef.current?.contains(event.target)) setSearchOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (profileOpen) {
        const items =
          profileMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
        if (event.key === "Escape") {
          setProfileOpen(false);
          profileTriggerRef.current?.focus();
          return;
        }
        if (items?.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
          event.preventDefault();
          const currentIndex = Array.from(items).indexOf(
            document.activeElement as HTMLElement,
          );
          const direction = event.key === "ArrowDown" ? 1 : -1;
          const nextIndex =
            currentIndex < 0
              ? 0
              : (currentIndex + direction + items.length) % items.length;
          items[nextIndex]?.focus();
          return;
        }
        if (items?.length && event.key === "Home") {
          event.preventDefault();
          items[0]?.focus();
          return;
        }
        if (items?.length && event.key === "End") {
          event.preventDefault();
          items[items.length - 1]?.focus();
          return;
        }
      }

      if (
        (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")
      ) {
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          (target.isContentEditable ||
            ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))
        ) {
          return;
        }
        event.preventDefault();
        setSearchOpen(true);
        requestAnimationFrame(() => {
          const input = window.matchMedia("(max-width: 639px)").matches
            ? mobileSearchInputRef.current
            : searchInputRef.current;
          input?.focus();
        });
      }

      if (event.key === "Escape") {
        if (searchOpen) {
          setSearchOpen(false);
          setSearch("");
        }
        if (profileOpen) {
          setProfileOpen(false);
          profileTriggerRef.current?.focus();
        }
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    if (profileOpen) {
      profileMenuRef.current
        ?.querySelector<HTMLElement>('[role="menuitem"]')
        ?.focus();
    }
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen, searchOpen]);

  const role = user?.role ?? "";
  const links = WORKSPACE_LINKS[role] ?? NO_WORKSPACE_LINKS;
  const filteredLinks = useMemo(
    () =>
      links.filter((item) =>
        item.label.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [links, search],
  );
  const isAuthRoute = pathname.startsWith("/auth");
  const isLandingRoute = pathname === "/" || pathname === "/landing";
  const roleLabel = role.replaceAll("_", " ");
  const settingsHref = role === "intl_student" ? "/global/subscription" : "/ug/settings";
  const initials = (user?.email?.[0] ?? "S").toUpperCase();

  async function handleSignOut() {
    const { error } = await signOut();
    if (error) {
      console.error("Sign out failed:", error);
      setLoadError(error.message);
      return;
    }
    router.replace("/auth/sign-in");
  }

  const toggleTheme = () => {
    const isCurrentlyDark =
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    const next = isCurrentlyDark ? "light" : "dark";
    setTheme(next);
    setDarkMode(next === "dark");
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl ${
        isLandingRoute && !user
          ? "border-white/10 bg-[#071324]/75 text-white shadow-lg shadow-slate-950/20"
          : "border-border bg-card/95 text-foreground shadow-sm shadow-slate-950/[0.04]"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 sm:px-5 lg:px-7">
        <Link href="/" aria-label="Skulpply home" className="flex shrink-0 items-center gap-2.5">
          <BrandMark />
          <span className="hidden sm:block">
            <span className={`block text-sm font-extrabold tracking-tight ${isLandingRoute && !user ? "text-white" : "text-deep-navy"}`}>
              Skulpply
            </span>
            {isLandingRoute && (
              <span className="block text-[10px] font-medium leading-none text-slate-300">
                Education Tech Platform
              </span>
            )}
          </span>
        </Link>

        {isLandingRoute && !user && (
          <nav aria-label="Landing navigation" className="mx-auto hidden items-center gap-6 md:flex">
            {[
              { label: "Matches", href: "/ug/course-matches" },
              { label: "Scholarships", href: "/ug/verified-basket" },
              { label: "Universities", href: "/ug/grade-entry" },
              { label: "How It Works", href: "/#how-it-works" },
              { label: "Resources", href: "/global" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-xs font-medium text-slate-200 transition-colors hover:text-emerald-300"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        {process.env.NODE_ENV === "development" && !isAuthRoute && (
          <nav
            aria-label="Dev Profile Switcher"
            className={`hidden items-center gap-1 rounded-full border p-0.5 md:inline-flex ${
              isLandingRoute && !user
                ? "border-white/15 bg-white/5"
                : "border-border bg-background"
            }`}
          >
            {[
              { label: "Uganda", href: "/ug/grade-entry", active: pathname.startsWith("/ug") },
              { label: "International", href: "/global", active: pathname.startsWith("/global") },
              { label: "Admin", href: "/admin", active: pathname.startsWith("/admin") },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  item.active
                    ? "bg-emerald text-[#071324]"
                    : isLandingRoute && !user
                      ? "text-slate-300 hover:text-white"
                      : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        {user && (
          <nav aria-label="Workspace" className="hidden items-center gap-1 lg:flex">
            {links.slice(0, 3).map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/global" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-emerald/10 text-emerald-800"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        {!isAuthRoute && !(isLandingRoute && !user) && (
          <div ref={searchRootRef} className="relative ml-auto w-auto sm:w-full sm:max-w-[min(34vw,420px)]">
              <label htmlFor="workspace-search" className="sr-only">
              Search workspace pages
            </label>
              <div className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-muted-foreground transition focus-within:border-emerald/50 focus-within:ring-2 focus-within:ring-emerald/10 sm:flex">
              <SearchIcon />
              <input
                ref={searchInputRef}
                id="workspace-search"
                type="search"
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSearchOpen(true);
                }}
                placeholder={user ? "Search courses, pages…" : "Find your student workspace"}
                className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:ring-0"
              />
              <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                /
              </kbd>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
              }}
              aria-label="Search workspace"
              aria-expanded={searchOpen}
              className="interactive-press grid h-9 w-9 place-items-center rounded-lg border border-border bg-background text-muted-foreground hover:border-emerald/40 hover:text-emerald sm:hidden"
            >
              <SearchIcon />
            </button>
            {searchOpen && (
              <div className="origin-menu absolute right-0 top-full z-[70] mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-card p-1.5 shadow-2xl shadow-slate-950/15 sm:w-full sm:min-w-64">
                <div className="mb-1 flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2 sm:hidden">
                  <SearchIcon />
                  <input
                    ref={mobileSearchInputRef}
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search pages…"
                    className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:ring-0"
                  />
                </div>
                <p className="px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  {user ? "Your workspace" : "Choose a workspace"}
                </p>
                {(user
                  ? filteredLinks
                  : [
                      { label: "Sign in to your account", href: "/auth/sign-in" },
                      { label: "Create a student account", href: "/auth/sign-up" },
                    ]
                ).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      setSearchOpen(false);
                      setSearch("");
                    }}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-foreground hover:bg-emerald/10"
                  >
                    {item.label}
                    <span aria-hidden="true" className="text-muted-foreground">↗</span>
                  </Link>
                ))}
                {user && filteredLinks.length === 0 && (
                  <p className="px-2.5 py-3 text-xs text-muted-foreground">
                    No workspace pages match “{search}”.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className={`${user || !isAuthRoute ? "ml-auto sm:ml-0" : "ml-auto"} flex shrink-0 items-center gap-2`}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title="Toggle Light / Dark theme"
            className={`interactive-press grid h-8 w-8 place-items-center rounded-full border text-xs transition-colors ${
              isLandingRoute && !user
                ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            }`}
          >
            {darkMode ? "☀" : "☾"}
          </button>
          {loadError && (
            <span role="status" title={loadError} className="hidden text-[10px] text-amber-700 xl:inline">
              Account status unavailable
            </span>
          )}
          {loading ? (
            <span aria-label="Loading account" className="h-8 w-8 animate-pulse rounded-full bg-muted/30" />
          ) : user ? (
            <div ref={profileMenuRef} className="relative">
              <button
                ref={profileTriggerRef}
                type="button"
                onClick={() => setProfileOpen((current) => !current)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-controls="profile-menu"
                className="interactive-press flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/50"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald/15 text-xs font-bold text-emerald-800">
                  {initials}
                </span>
                <span className="hidden max-w-28 text-left sm:block">
                  <span className="block truncate text-[11px] font-semibold text-foreground">
                    {user.email?.split("@")[0] ?? "Student"}
                  </span>
                  <span className="block text-[10px] capitalize text-muted-foreground">
                    {roleLabel}
                  </span>
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${profileOpen ? "rotate-180" : ""}`}
                >
                  <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              {profileOpen && (
                <div
                  id="profile-menu"
                  role="menu"
                  aria-label="Profile menu"
                  className="origin-menu absolute right-0 top-full z-[70] mt-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-2.5 text-foreground shadow-2xl shadow-slate-950/20"
                >
                  <div className="mb-2 flex items-center gap-3 border-b border-border px-2 pb-3 pt-1">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald/15 font-bold text-emerald-800">
                      {initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{user.email}</span>
                      <span className="block text-[11px] capitalize text-muted-foreground">{roleLabel}</span>
                      {!user.email_verified && (
                        <span className="mt-1 inline-flex rounded-full bg-amber/10 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Email not verified
                        </span>
                      )}
                    </span>
                  </div>
                  {role !== "admin" && (
                    <Link
                      role="menuitem"
                      href={settingsHref}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-muted/50"
                    >
                      Account settings
                    </Link>
                  )}
                  {links.slice(0, 1).map((item) => (
                    <Link
                      key={item.href}
                      role="menuitem"
                      href={item.href}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-muted/50"
                    >
                      Go to {item.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSignOut()}
                    className="mt-1 w-full rounded-xl px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <nav aria-label="Account" className="flex items-center gap-2">
              {!isAuthRoute && (
                <>
                  <Link
                    href="/auth/sign-in"
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      isLandingRoute
                        ? "border border-white/15 bg-white/5 text-white hover:bg-white/10"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/sign-up"
                    className="interactive-press rounded-full bg-emerald px-4 py-1.5 text-xs font-bold text-[#0f2a4a] shadow-sm shadow-emerald/25 hover:bg-emerald/90"
                  >
                    Get Matched
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
