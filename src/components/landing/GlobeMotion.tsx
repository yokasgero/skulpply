"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import gsap, { ScrollTrigger } from "gsap/all";
import Lenis from "lenis";

import PrismGlobe from "./PrismGlobe";

gsap.registerPlugin(ScrollTrigger);

/**
 * GlobeMotion — Silky 60fps scroll-scrubbed 3D Earth prism globe.
 *
 * Zero React `setState` calls during scroll:
 *   • Lenis smooth scroll + GSAP ScrollTrigger update `targetProgressRef`
 *   • Single `requestAnimationFrame` loop integrates damped spring physics
 *     (Hooke's Law + viscous damping) and mutates DOM transforms directly
 *   • Passes `spinRef` to Three.js `PrismGlobe` so `useFrame` reads it natively
 */

const STOPS = [
  {
    num: "01",
    label: "Weight Engine",
    body: "Old (D1–F9) & New (A–E) curricula, PUJAB weighting, +1.5 female bonus.",
  },
  {
    num: "02",
    label: "Explore Universities",
    body: "10 public universities first (weight vs. cut-off), then private NCHE-accredited.",
  },
  {
    num: "03",
    label: "Qualified Matches",
    body: "Degree, Diploma, HEC & Certificate — only programmes you qualify for, with cost/duration.",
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

const ORBIT_CARDS = [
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

function positionForProgress(p: number, isMobile: boolean) {
  const smooth = (t: number) => t * t * (3 - 2 * t);
  if (isMobile) {
    // Portrait S-curve (PDF Page 13): bottom-center -> center foreground -> upper-center
    if (p <= ENTER_END) {
      const k = smooth(p / ENTER_END);
      return {
        x: 0,
        y: 25 * (1 - k) + -6 * k,
        scale: 0.62 + (1.02 - 0.62) * k,
      };
    }
    if (p >= EXIT_START) {
      const k = smooth((p - EXIT_START) / (1 - EXIT_START));
      return {
        x: 0,
        y: -6 + -25 * k,
        scale: 1.02 - (1.02 - 0.45) * k,
      };
    }
    return { x: 0, y: -6, scale: 1.02 };
  }

  // Desktop: diagonal aurora path (lower-left/right-hero -> center foreground -> upper-right)
  if (p <= ENTER_END) {
    const k = smooth(p / ENTER_END);
    return {
      x: 20 * (1 - k),
      y: 2 * (1 - k),
      scale: 0.96 + (1.22 - 0.96) * k,
    };
  }
  if (p >= EXIT_START) {
    const k = smooth((p - EXIT_START) / (1 - EXIT_START));
    return {
      x: 30 * k,
      y: -25 * k,
      scale: 1.22 - (1.22 - 0.42) * k,
    };
  }
  return { x: 0, y: -4, scale: 1.22 };
}

export default function GlobeMotion() {
  const trackRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const orbitRingRef = useRef<HTMLDivElement>(null);
  const orbitCardRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const stopRefs = useRef<Array<HTMLDivElement | null>>([]);
  const exitRef = useRef<HTMLDivElement>(null);

  const targetProgressRef = useRef(0);
  const springRef = useRef({ x: 0, v: 0 });
  const spinRef = useRef(0);
  const orbitAngleRef = useRef(0);
  const orbitPausedRef = useRef(false);
  const angularVelRef = useRef(0.28);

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

  // Lenis + GSAP ScrollTrigger + single 60/120fps rAF loop (zero React re-renders)
  useEffect(() => {
    if (!isMounted || reducedMotion || lowPowerDevice || !trackRef.current) return;

    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const lenis = new Lenis({
      duration: isMobile ? 0.7 : 1.05,
      smoothWheel: true,
    });
    lenis.on("scroll", () => ScrollTrigger.update());

    const lenisTicker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(lenisTicker);
    gsap.ticker.lagSmoothing(0);

    const scrollTrigger = ScrollTrigger.create({
      trigger: trackRef.current,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self: ScrollTrigger) => {
        targetProgressRef.current = gsap.utils.clamp(0, 1, self.progress);
      },
    });

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      // 1. Damped spring physics on scroll progress
      const target = targetProgressRef.current;
      const s = springRef.current;
      const stiffness = 135;
      const damping = 21;
      const accel = -stiffness * (s.x - target) - damping * s.v;
      s.v += accel * dt;
      s.x += s.v * dt;
      const p = Math.max(0, Math.min(1, s.x));

      // Update Three.js spin ref directly
      spinRef.current = p * Math.PI * 2.5;

      // 2. Position & scale 3D globe along aurora ribbon (desktop diagonal vs mobile S-curve)
      const isViewportMobile = window.innerWidth < 1024;
      const { x, y, scale } = positionForProgress(p, isViewportMobile);
      if (globeRef.current) {
        globeRef.current.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(2)}vw, ${y.toFixed(2)}vh, 0) scale(${scale.toFixed(4)})`;
      }

      // 3. Hero cross-fade (0% -> 14%)
      const heroOpacity = p < ENTER_END ? Math.max(0, 1 - p / (ENTER_END * 0.85)) : 0;
      if (heroRef.current) {
        heroRef.current.style.opacity = heroOpacity.toFixed(3);
        heroRef.current.style.transform = `translate3d(0, ${(p * -45).toFixed(1)}px, 0)`;
        heroRef.current.style.pointerEvents = heroOpacity > 0.15 ? "auto" : "none";
      }
      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = Math.max(0, 1 - p * 12).toFixed(3);
      }

      // 4. Orbiting ring & 3 category cards (visibly pass behind & in front of globe)
      const targetVel = orbitPausedRef.current ? 0 : 0.28;
      angularVelRef.current += (targetVel - angularVelRef.current) * Math.min(1, dt * 6);
      orbitAngleRef.current = (orbitAngleRef.current + dt * angularVelRef.current) % (Math.PI * 2);

      if (orbitRingRef.current) {
        orbitRingRef.current.style.opacity = heroOpacity.toFixed(3);
        orbitRingRef.current.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}vw), calc(-50% + ${y.toFixed(2)}vh), 0)`;
      }

      ORBIT_CARDS.forEach((card, i) => {
        const el = orbitCardRefs.current[i];
        if (!el) return;
        const theta = orbitAngleRef.current + card.offset;
        const tilt = -0.22;
        const rx = 215;
        const ry = 82;
        const rawX = Math.cos(theta) * rx;
        const rawY = Math.sin(theta) * ry;
        const ox = rawX * Math.cos(tilt) - rawY * Math.sin(tilt);
        const oy = rawX * Math.sin(tilt) + rawY * Math.cos(tilt);
        const depth = Math.sin(theta);
        const inFront = depth > 0;
        const cardScale = inFront ? 0.96 + depth * 0.08 : 0.78 + (depth + 1) * 0.16;
        const cardOpacity =
          (inFront ? 0.94 + depth * 0.06 : 0.2 + (depth + 1) * 0.34) * heroOpacity;

        // Only mutate GPU-composited transform & opacity (never filter: blur on backdrop-blur cards)
        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}vw + ${ox.toFixed(1)}px), calc(-50% + ${y.toFixed(2)}vh + ${oy.toFixed(1)}px), 0) scale(${cardScale.toFixed(3)})`;
        el.style.opacity = cardOpacity.toFixed(3);
        el.style.zIndex = inFront ? "30" : "10";
        el.style.pointerEvents = heroOpacity > 0.15 && inFront ? "auto" : "none";
      });

      // 5. 5 Sequential Stops (strictly 1 card visible at a time, smooth cross-fade)
      STOPS.forEach((_, i) => {
        const el = stopRefs.current[i];
        if (!el) return;
        const start = ENTER_END + i * STOP_SPAN;
        const end = start + STOP_SPAN;
        const fade = STOP_SPAN * 0.22;
        let vis = 0;
        if (p >= start && p <= end) {
          if (p < start + fade) vis = (p - start) / fade;
          else if (p > end - fade) vis = (end - p) / fade;
          else vis = 1;
        }
        el.style.opacity = vis.toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - vis) * 18).toFixed(1)}px, 0) scale(${(0.96 + vis * 0.04).toFixed(3)})`;
        el.style.pointerEvents = vis > 0.35 ? "auto" : "none";
      });

      // 6. Exit Pricing Cards (85% -> 100%)
      const exitVis = p >= EXIT_START ? Math.min(1, (p - EXIT_START) / 0.1) : 0;
      if (exitRef.current) {
        exitRef.current.style.opacity = exitVis.toFixed(3);
        exitRef.current.style.transform = `translate3d(-50%, ${((1 - exitVis) * 36).toFixed(1)}px, 0)`;
        exitRef.current.style.pointerEvents = exitVis > 0.35 ? "auto" : "none";
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      gsap.ticker.remove(lenisTicker);
      scrollTrigger.kill();
    };
  }, [isMounted, reducedMotion, lowPowerDevice]);

  if (!isMounted || reducedMotion || lowPowerDevice) {
    return (
      <div className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-deep-navy px-5 pb-12 pt-16 text-light-canvas sm:px-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(16,185,129,0.2),transparent_48%),radial-gradient(ellipse_at_90%_10%,rgba(245,158,11,0.12),transparent_34%),linear-gradient(145deg,#0f2a4a,#0b1220)]" />
        <div className="relative z-10 flex w-full max-w-6xl flex-col items-center">
          <div className="relative flex h-[42svh] min-h-72 w-full items-center justify-center sm:h-[54svh]">
            <PrismGlobe spin={0} scale={1.15} x={0} y={0} fallback />
          </div>
          <div className="status-enter -mt-4 max-w-2xl space-y-4 text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
              64 NCHE-Accredited Universities
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              STOP GUESSING. <span className="text-accent-gold">GET MATCHED.</span>
            </h1>
            <p className="mx-auto max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
              The university and scholarship matching platform built for students in Uganda and beyond.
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
        </div>
      </div>
    );
  }

  return (
    <div ref={trackRef} className="relative h-[600svh] w-full bg-transparent text-white">
      {/* Sticky 100svh stage — zero pin-jump, smooth 60fps transforms */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Desktop diagonal aurora spline (>= 1024px) */}
        <svg
          className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full lg:block"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="aurora-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="50%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <filter id="aurora-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={26} result="colored-blur" />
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
            strokeWidth={18}
            fill="none"
            filter="url(#aurora-glow)"
            opacity={0.28}
          />
        </svg>

        {/* Mobile portrait S-curve aurora spline (< 1024px, PDF Page 13) */}
        <svg
          className="pointer-events-none absolute inset-0 z-0 h-full w-full lg:hidden"
          viewBox="0 0 400 900"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 140 860 C 320 680 60 440 200 280 C 310 150 260 60 220 30"
            stroke="url(#aurora-gradient)"
            strokeWidth={14}
            fill="none"
            filter="url(#aurora-glow)"
            opacity={0.32}
          />
        </svg>

        {/* Smooth 3D Earth prism globe (z-20) */}
        <div
          ref={globeRef}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20"
          style={{
            transform: "translate3d(-50%, -50%, 0) translate3d(20vw, 2vh, 0) scale(0.96)",
            width: "min(95vw, 840px)",
            height: "min(95vw, 840px)",
            willChange: "transform",
          }}
        >
          <PrismGlobe spinRef={spinRef} fallback={false} />
        </div>

        {/* Tilted orbital ring track matching the 3 orbiting cards */}
        <div
          ref={orbitRingRef}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden lg:block"
          style={{
            transform: "translate3d(calc(-50% + 20vw), calc(-50% + 2vh), 0)",
            width: "520px",
            height: "520px",
          }}
        >
          <svg aria-hidden="true" viewBox="-260 -260 520 520" className="h-full w-full overflow-visible">
            <ellipse
              cx="0"
              cy="0"
              rx="225"
              ry="88"
              transform="rotate(-14)"
              fill="none"
              stroke="rgba(16, 185, 129, 0.24)"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
          </svg>
        </div>

        {/* 3 Orbiting category cards passing behind (z-10) & in front (z-30) of globe */}
        {ORBIT_CARDS.map((card, i) => (
          <Link
            key={card.title}
            ref={(el) => {
              orbitCardRefs.current[i] = el;
            }}
            href={card.href}
            onMouseEnter={() => { orbitPausedRef.current = true; }}
            onMouseLeave={() => { orbitPausedRef.current = false; }}
            className="absolute left-1/2 top-1/2 hidden w-[212px] rounded-2xl border border-white/15 bg-[#0A1628]/88 p-3.5 shadow-2xl transition-colors hover:border-emerald/55 lg:block"
            style={{ willChange: "transform, opacity" }}
          >
            <p className="text-xs font-bold text-white">{card.title}</p>
            <p className="mt-1 text-[11px] text-slate-300">{card.desc}</p>
            <span className={`mt-1.5 inline-block text-[11px] font-semibold ${card.accent}`}>
              {card.cta}
            </span>
          </Link>
        ))}

        {/* Hero Left Copy (Desktop) / Top Copy above lower globe (Mobile PDF Page 13) */}
        <div
          ref={heroRef}
          className="pointer-events-none absolute inset-0 z-30 flex items-start px-5 pt-24 lg:items-center lg:px-6 lg:pt-14"
          style={{ willChange: "transform, opacity" }}
        >
          <div className="mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="mx-auto max-w-xl text-center lg:mx-0 lg:p-4 lg:text-left">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                64 NCHE-Accredited Universities
              </p>
              <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:mb-4 lg:text-6xl">
                STOP GUESSING.{" "}
                <span className="block bg-gradient-to-r from-[#34D399] via-[#10B981] to-[#F59E0B] bg-clip-text text-transparent">
                  GET MATCHED.
                </span>
              </h1>
              <p className="mb-5 text-sm leading-6 text-slate-200 sm:text-base lg:mb-6 lg:text-lg lg:leading-7">
                The AI-powered university and scholarship matching platform built for students in Uganda and beyond. Instantly find courses, compute exact cut-off points, and secure funding.
              </p>
              <Link
                href="/ug/grade-entry"
                className="pointer-events-auto inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-7 py-3 text-sm font-bold text-dark-canvas shadow-[0_0_42px_rgba(16,185,129,.35)] transition-colors hover:bg-emerald/90 lg:px-8 lg:py-3.5 lg:text-base"
              >
                Know Your Fate <span aria-hidden="true">→</span>
              </Link>
              <p className="mt-4 hidden text-xs font-medium text-slate-300 lg:block">
                64 NCHE-accredited universities · 10 public PUJAB universities · Verified anti-scam basket
              </p>
            </div>
            <div className="hidden lg:block" aria-hidden="true" />
          </div>
        </div>

        {/* Scroll Cue */}
        <div
          ref={scrollCueRef}
          aria-hidden="true"
          className="scroll-cue pointer-events-none absolute bottom-7 left-1/2 z-30 -translate-x-1/2 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70"
        >
          <span className="mx-auto mb-1 block h-5 w-px bg-gradient-to-b from-emerald-300 to-transparent" />
          Scroll to explore
        </div>

        {/* 5 Sequential One-Item-at-a-Time Globe Stops (matching PDF Page 12) */}
        {STOPS.map((stop, i) => (
          <div
            key={stop.num}
            ref={(el) => {
              stopRefs.current[i] = el;
            }}
            data-stop={stop.num}
            className="pointer-events-none absolute inset-x-0 bottom-12 z-30 flex justify-center px-4"
            style={{ opacity: 0, willChange: "transform, opacity" }}
          >
            <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#071324]/75 px-7 py-6 text-center shadow-2xl backdrop-blur-xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-slate-900/70 px-3.5 py-1 text-xs font-bold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                {stop.num} / 05 · {stop.label}
              </div>
              <p className="text-base leading-relaxed text-slate-100 sm:text-lg">
                {stop.body}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
                {STOPS.map((item, idx) => (
                  <span
                    key={item.num}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === i
                        ? "w-8 bg-emerald-300"
                        : idx < i
                          ? "w-4 bg-emerald-300/60"
                          : "w-4 bg-white/15"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        ))}

        {/* Exit Call-to-Action (85% -> 100%, no pricing cards) */}
        <div
          ref={exitRef}
          className="pointer-events-none absolute inset-x-0 bottom-12 z-30 flex flex-col items-center gap-4 px-5 text-center"
          style={{
            opacity: 0,
            transform: "translate3d(0, 36px, 0)",
            willChange: "transform, opacity",
          }}
        >
          <div className="w-full max-w-2xl rounded-3xl border border-white/15 bg-[#071324]/80 px-7 py-8 shadow-2xl backdrop-blur-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">
              Your future, verified
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Ready to see what you qualify for?
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-300">
              Match your official exam results against accredited universities or explore verified scholarships and fellowships tailored to your country.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/ug/grade-entry"
                className="interactive-press inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-7 py-3 text-sm font-bold text-[#0F2A4A] shadow-lg shadow-emerald/25 hover:bg-emerald/90"
              >
                Start Uganda Matching <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/global"
                className="interactive-press inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Explore Global Portal <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
