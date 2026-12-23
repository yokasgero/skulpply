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
import { useSpringValue } from "@/lib/spring-physics";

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
    (device.deviceMemory !== undefined && device.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2)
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
  const smooth = (t: number) => t * t * (3 - 2 * t);
  if (p <= ENTER_END) {
    // Hero (p=0): prominently positioned on the right inside the orbiting rings;
    // Enter (0->15%): glides smoothly into center foreground (scale 1.25).
    const k = smooth(p / ENTER_END);
    return {
      x: 20 * (1 - k),
      y: 2 * (1 - k),
      scale: 0.98 + (1.25 - 0.98) * k,
    };
  }
  if (p >= EXIT_START) {
    // Exit (85->100%): glides along the aurora ribbon to the upper-right corner.
    const k = smooth((p - EXIT_START) / (1 - EXIT_START));
    return {
      x: 32 * k,
      y: -26 * k,
      scale: 1.25 - (1.25 - 0.42) * k,
    };
  }
  return { x: 0, y: 0, scale: 1.25 };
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
  const [orbitAngle, setOrbitAngle] = useState(0);
  const orbitPausedRef = useRef(false);
  const angularVelocityRef = useRef(0.28);

  // Real damped spring physics for globe scroll-coupled motion (mass + inertia)
  const springProgress = useSpringValue(progress, {
    stiffness: 140,
    damping: 20,
    mass: 1.15,
    precision: 0.0005,
  });

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      // Smooth angular momentum: decelerates with viscous friction when hovered
      const targetVel = orbitPausedRef.current ? 0 : 0.28;
      angularVelocityRef.current += (targetVel - angularVelocityRef.current) * Math.min(1, dt * 6);
      setOrbitAngle((prev) => (prev + dt * angularVelocityRef.current) % (Math.PI * 2));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);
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

    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const lenis = new Lenis({ duration: isMobile ? 0.6 : 1 });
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

  const { x, y, scale } = useMemo(() => positionForProgress(springProgress), [
    springProgress,
  ]);
  const activeStop = useMemo(() => stopIndexForProgress(springProgress), [springProgress]);
  const showExit = springProgress >= EXIT_START;
  const showEnter = springProgress < ENTER_END;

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
              64 NCHE-Accredited Universities
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              STOP GUESSING.{" "}
              <span className="text-accent-gold">GET MATCHED.</span>
            </h1>
            <p className="mx-auto max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
              The university and scholarship matching platform built for students in Uganda and beyond. Compute exact cut-off weights and unlock verified opportunities.
            </p>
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
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-[100svh] bg-transparent text-white">
      <div
        ref={triggerRef}
        className="relative w-full"
        style={{ height: "calc(100svh * 7)" }}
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

        {/* Spinning 3D glass globe — generous unclipped container at z-20 */}
        <div
          ref={globeRef}
          className="fixed left-1/2 top-1/2 z-20 pointer-events-none"
          style={{
            transform: `translate(-50%, -50%) translate(${x}vw, ${y}vh) scale(${scale})`,
            width: "min(95vw, 840px)",
            height: "min(95vw, 840px)",
            transition: "none",
            willChange: "transform",
          }}
        >
          <PrismGlobe spin={springProgress * Math.PI * 2} scale={1} x={0} y={0} fallback={false} />
        </div>

        {/* Orbiting category cards centered on the globe — pass BEHIND globe (z-10) & IN FRONT (z-30) */}
        {showEnter && (
          <div
            className="fixed left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block"
            style={{
              transform: `translate(calc(-50% + ${x}vw), calc(-50% + ${y}vh))`,
              width: "520px",
              height: "520px",
              zIndex: 25,
              pointerEvents: "none",
            }}
          >
            {/* Tilted orbital track matching the cards' exact path */}
            <svg
              aria-hidden="true"
              viewBox="-260 -260 520 520"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            >
              <ellipse
                cx="0"
                cy="0"
                rx="225"
                ry="88"
                transform="rotate(-14)"
                fill="none"
                stroke="rgba(16, 185, 129, 0.22)"
                strokeWidth="1.2"
                strokeDasharray="4 6"
              />
            </svg>
          </div>
        )}

        {showEnter &&
          [
            {
              title: "Explore Universities",
              desc: "Top Degrees & Programmes across Uganda",
              cta: "→ Discover Courses",
              href: "/ug/course-matches",
              accent: "text-emerald-300",
              offset: 0,
            },
            {
              title: "Scholarships & Funding",
              desc: "Full Tuition Awards & Merit Grants",
              cta: "→ Check Opportunities",
              href: "/ug/verified-basket",
              accent: "text-accent-gold",
              offset: (Math.PI * 2) / 3,
            },
            {
              title: "Career & Skill Pathways",
              desc: "Fellowships, IT Boot Camps & Global",
              cta: "→ Find Opportunities",
              href: "/global",
              accent: "text-cyan-300",
              offset: (Math.PI * 4) / 3,
            },
          ].map((card) => {
            const theta = orbitAngle + card.offset;
            const tilt = -0.24; // matches -14deg tilted orbital ring
            const rx = 225;
            const ry = 88;
            const rawX = Math.cos(theta) * rx;
            const rawY = Math.sin(theta) * ry;
            const ox = rawX * Math.cos(tilt) - rawY * Math.sin(tilt);
            const oy = rawX * Math.sin(tilt) + rawY * Math.cos(tilt);
            const depth = Math.sin(theta); // -1 (far behind globe) to +1 (front)
            const inFront = depth > 0;
            const cardScale = inFront ? 0.94 + depth * 0.14 : 0.72 + (depth + 1) * 0.2;
            const cardOpacity = inFront
              ? 0.9 + depth * 0.1
              : Math.max(0.06, 0.48 + depth * 0.42);
            const blurPx = inFront ? 0 : Math.abs(depth) * 3.5;

            return (
              <Link
                key={card.title}
                href={card.href}
                onMouseEnter={() => { orbitPausedRef.current = true; }}
                onMouseLeave={() => { orbitPausedRef.current = false; }}
                style={{
                  left: "50%",
                  top: "50%",
                  transform: `translate(calc(-50% + ${x}vw + ${ox.toFixed(1)}px), calc(-50% + ${y}vh + ${oy.toFixed(1)}px)) scale(${cardScale.toFixed(3)})`,
                  opacity: cardOpacity,
                  filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : "none",
                  zIndex: inFront ? 30 : 10,
                }}
                className="fixed hidden max-w-[220px] rounded-2xl border border-white/15 bg-[#071324]/85 p-3.5 shadow-2xl backdrop-blur-xl transition-colors hover:border-emerald/50 lg:block"
              >
                <p className="text-xs font-bold text-white">{card.title}</p>
                <p className="mt-1 text-[11px] text-slate-300">{card.desc}</p>
                <span className={`mt-1.5 inline-block text-[11px] font-semibold ${card.accent}`}>
                  {card.cta}
                </span>
              </Link>
            );
          })}

        {/* Hero — visible during enter (0–15%) */}
        <div
          className="fixed inset-0 z-30 flex flex-col items-center justify-center px-6 pt-14 pointer-events-none transition-all duration-700"
          style={{ opacity: showEnter ? 1 : 0, transform: showEnter ? "translateY(0)" : "translateY(-12px)" }}
        >
          <div className="relative grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="relative z-30 max-w-xl p-2 sm:p-4">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                64 NCHE-Accredited Universities
              </p>
              <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
                STOP GUESSING.{" "}
                <span className="block text-accent-gold">GET MATCHED.</span>
              </h1>
              <p className="mb-6 text-base leading-7 text-slate-200 sm:text-lg">
                The AI-powered university and scholarship matching platform built for students in Uganda and beyond. Instantly find courses, compute exact cut-off points, and secure funding.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/ug/grade-entry"
                  className={`inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-8 py-3.5 font-bold text-dark-canvas shadow-[0_0_42px_rgba(16,185,129,.35)] transition-colors hover:bg-emerald/90 ${showEnter ? "pointer-events-auto" : "pointer-events-none"}`}
                >
                  Know Your Fate <span aria-hidden="true">→</span>
                </Link>
              </div>
              <p className="mt-5 text-xs font-medium text-slate-300">
                64 NCHE-accredited universities · 10 public PUJAB universities · Verified anti-scam basket
              </p>
            </div>

            {/* Right column spacer for globe & orbiting cards */}
            <div className="relative hidden h-[440px] lg:block" aria-hidden="true" />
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
              className="fixed inset-0 z-20 flex flex-col items-center justify-center pointer-events-none transition-all duration-700 ease-out"
              style={{
                opacity: visible ? 1 : 0,
                pointerEvents: visible ? "auto" : "none",
                transform: visible ? "translateY(0) scale(1)" : "translateY(12px) scale(.98)",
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
          className={`fixed bottom-10 left-1/2 z-20 flex flex-col gap-6 items-center translate-x-[-50%] transition-all duration-700 ${showExit ? "pointer-events-auto" : "pointer-events-none"}`}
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
