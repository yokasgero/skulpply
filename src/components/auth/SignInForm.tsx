"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";

import { signInWithEmail, signInWithGoogle } from "@/lib/auth";
import {
  authenticateWithPasskey,
  isWebAuthnSupported,
  PASSKEY_SKIPPED_KEY,
  registerPasskeyForUser,
} from "@/lib/passkey-client";
import { createBrowserSupabaseClient, type Role } from "@/lib/supabase";
import CustomLogo from "./CustomLogo";
import OtpReelBox from "./OtpReelBox";
import MorphingPinwheelLoader from "./MorphingPinwheelLoader";
import VerifiedBadge from "./VerifiedBadge";

const DASHBOARD_BY_ROLE: Record<Role, string> = {
  ug_student: "/ug/course-matches",
  intl_student: "/global",
  admin: "/admin",
};

function isRole(value: unknown): value is Role {
  return value === "ug_student" || value === "intl_student" || value === "admin";
}

interface NationalityOption {
  code: string;
  name: string;
  dial_code: string;
  phone_min_digits: number;
  phone_max_digits: number;
}

const DEFAULT_NATIONALITIES: NationalityOption[] = [
  { code: "UG", name: "Uganda", dial_code: "+256", phone_min_digits: 9, phone_max_digits: 9 },
  { code: "KE", name: "Kenya", dial_code: "+254", phone_min_digits: 9, phone_max_digits: 9 },
  { code: "TZ", name: "Tanzania", dial_code: "+255", phone_min_digits: 9, phone_max_digits: 9 },
  { code: "RW", name: "Rwanda", dial_code: "+250", phone_min_digits: 9, phone_max_digits: 9 },
];

