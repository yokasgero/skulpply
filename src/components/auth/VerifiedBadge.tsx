"use client";

interface VerifiedBadgeProps {
  primaryColor: string;
  onBackToLogin: () => void;
  title?: string;
  subtitle?: string;
  notice?: string | null;
  buttonLabel?: string;
}

export default function VerifiedBadge({
  primaryColor,
  onBackToLogin,
  title = "You're verified",
  subtitle = "Your email is confirmed.",
  notice = null,
  buttonLabel = "Back to log in",
}: VerifiedBadgeProps) {
  return (
    <div className="flex flex-col items-center py-4 text-center">
      {/* Scalloped/blob verified badge with subtle ambient halo */}
      <div
        style={{
          animation: "otp-box-in 520ms cubic-bezier(0.22, 1.28, 0.36, 1) both",
        }}
        className="relative grid h-24 w-24 place-items-center"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full blur-xl"
          style={{ backgroundColor: primaryColor, opacity: 0.25 }}
        />
        <svg viewBox="0 0 100 100" className="relative h-full w-full drop-shadow-lg" aria-hidden="true">
          <path
            d="M50 4 C60 4 66 12 75 15 C84 18 92 25 94 35 C96 45 90 54 92 64 C94 74 86 84 76 88 C66 92 58 96 50 96 C42 96 34 92 24 88 C14 84 6 74 8 64 C10 54 4 45 6 35 C8 25 16 18 25 15 C34 12 40 4 50 4 Z"
            fill={primaryColor}
          />
        </svg>
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="absolute h-10 w-10"
          aria-hidden="true"
        >
          <path
            d="M8 18.5 L15 25.5 L28 11.5"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="48"
            style={{
              animation: "check-draw 480ms cubic-bezier(0.22, 1, 0.36, 1) 140ms both",
            }}
          />
        </svg>
      </div>

      <h3
        style={{
          animation: "status-enter 380ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both",
        }}
        className="mt-5 text-2xl font-bold text-foreground"
      >
        {title}
      </h3>
      <p
        style={{
          animation: "status-enter 380ms cubic-bezier(0.22, 1, 0.36, 1) 130ms both",
        }}
        className="mt-1.5 text-sm text-muted-foreground"
      >
        {subtitle}
      </p>

      {notice && (
        <div
          style={{
            animation: "status-enter 420ms cubic-bezier(0.22, 1.2, 0.36, 1) 180ms both",
          }}
          className="mt-4 rounded-xl border border-emerald/30 bg-emerald/10 px-4 py-3 text-left text-xs leading-5 text-foreground"
        >
          {notice}
        </div>
      )}

      <button
        type="button"
        onClick={onBackToLogin}
        style={{
          backgroundColor: primaryColor,
          animation: "status-enter 420ms cubic-bezier(0.22, 1.28, 0.36, 1) 220ms both",
        }}
        className="interactive-press mt-7 w-full rounded-full py-3 text-sm font-bold text-white shadow-lg hover:opacity-95"
      >
        {buttonLabel}
      </button>
    </div>
  );
}
