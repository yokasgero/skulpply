"use client";

/**
 * AuroraBackdrop — GPU-friendly volumetric aurora matching PDF Page 11.
 *
 * Uses pre-softened layered radial gradients (zero runtime CSS `filter: blur(160px)`
 * or `mix-blend-screen` thrashing) so scrolling stays locked at 60–120fps on
 * laptops and phones with zero visual tearing or flickering.
 */
export default function AuroraBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070D19]"
      aria-hidden="true"
    >
      {/* Deep midnight base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 55% at 72% 48%, rgba(16, 185, 129, 0.24) 0%, rgba(6, 182, 212, 0.12) 42%, rgba(7, 13, 25, 0) 74%)," +
            "radial-gradient(48% 44% at 88% 18%, rgba(245, 158, 11, 0.16) 0%, rgba(245, 158, 11, 0) 68%)," +
            "radial-gradient(52% 48% at 14% 86%, rgba(16, 185, 129, 0.18) 0%, rgba(6, 78, 92, 0.08) 45%, rgba(7, 13, 25, 0) 72%)," +
            "linear-gradient(135deg, #070D19 0%, #0A192F 50%, #071A1E 100%)",
        }}
      />

      {/* Soft sweeping volumetric ribbon curtain (transform-only subtle drift) */}
      <div
        className="absolute -inset-[8%] opacity-80"
        style={{
          background:
            "radial-gradient(45% 22% at 64% 40%, rgba(52, 211, 153, 0.2) 0%, rgba(16, 185, 129, 0) 75%)," +
            "radial-gradient(38% 18% at 32% 68%, rgba(6, 182, 212, 0.16) 0%, rgba(6, 182, 212, 0) 75%)," +
            "radial-gradient(30% 16% at 82% 24%, rgba(251, 191, 36, 0.12) 0%, rgba(245, 158, 11, 0) 72%)",
          animation: "aurora-float 18s ease-in-out infinite",
          willChange: "transform",
        }}
      />

      {/* Subtle starfield vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 45%, rgba(5, 9, 18, 0.55) 100%)",
        }}
      />
    </div>
  );
}
