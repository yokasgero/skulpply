"use client";

import type { ReactNode } from "react";
import { SkulpplyMark } from "@/components/SkulpplyLogo";

interface CustomLogoProps {
  /** Any custom ReactNode (SVG, <img>, or Icon) — maintains aspect ratio cleanly. */
  logo?: ReactNode;
  size?: number;
  className?: string;
}

export function DefaultSkulpplyLogo() {
  return <SkulpplyMark size={28} />;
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
