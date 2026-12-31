"use client";

import ProfileSettings from "@/components/auth/ProfileSettings";

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Settings</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Manage your academic profile, preferences, security, and notification settings.
        </p>
      </div>

      <ProfileSettings />
    </div>
  );
}
