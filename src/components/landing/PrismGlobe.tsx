"use client";

import {
  Component,
  useMemo,
  useRef,
  type ErrorInfo,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * PrismGlobe — Realistic, zero-flicker 3D Earth globe with GLSL Fresnel atmosphere.
 *
 * Removes `transmission` (which triggered broken extra WebGL render passes and
 * black flicker artifacts). Instead layers:
 *   1. Deep midnight-ocean core with crisp procedural Earth continents + city lights
 *   2. Geodesic emerald/cyan rim Fresnel shader (smooth glowing curvature)
 *   3. Outer additive atmospheric halo sphere
 *   4. Three tilted orbital rings with glowing travelling light nodes
 */

interface PrismGlobeProps {
  spinRef?: MutableRefObject<number>;
  spin?: number;
  scale?: number;
  x?: number;
  y?: number;
  fallback?: boolean;
}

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

function latLonToXY(lat: number, lon: number, w: number, h: number): [number, number] {
  return [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];
}

// Accurate simplified equirectangular polygons [lon, lat] for crisp recognizable continents
const CONTINENTS: Array<Array<[number, number]>> = [
  // Africa
  [
    [-17, 15], [-13, 28], [-6, 36], [3, 37], [10, 37], [11, 33], [20, 32],
    [25, 32], [32, 31], [35, 25], [40, 15], [43, 12], [51, 11], [49, 4],
    [41, -3], [40, -11], [35, -18], [35, -25], [28, -33], [18, -34], [14, -22],
    [12, -12], [9, -2], [9, 4], [2, 6], [-8, 5], [-15, 11],
  ],
  // Madagascar
  [[44, -25], [47, -25], [50, -14], [48, -13], [44, -18]],
  // Europe
  [
    [-9, 37], [-9, 43], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 61],
    [12, 66], [22, 70], [30, 70], [40, 67], [55, 68], [60, 55], [45, 48],
    [38, 45], [28, 41], [23, 37], [18, 40], [15, 38], [12, 43], [5, 43], [0, 39],
  ],
  // UK & Ireland
  [[-6, 50], [-5, 58], [0, 58], [2, 52], [-2, 50]],
  // Greenland
  [[-52, 61], [-44, 60], [-22, 70], [-18, 80], [-42, 83], [-60, 78], [-55, 68]],
  // Asia
  [
    [26, 40], [35, 37], [36, 31], [40, 21], [44, 13], [54, 17], [59, 22],
    [51, 29], [56, 26], [62, 25], [68, 24], [73, 18], [77, 8], [81, 15],
    [88, 22], [93, 21], [98, 15], [102, 2], [104, 10], [109, 12], [109, 20],
    [118, 24], [122, 31], [120, 38], [129, 35], [131, 43], [140, 48], [142, 56],
    [160, 60], [176, 65], [170, 70], [130, 73], [100, 76], [72, 73], [58, 68],
    [55, 50], [42, 46],
  ],
  // Japan
  [[130, 31], [136, 34], [141, 36], [145, 44], [141, 43], [135, 36]],
  // Australia
  [
    [114, -22], [122, -17], [132, -12], [136, -12], [142, -11], [147, -18],
    [153, -27], [150, -37], [141, -38], [135, -34], [124, -34], [115, -34], [113, -26],
  ],
  // North America
  [
    [-168, 66], [-162, 70], [-140, 70], [-115, 69], [-92, 70], [-82, 62],
    [-64, 60], [-55, 52], [-66, 45], [-71, 41], [-75, 35], [-81, 25],
    [-84, 30], [-94, 29], [-97, 22], [-88, 21], [-83, 10], [-78, 8],
    [-85, 11], [-94, 16], [-105, 20], [-111, 24], [-117, 32], [-124, 40],
    [-125, 49], [-136, 58], [-152, 60], [-162, 56],
  ],
  // South America
  [
    [-78, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
    [-42, -23], [-48, -28], [-54, -35], [-64, -42], [-67, -54], [-74, -52],
    [-73, -38], [-71, -18], [-81, -5], [-79, 2],
  ],
  // Antarctica
  [
    [-180, -72], [-120, -74], [-60, -68], [0, -70], [60, -69], [120, -71], [180, -72],
    [180, -90], [-180, -90],
  ],
];

// City light hubs [lon, lat, radius, isGold]
const CITY_LIGHTS: Array<[number, number, number, boolean]> = [
  // East Africa (Kampala highlighted!)
  [32.58, 0.35, 7, true], // Kampala, Uganda
  [36.82, -1.29, 4, true], // Nairobi
  [39.27, -6.79, 3.5, false], // Dar es Salaam
  [38.74, 9.0, 4, false], // Addis Ababa
  [30.06, -1.94, 3, true], // Kigali
  // Rest of Africa
  [31.23, 30.04, 4.5, true], // Cairo
  [3.38, 6.52, 4.5, false], // Lagos
  [28.04, -26.2, 4.5, true], // Johannesburg
  [-7.59, 33.57, 3.5, false], // Casablanca
  // Europe
  [-0.12, 51.5, 5, true], // London
  [2.35, 48.85, 4.5, true], // Paris
  [13.4, 52.52, 4, false], // Berlin
  [12.49, 41.9, 3.5, false], // Rome
  [37.61, 55.75, 4, false], // Moscow
  // Middle East & Asia
  [55.27, 25.2, 4.5, true], // Dubai
  [72.87, 19.07, 4.5, false], // Mumbai
  [77.2, 28.61, 5, true], // Delhi
  [103.82, 1.35, 4, true], // Singapore
  [114.17, 22.32, 4.5, false], // Hong Kong
  [121.47, 31.23, 5, true], // Shanghai
  [139.69, 35.68, 5, true], // Tokyo
  // Americas
  [-74.0, 40.71, 5, true], // New York
  [-87.63, 41.88, 3.5, false], // Chicago
  [-118.24, 34.05, 4.5, true], // Los Angeles
  [-46.63, -23.55, 4.5, false], // São Paulo
  [-58.38, -34.6, 3.5, false], // Buenos Aires
  // Oceania
  [151.2, -33.87, 4, false], // Sydney
];

function createEarthTextures(): {
  colorMap: THREE.CanvasTexture | null;
  emissiveMap: THREE.CanvasTexture | null;
} {
  if (typeof document === "undefined") {
    return { colorMap: null, emissiveMap: null };
  }

  const w = 1024;
  const h = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext("2d");

  const emCanvas = document.createElement("canvas");
  emCanvas.width = w;
  emCanvas.height = h;
  const eCtx = emCanvas.getContext("2d");

  if (!cCtx || !eCtx) return { colorMap: null, emissiveMap: null };

  // 1. Deep sapphire/teal ocean base
  const ocean = cCtx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, "#051226");
  ocean.addColorStop(0.5, "#071E36");
  ocean.addColorStop(1, "#040D1C");
  cCtx.fillStyle = ocean;
  cCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = "#000000";
  eCtx.fillRect(0, 0, w, h);

  // Subtle lat/lon graticule on ocean
  cCtx.strokeStyle = "rgba(56, 189, 248, 0.1)";
  cCtx.lineWidth = 0.8;
  for (let lon = -180; lon <= 180; lon += 20) {
    const [x] = latLonToXY(0, lon, w, h);
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    cCtx.lineTo(x, h);
    cCtx.stroke();
  }
  for (let lat = -80; lat <= 80; lat += 20) {
    const [, y] = latLonToXY(lat, 0, w, h);
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(w, y);
    cCtx.stroke();
  }

  // 2. Smoothly stroked continent masses with emerald/teal glow
  for (const poly of CONTINENTS) {
    const drawPoly = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      poly.forEach(([lon, lat], i) => {
        const [x, y] = latLonToXY(lat, lon, w, h);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
    };

    // Color map landmass
    cCtx.save();
    drawPoly(cCtx);
    const landGrad = cCtx.createLinearGradient(0, h * 0.15, w, h * 0.85);
    landGrad.addColorStop(0, "#0E4A5C");
    landGrad.addColorStop(0.45, "#0D6A62");
    landGrad.addColorStop(1, "#0F3D5E");
    cCtx.fillStyle = landGrad;
    cCtx.fill();
    cCtx.lineJoin = "round";
    cCtx.lineWidth = 2.2;
    cCtx.strokeStyle = "rgba(52, 211, 153, 0.85)";
    cCtx.stroke();
    cCtx.restore();

    // Emissive coastline glow
    eCtx.save();
    drawPoly(eCtx);
    eCtx.fillStyle = "rgba(16, 185, 129, 0.16)";
    eCtx.fill();
    eCtx.shadowColor = "rgba(16, 185, 129, 0.9)";
    eCtx.shadowBlur = 10;
    eCtx.lineJoin = "round";
    eCtx.lineWidth = 1.6;
    eCtx.strokeStyle = "rgba(52, 211, 153, 0.9)";
    eCtx.stroke();
    eCtx.restore();
  }

  // 3. Subtle geodesic connection arcs from Kampala (32.58, 0.35) to major hubs
  const [kx, ky] = latLonToXY(0.35, 32.58, w, h);
  const targets: Array<[number, number]> = [
    [-0.12, 51.5], // London
    [13.4, 52.52], // Berlin
    [55.27, 25.2], // Dubai
    [-74.0, 40.71], // New York
    [139.69, 35.68], // Tokyo
    [28.04, -26.2], // Johannesburg
  ];
  eCtx.save();
  for (const [lon, lat] of targets) {
    const [tx, ty] = latLonToXY(lat, lon, w, h);
    eCtx.beginPath();
    eCtx.moveTo(kx, ky);
    eCtx.quadraticCurveTo((kx + tx) / 2, Math.min(ky, ty) - 48, tx, ty);
    eCtx.strokeStyle = "rgba(251, 191, 36, 0.45)";
    eCtx.lineWidth = 1.2;
    eCtx.stroke();
  }
  eCtx.restore();

  // 4. Glowing city light hubs
  for (const [lon, lat, r, isGold] of CITY_LIGHTS) {
    const [cx, cy] = latLonToXY(lat, lon, w, h);
    const glow = eCtx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2);
    if (isGold) {
      glow.addColorStop(0, "rgba(254, 240, 138, 1)");
      glow.addColorStop(0.35, "rgba(245, 158, 11, 0.7)");
      glow.addColorStop(1, "rgba(245, 158, 11, 0)");
    } else {
      glow.addColorStop(0, "rgba(167, 243, 208, 0.95)");
      glow.addColorStop(0.4, "rgba(16, 185, 129, 0.55)");
      glow.addColorStop(1, "rgba(16, 185, 129, 0)");
    }
    eCtx.fillStyle = glow;
    eCtx.beginPath();
    eCtx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
    eCtx.fill();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;
  colorMap.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;
  emissiveMap.needsUpdate = true;

  return { colorMap, emissiveMap };
}

const FRESNEL_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const INNER_RIM_FRAG = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float ndotv = clamp(dot(vNormal, vViewDir), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.8);
    vec3 col = mix(uColorA, uColorB, smoothstep(-0.3, 0.8, vNormal.y));
    gl_FragColor = vec4(col, fresnel * 0.85);
  }
