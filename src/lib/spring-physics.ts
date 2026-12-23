"use client";

import { useEffect, useRef, useState } from "react";

export interface SpringConfig {
  stiffness?: number; // k (N/m)
  damping?: number;   // c (Ns/m)
  mass?: number;      // m (kg)
  precision?: number;
}

/**
 * Real damped harmonic oscillator (Hooke's Law + viscous damping):
 *   a = (-k * (x - target) - c * v) / m
 * Integrated via semi-implicit Euler at display refresh rate.
 */
export function useSpringValue(
  target: number,
  { stiffness = 240, damping = 22, mass = 1, precision = 0.001 }: SpringConfig = {},
): number {
  const [value, setValue] = useState(target);
  const stateRef = useRef({ x: target, v: 0, target });

  useEffect(() => {
    stateRef.current.target = target;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032); // cap dt for tab-switch stability
      lastTime = now;

      const s = stateRef.current;
      const force = -stiffness * (s.x - s.target) - damping * s.v;
      const accel = force / mass;
      s.v += accel * dt;
      s.x += s.v * dt;

      const settled =
        Math.abs(s.x - s.target) < precision && Math.abs(s.v) < precision;

      if (settled) {
        s.x = s.target;
        s.v = 0;
        setValue(s.target);
        return;
      }

      setValue(s.x);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, stiffness, damping, mass, precision]);

  return value;
}
