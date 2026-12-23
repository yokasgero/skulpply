"use client";

import type { ReactNode } from "react";

interface CustomLogoProps {
  /** Any custom ReactNode (SVG, <img>, or Icon) — maintains aspect ratio cleanly. */
  logo?: ReactNode;
  size?: number;
  className?: string;
}

export function DefaultSkulpplyLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-full w-full">
      <path d="M7 4h10l4 4v8l-4 4H7l-4-4V8l4-4Z" fill="#10B981" />
      <path
        d="m8 8 4-2.2L16 8v2l-4 2.2L8 10V8Zm0 6 4 2.2 4-2.2v2l-4 2.2L8 16v-2Z"
        fill="#0F2A4A"
      />
    </svg>
  );
}

export default function CustomLogo({
  logo,
  size = 40,
  className = "",
}: CustomLogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        aspectRatio: "1 / 1",
      }}
    >
      <span className="flex h-full w-full items-center justify-center object-contain">
        {logo ?? <DefaultSkulpplyLogo />}
      </span>
    </span>
  );
}
