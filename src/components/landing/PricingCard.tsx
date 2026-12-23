"use client";

import Link from "next/link";

/**
 * PricingCard — Dual entry/pricing card shown at the landing-page exit.
 * Per Master Spec Section 8: UGX 5,000 vs. $5/mo · $50/yr, fully bidirectional.
 */

interface PricingCardProps {
  label: string;
  price: string;
  note: string;
  href: string;
  color: "deep-navy" | "emerald";
  text: "light-canvas" | "deep-navy";
}

export default function PricingCard({
  label,
  price,
  note,
  href,
  color,
  text,
}: PricingCardProps) {
  const isDark = color === "deep-navy";
  const textClass =
    text === "light-canvas" ? "text-light-canvas" : "text-deep-navy";
  const bgClass = isDark ? "bg-deep-navy" : "bg-emerald/10";
  const borderClass = isDark ? "border-deep-navy/30" : "border-emerald/20";

  return (
    <div
      className={`w-full rounded-2xl border p-6 text-center shadow-lg sm:w-72 ${borderClass} ${bgClass}`}
    >
      <span className={`text-xs font-bold tracking-wider uppercase mb-2 block ${textClass} opacity-70`}>
        {label}
      </span>
      <div className={`text-3xl font-bold tabular-nums mb-1 ${textClass}`}>
        {price}
      </div>
      <p className={`text-sm ${textClass} opacity-60 leading-relaxed`}>
        {note}
      </p>
      <div className="mt-4">
        <Link
          href={href}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            isDark
              ? "bg-emerald text-dark-canvas hover:bg-emerald/90"
              : "bg-background border border-border hover:bg-muted/50"
          }`}
        >
          Get Started <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