`;

const OUTER_HALO_FRAG = `
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float intensity = pow(max(0.0, 0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 3.4);
    gl_FragColor = vec4(uColor, intensity * 0.72);
  }
`;

function RealisticEarthMesh({
  spinRef,
  fallbackSpin,
}: {
  spinRef?: MutableRefObject<number>;
  fallbackSpin: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Group>(null);
  const ringBRef = useRef<THREE.Group>(null);
  const ringCRef = useRef<THREE.Group>(null);

  const textures = useMemo(() => createEarthTextures(), []);

  const innerRimUniforms = useMemo(
    () => ({
      uColorA: { value: new THREE.Color("#10B981") },
      uColorB: { value: new THREE.Color("#38BDF8") },
    }),
    [],
  );

  const haloUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color("#10B981") },
    }),
    [],
  );

  useFrame(() => {
    const t = performance.now() * 0.001;
    const s = spinRef ? spinRef.current : fallbackSpin;
    if (groupRef.current) {
      // Face East Africa / Europe prominently on load (-1.95 rad) + smooth drift + scroll turn
      groupRef.current.rotation.y = -1.95 + s + t * 0.14;
      groupRef.current.rotation.x = 0.22 + Math.sin(t * 0.35) * 0.03 + s * 0.08;
    }
    if (ringARef.current) {
      ringARef.current.rotation.z = t * 0.28 + s * 0.45;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z = -t * 0.2 - s * 0.35;
    }
    if (ringCRef.current) {
      ringCRef.current.rotation.z = t * 0.15 + s * 0.25;
    }
  });

  return (
    <group>
      {/* Rotating Earth core + Fresnel atmosphere */}
      <group ref={groupRef}>
        <mesh>
          <sphereGeometry args={[1.22, 64, 64]} />
          <meshPhongMaterial
            map={textures.colorMap ?? undefined}
            emissiveMap={textures.emissiveMap ?? undefined}
            emissive="#ffffff"
            emissiveIntensity={0.9}
            specular="#38BDF8"
            shininess={42}
          />
        </mesh>

        {/* Smooth Fresnel glass/atmosphere inner rim */}
        <mesh>
          <sphereGeometry args={[1.245, 64, 64]} />
          <shaderMaterial
            vertexShader={FRESNEL_VERT}
            fragmentShader={INNER_RIM_FRAG}
            uniforms={innerRimUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Outer atmospheric glow halo (fixed facing camera) */}
      <mesh scale={1.16}>
        <sphereGeometry args={[1.22, 64, 64]} />
        <shaderMaterial
          vertexShader={FRESNEL_VERT}
          fragmentShader={OUTER_HALO_FRAG}
          uniforms={haloUniforms}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Orbital Ring A (Emerald) + travelling glowing node */}
      <group rotation={[Math.PI / 2.38, 0.24, -0.24]}>
        <mesh>
          <torusGeometry args={[1.66, 0.008, 16, 160]} />
          <meshBasicMaterial color="#10B981" transparent opacity={0.55} />
        </mesh>
        <group ref={ringARef}>
          <mesh position={[1.66, 0, 0]}>
            <sphereGeometry args={[0.036, 16, 16]} />
            <meshBasicMaterial color="#6EE7B7" />
          </mesh>
        </group>
      </group>

      {/* Orbital Ring B (Gold) + travelling glowing node */}
      <group rotation={[-Math.PI / 3.0, -0.34, 0.22]}>
        <mesh>
          <torusGeometry args={[1.88, 0.007, 16, 160]} />
          <meshBasicMaterial color="#F59E0B" transparent opacity={0.42} />
        </mesh>
        <group ref={ringBRef}>
          <mesh position={[-1.88, 0, 0]}>
            <sphereGeometry args={[0.032, 16, 16]} />
            <meshBasicMaterial color="#FDE68A" />
          </mesh>
        </group>
      </group>

      {/* Orbital Ring C (Cyan subtle) */}
      <group rotation={[0.5, 0.2, Math.PI / 5]}>
        <mesh>
          <torusGeometry args={[1.48, 0.005, 16, 160]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.28} />
        </mesh>
        <group ref={ringCRef}>
          <mesh position={[0, 1.48, 0]}>
            <sphereGeometry args={[0.025, 16, 16]} />
            <meshBasicMaterial color="#BAE6FD" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function PrismGlobe({
  spinRef,
  spin = 0,
  scale = 1,
  x = 0,
  y = 0,
  fallback = false,
}: PrismGlobeProps) {
  const cssFallback = (
    <div
      className="relative grid aspect-square w-[min(72vw,420px)] place-items-center"
      style={{ transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` }}
      aria-hidden="true"
    >
      <div className="absolute inset-[6%] rounded-full border border-emerald/30 shadow-[0_0_90px_rgba(16,185,129,0.28)]" />
      <div className="absolute inset-[14%] rounded-full border border-amber-300/20" />
      <div className="relative h-[62%] w-[62%] rounded-full border border-emerald-200/45 bg-[radial-gradient(circle_at_30%_24%,rgba(56,189,248,0.45),rgba(16,185,129,0.22)_38%,rgba(5,18,38,0.95)_76%)] shadow-[inset_-22px_-16px_40px_rgba(2,6,23,0.75),0_0_65px_rgba(16,185,129,0.3)]" />
    </div>
  );

  if (fallback) return cssFallback;

  return (
    <div
      className="relative h-full w-full overflow-visible"
      style={{ transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` }}
    >
      <GlobeErrorBoundary fallback={cssFallback}>
        <Canvas
          dpr={[1, 1.5]}
          className="!h-full !w-full"
          camera={{ position: [0, 0, 5.8], fov: 40 }}
          gl={{
            powerPreference: "high-performance",
            antialias: true,
            alpha: true,
          }}
        >
          <ambientLight intensity={0.7} />
          <directionalLight position={[5, 3, 5]} intensity={1.6} color="#E0F2FE" />
          <directionalLight position={[-4, -2, -3]} intensity={0.7} color="#10B981" />
          <RealisticEarthMesh spinRef={spinRef} fallbackSpin={spin} />
        </Canvas>
      </GlobeErrorBoundary>
    </div>
  );
}
