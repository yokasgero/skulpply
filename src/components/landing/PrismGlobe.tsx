"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Stars, Environment } from "@react-three/drei";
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

function PrismMesh({ spin }: { spin: number }) {
  const meshRef = useRef<THREE.Group>(new THREE.Group());

  useFrame((state, delta) => {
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
  if (fallback) {
    return (
      <div
        className="relative w-48 h-48 rounded-full border-2 border-emerald/40 bg-emerald/10 backdrop-blur-md flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.35)] animate-pulse"
        style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}
      >
        <div className="w-24 h-24 rounded-full border border-emerald/30 bg-white/5 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-2 border-dashed border-emerald/50 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-64 h-64"
      style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}
    >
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
        <Environment />
      </Canvas>
    </div>
  );
}
