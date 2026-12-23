"use client";

import {
  useEffect,
  useRef,
  useState,
  useMemo,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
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
const getServerLowPowerSnapshot = () => false;

const getLowPowerSnapshot = () => {
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return (
    device.connection?.saveData === true ||
    (device.deviceMemory !== undefined && device.deviceMemory <= 4) ||
    navigator.hardwareConcurrency <= 4
  );
};

const subscribeToReducedMotion = (onChange: () => void) => {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};
const getReducedMotionSnapshot = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotionSnapshot = () => false;

function positionForProgress(p: number) {
  // Cubic Bezier mirrors the inline aurora SVG: M100 900 C250 250 650 650 900 100.
  const pointOnRibbon = (t: number) => {
    const u = 1 - t;
    const x = u ** 3 * 100 + 3 * u ** 2 * t * 250 + 3 * u * t ** 2 * 650 + t ** 3 * 900;
    const y = u ** 3 * 900 + 3 * u ** 2 * t * 250 + 3 * u * t ** 2 * 650 + t ** 3 * 100;
    return { x: (x - 500) / 10, y: (y - 500) / 10 };
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  if (p <= ENTER_END) {
    const t = smooth(p / ENTER_END) * 0.5;
    const point = pointOnRibbon(t);
    return { ...point, scale: 0.35 + (1.35 - 0.35) * smooth(p / ENTER_END) };
  }
  if (p >= EXIT_START) {
    const t = 0.5 + smooth((p - EXIT_START) / (1 - EXIT_START)) * 0.5;
    const point = pointOnRibbon(t);
    return { ...point, scale: 1.35 - (1.35 - 0.35) * smooth((p - EXIT_START) / (1 - EXIT_START)) };
  }
  return { ...pointOnRibbon(0.5), scale: 1.35 };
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
  const lowPowerDevice = useSyncExternalStore(
    subscribeToMount,
    getLowPowerSnapshot,
    getServerLowPowerSnapshot,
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

  if (!isMounted || reducedMotion || lowPowerDevice) {
    return (
      <div className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-deep-navy px-5 pb-12 pt-16 text-light-canvas sm:px-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(16,185,129,0.2),transparent_48%),radial-gradient(ellipse_at_90%_10%,rgba(245,158,11,0.12),transparent_34%),linear-gradient(145deg,#0f2a4a,#0b1220)]" />
        <div className="relative z-10 flex w-full max-w-6xl flex-col items-center">
          <div className="relative flex h-[42svh] min-h-72 w-full items-center justify-center sm:h-[54svh]">
            <PrismGlobe spin={0} scale={1.15} x={0} y={0} fallback />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[min(72vw,28rem)] w-[min(72vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-200/20" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[min(86vw,34rem)] w-[min(86vw,34rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-200/10" />
          </div>
          <div className="status-enter -mt-4 max-w-2xl space-y-4 text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
              Built for your next step
            </p>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-200">Student pathways, made clear</p>
            <h1 className="text-5xl font-bold tracking-tight text-white sm:text-7xl">Know your <span className="text-emerald-300">fate.</span></h1>
            <p className="mx-auto max-w-xl text-base leading-7 text-slate-200 sm:text-lg">Find the university courses you qualify for and discover verified opportunities built for your next step.</p>
            <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
              <Link href="/ug/grade-entry" className="interactive-press rounded-full bg-emerald px-7 py-3.5 font-bold text-deep-navy shadow-[0_0_42px_rgba(16,185,129,.35)] hover:bg-emerald/90">
                Know Your Fate <span aria-hidden="true">→</span>
              </Link>
              <Link href="/global" className="interactive-press rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 font-semibold text-white backdrop-blur transition-colors hover:bg-white/10">
                Explore international
              </Link>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3 text-xs text-slate-100/90">
            {["Course matching", "Verified scholarships", "Fellowships & boot camps"].map((item, index) => (
              <span key={item} className="flex items-center gap-2 rounded-full border border-white/15 bg-[#0b1220]/65 px-4 py-2 backdrop-blur-xl shadow-lg">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_#10b981]" />
                {item}
              </span>
            ))}
          </div>
        </div>
        <section className="relative z-10 mx-auto mt-8 w-full max-w-6xl rounded-3xl border border-white/10 bg-[#071324]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200">Choose your pathway</p>
              <h2 className="mt-1 text-xl font-bold sm:text-2xl">A clear next step, at your pace</h2>
            </div>
            <p className="max-w-md text-xs leading-5 text-slate-300">Prefer to skip the scroll tour? Jump straight into a student workspace or compare plans here.</p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {STOPS.map((stop, index) => (
              <article key={stop.num} className="fallback-feature rounded-2xl border border-white/10 bg-white/[0.045] p-4" style={{ animationDelay: `${index * 70}ms` }}>
                <span className="text-[10px] font-bold tracking-[0.14em] text-emerald-200">{stop.num} / 05</span>
                <h3 className="mt-2 text-sm font-bold">{stop.label}</h3>
                <p className="mt-1.5 text-xs leading-5 text-slate-300">{stop.body}</p>
              </article>
            ))}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <PricingCard label="Ugandan Course Matching" price="UGX 5,000" note="One-time · mobile money" href="/ug/grade-entry" color="deep-navy" text="light-canvas" />
            <PricingCard label="Verified Basket" price="$5 / mo · $50 / yr" note="Plus taxes & fees · card payment" href="/global/subscription" color="deep-navy" text="light-canvas" />
          </div>
        </section>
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
          <PrismGlobe spin={0.001 + progress * 0.008} scale={1} x={0} y={0} fallback={false} />
        </div>

        {/* Hero — visible during enter (0–15%) */}
        <div
          className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 pointer-events-none transition-opacity duration-700"
          style={{ opacity: showEnter ? 1 : 0 }}
        >
          <div className="relative flex h-[min(68vh,620px)] w-full max-w-6xl flex-col items-center justify-center text-center">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[min(74vw,38rem)] w-[min(74vw,38rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[min(96vw,49rem)] w-[min(96vw,49rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-300/10" />
          <div className="relative z-20 mt-[26vh] max-w-2xl rounded-3xl border border-white/10 bg-[#071324]/55 px-7 py-6 shadow-2xl backdrop-blur-md sm:mt-[31vh]">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.26em] text-emerald-200">Your next chapter starts here</p>
          <h1 className="mb-3 text-5xl font-bold tracking-tight text-white sm:text-7xl">
            Know your <span className="text-emerald-300">fate.</span>
          </h1>
          <p className="mx-auto mb-6 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
            Course matches and verified opportunities for Ugandan and international students.
          </p>
          <Link
            href="/ug/grade-entry"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-emerald px-8 py-3.5 font-bold text-dark-canvas shadow-[0_0_42px_rgba(16,185,129,.35)] transition-colors hover:bg-emerald/90"
          >
            Know Your Fate <span aria-hidden="true">→</span>
          </Link>
          </div>
          <div className="pointer-events-none absolute left-[8%] top-[34%] hidden rounded-full border border-white/15 bg-[#071324]/75 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur md:block">Course matches</div>
          <div className="pointer-events-none absolute right-[5%] top-[42%] hidden rounded-full border border-white/15 bg-[#071324]/75 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur md:block">Verified scholarships</div>
          <div className="pointer-events-none absolute bottom-[13%] left-1/2 hidden -translate-x-1/2 rounded-full border border-white/15 bg-[#071324]/75 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur md:block">Fellowships &amp; boot camps</div>
          </div>
          <div aria-hidden="true" className="scroll-cue fixed bottom-7 left-1/2 z-30 -translate-x-1/2 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70" style={{ opacity: showEnter ? 1 : 0 }}>
            <span className="mx-auto mb-1 block h-5 w-px bg-gradient-to-b from-emerald-300 to-transparent" />
            Scroll to explore
          </div>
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
              aria-hidden={!visible}
            >
              <div className="max-w-xl rounded-3xl border border-white/10 bg-[#071324]/65 px-8 py-7 text-center shadow-2xl backdrop-blur-xl">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-slate-900/70 px-4 py-1.5 text-xs font-bold text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  {stop.num} / 05
                </div>
                <div className="mb-5 flex gap-1.5" aria-hidden="true">
                  {STOPS.map((item, index) => <span key={item.num} className={`h-1 flex-1 rounded-full ${index <= i ? "bg-emerald-300" : "bg-white/15"}`} />)}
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
