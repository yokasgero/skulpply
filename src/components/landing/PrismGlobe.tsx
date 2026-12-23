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
 * PrismGlobe — Silky-smooth translucent 3D glass globe.
 * High-segment sphere geometry with smooth shading, clearcoat iridescence,
 * soft inner aurora core, and smooth orbital rings (zero visible polygon edges).
 */

interface PrismGlobeProps {
  spin: number;
  scale: number;
  x: number;
  y: number;
  fallback?: boolean;
}

const SPIN_SPEED = 0.14;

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

function SmoothGlobeMesh({ spin }: { spin: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const ringCRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y = spin + t * SPIN_SPEED;
      groupRef.current.rotation.x = 0.16 + Math.sin(t * 0.4) * 0.06 + spin * 0.15;
    }
    if (ringARef.current) {
      ringARef.current.rotation.z = t * 0.25 + spin * 0.5;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z = -t * 0.18 - spin * 0.4;
    }
    if (ringCRef.current) {
      ringCRef.current.rotation.y = t * 0.12;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Soft inner volumetric aurora core */}
      <mesh>
        <sphereGeometry args={[0.92, 64, 64]} />
        <meshStandardMaterial
          color="#0B2E36"
          emissive="#10B981"
          emissiveIntensity={0.42}
          roughness={0.35}
          metalness={0.1}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Smooth outer glass/crystal sphere (no flatShading, 96x96 segments) */}
      <mesh>
        <sphereGeometry args={[1.16, 96, 96]} />
        <meshPhysicalMaterial
          color="#0EA5E9"
          emissive="#0F2A4A"
          emissiveIntensity={0.28}
          transparent
          opacity={0.34}
          roughness={0.06}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.05}
          ior={1.45}
          reflectivity={0.9}
          transmission={0.55}
        />
      </mesh>

      {/* Subtle atmospheric rim glow shell */}
      <mesh>
        <sphereGeometry args={[1.24, 64, 64]} />
        <meshBasicMaterial
          color="#10B981"
          transparent
          opacity={0.08}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Smooth orbital rings */}
      <mesh ref={ringARef} rotation={[Math.PI / 2.4, 0.28, 0]}>
        <torusGeometry args={[1.64, 0.012, 24, 160]} />
        <meshBasicMaterial color="#10B981" transparent opacity={0.55} />
      </mesh>
      <mesh ref={ringBRef} rotation={[-Math.PI / 3.1, -0.35, 0.2]}>
        <torusGeometry args={[1.84, 0.01, 24, 160]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.42} />
      </mesh>
      <mesh ref={ringCRef} rotation={[0.45, 0.2, Math.PI / 5]}>
        <torusGeometry args={[1.44, 0.008, 24, 160]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.32} />
      </mesh>

      <pointLight color="#10B981" intensity={2.6} distance={7} />
      <pointLight position={[2.2, -1.4, 2]} color="#F59E0B" intensity={1.4} distance={7} />
      <pointLight position={[-2, 1.8, 1.5]} color="#38BDF8" intensity={1.1} distance={6} />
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
          camera={{ position: [0, 0, 4.4], fov: 45 }}
          gl={{
            powerPreference: "high-performance",
            antialias: true,
            alpha: true,
          }}
        >
          <ambientLight intensity={0.75} />
          <directionalLight position={[5, 5, 5]} intensity={1.3} color="#ffffff" />
          <directionalLight position={[-4, -3, -2]} intensity={0.5} color="#10B981" />
          <SmoothGlobeMesh spin={spin} />
          <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
          <Stars radius={90} depth={40} count={140} factor={3.5} saturation={0.2} speed={0.8} />
        </Canvas>
      </GlobeErrorBoundary>
    </div>
  );
}
