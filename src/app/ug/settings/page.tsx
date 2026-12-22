"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">Settings &amp; Payments</h2>
        <p className="text-muted-foreground mt-1">
          Manage your theme, verification status, auth, and DGateway billing.
        </p>
      </div>

      {/* Theme */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-sm font-bold text-deep-navy mb-4">Appearance</h3>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer group">
            <input
              type="radio"
              name="theme"
              value="light"
              checked={theme === "light"}
              onChange={() => setTheme("light")}
              className="rounded text-emerald focus:ring-emerald"
            />
            <span className="text-sm font-medium">Light</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer group">
            <input
              type="radio"
              name="theme"
              value="dark"
              checked={theme === "dark"}
              onChange={() => setTheme("dark")}
              className="rounded text-emerald focus:ring-emerald"
            />
            <span className="text-sm font-medium">Dark</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer group">
            <input
              type="radio"
              name="theme"
              value="system"
              checked={theme === "system"}
              onChange={() => setTheme("system")}
              className="rounded text-emerald focus:ring-emerald"
            />
            <span className="text-sm font-medium">System</span>
          </label>
        </div>
      </div>

      {/* Brevo verification */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-sm font-bold text-deep-navy mb-4">Email Verification (Brevo)</h3>
        <div className="flex items-center gap-3 mb-4">
          <span className="w-2 h-2 rounded-full bg-emerald" />
          <span className="text-sm font-medium">Verified</span>
        </div>
        <p className="text-sm text-muted-foreground">
          Brevo verification codes are sent for sign-in, payment receipts, and
          grade-unlock decisions.
        </p>
      </div>

      {/* Auth */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-sm font-bold text-deep-navy mb-4">Authentication</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-foreground">Google Auth</span>
              <p className="text-xs text-muted-foreground">Sign in with Google</p>
            </div>
            <button className="text-sm font-medium text-deep-navy hover:underline">
              Manage
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-foreground">Passkeys (WebAuthn)</span>
              <p className="text-xs text-muted-foreground">Passwordless sign-in</p>
            </div>
            <button className="text-sm font-medium text-deep-navy hover:underline">
              Manage
            </button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Built last per spec — until then, use the top-bar Profile Switcher to
          navigate between /ug, /global, and /admin.
        </p>
      </div>

      {/* DGateway receipt */}
      <div className="rounded-xl border border-emerald/20 bg-emerald/5 p-6">
        <h3 className="text-sm font-bold text-deep-navy mb-4">DGateway UGX 5,000 Receipt</h3>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-foreground">Course Matching Unlock</span>
          <span className="text-sm font-bold tabular-nums text-deep-navy">UGX 5,000</span>
        </div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-foreground">Payment Rail</span>
          <span className="text-sm text-muted-foreground">itec / relworx (MTN &amp; Airtel)</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-foreground">Status</span>
          <span className="text-sm font-semibold text-emerald-700">Succeeded (webhook verified)</span>
        </div>
      </div>

      {/* Subscription billing portal */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-sm font-bold text-deep-navy mb-4">Verified Basket Subscription</h3>
        <p className="text-sm text-muted-foreground mb-4">
          $5/mo or $50/yr + taxes &amp; fees via Stripe card rail (DGateway).
        </p>
        <button className="w-full px-4 py-2.5 rounded-xl border border-deep-navy bg-background text-deep-navy font-semibold hover:bg-deep-navy/5 transition-colors">
          Open Billing Portal →
        </button>
      </div>
    </div>
  );
}
