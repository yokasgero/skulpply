"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import gsap, { ScrollTrigger, MotionPathPlugin } from "gsap/all";
import Lenis from "lenis";

import PrismGlobe from "./PrismGlobe";
import PricingCard from "./PricingCard";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

/**
 * GlobeMotion — Scroll-scrubbed 3D prism globe following the aurora ribbon.
 *
 * Per Master Spec Section 8 (Landing Page — Concept A):
 *   • Spinning translucent 3D prism globe
 *   • Globe travels along inline SVG aurora spline:
 *       lower-left → center foreground → upper-right, reversing on scroll up
 *   • Enter (0%–15%): scale 0.35 → 1.35, glides into center foreground
 *   • 5 sequential stops, one card visible at a time while globe rotates
 *   • Exit (85%–100%): retraces ribbon to corner, scale 1.35 → 0.35
 *   • Exit pricing cards slide up (UGX 5,000 vs. $5/mo · $50/yr)
 *   • Mobile: 100svh, DPR capped at 1.5, CSS fallback on reduced-motion
 */

const STOPS = [
  {
    num: "01",
    label: "Weight Engine",
    body:
      "Old (D1–F9) & New (A–E) curricula, PUJAB weighting, +1.5 female bonus.",
  },
  {
    num: "02",
    label: "Explore Universities",
    body:
      "10 public universities first (weight vs. cut-off), then private NCHE-accredited.",
  },
  {
    num: "03",
    label: "Qualified Matches",
    body:
      "Degree, Diploma, HEC & Certificate — only programmes you qualify for, with cost/duration.",
  },
  {
    num: "04",
    label: "Scholarships & Funding",
    body: "Region-locked, official-domain-verified awards with anti-scam checks.",
  },
  {
    num: "05",
    label: "Career & Boot Camps",
    body: "Fellowships and IT boot camps — every link manually admin-approved.",
  },
] as const;

const ENTER_END = 0.15;
const EXIT_START = 0.85;
const STOP_SPAN = (EXIT_START - ENTER_END) / STOPS.length;

function positionForProgress(p: number) {
  const start = { x: -45, y: 45, scale: 0.35 }; // lower-left corner
  const center = { x: 0, y: 0, scale: 1.35 }; // center foreground
  const end = { x: 45, y: -45, scale: 0.35 }; // upper-right corner

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  if (p <= ENTER_END) {
    const t = p / ENTER_END;
    return {
      x: lerp(start.x, center.x, t),
      y: lerp(start.y, center.y, t),
      scale: lerp(start.scale, center.scale, t),
    };
  }
  if (p >= EXIT_START) {
    const t = (p - EXIT_START) / (1 - EXIT_START);
    return {
      x: lerp(center.x, end.x, t),
      y: lerp(center.y, end.y, t),
      scale: lerp(center.scale, end.scale, t),
    };
  }
  return center;
}

function stopIndexForProgress(p: number): number | null {
  if (p < ENTER_END || p >= EXIT_START) return null;
  const rel = (p - ENTER_END) / STOP_SPAN;
  const idx = Math.floor(rel);
  return idx >= STOPS.length ? STOPS.length - 1 : idx;
}

