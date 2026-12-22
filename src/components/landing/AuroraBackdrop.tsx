"use client";

import { useEffect, useState } from "react";

/**
 * AuroraBackdrop — Volumetric emerald/teal/gold aurora backdrop.
 * Per Master Spec Section 8: emerald/teal/gold aurora ribbon behind the
 * spinning 3D prism globe. Animated blurred blobs that shift slowly.
 *
 * Falls back gracefully: reduced motion disables the drift animation.
 */

export default function AuroraBackdrop() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Base canvas: dark navy deep space */}
      <div className="absolute inset-0 bg-deep-navy" />

      {/* Gradient mesh — emergent aurora ribbon */}
      <div
        className="absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(600px 800px at 20% -10%, rgba(16, 185, 129, 0.25), transparent 40%)," +
            "radial-gradient(500px 600px at 80% 0%, rgba(245, 158, 11, 0.18), transparent 40%)," +
            "radial-gradient(700px 900px at 40% 100%, rgba(6, 182, 212, 0.2), transparent 40%)," +
            "linear-gradient(135deg, #0F2A4A 0%, #0B1220 100%)",
        }}
      />

      {/* Drifting aurora blobs */}
      <div className="absolute inset-0 pointer-events-none">
        {[
          {
            id: "a1",
            color: "rgba(16, 185, 129, 0.35)", // emerald
            left: "-10%", top: "20%",
            size: "700px",
            blur: "120px",
            delay: "0s",
            duration: "14s",
          },
          {
            id: "a2",
            color: "rgba(245, 158, 11, 0.25)", // gold
            left: "70%", top: "-10%",
            size: "600px",
            blur: "140px",
            delay: "2s",
            duration: "16s",
          },
          {
            id: "a3",
            color: "rgba(6, 182, 212, 0.3)", // teal
            left: "30%", top: "60%",
            size: "800px",
            blur: "160px",
            delay: "4s",
            duration: "18s",
          },
          {
            id: "a4",
            color: "rgba(16, 185, 129, 0.2)", // emerald soft
            left: "85%", top: "50%",
            size: "500px",
            blur: "110px",
            delay: "1s",
            duration: "13s",
          },
          {
            id: "a5",
            color: "rgba(245, 158, 11, 0.15)", // gold soft
            left: "-5%", top: "75%",
            size: "550px",
            blur: "130px",
            delay: "3s",
            duration: "17s",
          },
        ].map((blob) => (
          <div
            key={blob.id}
            className="absolute rounded-full blur-[120px] mix-blend-screen"
            style={{
              left: blob.left,
              top: blob.top,
              width: blob.size,
              height: blob.size,
              backgroundColor: blob.color,
              filter: `blur(${blob.blur})`,
              animation: reducedMotion
                ? "none"
                : `drift-${blob.id} ${blob.duration} ${blob.delay} ease-in-out infinite alternate`,
            }}
          />
        ))}
      </div>

      {/* Subtle grain texture for depth */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage:
            "url(data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E)",
        }}
      />
    </div>
  );
}
