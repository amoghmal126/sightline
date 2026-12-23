"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AtmosphereMode } from "@/types/booking";

interface FineDiningVenueProps {
  atmosphere: AtmosphereMode;
}

interface BuildingSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

export function FineDiningVenue({ atmosphere }: FineDiningVenueProps) {
  const isEvening = atmosphere === "SHOWTIME";
  const hearthRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (hearthRef.current) {
      const t = clock.getElapsedTime();
      hearthRef.current.emissiveIntensity =
        (isEvening ? 2.6 : 1.5) + Math.sin(t * 5.2) * 0.25 + Math.cos(t * 8.1) * 0.14;
    }
  });

  // Procedural twilight skyline silhouette beyond the panoramic glass window (z < -14)
  const skyline = useMemo<BuildingSpec[]>(
    () => [
      { x: -16, z: -20, w: 3.4, h: 16, d: 3.4 },
      { x: -11.5, z: -24, w: 4.2, h: 22, d: 4.0 },
      { x: -6.5, z: -19, w: 3.1, h: 13, d: 3.0 },
      { x: -1.8, z: -26, w: 4.8, h: 27, d: 4.4 },
      { x: 3.8, z: -21, w: 3.6, h: 19, d: 3.2 },
      { x: 8.8, z: -24, w: 4.5, h: 24, d: 3.8 },
      { x: 14.2, z: -19, w: 3.8, h: 15, d: 3.5 },
    ],
    []
  );

  // Pendant orb positions across the dining room
  const pendants: Array<[number, number, number]> = [
    [-5.2, 4.6, -2.2],
    [0, 4.6, -2.2],
    [5.0, 4.6, -2.2],
    [-5.2, 4.6, 2.3],
    [0, 4.6, 2.3],
    [5.0, 4.6, 2.3],
    [-5.0, 4.4, -7.0],
    [1.65, 4.4, -7.0],
    [8.4, 4.4, 0],
  ];

  return (
    <group>
      {/* Main Dark Walnut Dining Floor */}
      <mesh position={[0, -0.08, 0.5]} receiveShadow>
        <boxGeometry args={[24.5, 0.16, 21.5]} />
        <meshStandardMaterial color="#181312" roughness={0.55} metalness={0.18} />
      </mesh>

      {/* Marble Inlay Border Strip */}
      <mesh position={[0, 0.01, -5.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 0.18]} />
        <meshStandardMaterial color="#b48a54" roughness={0.35} metalness={0.65} />
      </mesh>

      {/* Elevated Velvet Booth Terrace Platform (z = +7.9, y = 0.55) */}
      <mesh position={[0, 0.275, 8.2]} receiveShadow>
        <boxGeometry args={[20.5, 0.55, 4.2]} />
        <meshStandardMaterial color="#1f1718" roughness={0.65} metalness={0.15} />
      </mesh>
      {/* Warm brass step riser glow */}
      <mesh position={[0, 0.52, 6.08]}>
        <boxGeometry args={[20.5, 0.05, 0.06]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={isEvening ? 2.1 : 0.7}
          toneMapped={false}
        />
      </mesh>

      {/* Raised Chef's Hearth Platform (x = +8.4, y = 0.2) */}
      <mesh position={[9.2, 0.1, 0]} receiveShadow>
        <boxGeometry args={[5.2, 0.2, 11.4]} />
        <meshStandardMaterial color="#1c1917" roughness={0.5} metalness={0.28} />
      </mesh>

      {/* ─── PANORAMIC SKYLINE GLASS WALL (z = -9.6) ──────────────────────── */}
      <group position={[0, 0, -9.6]}>
        {/* Subtle tinted architectural glass */}
        <mesh position={[0, 3.6, 0]}>
          <planeGeometry args={[24, 7.2]} />
          <meshStandardMaterial
            color="#0f172a"
            transparent
            opacity={isEvening ? 0.18 : 0.28}
            roughness={0.08}
            metalness={0.85}
          />
        </mesh>
        {/* Steel window mullions */}
        {[-11.8, -7.2, -2.4, 2.4, 7.2, 11.8].map((mx) => (
          <mesh key={mx} position={[mx, 3.6, 0]}>
            <boxGeometry args={[0.16, 7.2, 0.2]} />
            <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
        {/* Top & bottom transoms */}
        <mesh position={[0, 7.1, 0]}>
          <boxGeometry args={[24.4, 0.28, 0.28]} />
          <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[24.4, 0.28, 0.28]} />
          <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* ─── NOCTURNAL METROPOLIS SKYLINE BEYOND WINDOW ───────────────────── */}
      <group>
        {skyline.map((b, idx) => (
          <group key={idx} position={[b.x, b.h / 2 - 8, b.z]}>
            <mesh>
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshStandardMaterial
                color={isEvening ? "#090b14" : "#1e293b"}
                roughness={0.7}
                metalness={0.4}
              />
            </mesh>
            {/* Illuminated skyscraper window bands */}
            {Array.from({ length: 5 }).map((_, f) => (
              <mesh key={f} position={[0, -b.h * 0.22 + f * 2.1, b.d / 2 + 0.03]}>
                <planeGeometry args={[b.w * 0.72, 0.22]} />
                <meshStandardMaterial
                  color={f % 2 === 0 ? "#FDE68A" : "#BAE6FD"}
                  emissive={f % 2 === 0 ? "#F59E0B" : "#38BDF8"}
                  emissiveIntensity={isEvening ? 1.85 : 0.45}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* ─── OPEN CHEF'S COPPER HEARTH (x = +11.6) ────────────────────────── */}
      <group position={[11.6, 0, 0]}>
        {/* Dark stone backdrop wall */}
        <mesh position={[0.6, 3.6, 0]}>
          <boxGeometry args={[0.5, 7.2, 12.6]} />
          <meshStandardMaterial color="#141212" roughness={0.8} metalness={0.2} />
        </mesh>
        {/* Marble Culinary Pass Counter */}
        <mesh position={[-0.45, 0.58, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.15, 10.4]} />
          <meshStandardMaterial color="#272220" roughness={0.3} metalness={0.35} />
        </mesh>
        {/* Brushed Copper Exhaust Hood */}
        <mesh position={[-0.2, 4.1, 0]}>
          <boxGeometry args={[1.6, 2.2, 8.8]} />
          <meshStandardMaterial color="#92400e" roughness={0.28} metalness={0.85} />
        </mesh>
        {/* Glowing Wood-Fired Hearth Opening */}
        <mesh position={[0.18, 1.85, 0]}>
          <boxGeometry args={[0.25, 1.15, 5.4]} />
          <meshStandardMaterial
            ref={hearthRef}
            color="#fb923c"
            emissive="#f97316"
            emissiveIntensity={isEvening ? 2.6 : 1.5}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* ─── CHAMPAGNE BAR WALL (x = -11.9) ───────────────────────────────── */}
      <group position={[-11.9, 0, 0.5]}>
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[0.45, 7.2, 19.8]} />
          <meshStandardMaterial color="#121015" roughness={0.75} metalness={0.2} />
        </mesh>
        {/* Backlit Amber Wine & Spirits Shelving */}
        {[-3.2, 0.4, 4.0].map((z) => (
          <mesh key={z} position={[0.28, 3.2, z]}>
            <boxGeometry args={[0.12, 4.2, 2.2]} />
            <meshStandardMaterial
              color="#78350f"
              emissive="#f59e0b"
              emissiveIntensity={isEvening ? 1.15 : 0.45}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* ─── SUSPENDED WARM BRASS PENDANT ORBS ────────────────────────────── */}
      {pendants.map(([px, py, pz], idx) => (
        <group key={idx} position={[px, py, pz]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 2.4, 8]} />
            <meshStandardMaterial color="#a16207" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#f59e0b"
              emissiveIntensity={isEvening ? 2.4 : 1.0}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