export default function GlobeMotion() {
  const pinRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Lenis smooth scroll + GSAP ScrollTrigger pin stage (client only)
  useEffect(() => {
    if (!isMounted || reducedMotion || !pinRef.current) return;

    const lenis = new Lenis({
      duration: 1.2,
    });
    lenis.on("scroll", () => ScrollTrigger.update());
    gsap.ticker.add((time: number) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    ScrollTrigger.getAll().forEach((t) => t.kill());

    const st = ScrollTrigger.create({
      trigger: pinRef.current,
      start: "top top",
      end: () => `+=${window.innerHeight * 7}px`,
      pin: true,
      anticipatePin: 1,
      onUpdate: (self: ScrollTrigger) => {
        setProgress(gsap.utils.clamp(0, 1, self.progress));
      },
    });

    return () => {
      lenis.destroy();
      gsap.ticker.remove((time: number) => {
        lenis.raf(time * 1000);
      });
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, [isMounted, reducedMotion]);

  const { x, y, scale } = useMemo(() => positionForProgress(progress), [
    progress,
  ]);
  const activeStop = useMemo(() => stopIndexForProgress(progress), [progress]);
  const showExit = progress >= EXIT_START;
  const showEnter = progress < ENTER_END;

  if (!isMounted || reducedMotion) {
    return (
      <div className="relative min-h-[100svh] w-full bg-background text-foreground flex flex-col items-center justify-center p-8">
        <div className="flex items-center justify-center w-full h-[60svh]">
          <PrismGlobe spin={0} scale={1.35} x={0} y={0} fallback />
        </div>
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-deep-navy">Skulpply</h1>
          <p className="text-muted-foreground max-w-xl">
            Know Your Fate → Student course matching and verified opportunities
            for Ugandan and international students.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-[100svh] bg-background text-foreground overflow-hidden">
      {/* Pin stage: tall container scrolled through by Lenis */}
      <div
        ref={pinRef}
        className="relative w-full"
        style={{ height: `${window.innerHeight * 7}px` }}
      >
        {/* Inline SVG aurora spline (motion-path guide, emerald→teal→gold) */}
        <svg
          className="fixed inset-0 z-[-1] pointer-events-none"
          width="100%"
          height="100%"
        >
          <defs>
            <linearGradient
              id="aurora-gradient"
              x1="0%"
              y1="100%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="50%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <filter
              id="aurora-glow"
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feGaussianBlur stdDeviation={30} result="colored-blur" />
              <feMerge>
                <feMergeNode in="colored-blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            id="aurora-path"
            d="M 10% 90% Q 50% 50% 90% 10%"
            stroke="url(#aurora-gradient)"
            strokeWidth={16}
            fill="none"
            filter="url(#aurora-glow)"
            opacity={0.5}
          />
        </svg>

        {/* Spinning prism globe — fixed at screen center, driven by scroll */}
        <div
          ref={globeRef}
          className="fixed left-1/2 top-1/2 z-10 pointer-events-none"
          style={{
            transform: `translate(-50%, -50%) translate(${x}vw, ${y}vh) scale(${scale})`,
            width: "64vw",
            height: "64vw",
            maxWidth: "520px",
            maxHeight: "520px",
            transition: "none",
            willChange: "transform",
          }}
        >
          <PrismGlobe spin={0.001} scale={1} x={0} y={0} fallback={false} />
        </div>

        {/* Hero — visible during enter (0–15%) */}
        <div
          className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 pointer-events-none transition-opacity duration-700"
          style={{ opacity: showEnter ? 1 : 0 }}
        >
          <h1 className="text-5xl sm:text-7xl font-bold tracking-tight text-deep-navy mb-4">
            Skulpply
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl text-center mb-10">
            Know Your Fate →
          </p>
          <a
            href="/ug/grade-entry"
            className="flex items-center gap-2 rounded-xl bg-deep-navy px-8 py-4 text-light-canvas font-semibold shadow-xl shadow-deep-navy/30 hover:bg-deep-navy/90 transition-colors pointer-events-auto"
          >
            Start Matching <span aria-hidden="true">→</span>
          </a>
        </div>

        {/* 5 sequential scroll stops — one card visible at a time */}
        {STOPS.map((stop, i) => {
          const visible = activeStop === i;
          return (
            <div
              key={stop.num}
              className="fixed inset-0 z-20 flex flex-col items-center justify-center pointer-events-none transition-opacity duration-700 ease-out"
              style={{
                opacity: visible ? 1 : 0,
                pointerEvents: visible ? "auto" : "none",
              }}
              data-stop={stop.num}
            >
              <div className="text-center px-8 max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald/10 px-4 py-1.5 text-xs font-bold text-emerald border border-emerald/20 mb-6">
                  <span className="w-2 h-2 rounded-full bg-emerald" />
                  {stop.num} / 05
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold text-deep-navy mb-3">
                  {stop.label}
                </h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  {stop.body}
                </p>
              </div>
            </div>
          );
        })}

        {/* Exit pricing cards — visible during exit (85–100%) */}
        <div
          className="fixed bottom-10 left-1/2 z-20 flex flex-col gap-6 items-center pointer-events-none translate-x-[-50%] transition-all duration-700"
          style={{
            opacity: showExit ? 1 : 0,
            transform: showExit
              ? "translate(-50%, 0)"
              : "translate(-50%, 40px)",
          }}
        >
          <div className="flex gap-4 sm:gap-8">
            <PricingCard
              label="Ugandan Course Matching"
              price="UGX 5,000"
              note="One-time · iotec / relworx (MTN & Airtel)"
              color="deep-navy"
              text="light-canvas"
            />
            <PricingCard
              label="Verified Basket"
              price="$5 / mo · $50 / yr"
              note="+ taxes & fees · Stripe card rail"
              color="deep-navy"
              text="light-canvas"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2 px-4">
            Fully bidirectional — scroll back up to retrace the aurora ribbon.
          </p>
        </div>
      </div>
    </div>
  );
}
