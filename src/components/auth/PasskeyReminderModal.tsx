"use client";

import { useEffect, useState } from "react";
import {
  isWebAuthnSupported,
  ONE_DAY_MS,
  PASSKEY_REMINDED_KEY,
  PASSKEY_SKIPPED_KEY,
  registerPasskeyForUser,
} from "@/lib/passkey-client";

interface PasskeyReminderModalProps {
  userId: string;
  userEmail: string;
}

/**
 * PasskeyReminderModal — Shows once every 24 hours for authenticated users who
 * skipped Passkey setup at sign-up.
 */
export default function PasskeyReminderModal({
  userId,
  userEmail,
}: PasskeyReminderModalProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isWebAuthnSupported()) return;
    const skippedAt = Number(localStorage.getItem(PASSKEY_SKIPPED_KEY) ?? 0);
    if (!skippedAt) return;

    const lastReminded = Number(localStorage.getItem(PASSKEY_REMINDED_KEY) ?? 0);
    const now = Date.now();
    if (now - lastReminded >= ONE_DAY_MS) {
      setOpen(true);
      localStorage.setItem(PASSKEY_REMINDED_KEY, String(now));
    }
  }, []);

  if (!open) return null;

  const dismiss = () => {
    localStorage.setItem(PASSKEY_REMINDED_KEY, String(Date.now()));
    setOpen(false);
  };

  const setupNow = async () => {
    setBusy(true);
    setError("");
    try {
      await registerPasskeyForUser({
        userId,
        userName: userEmail.split("@")[0] || "Student",
        userEmail,
      });
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Passkey setup failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passkey-reminder-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
    >
      <div className="origin-modal w-full max-w-sm rounded-3xl border border-border bg-card p-6 text-foreground shadow-2xl">
        <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald/15 text-xl text-emerald">
          🔑
        </div>
        <h3 id="passkey-reminder-title" className="text-lg font-bold">
          Set up your Passkey
        </h3>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
          You skipped Passkey setup earlier. Add a Passkey now to sign in with
          fingerprint, face, or device PIN.
        </p>
        {error && (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void setupNow()}
            className="interactive-press w-full rounded-xl bg-emerald py-2.5 text-sm font-bold text-[#0F2A4A] hover:bg-emerald/90 disabled:opacity-60"
          >
            {busy ? "Setting up…" : "Set up Passkey now"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={dismiss}
            className="interactive-press w-full rounded-xl border border-border bg-background py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Remind me tomorrow
          </button>
        </div>
      </div>
    </div>
  );
}
