"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme, type ThemePreference } from "@/components/ThemeProvider";
import PasskeyManager from "@/components/auth/PasskeyManager";

interface ProfileSettingsData {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  education_type: "old" | "new" | null;
  role: string;
  country_code: string | null;
  gender: "male" | "female" | null;
  email_verified: boolean;
  bachelors_field: string | null;
  theme_pref: ThemePreference;
}

export default function ProfileSettings() {
  const { setTheme } = useTheme();
  const [profile, setProfile] = useState<ProfileSettingsData | null>(null);
  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState("UG");
  const [highContrastNums, setHighContrastNums] = useState(true);
  const [notifPrefs, setNotifPrefs] = useState({
    matches: true,
    deadlines: true,
    unlocks: true,
    digest: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/profile")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Could not load profile.");
        if (active) {
          const nextProfile = result.profile as ProfileSettingsData;
          setProfile(nextProfile);
          setFullName(nextProfile.full_name ?? "");
          setCountryCode(nextProfile.country_code ?? "UG");
          if (!localStorage.getItem("skulpply-theme")) {
            setTheme(nextProfile.theme_pref);
          }
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load profile.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setTheme]);

  async function saveProfile(updates: Record<string, string | null>) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save profile.");
      setProfile(result.profile as ProfileSettingsData);
      setMessage("Settings saved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Could not save profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p role="status" className="text-xs text-muted-foreground">Loading your settings…</p>;
  }
  if (!profile) {
    return (
      <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
        {error || "Your profile could not be loaded."}
      </p>
    );
  }

  const initials = (profile.full_name || profile.email || "S")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-2xl border border-emerald/25 bg-emerald/10 p-4 text-xs text-emerald-800">
          {message}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left Column */}
        <div className="space-y-5">
          {/* Profile & Academic Details */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold text-foreground">Profile &amp; Academic Details</h3>
            <div className="mt-4 flex items-start gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-emerald/30 bg-emerald/15 text-base font-extrabold text-emerald">
                {initials}
              </div>
              <div className="min-w-0 flex-1 space-y-3 text-xs">
                <div>
                  <label htmlFor="settings-fullname" className="mb-1 block font-semibold text-muted-foreground">
                    Full Name
                  </label>
                  <input
                    id="settings-fullname"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-muted-foreground">Email</label>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2">
                    <span className="truncate text-foreground">{profile.email}</span>
                    <span className="shrink-0 rounded-full bg-emerald/15 px-2 py-0.5 text-[10px] font-bold text-emerald">
                      {profile.email_verified ? "✓ Verified" : "Pending"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label htmlFor="settings-country" className="mb-1 block font-semibold text-muted-foreground">
                  Country / Eligibility
                </label>
                <input
                  id="settings-country"
                  maxLength={2}
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 uppercase text-foreground"
                />
              </div>
              {profile.role === "ug_student" && (
                <div>
                  <label className="mb-1 block font-semibold text-muted-foreground">
                    Curriculum
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-muted-foreground">
                    <span aria-hidden="true">🔒</span>
                    <span>
                      {profile.education_type === "new"
                        ? "New A–E"
                        : "Old D1–F9"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void saveProfile({
                    ...(fullName.trim().length >= 2 ? { full_name: fullName.trim() } : {}),
                    ...(countryCode.trim().length === 2 ? { country_code: countryCode.trim() } : {}),
                  })
                }
                className="interactive-press rounded-xl bg-deep-navy px-4 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save Profile"}
              </button>
            </div>
          </section>

          {/* Appearance & Accessibility */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold text-foreground">Appearance &amp; Accessibility</h3>
            <div className="mt-4 space-y-4 text-xs">
              <div>
                <p className="mb-2 font-semibold text-muted-foreground">Theme Selector</p>
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-background p-1">
                  {(["light", "dark", "system"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTheme(t);
                        void saveProfile({ theme_pref: t });
                      }}
                      className={`rounded-xl py-2 text-xs font-semibold capitalize transition-colors ${
                        profile.theme_pref === t
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {t === "light" ? "☀ Light" : t === "dark" ? "☾ Dark" : "System"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <p className="font-semibold text-foreground">High-Contrast Tabular Numbers</p>
                  <p className="text-[11px] text-muted-foreground">
                    Enables tabular figures for grade and weight reports
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={highContrastNums}
                  onClick={() => setHighContrastNums((v) => !v)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    highContrastNums ? "bg-emerald" : "bg-border"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                      highContrastNums ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          {/* Security & Sign-In */}
          <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold text-foreground">Security &amp; Sign-In</h3>

            <div className="flex items-center justify-between gap-3 border-b border-border pb-4 text-xs">
              <div>
                <p className="font-semibold text-foreground">Password</p>
                <p className="mt-0.5 font-mono text-muted-foreground">••••••••••••</p>
              </div>
              <Link
                href="/auth/reset-password"
                className="rounded-xl border border-border bg-background px-3 py-1.5 font-semibold text-foreground hover:border-emerald/40"
              >
                Change Password
              </Link>
            </div>

            <PasskeyManager
              userId={profile.id}
              userName={profile.full_name || profile.email.split("@")[0] || "Student"}
              userEmail={profile.email}
              onRegistered={() => setMessage("Passkey registered on this device.")}
              onAuthenticated={() => setMessage("Passkey verified.")}
            />

            <div className="border-t border-border pt-4 text-xs">
              <p className="font-semibold text-foreground">Connected Accounts</p>
              <p className="mt-1.5 flex items-center gap-2 text-muted-foreground">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-background font-bold text-foreground">
                  G
                </span>
                Google OAuth · Available
              </p>
            </div>
          </section>

          {/* Notifications */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold text-foreground">Notifications</h3>
            <div className="mt-4 space-y-3.5 text-xs">
              {[
                {
                  key: "matches" as const,
                  title: "New Matched Programmes",
                  desc: "Get immediate alerts when courses match your grades",
                },
                {
                  key: "deadlines" as const,
                  title: "Verified Scholarship Deadlines",
                  desc: "Reminders for locked-in funding applications",
                },
                {
                  key: "unlocks" as const,
                  title: "Grade Unlock Decision Alerts",
                  desc: "Status updates regarding your grade edit appeal",
                },
                {
                  key: "digest" as const,
                  title: "Weekly Email Digest",
                  desc: "Weekly overview of application status",
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs[item.key]}
                    onClick={() =>
                      setNotifPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      notifPrefs[item.key] ? "bg-emerald" : "bg-border"
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                        notifPrefs[item.key] ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Email Verification Status */}
      <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
        <p className="text-xs font-bold text-foreground">Email Verification Status</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {profile.email_verified
            ? "Your primary contact email is fully verified and connected to Skulpply authentication services."
            : "Your email verification is queued or pending confirmation."}
        </p>
      </section>
    </div>
  );
}
