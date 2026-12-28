"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import VerifiedBadge from "@/components/auth/VerifiedBadge";
import MorphingPinwheelLoader from "@/components/auth/MorphingPinwheelLoader";

function VerifyLinkContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, setState] = useState<"verifying" | "verified" | "expired" | "error">(() =>
    token ? "verifying" : "error",
  );
  const [message, setMessage] = useState(
    token ? "Verifying your 24-hour email link…" : "Missing verification token.",
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    fetch("/api/auth/verify-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok && data.ok) {
          setState("verified");
          setMessage(data.message ?? "Your email has been verified!");
        } else if (data.status === "expired") {
          setState("expired");
          setMessage(
            data.error ??
              "This 24-hour verification link has expired. Request a new code on sign-in.",
          );
        } else {
          setState("error");
          setMessage(data.error ?? "We could not verify this link.");
        }
      })
      .catch(() => {
        if (!active) return;
        setState("error");
        setMessage("Network error while verifying your link.");
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="mt-14 flex min-h-[calc(100svh-3.5rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-2xl shadow-slate-950/15">
        {state === "verifying" && (
          <>
            <h1 className="text-2xl font-bold text-foreground">
              Confirming your email
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            <MorphingPinwheelLoader primaryColor="#10B981" />
          </>
        )}

        {state === "verified" && (
          <VerifiedBadge
            primaryColor="#10B981"
            onBackToLogin={() => {
              router.replace("/auth/sign-in");
            }}
          />
        )}

        {(state === "expired" || state === "error") && (
          <div className="space-y-4">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-500/15 text-2xl text-amber-600">
              !
            </div>
            <h1 className="text-xl font-bold text-foreground">
              {state === "expired" ? "Verification link expired" : "Invalid link"}
            </h1>
            <p className="text-sm leading-6 text-muted-foreground">{message}</p>
            <Link
              href="/auth/sign-in"
              className="interactive-press inline-flex w-full items-center justify-center rounded-xl bg-emerald py-3 text-sm font-bold text-[#0F2A4A] shadow-lg shadow-emerald/20 hover:bg-emerald/90"
            >
              Go to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyLinkPage() {
  return (
    <Suspense fallback={null}>
      <VerifyLinkContent />
    </Suspense>
  );
}
