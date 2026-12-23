"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

import {
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/auth";
import {
  createBrowserSupabaseClient,
  type Role,
} from "@/lib/supabase";
import CustomLogo from "./CustomLogo";
import OtpReelBox from "./OtpReelBox";
import MorphingPinwheelLoader from "./MorphingPinwheelLoader";
import VerifiedBadge from "./VerifiedBadge";

const DASHBOARD_BY_ROLE: Record<Role, string> = {
  ug_student: "/ug/grade-entry",
  intl_student: "/global",
  admin: "/admin",
};

function isRole(value: unknown): value is Role {
  return value === "ug_student" || value === "intl_student" || value === "admin";
}

async function defaultMockVerifyCode(code: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 1400));
  return code === "090810";
}

export default function SignInForm({
  initialMessage = "",
  initialError = "",
  logo,
  primaryColor = "#5B61F4",
  codeLength = 6,
  onVerifyCode = defaultMockVerifyCode,
}: {
  initialMessage?: string;
  initialError?: string;
  logo?: ReactNode;
  primaryColor?: string;
  codeLength?: number;
  onVerifyCode?: (code: string) => Promise<boolean>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ug_student" | "intl_student">("ug_student");
  const [countryCode, setCountryCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState(initialMessage);

  // OTP Verification flow state (Login <-> OTP)
  const [view, setView] = useState<"login" | "otp">("login");
  const [otpPhase, setOtpPhase] = useState<"entry" | "checking" | "error" | "verified">("entry");
  const [digits, setDigits] = useState<string[]>(() => Array(codeLength).fill(""));
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [resendSeconds, setResendSeconds] = useState(30);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const isSignUp = pathname.includes("sign-up");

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

  const openOtpScreen = () => {
    setError("");
    setMessage("");
    setDigits(Array(codeLength).fill(""));
    setOtpPhase("entry");
    setResendSeconds(30);
    setView("otp");
  };

  const handleDigitChange = async (index: number, digit: string) => {
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (otpPhase === "error") {
      setOtpPhase("entry");
    }

    if (digit && index < codeLength - 1) {
      inputRefs.current[index + 1]?.focus();
      setFocusedIndex(index + 1);
    }

    const joined = next.join("");
    if (joined.length === codeLength && next.every((d) => d !== "")) {
      setOtpPhase("checking");
      const valid = await onVerifyCode(joined);
      if (valid) {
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
      if (isSignUp) {
        const normalizedCountry =
          role === "ug_student" ? "UG" : countryCode.trim().toUpperCase();
        if (!/^[A-Z]{2}$/.test(normalizedCountry)) {
          setError("Enter a valid two-letter country code.");
          return;
        }

        const { data, error: signUpError } = await signUpWithEmail({
          email: email.trim().toLowerCase(),
          password,
          role,
          country_code: normalizedCountry,
        });
        if (signUpError) throw signUpError;
        if (!data) throw new Error("Supabase did not return the account result.");
        if (!data.user) {
          throw new Error("Supabase did not return a newly created account.");
        }

        if (!data.session) {
          setMessage(
            "Account created. Check your email and confirm the address before signing in.",
          );
          return;
        }

        const { data: profile, error: profileError } =
          await createBrowserSupabaseClient()
            .from("profiles")
            .select("role, email_verified")
            .eq("id", data.user.id)
            .single();
        if (profileError) throw profileError;
        if (!profile.email_verified) {
          const { error: signOutError } =
            await createBrowserSupabaseClient().auth.signOut();
          if (signOutError) throw signOutError;
          setMessage(
            "Account created. Confirm your email before accessing Skulpply.",
          );
          return;
        }
        if (!isRole(profile.role)) {
          throw new Error("Your account has an unsupported role.");
        }
        router.replace(DASHBOARD_BY_ROLE[profile.role]);
        return;
      }

      const { data, error: signInError } = await signInWithEmail({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signInError) throw signInError;
      if (!data) throw new Error("Supabase did not return the sign-in result.");
      if (!data.user) throw new Error("Supabase did not return a signed-in user.");

      const { data: profile, error: profileError } =
        await createBrowserSupabaseClient()
          .from("profiles")
          .select("role, email_verified")
          .eq("id", data.user.id)
          .single();
      if (profileError) throw profileError;
      if (!profile.email_verified) {
        const { error: signOutError } =
          await createBrowserSupabaseClient().auth.signOut();
        if (signOutError) throw signOutError;
        setMessage("Confirm your email address before signing in.");
        return;
      }
      if (!isRole(profile.role)) {
        throw new Error("Your account has an unsupported role.");
      }

      router.replace(DASHBOARD_BY_ROLE[profile.role]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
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

  return (
    <div className="mt-14 flex min-h-[calc(100svh-3.5rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-slate-950/15">
        {/* Layered wavy dark-to-purple/indigo header */}
        <div
          className="relative overflow-hidden px-7 pb-10 pt-6 text-white"
          style={{
            background: `linear-gradient(135deg, #0F172A 0%, #1E1B4B 52%, ${primaryColor} 100%)`,
          }}
        >
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                style={{
                  transform:
                    view === "otp"
                      ? "translate(145px, 24px) scale(1.15)"
                      : "translate(0, 0) scale(1)",
                  transition: "transform 520ms cubic-bezier(0.22, 1.28, 0.36, 1)",
                }}
              >
                <CustomLogo logo={logo} size={36} className="rounded-xl bg-[#0f2a4a]/70 p-1.5 shadow-md" />
              </div>
              <span
                style={{
                  opacity: view === "otp" ? 0 : 1,
                  transition: "opacity 220ms ease",
                }}
                className="text-sm font-extrabold tracking-tight"
              >
                Skulpply
              </span>
            </div>
            {view === "otp" && (
              <button
                type="button"
                onClick={() => setView("login")}
                className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur hover:bg-white/25"
              >
                ← Back
              </button>
            )}
          </div>

          {/* Envelope graphic landing target on OTP screen */}
          {view === "otp" && (
            <div
              style={{
                animation: "status-enter 400ms cubic-bezier(0.22, 1.28, 0.36, 1) both",
              }}
              className="mt-4 flex justify-center"
            >
              <div className="grid h-14 w-20 place-items-center rounded-2xl border border-white/25 bg-white/10 backdrop-blur-md">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-white/85">
                  <path d="M4 6h16v12H4V6Zm0 0 8 6 8-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          )}

          {/* Layered SVG wave */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 48"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -bottom-px left-0 h-8 w-full"
          >
            <path
              d="M0 24 Q 100 48 200 24 T 400 24 L 400 48 L 0 48 Z"
              fill="var(--app-surface)"
              fillOpacity="0.35"
            />
            <path
              d="M0 32 Q 110 8 220 30 T 400 26 L 400 48 L 0 48 Z"
              fill="var(--app-surface)"
            />
          </svg>
        </div>

        {/* Body */}
        <div className="p-7 pt-4">
          {view === "login" ? (
            <div className="page-transition">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-foreground">
                  {isSignUp ? "Create Account" : "Welcome Back"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isSignUp
                    ? "Join Skulpply to match your grades to university programmes."
                    : "Sign in to access your course matches and verified basket."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm shadow-sm"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="password" className="block text-xs font-semibold text-foreground">
                      Password
                    </label>
                    {!isSignUp && (
                      <button
                        type="button"
                        onClick={openOtpScreen}
                        style={{ color: primaryColor }}
                        className="text-xs font-semibold hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm shadow-sm"
                    minLength={isSignUp ? 8 : undefined}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                  />
                </div>

                {isSignUp && (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="student-role" className="mb-1 block text-xs font-semibold text-foreground">
                        Student type
                      </label>
                      <select
                        id="student-role"
                        value={role}
                        onChange={(e) => {
                          if (
                            e.target.value === "ug_student" ||
                            e.target.value === "intl_student"
                          ) {
                            setRole(e.target.value);
                          }
                        }}
                        className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm shadow-sm"
                      >
                        <option value="ug_student">Uganda Student</option>
                        <option value="intl_student">International Student</option>
                      </select>
                    </div>
                    {role === "intl_student" && (
                      <div>
                        <label htmlFor="country-code" className="mb-1 block text-xs font-semibold text-foreground">
                          Country code
                        </label>
                        <input
                          id="country-code"
                          required
                          maxLength={2}
                          minLength={2}
                          pattern="[A-Za-z]{2}"
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm uppercase shadow-sm"
                          placeholder="e.g. KE"
                        />
                      </div>
                    )}
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {error}
                  </div>
                )}
                {message && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{ backgroundColor: primaryColor }}
                  className="interactive-press w-full rounded-xl py-3 text-sm font-bold text-white shadow-lg hover:opacity-95 disabled:opacity-60"
                >
                  {loading ? "Loading…" : isSignUp ? "Create Account" : "Log in"}
                </button>
              </form>

              {(!isSignUp || role === "ug_student") && (
                <div className="mt-6">
                  <div className="relative mb-4 flex items-center gap-3">
                    <hr className="flex-1 border-border" />
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {isSignUp ? "Or create an account with" : "Or continue with"}
                    </span>
                    <hr className="flex-1 border-border" />
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={loading}
                    className="interactive-press flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background py-3 text-sm font-semibold text-foreground hover:bg-muted/50 disabled:opacity-60"
                  >
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s0-1.29-.27-1.83l2.53-1.52c.39.53 1.05.92 1.82 1.06v3.38H2.18c1.37-1.75 2.16-4.06 2.16-6.61 0-2.55-.79-4.88-2.16-6.61h3.65c.22.65.35 1.36.35 2.09s-.13 1.43-.35 2.09z" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.3 1 3.08 4.08 1.43 7.75l3.57 2.77c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    {isSignUp ? "Continue with Google" : "Google"}
                  </button>
                </div>
              )}

              <p className="mt-6 text-center text-sm text-muted-foreground">
                {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                <Link
                  href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}
                  className="font-semibold text-emerald hover:underline"
                >
                  {isSignUp ? "Sign in" : "Sign up"}
                </Link>
              </p>
            </div>
          ) : (
            <div className="page-transition text-center">
              {otpPhase === "verified" ? (
                <VerifiedBadge
                  primaryColor={primaryColor}
                  onBackToLogin={() => setView("login")}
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
                      : `Enter the ${codeLength}-digit code sent to ${email || "your email"}. (Try 090810)`}
                  </p>

                  {otpPhase === "checking" ? (
                    <MorphingPinwheelLoader
                      codeLength={codeLength}
                      primaryColor={primaryColor}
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
                        onClick={() => setResendSeconds(30)}
                        style={{ color: primaryColor }}
                        className="font-semibold hover:underline"
                      >
                        Resend code
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
