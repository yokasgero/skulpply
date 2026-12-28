"use client";

import type { ReactNode } from "react";
import CustomLogo from "./CustomLogo";

interface MorphingPinwheelLoaderProps {
  codeLength?: number;
  primaryColor: string;
  collapsing?: boolean;
  logo?: ReactNode;
}

export default function MorphingPinwheelLoader({
  primaryColor,
  collapsing = false,
  logo,
}: MorphingPinwheelLoaderProps) {
  return (
    <div
      className="relative mx-auto my-6 flex h-36 w-36 items-center justify-center"
      role="status"
      aria-label="Verifying your account"
      style={{
        animation: "otp-box-in 420ms cubic-bezier(0.22, 1.2, 0.36, 1) both",
      }}
    >
      {/* Soft ambient emerald glow */}
      <span
        aria-hidden="true"
        className="absolute inset-3 rounded-full blur-xl transition-opacity duration-300"
        style={{
          backgroundColor: primaryColor,
          opacity: collapsing ? 0 : 0.22,
        }}
      />

      {/* Outer rotating gradient arc */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="absolute inset-0 h-full w-full"
        style={{
          animation: "pinwheel-spin 1.8s cubic-bezier(0.45, 0.15, 0.55, 0.85) infinite",
          transform: collapsing ? "scale(0.5)" : "scale(1)",
          opacity: collapsing ? 0 : 1,
          transition: "transform 380ms ease, opacity 300ms ease",
        }}
      >
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke={primaryColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="110 220"
          strokeOpacity="0.95"
        />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="24 306"
          strokeDashoffset="-140"
        />
      </svg>

      {/* Counter-rotating inner orbital ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="absolute inset-2.5 h-[calc(100%-1.25rem)] w-[calc(100%-1.25rem)]"
        style={{
          animation: "pinwheel-spin 2.6s linear infinite reverse",
          opacity: collapsing ? 0 : 0.55,
          transition: "opacity 300ms ease",
        }}
      >
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke={primaryColor}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeDasharray="16 20"
        />
      </svg>

      {/* Rotating Skulpply logo medallion */}
      <div
        className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-border/70 bg-white shadow-lg"
        style={{
          boxShadow: `0 10px 28px ${primaryColor}33`,
          animation: "pinwheel-spin 3.2s cubic-bezier(0.37, 0, 0.63, 1) infinite",
          transform: collapsing ? "scale(0.4)" : "scale(1)",
          opacity: collapsing ? 0 : 1,
          transition: "transform 360ms ease, opacity 280ms ease",
        }}
      >
        <CustomLogo logo={logo} size={36} />
      </div>
    </div>
  );
}