export default function SignInForm({
  initialMessage = "",
  initialError = "",
  logo,
  primaryColor = "#10B981",
  codeLength = 6,
}: {
  initialMessage?: string;
  initialError?: string;
  logo?: ReactNode;
  primaryColor?: string;
  codeLength?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isSignUp, setIsSignUp] = useState(() => pathname.includes("sign-up"));

  // Shared credentials
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Sign-Up fields (Country first -> automatic dial code prefix & rules)
  const [fullName, setFullName] = useState("");
  const [nationality, setNationality] = useState("UG");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [educationType, setEducationType] = useState<"old" | "new">("old");
  const [nationalities, setNationalities] = useState<NationalityOption[]>(DEFAULT_NATIONALITIES);
  const [createdUserId, setCreatedUserId] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState(initialMessage);

  // OTP + Passkey Setup flow state
  const [view, setView] = useState<"auth" | "otp" | "passkey_setup">("auth");
  const [otpPhase, setOtpPhase] = useState<"entry" | "checking" | "error" | "verified">("entry");
  const [digits, setDigits] = useState<string[]>(() => Array(codeLength).fill(""));
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [queuedGraceNotice, setQueuedGraceNotice] = useState<string | null>(null);
  const [queuedRedirectTo, setQueuedRedirectTo] = useState<string | null>(null);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [webAuthnReady, setWebAuthnReady] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    setWebAuthnReady(isWebAuthnSupported());
  }, []);

  useEffect(() => {
    setIsSignUp(pathname.includes("sign-up"));
  }, [pathname]);

  useEffect(() => {
    fetch("/api/nationalities")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.nationalities?.length) {
          setNationalities(data.nationalities);
        }
      })
      .catch(() => {});
  }, []);

  const selectedCountry = useMemo(
    () =>
      nationalities.find((n) => n.code === nationality) ??
      DEFAULT_NATIONALITIES[0],
    [nationalities, nationality],
  );

  useEffect(() => {
    if (view !== "otp" || resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [view, resendSeconds]);

  useEffect(() => {
    if (view === "otp" && otpPhase === "entry") {
      const t = setTimeout(() => inputRefs.current[0]?.focus(), 260);
      return () => clearTimeout(t);
    }
  }, [view, otpPhase]);

  const switchMode = (nextSignUp: boolean) => {
    setError("");
    setMessage("");
    setIsSignUp(nextSignUp);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        nextSignUp ? "/auth/sign-up" : "/auth/sign-in",
      );
    }
  };

  const triggerOtpSend = async (
    targetEmail: string,
    targetName: string,
    userId?: string,
    passwordForAutoLogin?: string,
  ) => {
    setQueuedGraceNotice(null);
    setQueuedRedirectTo(null);
    const res = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        email: targetEmail,
        name: targetName,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error ?? "Could not send verification code.");
    }

    if (data.sent_via === "queued_grace") {
      const targetDest =
        data.redirect_to || (nationality === "UG" ? "/ug/course-matches" : "/global");
      setQueuedGraceNotice(
        data.message ??
          "You're signed in! Our email service reached its daily limit, so a verification link will be sent to your email tomorrow and will remain valid for 24 hours after it is sent.",
      );
      setQueuedRedirectTo(targetDest);
      setDigits(Array(codeLength).fill(""));
      setOtpPhase("checking");
      setView("otp");

      // Establish session in parallel with the verification animation
      const loginPromise = (async () => {
        if (passwordForAutoLogin) {
          await signInWithEmail({
            email: targetEmail,
            password: passwordForAutoLogin,
          });
        } else if (data.auto_login_token_hash) {
          await createBrowserSupabaseClient().auth.verifyOtp({
            token_hash: data.auto_login_token_hash,
            type: "magiclink",
          });
        }
      })();

      await Promise.all([
        loginPromise,
        new Promise((resolve) => setTimeout(resolve, 1400)),
      ]);
      setOtpPhase("verified");
      return;
    }

    if (data?.dev_code) {
      setDevCodeHint(data.dev_code);
    }
    setDigits(Array(codeLength).fill(""));
    setOtpPhase("entry");
    setResendSeconds(30);
    setView("otp");
  };

  const handleDigitChange = async (index: number, digit: string) => {
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (otpPhase === "error") setOtpPhase("entry");

    if (digit && index < codeLength - 1) {
      inputRefs.current[index + 1]?.focus();
      setFocusedIndex(index + 1);
    }

    const joined = next.join("");
    if (joined.length === codeLength && next.every((d) => d !== "")) {
      setOtpPhase("checking");
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: joined,
        }),
      });
      const result = await res.json().catch(() => ({ verified: false }));
      if (res.ok && result.verified) {
        if (email && password) {
          const { data: loginData } = await signInWithEmail({
            email: email.trim().toLowerCase(),
            password,
          });
          let dest = nationality === "UG" ? "/ug/course-matches" : "/global";
          if (loginData?.user) {
            const { data: prof } = await createBrowserSupabaseClient()
              .from("profiles")
              .select("role")
              .eq("id", loginData.user.id)
              .maybeSingle();
            if (prof?.role && isRole(prof.role)) {
              dest = DASHBOARD_BY_ROLE[prof.role];
            }
          }
          setQueuedRedirectTo(dest);
        }
        setOtpPhase("verified");
      } else {
        setOtpPhase("error");
        setTimeout(() => {
          setDigits(Array(codeLength).fill(""));
          inputRefs.current[0]?.focus();
          setFocusedIndex(0);
        }, 420);
      }
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
      setFocusedIndex(index - 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const normalizedEmail = email.trim().toLowerCase();

      if (isSignUp) {
        if (fullName.trim().length < 2) {
          setError("Enter your full names.");
          return;
        }
        const cleanDigits = phoneLocal.replace(/\D/g, "").replace(/^0+/, "");
        if (
          cleanDigits.length < selectedCountry.phone_min_digits ||
          cleanDigits.length > selectedCountry.phone_max_digits
        ) {
          const reqLen =
            selectedCountry.phone_min_digits === selectedCountry.phone_max_digits
              ? `${selectedCountry.phone_min_digits}`
              : `${selectedCountry.phone_min_digits}–${selectedCountry.phone_max_digits}`;
          setError(
            `Enter ${reqLen} national digits for ${selectedCountry.name} (without ${selectedCountry.dial_code}).`,
          );
          return;
        }

        const signUpRes = await fetch("/api/auth/sign-up", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: normalizedEmail,
            password,
            full_name: fullName.trim(),
            phone_local: cleanDigits,
            country_code: selectedCountry.code,
            education_type: educationType,
          }),
        });
        const signUpResult = await signUpRes.json();
        if (!signUpRes.ok) {
          throw new Error(signUpResult.error ?? "Could not create account.");
        }

        setCreatedUserId(signUpResult.user_id ?? "");
        await triggerOtpSend(
          normalizedEmail,
          fullName.trim(),
          signUpResult.user_id,
          password,
        );
        return;
      }

      const { data, error: signInError } = await signInWithEmail({
        email: normalizedEmail,
        password,
      });
      if (signInError) throw signInError;
      if (!data?.user) throw new Error("Sign in failed.");

      const { data: profile, error: profileError } =
        await createBrowserSupabaseClient()
          .from("profiles")
          .select("role, email_verified, verification_status, full_name")
          .eq("id", data.user.id)
          .single();
      if (profileError) throw profileError;

      const hasVerifiedOrGrace =
        Boolean(profile.email_verified) ||
        profile.verification_status === "queued_grace";

      if (!hasVerifiedOrGrace) {
        await createBrowserSupabaseClient().auth.signOut();
        await triggerOtpSend(
          normalizedEmail,
          profile.full_name || "Student",
          data.user.id,
          password,
        );
        return;
      }

      if (!isRole(profile.role)) {
        throw new Error("Your account has an unsupported role.");
      }

      router.replace(DASHBOARD_BY_ROLE[profile.role]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      setError("Enter your email address first to reset your password.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const { error: resetError } =
        await createBrowserSupabaseClient().auth.resetPasswordForEmail(
          normalizedEmail,
          {
            redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
          },
        );
      if (resetError) throw resetError;
      setMessage("Password reset link sent! Check your email.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send password reset email.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError("");
    try {
      const { error: err } = await signInWithGoogle();
      if (err) throw err;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign in failed");
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeySignIn = async () => {
    setPasskeyBusy(true);
    setError("");
    try {
      const result = await authenticateWithPasskey();
      setMessage("Passkey verified! Redirecting to your portal…");
      router.replace(result.redirectTo ?? "/ug/course-matches");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Passkey sign-in failed.");
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleSetupPasskey = async () => {
    setPasskeyBusy(true);
    setError("");
    try {
      // Establish Supabase session if coming straight from Sign-Up OTP verification
      if (email && password) {
        await signInWithEmail({
          email: email.trim().toLowerCase(),
          password,
        });
      }
      await registerPasskeyForUser();
      setMessage("Passkey saved! Redirecting to your portal…");
      router.replace(nationality === "UG" ? "/ug/course-matches" : "/global");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set up Passkey.");
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleSkipPasskey = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(PASSKEY_SKIPPED_KEY, String(Date.now()));
    }
    if (queuedRedirectTo) {
      router.replace(queuedRedirectTo);
      return;
    }
    if (email && password) {
      router.replace(nationality === "UG" ? "/ug/course-matches" : "/global");
      return;
    }
    setMessage("Email verified! You can sign in now and set up a Passkey anytime.");
    setView("auth");
    switchMode(false);
  };

  return (
    <div className="mt-14 flex min-h-[calc(100svh-3.5rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-slate-950/15">
        {/* Layered Animated Wave Header with high-contrast Skulpply Logo badge */}
        <div
          className="relative overflow-hidden px-7 pb-12 pt-6 text-white"
          style={{
            background: "linear-gradient(135deg, #070D19 0%, #0F2A4A 54%, #0D6A5B 100%)",
          }}
        >
          <div className="relative z-10 flex items-center justify-between">
            <div
              className="flex items-center gap-3 transition-opacity duration-200"
              style={{ opacity: view === "otp" ? 0 : 1 }}
            >
              {/* Crisp white-backed logo container so logo never disappears into the dark background */}
              <div className="rounded-xl bg-white/95 p-1.5 shadow-md ring-1 ring-white/40">
                <CustomLogo logo={logo} size={28} />
              </div>
              <div>
                <span className="block text-sm font-extrabold tracking-tight text-white">
                  Skulpply
                </span>
                <span className="block text-[10px] font-medium text-emerald-200">
                  Education Tech Platform
                </span>
              </div>
            </div>
            {view === "otp" && (
              <button
                type="button"
                onClick={() => setView("auth")}
                className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur hover:bg-white/25"
              >
                ← Back
              </button>
            )}
          </div>

          {view === "otp" && (
            <div
              style={{
                animation: "status-enter 380ms cubic-bezier(0.22, 1.18, 0.36, 1) both",
              }}
              className="relative z-10 mt-1 flex justify-center"
            >
              <div className="relative flex h-16 w-24 items-center justify-center rounded-2xl border border-white/25 bg-white/12 shadow-xl backdrop-blur-md">
                <svg aria-hidden="true" viewBox="0 0 96 64" fill="none" className="absolute inset-0 h-full w-full text-white/25">
                  <path d="M4 6 L48 36 L92 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="relative z-10 rounded-xl bg-white/95 p-1.5 shadow-lg">
                  <CustomLogo logo={logo} size={26} />
                </div>
              </div>
            </div>
          )}

          {/* Smoothly animated dual-layer SVG wave */}
          <div className="pointer-events-none absolute -bottom-px left-0 h-9 w-[200%] overflow-hidden">
            <svg
              aria-hidden="true"
              viewBox="0 0 800 48"
              preserveAspectRatio="none"
              className="h-full w-full"
              style={{ animation: "wave-drift 14s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite alternate", willChange: "transform" }}
            >
              <path
                d="M0 24 Q 100 44 200 24 T 400 24 T 600 24 T 800 24 L 800 48 L 0 48 Z"
                fill="var(--app-surface)"
                fillOpacity="0.38"
              />
              <path
                d="M0 30 Q 100 10 200 30 T 400 30 T 600 30 T 800 30 L 800 48 L 0 48 Z"
                fill="var(--app-surface)"
              />
            </svg>
          </div>
        </div>

        <div className="p-7 pt-4">
          {view === "auth" && (
            <div key={isSignUp ? "signup-pane" : "signin-pane"} className="page-transition">
              {/* Animated pill switcher with smooth sliding thumb between Sign In & Sign Up */}
              <div className="relative mb-5 grid grid-cols-2 rounded-xl border border-border bg-background p-1">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 top-1 w-[calc(50%-0.25rem)] rounded-lg bg-card shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: isSignUp ? "translate3d(100%, 0, 0)" : "translate3d(0%, 0, 0)",
                  }}
                />
                <button
                  type="button"
                  onClick={() => switchMode(false)}
                  className={`relative z-10 rounded-lg py-2 text-xs font-bold transition-colors duration-200 ${
                    !isSignUp
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode(true)}
                  className={`relative z-10 rounded-lg py-2 text-xs font-bold transition-colors duration-200 ${
                    isSignUp
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="mb-5">
                <h2 className="text-2xl font-bold text-foreground">
                  {isSignUp ? "Create Student Account" : "Welcome Back"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isSignUp
                    ? "Select your country first to apply local phone rules, then verify your email."
                    : "Sign in with your password, Google, or a Passkey."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {isSignUp && (
                  <>
                    <div>
                      <label htmlFor="full-name" className="mb-1 block text-xs font-semibold text-foreground">
                        Full Names
                      </label>
                      <input
                        id="full-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
                        placeholder="e.g. Sarah Namukasa"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="nationality" className="mb-1 block text-xs font-semibold text-foreground">
                          Country / Nationality
                        </label>
                        <div className="relative">
                          <select
                            id="nationality"
                            value={nationality}
                            onChange={(e) => setNationality(e.target.value)}
                            className="block w-full appearance-none rounded-xl border border-border bg-background py-2.5 pl-3 pr-8 text-sm"
                          >
                            {nationalities.map((n) => (
                              <option key={n.code} value={n.code}>
                                {n.name}
                              </option>
                            ))}
                          </select>
                          <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                            ▼
                          </span>
                        </div>
                      </div>
                      <div>
                        <label htmlFor="education-type" className="mb-1 block text-xs font-semibold text-foreground">
                          Education Type
                        </label>
                        <div className="relative">
                          <select
                            id="education-type"
                            value={educationType}
                            onChange={(e) => setEducationType(e.target.value as "old" | "new")}
                            className="block w-full appearance-none rounded-xl border border-border bg-background py-2.5 pl-3 pr-8 text-sm"
                          >
                            <option value="old">Old Curriculum (D1–F9)</option>
                            <option value="new">New Curriculum (A–E)</option>
                          </select>
                          <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                            ▼
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="phone-number" className="mb-1 block text-xs font-semibold text-foreground">
                        Phone Number ({selectedCountry.phone_min_digits}
                        {selectedCountry.phone_max_digits !== selectedCountry.phone_min_digits
                          ? `–${selectedCountry.phone_max_digits}`
                          : ""}{" "}
                        digits)
                      </label>
                      <div className="flex overflow-hidden rounded-xl border border-border bg-background focus-within:border-emerald focus-within:ring-2 focus-within:ring-emerald/20">
                        <span className="inline-flex shrink-0 items-center border-r border-border bg-muted/40 px-3 text-xs font-bold tabular-nums text-foreground">
                          {selectedCountry.dial_code}
                        </span>
                        <input
                          id="phone-number"
                          type="tel"
                          inputMode="numeric"
                          required
                          value={phoneLocal}
                          onChange={(e) =>
                            setPhoneLocal(e.target.value.replace(/\D/g, ""))
                          }
                          maxLength={selectedCountry.phone_max_digits + 1}
                          className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 text-sm tabular-nums focus:ring-0"
                          placeholder={
                            selectedCountry.code === "UG" ? "770123456" : "National number"
                          }
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="email-addr" className="mb-1 block text-xs font-semibold text-foreground">
                    Email address
                  </label>
                  <input
                    id="email-addr"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="password" className="block text-xs font-semibold text-foreground">
                      Password
                    </label>
                    {!isSignUp && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleForgotPassword()}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                        >
                          Forgot password?
                        </button>
                        {email.includes("@") && (
                          <button
                            type="button"
                            onClick={() =>
                              void triggerOtpSend(
                                email.trim().toLowerCase(),
                                "Student",
                                undefined,
                                password || undefined,
                              )
                            }
                            className="text-xs font-semibold text-emerald hover:underline"
                          >
                            Verify with OTP
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
                    minLength={isSignUp ? 8 : undefined}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {error}
                  </div>
                )}
                {message && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || passkeyBusy}
                  className="interactive-press w-full rounded-xl bg-emerald py-3 text-sm font-bold text-[#0F2A4A] shadow-lg shadow-emerald/20 hover:bg-emerald/90 disabled:opacity-60"
                >
                  {loading ? "Processing…" : isSignUp ? "Create Account & Verify Email" : "Log in"}
                </button>
              </form>

              <div className="mt-5">
                <div className="relative mb-4 flex items-center gap-3">
                  <hr className="flex-1 border-border" />
                  <span className="shrink-0 text-xs text-muted-foreground">
                    Or continue with
                  </span>
                  <hr className="flex-1 border-border" />
                </div>
                <div
                  className={`grid gap-2.5 ${
                    !isSignUp && webAuthnReady ? "grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={loading || passkeyBusy}
                    className="interactive-press flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background py-2.5 text-sm font-semibold text-foreground hover:bg-muted/50 disabled:opacity-60"
                  >
                    Google
                  </button>
                  {!isSignUp && webAuthnReady && (
                    <button
                      type="button"
                      onClick={() => void handlePasskeySignIn()}
                      disabled={loading || passkeyBusy}
                      className="interactive-press flex w-full items-center justify-center gap-2 rounded-xl border border-emerald/35 bg-emerald/10 py-2.5 text-sm font-semibold text-emerald hover:bg-emerald/15 disabled:opacity-60"
                    >
                      {passkeyBusy ? "Checking…" : "Passkey"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === "otp" && (
            <div key={otpPhase} className="page-transition text-center">
              {otpPhase === "verified" ? (
                <VerifiedBadge
                  primaryColor={primaryColor}
                  title={queuedGraceNotice ? "You're signed in" : "You're verified"}
                  subtitle={
                    queuedGraceNotice
                      ? "Your verification email has been queued for tomorrow."
                      : "Your email is confirmed."
                  }
                  notice={queuedGraceNotice}
                  buttonLabel={
                    queuedGraceNotice || queuedRedirectTo
                      ? isSignUp && webAuthnReady && !queuedGraceNotice
                        ? "Continue"
                        : "Continue to dashboard"
                      : "Back to log in"
                  }
                  onBackToLogin={() => {
                    if (queuedGraceNotice && queuedRedirectTo) {
                      router.replace(queuedRedirectTo);
                    } else if (isSignUp && webAuthnReady) {
                      setView("passkey_setup");
                    } else if (queuedRedirectTo) {
                      router.replace(queuedRedirectTo);
                    } else {
                      setView("auth");
                      switchMode(false);
                    }
                  }}
                />
              ) : (
                <>
                  <h2 className="text-2xl font-bold text-foreground">
                    {otpPhase === "checking"
                      ? "Checking your code"
                      : otpPhase === "error"
                        ? "Let's try again"
                        : "Check your email"}
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {otpPhase === "error"
                      ? "That code isn't right."
                      : `Enter the ${codeLength}-digit verification code sent to ${email}.`}
                  </p>
                  {devCodeHint && otpPhase === "entry" && (
                    <p className="mt-2 rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-1.5 text-xs font-semibold text-emerald">
                      Dev Sandbox Code: <span className="font-mono">{devCodeHint}</span>
                    </p>
                  )}

                  {otpPhase === "checking" ? (
                    <MorphingPinwheelLoader
                      codeLength={codeLength}
                      primaryColor={primaryColor}
                      logo={logo}
                    />
                  ) : (
                    <div className="mt-6 flex justify-center gap-2">
                      {digits.map((digit, index) => (
                        <OtpReelBox
                          key={index}
                          index={index}
                          value={digit}
                          focused={focusedIndex === index}
                          primaryColor={primaryColor}
                          hasError={otpPhase === "error"}
                          onFocus={() => setFocusedIndex(index)}
                          onChangeDigit={(d) => void handleDigitChange(index, d)}
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          inputRef={(el) => {
                            inputRefs.current[index] = el;
                          }}
                        />
                      ))}
                    </div>
                  )}

                  <div className="mt-6 text-xs text-muted-foreground">
                    {resendSeconds > 0 ? (
                      <span>Resend code in {resendSeconds}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void triggerOtpSend(email.trim().toLowerCase(), fullName || "Student")}
                        className="font-semibold text-emerald hover:underline"
                      >
                        Resend code
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {view === "passkey_setup" && (
            <div className="page-transition space-y-4 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald/15 text-2xl text-emerald">
                🔑
              </div>
              <h2 className="text-xl font-bold text-foreground">
                Set up a Passkey?
              </h2>
              <p className="text-sm leading-6 text-muted-foreground">
                Sign in faster with your fingerprint, face, or device PIN. You can
                skip for now — we&apos;ll remind you once a day.
              </p>
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={passkeyBusy}
                  onClick={() => void handleSetupPasskey()}
                  className="interactive-press w-full rounded-xl bg-emerald py-3 text-sm font-bold text-[#0F2A4A] shadow-lg shadow-emerald/20 hover:bg-emerald/90 disabled:opacity-60"
                >
                  {passkeyBusy ? "Setting up…" : "Create Passkey"}
                </button>
                <button
                  type="button"
                  disabled={passkeyBusy}
                  onClick={handleSkipPasskey}
                  className="interactive-press w-full rounded-xl border border-border bg-background py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  Skip for now
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
