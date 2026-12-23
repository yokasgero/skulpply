"use client";

import {
  Component,
  useRef,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";

/**
 * PrismGlobe — Spinning translucent 3D prism globe.
 * Per Master Spec Section 8: a spinning translucent 3D prism globe following
 * the aurora light ribbon. Caps WebGL DPR at 1.5 on mobile; falls back to a
 * CSS/static glass globe on low-power devices or prefers-reduced-motion.
 */

interface PrismGlobeProps {
  spin: number;
  scale: number;
  x: number;
  y: number;
  fallback?: boolean;
}

const SPIN_SPEED = 0.0015;

class GlobeErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("3D globe unavailable; showing CSS fallback.", error, info);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function PrismMesh({ spin }: { spin: number }) {
  const meshRef = useRef<THREE.Group>(new THREE.Group());

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    // Continuous slow spin around Y (and slight X wobble)
    mesh.rotation.y += SPIN_SPEED + spin * 0.002;
    mesh.rotation.x += SPIN_SPEED * 0.5;
  });

  // Translucent prism: icosahedron with glass material + wireframe edges
  return (
    <group ref={meshRef}>
      <icosahedronGeometry args={[1.2, 0]} />
      <meshStandardMaterial
        color="#10B981"
        transparent
        opacity={0.18}
        side={THREE.DoubleSide}
        flatShading
      />
      <mesh>
        <icosahedronGeometry args={[1.32, 1]} />
        <meshBasicMaterial
          color="#F59E0B"
          transparent
          opacity={0.35}
          wireframe
        />
      </mesh>
      <pointLight color="#10B981" intensity={2} distance={5} />
    </group>
  );
}

export default function PrismGlobe({
  spin,
  scale,
  x,
  y,
  fallback = false,
}: PrismGlobeProps) {
  const cssFallback = (
    <div
      className="relative grid aspect-square w-[min(72vw,440px)] place-items-center"
      style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}
      aria-hidden="true"
    >
      <div className="absolute inset-[8%] rounded-full border border-emerald/25 shadow-[0_0_80px_rgba(16,185,129,0.2)]" />
      <div className="absolute inset-[16%] rounded-full border border-cyan-300/20" />
      <div
        className="absolute inset-[5%] rounded-full border border-emerald/35"
        style={{ transform: "rotateX(72deg)", animation: "globe-orbit 22s linear infinite" }}
      />
      <div
        className="absolute inset-[13%] rounded-full border border-amber-300/25"
        style={{ transform: "rotateY(70deg)", animation: "globe-orbit 30s linear infinite reverse" }}
      />
      <div className="relative grid h-[58%] w-[58%] place-items-center overflow-hidden rounded-full border border-emerald-200/50 bg-[radial-gradient(circle_at_32%_25%,rgba(110,231,183,0.65),rgba(16,185,129,0.15)_34%,rgba(15,42,74,0.78)_72%)] shadow-[inset_-18px_-14px_35px_rgba(2,6,23,0.42),inset_8px_6px_20px_rgba(255,255,255,0.15),0_0_60px_rgba(16,185,129,0.28)] backdrop-blur-md">
        <div className="absolute inset-y-0 left-[28%] w-[42%] rounded-[50%] border-x border-emerald-100/35" />
        <div className="absolute inset-x-0 top-[30%] h-[40%] rounded-[50%] border-y border-emerald-100/30" />
        <div className="relative grid h-20 w-20 place-items-center rounded-[28px] border border-amber-200/40 bg-[#0f2a4a]/50 shadow-[0_0_32px_rgba(245,158,11,0.18)] backdrop-blur sm:h-24 sm:w-24">
          <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className="h-12 w-12 sm:h-14 sm:w-14">
            <path d="M18 10h28l11 11v22L46 54H18L7 43V21L18 10Z" stroke="#FCD34D" strokeWidth="1.5" />
            <path d="m20 23 12-7 12 7v5l-12 7-12-7v-5Zm0 14 12 7 12-7v5l-12 7-12-7v-5Z" fill="#10B981" fillOpacity=".75" />
          </svg>
        </div>
      </div>
    </div>
  );

  if (fallback) return cssFallback;

  return (
    <div
      className="relative h-full w-full"
      style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}
    >
      <GlobeErrorBoundary fallback={cssFallback}>
        <Canvas
          dpr={[1, 1.5]}
          className="!h-full !w-full"
          shadows
          camera={{ position: [0, 0, 4], fov: 45 }}
          gl={{
            powerPreference: "high-performance",
            antialias: true,
          }}
        >
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 5, 5]} intensity={1.2} />
          <PrismMesh spin={spin} />
          <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
          <Stars radius={120} depth={50} count={120} factor={4} saturation={0} speed={1} />
        </Canvas>
      </GlobeErrorBoundary>
    </div>
  );
}
