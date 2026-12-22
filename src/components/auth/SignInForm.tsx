"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

import { signInWithEmail, signInWithGoogle } from "@/lib/auth";

export default function SignInForm() {
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isSignUp = pathname.includes("sign-up");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!isSignUp) {
        const { error: err } = await signInWithEmail({ email, password });
        if (err) {
          setError(err.message ?? "Sign in failed");
          return;
        }
        setMessage("Signed in successfully.");
        await new Promise((r) => setTimeout(r, 600));
        router.push("/ug/grade-entry");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const { error: err } = await signInWithGoogle();
      if (err) {
        setError(err.message ?? "Google sign in failed");
        setLoading(false);
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign in failed");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="rounded-2xl border border-border bg-card p-8 shadow-lg">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-deep-navy">
            {isSignUp ? "Create Account" : "Sign In"}
          </h2>
          <p className="text-muted-foreground mt-2">
            {isSignUp
              ? "Join Skulpply to match your grades to university programmes."
              : "Welcome back. Sign in to access your matches."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full rounded-md border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
              placeholder="you@example.com"
            />
          </div>

          {!isSignUp && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full rounded-md border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
              />
            </div>
          )}

          {isSignUp && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-md border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
                  minLength={8}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Role
                </label>
                <select
                  className="block w-full rounded-md border-border bg-background px-3 py-2 text-sm shadow-sm focus:border-emerald focus:ring-emerald"
                  defaultValue="ug_student"
                >
                  <option value="ug_student">Uganda Student</option>
                  <option value="intl_student">International Student</option>
                </select>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-md bg-red-50 p-3 text-xs text-red-700 border border-red-100">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-700 border border-emerald-100">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-deep-navy text-light-canvas font-semibold shadow-lg shadow-deep-navy/20 hover:bg-deep-navy/90 disabled:opacity-60 transition-colors"
          >
            {loading ? "Loading…" : isSignUp ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="mt-6">
          <hr className="border-border" />
          <p className="text-sm text-muted-foreground text-center mb-4">
            Or continue with
          </p>
          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full py-3 rounded-xl border border-border bg-background flex items-center justify-center gap-2 font-semibold text-deep-navy hover:bg-muted/50 transition-colors disabled:opacity-60"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s0-1.29-.27-1.83l2.53-1.52c.39.53 1.05.92 1.82 1.06v3.38H2.18c1.37-1.75 2.16-4.06 2.16-6.61 0-2.55-.79-4.88-2.16-6.61h3.65c.22.65.35 1.36.35 2.09s-.13 1.43-.35 2.09z" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.3 1 3.08 4.08 1.43 7.75l3.57 2.77c.87-2.6 3.3-4.52 6.16-4.52z" />
              <path fill="none" d="M0 0h24v24H0z" />
            </svg>
            Google
          </button>
        </div>

        <p className="text-center mt-6 text-sm">
          {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
          <Link
            href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}
            className="font-semibold text-deep-navy hover:underline"
          >
            {isSignUp ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </div>
    </div>
  );
}
