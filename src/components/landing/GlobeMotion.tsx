"use client";

import {
  useEffect,
  useRef,
  useState,
  useMemo,
  useSyncExternalStore,
} from "react";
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

const subscribeToMount = () => () => {};
const getMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

const subscribeToReducedMotion = (onChange: () => void) => {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};
const getReducedMotionSnapshot = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotionSnapshot = () => false;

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
  const triggerRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const isMounted = useSyncExternalStore(
    subscribeToMount,
    getMountedSnapshot,
    getServerMountedSnapshot,
  );
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );

  // Lenis smooth scroll + GSAP ScrollTrigger pin stage (client only)
  useEffect(() => {
    if (!isMounted || reducedMotion || !triggerRef.current || !pinRef.current) return;

    const lenis = new Lenis({
      duration: 1.2,
    });
    lenis.on("scroll", () => ScrollTrigger.update());
    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    const scrollTrigger = ScrollTrigger.create({
      trigger: triggerRef.current,
      pin: pinRef.current,
      pinSpacing: false,
      start: "top top",
      end: () => `+=${window.innerHeight * 7}px`,
      anticipatePin: 1,
      onUpdate: (self: ScrollTrigger) => {
        setProgress(gsap.utils.clamp(0, 1, self.progress));
      },
    });

    return () => {
      lenis.destroy();
      gsap.ticker.remove(ticker);
      scrollTrigger.kill();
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
      <div className="relative flex min-h-[100svh] w-full flex-col items-center justify-center bg-deep-navy p-8 text-light-canvas">
        <div className="flex items-center justify-center w-full h-[60svh]">
          <PrismGlobe spin={0} scale={1.35} x={0} y={0} fallback />
        </div>
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-white">Skulpply</h1>
          <p className="max-w-xl text-slate-200">
            Know Your Fate → Student course matching and verified opportunities
            for Ugandan and international students.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-[100svh] bg-background text-foreground">
      <div
        ref={triggerRef}
        className="relative w-full"
        style={{ height: `${window.innerHeight * 7}px` }}
      >
        <div ref={pinRef} className="relative h-[100svh] w-full">
        {/* Inline SVG aurora spline (motion-path guide, emerald→teal→gold) */}
        <svg
          className="fixed inset-0 z-[-1] pointer-events-none"
          width="100%"
          height="100%"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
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
            d="M 100 900 C 250 250 650 650 900 100"
            stroke="url(#aurora-gradient)"
            strokeWidth={16}
            fill="none"
            filter="url(#aurora-glow)"
            opacity={0.22}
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
          <h1 className="mb-4 text-5xl font-bold tracking-tight text-white sm:text-7xl">
            Skulpply
          </h1>
          <p className="mb-10 max-w-2xl text-center text-lg text-slate-200 sm:text-xl">
            Know Your Fate →
          </p>
          <a
            href="/ug/grade-entry"
            className="pointer-events-auto flex items-center gap-2 rounded-xl bg-emerald px-8 py-4 font-semibold text-dark-canvas shadow-xl shadow-emerald/20 transition-colors hover:bg-emerald/90"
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
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-slate-900/70 px-4 py-1.5 text-xs font-bold text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  {stop.num} / 05
                </div>
                <h2 className="mb-3 text-3xl font-bold text-white sm:text-4xl">
                  {stop.label}
                </h2>
                <p className="text-lg leading-relaxed text-slate-200">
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
          <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
            <PricingCard
              label="Ugandan Course Matching"
              price="UGX 5,000"
              note="One-time · iotec / relworx (MTN & Airtel)"
              href="/ug/grade-entry"
              color="deep-navy"
              text="light-canvas"
            />
            <PricingCard
              label="Verified Basket"
              price="$5 / mo · $50 / yr"
              note="+ taxes & fees · Stripe card rail"
              href="/global/subscription"
              color="deep-navy"
              text="light-canvas"
            />
          </div>
          <p className="mt-2 px-4 text-xs text-slate-300">
            Fully bidirectional — scroll back up to retrace the aurora ribbon.
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
