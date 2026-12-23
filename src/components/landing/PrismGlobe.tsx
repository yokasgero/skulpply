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
 * PrismGlobe — Full-viewport-safe, silky-smooth 3D glass globe with real depth.
 * Camera pulled back (z=6.6, fov=40) inside an unclipped container so orbital
 * rings never clip against canvas edges.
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
      groupRef.current.rotation.x = 0.18 + Math.sin(t * 0.4) * 0.05 + spin * 0.12;
    }
    if (ringARef.current) {
      ringARef.current.rotation.z = t * 0.22 + spin * 0.45;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z = -t * 0.16 - spin * 0.35;
    }
    if (ringCRef.current) {
      ringCRef.current.rotation.y = t * 0.12;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Deep inner core for 3D volumetric depth */}
      <mesh>
        <sphereGeometry args={[0.78, 64, 64]} />
        <meshStandardMaterial
          color="#06283D"
          emissive="#10B981"
          emissiveIntensity={0.55}
          roughness={0.4}
          metalness={0.2}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Subtle latitude/longitude meridian sphere for 3D depth cue */}
      <mesh>
        <sphereGeometry args={[1.04, 32, 24]} />
        <meshBasicMaterial
          color="#34D399"
          transparent
          opacity={0.14}
          wireframe
        />
      </mesh>

      {/* Smooth outer glass crystal sphere */}
      <mesh>
        <sphereGeometry args={[1.18, 96, 96]} />
        <meshPhysicalMaterial
          color="#0EA5E9"
          emissive="#0F2A4A"
          emissiveIntensity={0.3}
          transparent
          opacity={0.32}
          roughness={0.05}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.04}
          ior={1.48}
          reflectivity={0.95}
          transmission={0.55}
        />
      </mesh>

      {/* Atmospheric rim halo */}
      <mesh>
        <sphereGeometry args={[1.3, 64, 64]} />
        <meshBasicMaterial
          color="#10B981"
          transparent
          opacity={0.09}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Smooth orbital rings (well inside camera frustum, never clipped) */}
      <mesh ref={ringARef} rotation={[Math.PI / 2.4, 0.28, 0]}>
        <torusGeometry args={[1.62, 0.014, 24, 180]} />
        <meshBasicMaterial color="#10B981" transparent opacity={0.62} />
      </mesh>
      <mesh ref={ringBRef} rotation={[-Math.PI / 3.1, -0.35, 0.2]}>
        <torusGeometry args={[1.86, 0.011, 24, 180]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.46} />
      </mesh>
      <mesh ref={ringCRef} rotation={[0.45, 0.2, Math.PI / 5]}>
        <torusGeometry args={[1.42, 0.009, 24, 180]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.36} />
      </mesh>

      <pointLight color="#10B981" intensity={3.2} distance={9} />
      <pointLight position={[2.6, -1.6, 2.5]} color="#F59E0B" intensity={1.8} distance={8} />
      <pointLight position={[-2.4, 2.0, 2.0]} color="#38BDF8" intensity={1.5} distance={8} />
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
      className="relative h-full w-full overflow-visible"
      style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}
    >
      <GlobeErrorBoundary fallback={cssFallback}>
        <Canvas
          dpr={[1, 1.5]}
          className="!h-full !w-full"
          camera={{ position: [0, 0, 6.6], fov: 40 }}
          gl={{
            powerPreference: "high-performance",
            antialias: true,
            alpha: true,
          }}
        >
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 5, 5]} intensity={1.4} color="#ffffff" />
          <directionalLight position={[-4, -3, -2]} intensity={0.6} color="#10B981" />
          <SmoothGlobeMesh spin={spin} />
          <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
          <Stars radius={90} depth={40} count={140} factor={3.5} saturation={0.2} speed={0.8} />
        </Canvas>
      </GlobeErrorBoundary>
    </div>
  );
}
