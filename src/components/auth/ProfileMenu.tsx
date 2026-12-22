"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

import { getCurrentUser, signOut } from "@/lib/auth";

/**
 * ProfileMenu — Replaces the temporary ProfileSwitcher once Auth is live.
 *
 * Shows the signed-in user's role and a dropdown to:
 *   • View profile / settings
 *   • Switch to the appropriate dashboard (/ug, /global, /admin)
 *   • Sign out
 *
 * When no user is signed in, shows "Sign in / Sign up" links.
 */

interface ProfileMenuProps {
  showSwitcherWhenAuthed?: boolean;
}

export default function ProfileMenu({
  showSwitcherWhenAuthed = false,
}: ProfileMenuProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<{
    id: string;
    email: string | null;
    role: string | null;
    email_verified: boolean | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const u = await getCurrentUser();
      if (mounted) {
        setUser(
          u
            ? {
                id: u.id,
                email: u.email,
                role: u.role ?? null,
                email_verified: u.email_verified,
              }
            : null,
        );
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const roleToPath: Record<string, string> = {
    ug_student: "/ug/grade-entry",
    intl_student: "/global",
    admin: "/admin",
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/auth/sign-in");
  };

  if (loading) {
    return (
      <div className="fixed top-0 left-0 right-0 z-50 bg-deep-navy text-light-canvas border-b border-emerald/30 h-12">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-full">
          <span className="text-xs font-bold tracking-wider uppercase text-emerald/40">
            SKULPPLY
          </span>
          <div className="animate-pulse flex gap-2 px-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-3 h-3 rounded-full bg-light-canvas/40" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isAuthRoute = pathname.startsWith("/auth");

  // Not signed in: show sign in / sign up links
  if (!user) {
    return (
      <div className="fixed top-0 left-0 right-0 z-50 bg-deep-navy text-light-canvas border-b border-emerald/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-12">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-wider uppercase text-emerald/40">
                SKULPPLY
              </span>
            </div>
            <div className="flex items-center gap-2">
              {!isAuthRoute && (
                <>
                  <Link
                    href="/auth/sign-in"
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-light-canvas/70 hover:text-light-canvas hover:bg-light-canvas/20 transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/auth/sign-up"
                    className="rounded-lg px-3 py-1.5 text-xs font-medium bg-emerald text-dark-canvas hover:bg-emerald/90 transition-colors shadow-sm"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Signed in: show profile menu
  const roleLabel = (user.role ?? "").replace(/_/g, " ").toUpperCase();
  const dashboardPath = roleToPath[user.role ?? ""] || "/ug/grade-entry";
  const currentPathIsDashboard = pathname.startsWith(dashboardPath.split("/")[1]);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-deep-navy text-light-canvas border-b border-emerald/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-12">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-emerald/40">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald" />
              SKULPPLY
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOpen(!open)}
              aria-haspopup="menu"
              aria-expanded={open}
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium bg-emerald/10 text-emerald hover:bg-emerald/20 border border-emerald/20 transition-colors"
            >
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald" />
                {roleLabel}
              </span>
              <svg
                className={`w-3 h-3 ${open ? "rotate-180" : ""} transition-transform`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {open && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card p-3 shadow-xl z-50">
                <div className="flex items-center gap-3 px-2 py-2 text-sm border-b border-border mb-2">
                  <div className="w-8 h-8 rounded-full bg-emerald/20 flex items-center justify-center text-emerald font-bold">
                    {(user.email ?? "U").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{user.email}</p>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      {roleLabel}
                    </p>
                    {!user.email_verified && (
                      <span className="text-[10px] text-amber-600 bg-amber/10 px-1.5 py-0.5 rounded border border-amber/20 mt-1">
                        Unverified email
                      </span>
                    )}
                  </div>
                </div>
                <Link
                  href="/ug/settings"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-muted/50 transition-colors"
                >
                  <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  Settings
                </Link>
                <Link
                  href={dashboardPath}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-muted/50 transition-colors"
                >
                  <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 011 1m-6 0h6" /></svg>
                  Go to Dashboard
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    Admin Dashboard
                  </Link>
                )}
                <hr className="my-2 border-border" />
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
