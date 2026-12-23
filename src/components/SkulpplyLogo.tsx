import React from "react";

interface SkulpplyLogoProps {
  variant?: "light" | "dark" | "auto";
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

/**
 * Skulpply Brand Mark — Geometric ribbon-"S" hexagon combining Deep Navy (#0F2A4A)
 * and Verified Emerald (#10B981) with an Accent Gold (#F59E0B) four-point sparkle
 * star on the top-right.
 */
export function SkulpplyMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className="shrink-0"
    >
      {/* Hexagon base */}
      <path
        d="M16 3.5 27.5 10.1v13.2L16 30 4.5 23.3V10.1L16 3.5Z"
        fill="#0F2A4A"
        stroke="#10B981"
        strokeWidth="1.4"
      />
      {/* Upper emerald ribbon-S */}
      <path
        d="M10.5 12.2 16 9l5.5 3.2v3.3L16 18.6l-5.5-3.1v-3.3Z"
        fill="#10B981"
      />
      {/* Lower emerald/teal ribbon-S */}
      <path
        d="M10.5 20.5 16 23.7l5.5-3.2v-3.2L16 20.4l-5.5-3.1v3.2Z"
        fill="#34D399"
      />
      {/* Accent Gold (#F59E0B) 4-point sparkle star on top-right */}
      <path
        d="M29.5 2.5 30.6 5.4 33.5 6.5 30.6 7.6 29.5 10.5 28.4 7.6 25.5 6.5 28.4 5.4 29.5 2.5Z"
        fill="#F59E0B"
      />
    </svg>
  );
}

export default function SkulpplyLogo({
  variant = "auto",
  size = 32,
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
      <SkulpplyMark size={size} />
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
