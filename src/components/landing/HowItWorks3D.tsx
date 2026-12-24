"use client";

import { useEffect, useRef, useState } from "react";
import { useSpringValue } from "@/lib/spring-physics";

const STEPS = [
  {
    step: "Step 01",
    title: "Create your account",
    desc: "Choose your country (auto-setting your phone prefix), enter your full names and education curriculum, and verify your email.",
  },
  {
    step: "Step 02",
    title: "Enter official results",
    desc: "Submit your O-Level and A-Level grades or Bachelor's field inside your private portal.",
  },
  {
    step: "Step 03",
    title: "Review verified options",
    desc: "See only programmes and region-eligible opportunities you qualify for, with transparent tuition and cut-off history.",
  },
] as const;

function StepCard3D({
  step,
  title,
  desc,
  index,
  scrollProgress,
}: {
  step: string;
  title: string;
  desc: string;
  index: number;
  scrollProgress: number; // -1 (below viewport) -> 0 (centered) -> +1 (above viewport)
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, lift: 0, gx: 50, gy: 50 });

  // Staggered scroll-driven 3D choreography:
  // Cards enter from tilted perspective below (-1), settle flat at center (0),
  // and gently recede upward (+1) as you scroll past.
  const staggerOffset = (index - 1) * 0.14;
  const localP = Math.max(-1, Math.min(1, scrollProgress + staggerOffset));
  const absP = Math.abs(localP);

  const scrollRx = localP * -16; // pitch forward/back with scroll
  const scrollRy = (index - 1) * localP * 10; // subtle fan-out in 3D space
  const scrollY = localP * 26;
  const scrollZ = -absP * 60;
  const scrollScale = 1 - absP * 0.06;

  const springScrollRx = useSpringValue(scrollRx, { stiffness: 170, damping: 24 });
  const springScrollRy = useSpringValue(scrollRy, { stiffness: 170, damping: 24 });
  const springScrollY = useSpringValue(scrollY, { stiffness: 170, damping: 24 });
  const springScrollZ = useSpringValue(scrollZ, { stiffness: 170, damping: 24 });

  const tiltRx = useSpringValue(tilt.rx, { stiffness: 220, damping: 22 });
  const tiltRy = useSpringValue(tilt.ry, { stiffness: 220, damping: 22 });
  const liftZ = useSpringValue(tilt.lift, { stiffness: 240, damping: 22 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 12,
      ry: nx * 14,
      lift: 20,
      gx: (nx + 0.5) * 100,
      gy: (ny + 0.5) * 100,
    });
  };

  const resetTilt = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, lift: 0 }));
  };

  return (
    <div style={{ perspective: "1200px" }} className="h-full">
      <article
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={resetTilt}
        style={{
          transform: `translate3d(0, ${springScrollY.toFixed(1)}px, ${(springScrollZ + liftZ).toFixed(1)}px) rotateX(${(springScrollRx + tiltRx).toFixed(2)}deg) rotateY(${(springScrollRy + tiltRy).toFixed(2)}deg) scale(${scrollScale.toFixed(3)})`,
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
        className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-background/92 p-6 shadow-xl backdrop-blur-md"
      >
        {/* Dynamic specular light sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.lift > 0 ? 1 : 0,
            background: `radial-gradient(circle 190px at ${tilt.gx}% ${tilt.gy}%, rgba(16, 185, 129, 0.16), transparent 75%)`,
          }}
        />

        <div style={{ transform: "translateZ(26px)" }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald/25 bg-emerald/10 px-3 py-1 font-mono text-xs font-bold text-emerald">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
            {step}
          </span>
          <h3 className="mt-4 text-lg font-bold text-foreground">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{desc}</p>
        </div>

        <div
          style={{ transform: "translateZ(14px)" }}
          className="mt-6 h-0.5 w-12 rounded-full bg-gradient-to-r from-emerald to-transparent"
        />
      </article>
    </div>
  );
}

export default function HowItWorks3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const el = containerRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const center = rect.top + rect.height / 2;
        // Normalized -1 (entering from bottom) -> 0 (centered) -> +1 (exiting top)
        const normalized = Math.max(-1, Math.min(1, (vh / 2 - center) / (vh * 0.65)));
        setScrollProgress(normalized);
      }
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={containerRef} className="mt-12 grid gap-6 md:grid-cols-3">
      {STEPS.map((s, idx) => (
        <StepCard3D
          key={s.step}
          step={s.step}
          title={s.title}
          desc={s.desc}
          index={idx}
          scrollProgress={scrollProgress}
        />
      ))}
    </div>
  );
}
