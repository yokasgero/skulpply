"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { useSpringValue } from "@/lib/spring-physics";

interface OtpReelBoxProps {
  index: number;
  value: string;
  focused: boolean;
  primaryColor: string;
  hasError: boolean;
  onFocus: () => void;
  onChangeDigit: (digit: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  inputRef: (el: HTMLInputElement | null) => void;
}

export default function OtpReelBox({
  index,
  value,
  focused,
  primaryColor,
  hasError,
  onFocus,
  onChangeDigit,
  onKeyDown,
  inputRef,
}: OtpReelBoxProps) {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setEntered(true), index * 48);
    return () => clearTimeout(t);
  }, [index]);

  const springScale = useSpringValue(entered ? (focused ? 1.05 : 1) : 0.72, {
    stiffness: 340,
    damping: 20,
    mass: 0.85,
  });
  const springY = useSpringValue(entered ? 0 : 18, {
    stiffness: 300,
    damping: 22,
    mass: 0.9,
  });
  const springRot = useSpringValue(entered ? 0 : -8, {
    stiffness: 280,
    damping: 20,
    mass: 0.9,
  });

  return (
    <div
      style={{
        opacity: entered ? 1 : 0,
        transform: `translateY(${springY.toFixed(2)}px) rotate(${springRot.toFixed(2)}deg) scale(${springScale.toFixed(3)})`,
        borderColor: hasError
          ? "#EF4444"
          : focused
            ? primaryColor
            : "rgba(148, 163, 184, 0.35)",
        boxShadow: focused
          ? `0 0 0 3px ${primaryColor}33, 0 10px 24px rgba(15, 42, 74, 0.14)`
          : "0 4px 12px rgba(15, 42, 74, 0.08)",
      }}
      className="relative flex h-14 w-11 items-center justify-center overflow-hidden rounded-xl border-2 bg-white text-deep-navy transition-[border-color,box-shadow,opacity] duration-200 sm:h-16 sm:w-12"
    >
      {/* Animated odometer/reel digit display */}
      <span
        key={`${index}-${value || "empty"}`}
        style={{
          animation: value
            ? "reel-digit-in 240ms cubic-bezier(0.22, 1.28, 0.36, 1) both"
            : undefined,
        }}
        className="pointer-events-none select-none text-2xl font-extrabold tabular-nums text-[#0F2A4A]"
      >
        {value || ""}
      </span>

      {/* Accessible transparent input overlay */}
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={1}
        aria-label={`Verification digit ${index + 1}`}
        value={value}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(-1);
          onChangeDigit(clean);
        }}
        className="absolute inset-0 h-full w-full cursor-pointer bg-transparent text-center text-transparent caret-transparent outline-none focus:ring-0"
      />
    </div>
  );
}
