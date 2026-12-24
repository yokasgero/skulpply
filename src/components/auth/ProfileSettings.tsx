"use client";

import { useEffect, useState } from "react";
import { useTheme, type ThemePreference } from "@/components/ThemeProvider";
import PasskeyManager from "@/components/auth/PasskeyManager";

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; detail: string }> = [
  { value: "system", label: "System", detail: "Follow your device preference" },
  { value: "light", label: "Light", detail: "A bright, high-contrast workspace" },
  { value: "dark", label: "Dark", detail: "A softer workspace for low light" },
];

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
          setTheme(nextProfile.theme_pref);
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
    return <p role="status" className="text-sm text-muted-foreground">Loading your settings…</p>;
  }
  if (!profile) {
    return (
      <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || "Your profile could not be loaded."}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-xl border border-emerald/20 bg-emerald/5 p-4 text-sm text-emerald-800">
          {message}
        </p>
      )}

      <section className="card-lift rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.025] sm:p-6">
        <h3 className="mb-4 text-sm font-bold text-deep-navy">Account</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Full name</dt>
            <dd className="font-medium text-foreground">{profile.full_name || "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Phone number</dt>
            <dd className="font-medium tabular-nums text-foreground">{profile.phone || "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium text-foreground">{profile.email}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email verification</dt>
            <dd className="font-medium text-foreground">
              {profile.email_verified ? "Verified ✓" : "Not verified"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Education type</dt>
            <dd className="font-medium text-foreground">
              {profile.education_type === "new"
                ? "New Curriculum (A–E)"
                : "Old Curriculum (D1–F9)"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Account type</dt>
            <dd className="font-medium capitalize text-foreground">
              {profile.role.replaceAll("_", " ")}
            </dd>
          </div>
        </dl>
      </section>

      <section className="card-lift rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-950/[0.025] sm:p-6">
        <h3 className="mb-4 text-sm font-bold text-deep-navy">Preferences</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-foreground">
            Country code
            <input
              maxLength={2}
              minLength={2}
              pattern="[A-Za-z]{2}"
              defaultValue={profile.country_code ?? ""}
              onBlur={(event) => {
                const country = event.currentTarget.value.trim().toUpperCase();
                if (country && country !== profile.country_code) {
                  void saveProfile({ country_code: country });
                }
              }}
              className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5 uppercase"
              placeholder="UG"
            />
          </label>
          {profile.role === "ug_student" && (
            <label className="text-sm font-medium text-foreground">
              Gender
              <select
                value={profile.gender ?? ""}
                onChange={(event) => {
                  const gender =
                    event.target.value === "male" || event.target.value === "female"
                      ? event.target.value
                      : null;
                  void saveProfile({ gender });
                }}
                className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5"
              >
                <option value="">Select</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </label>
          )}
          {profile.role === "intl_student" && (
            <label className="text-sm font-medium text-foreground">
              Bachelor&apos;s field
              <input
                key={profile.bachelors_field ?? ""}
                defaultValue={profile.bachelors_field ?? ""}
                maxLength={120}
                onBlur={(event) => {
                  const field = event.currentTarget.value.trim();
                  if (field && field !== profile.bachelors_field) {
                    void saveProfile({ bachelors_field: field });
                  }
                }}
                className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5"
                placeholder="e.g. Computer Science"
              />
            </label>
          )}
          <label className="text-sm font-medium text-foreground">
            Theme preference
            <select
              value={profile.theme_pref}
              onChange={(event) => {
                const theme = event.target.value;
                if (theme === "light" || theme === "dark" || theme === "system") {
                  setTheme(theme);
                  void saveProfile({ theme_pref: theme });
                }
              }}
              className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5"
            >
              {THEME_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} — {option.detail}
                </option>
              ))}
            </select>
          </label>
        </div>
        {saving && <p role="status" className="mt-3 text-xs text-muted-foreground">Saving…</p>}
      </section>

      <PasskeyManager
        userId={profile.id}
        userName={profile.full_name || profile.email.split("@")[0] || "Student"}
        userEmail={profile.email}
        onRegistered={() => setMessage("Passkey registered on this device.")}
        onAuthenticated={() => setMessage("Passkey verified.")}
      />
    </div>
  );
}
