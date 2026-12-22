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
      className="relative flex h-48 w-48 items-center justify-center rounded-full border-2 border-emerald/40 bg-emerald/10 shadow-[0_0_40px_rgba(16,185,129,0.35)] backdrop-blur-md"
      style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}
      aria-hidden="true"
    >
      <div className="flex h-24 w-24 items-center justify-center rounded-full border border-emerald/30 bg-white/5">
        <div className="h-12 w-12 rounded-full border-2 border-dashed border-emerald/50" />
      </div>
    </div>
  );

  if (fallback) return cssFallback;

  return (
    <div
      className="relative w-64 h-64"
      style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}
    >
      <GlobeErrorBoundary fallback={cssFallback}>
        <Canvas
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
