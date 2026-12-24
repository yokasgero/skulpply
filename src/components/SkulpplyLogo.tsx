import React from "react";

interface SkulpplyLogoProps {
  variant?: "light" | "dark" | "auto";
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

/**
 * Skulpply Brand Mark — Exact geometric ribbon-"S" hexagon from
 * Skulpply_Master_Specification.pdf (Page 1 Brand Identity Sheet):
 *   • Upper interlocking S-ribbon in Verified Emerald (#10B981)
 *   • Lower interlocking S-ribbon in Deep Navy (#0F2A4A) / Crisp White-Slate edge in dark mode
 *   • Accent Gold (#F59E0B) 4-point sparkle star on top-right
 */
export function SkulpplyMark({
  size = 34,
  variant = "auto",
}: {
  size?: number;
  variant?: "light" | "dark" | "auto";
}) {
  const lowerRibbonFill = variant === "dark" ? "#E2E8F0" : "#0F2A4A";

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className="shrink-0"
    >
      {/* Upper Emerald (#10B981) S-ribbon */}
      <path
        d="M7 13.8 L19 6.5 L31 13.8 L31 18.4 L26 15.4 L19 11.2 L12.2 15.3 L26.5 23.8 L26.5 28.4 L7 16.8 Z"
        fill="#10B981"
      />
      {/* Lower Deep Navy (#0F2A4A / light slate in dark lockup) S-ribbon */}
      <path
        d="M31 26.2 L19 33.5 L7 26.2 L7 21.6 L12 24.6 L19 28.8 L25.8 24.7 L11.5 16.2 L11.5 11.6 L31 23.2 Z"
        fill={lowerRibbonFill}
      />
      {/* Accent Gold (#F59E0B) 4-point sparkle star at top-right */}
      <path
        d="M33.5 3 L34.6 6.2 L37.8 7.3 L34.6 8.4 L33.5 11.6 L32.4 8.4 L29.2 7.3 L32.4 6.2 Z"
        fill="#F59E0B"
      />
    </svg>
  );
}

export default function SkulpplyLogo({
  variant = "auto",
  size = 34,
  showWordmark = true,
  subtitle,
}: SkulpplyLogoProps) {
  const titleColor =
    variant === "dark"
      ? "text-white"
      : variant === "light"
        ? "text-[#0F2A4A]"
        : "text-foreground";
  const subColor =
    variant === "dark"
      ? "text-slate-300"
      : variant === "light"
        ? "text-slate-500"
        : "text-muted-foreground";

  return (
    <span className="inline-flex items-center gap-2.5">
      <SkulpplyMark size={size} variant={variant} />
      {showWordmark && (
        <span className="text-left leading-tight">
          <span className={`block text-sm font-extrabold tracking-tight ${titleColor}`}>
            Skulpply
          </span>
          {subtitle && (
            <span className={`block text-[10px] font-medium ${subColor}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
