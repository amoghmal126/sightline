"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AtmosphereMode } from "@/types/booking";

export interface ProceduralVenueProps {
  atmosphere: AtmosphereMode;
  accentColor: string;
}

/**
 * Curved stadium tier arch slab matching venue-generators.ts arc coordinates.
 */
function CurvedTierSlab({
  radiusInner,
  radiusOuter,
  y,
  height,
  startDeg,
  endDeg,
  color = "#13131b",
}: {
  radiusInner: number;
  radiusOuter: number;
  y: number;
  height: number;
  startDeg: number;
  endDeg: number;
  color?: string;
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const segments = 36;

    // In Shape 2D (x, y) mapped later to XZ via rotateX(PI/2), map angle theta where x=sin(t)*r, z=cos(t)*r
    for (let i = 0; i <= segments; i++) {
      const t = startRad + (i / segments) * (endRad - startRad);
      const x = Math.sin(t) * radiusOuter;
      const z = Math.cos(t) * radiusOuter;
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    }
    for (let i = segments; i >= 0; i--) {
      const t = startRad + (i / segments) * (endRad - startRad);
      const x = Math.sin(t) * radiusInner;
      const z = Math.cos(t) * radiusInner;
      shape.lineTo(x, -z);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 24,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [radiusInner, radiusOuter, height, startDeg, endDeg]);

  return (
    <mesh geometry={geometry} position={[0, y - height, -6]} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.78} metalness={0.22} />
    </mesh>
  );
}

export function ConcertArenaVenue({ atmosphere, accentColor }: ProceduralVenueProps) {
  const isShowtime = atmosphere === "SHOWTIME";
  const ledScreenRef = useRef<THREE.MeshStandardMaterial>(null);
  const beamGroupRef = useRef<THREE.Group>(null);
  const accent = useMemo(() => new THREE.Color(accentColor), [accentColor]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ledScreenRef.current) {
      const baseIntensity = isShowtime ? 2.1 : 1.05;
      ledScreenRef.current.emissiveIntensity = baseIntensity + Math.sin(t * 1.4) * 0.25;
    }
    if (beamGroupRef.current) {
      beamGroupRef.current.rotation.y = Math.sin(t * 0.45) * 0.14;
    }
  });

  // Lower bowl 5 stepped concentric risers
  const lowerTiers = [0, 1, 2, 3, 4].map((idx) => ({
    rIn: 13.6 + idx * 1.65,
    rOut: 15.35 + idx * 1.65,
    y: 1.35 + idx * 0.85,
  }));

  // VIP Mezzanine 2 tiers
  const mezzTiers = [0, 1].map((idx) => ({
    rIn: 23.5 + idx * 1.65,
    rOut: 25.35 + idx * 1.65,
    y: 7.1 + idx * 0.85,
  }));

  // Upper Balcony 4 tiers
  const upperTiers = [0, 1, 2, 3].map((idx) => ({
    rIn: 27.5 + idx * 1.65,
    rOut: 29.35 + idx * 1.65,
    y: 10.1 + idx * 0.95,
  }));

  return (
    <group>
      {/* Main Arena Obsidian Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[46, 72]} />
        <meshStandardMaterial color="#0c0c12" roughness={0.65} metalness={0.35} />
      </mesh>

      {/* Architectural Arena Outer Wall Shell */}
      <mesh position={[0, 11, 2]}>
        <cylinderGeometry args={[43, 43, 24, 64, 1, true]} />
        <meshStandardMaterial
          color="#0a0a0f"
          roughness={0.9}
          metalness={0.15}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Subtle glowing floor pit perimeter */}
      <mesh position={[0, 0.02, -3.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[8.9, 9.05, 48]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={isShowtime ? 0.55 : 0.25}
          toneMapped={false}
        />
      </mesh>

      {/* ─── MAIN CONCERT STAGE & THRUST APRON ───────────────────────────── */}
      <group position={[0, 0, -16]}>
        {/* Main stage deck */}
        <mesh position={[0, 0.8, 0]} receiveShadow castShadow>
          <boxGeometry args={[22, 1.6, 9.5]} />
          <meshStandardMaterial color="#14141d" roughness={0.4} metalness={0.55} />
        </mesh>

        {/* Stage front glowing neon trim */}
        <mesh position={[0, 1.62, 4.76]}>
          <boxGeometry args={[22.1, 0.11, 0.14]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={isShowtime ? 2.4 : 1.1}
            toneMapped={false}
          />
        </mesh>

        {/* Extended thrust catwalk toward Floor Pit */}
        <mesh position={[0, 0.72, 6.4]} receiveShadow>
          <boxGeometry args={[4.4, 1.44, 4.4]} />
          <meshStandardMaterial color="#171722" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.46, 8.61]}>
          <boxGeometry args={[4.45, 0.09, 0.12]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={isShowtime ? 2.5 : 1.1}
            toneMapped={false}
          />
        </mesh>

        {/* Center Monumental LED Stage Backdrop */}
        <mesh position={[0, 6.2, -3.4]}>
          <boxGeometry args={[14.5, 7.6, 0.35]} />
          <meshStandardMaterial
            ref={ledScreenRef}
            color="#1e1b4b"
            emissive={accent}
            emissiveIntensity={isShowtime ? 2.1 : 1.0}
            roughness={0.2}
            metalness={0.4}
            toneMapped={false}
          />
        </mesh>

        {/* Flanking Vertical Wing LED Screens */}
        {[-9.5, 9.5].map((x) => (
          <mesh key={x} position={[x, 5.8, -2.0]} rotation={[0, x < 0 ? 0.28 : -0.28, 0]}>
            <boxGeometry args={[3.4, 6.8, 0.28]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive="#38BDF8"
              emissiveIntensity={isShowtime ? 1.85 : 0.85}
              toneMapped={false}
            />
          </mesh>
        ))}

        {/* Overhead Truss Lighting Rig */}
        <group position={[0, 12.6, 1.2]}>
          {/* Horizontal crossbars */}
          <mesh>
            <boxGeometry args={[21, 0.42, 0.42]} />
            <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 3.2]}>
            <boxGeometry args={[17, 0.36, 0.36]} />
            <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Vertical support towers */}
          {[-10.4, 10.4].map((x) => (
            <mesh key={x} position={[x, -5.5, -1.2]}>
              <boxGeometry args={[0.55, 11.4, 0.55]} />
              <meshStandardMaterial color="#1f1f26" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}

          {/* Glowing Stage Spot Fixtures */}
          {[-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((x, idx) => (
            <mesh key={x} position={[x, -0.35, 1.5]}>
              <cylinderGeometry args={[0.26, 0.34, 0.45, 12]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive={idx % 2 === 0 ? accentColor : "#38BDF8"}
                emissiveIntensity={isShowtime ? 3.2 : 1.1}
                toneMapped={false}
              />
            </mesh>
          ))}

          {/* Subtle Volumetric Concert Light Cones */}
          <group ref={beamGroupRef} position={[0, -0.6, 1.5]}>
            {[-6, -2, 2, 6].map((x, idx) => (
              <mesh
                key={x}
                position={[x, -5.4, 1.6]}
                rotation={[0.28, 0, x * -0.025]}
              >
                <coneGeometry args={[2.8, 11.5, 20, 1, true]} />
                <meshBasicMaterial
                  color={idx % 2 === 0 ? accentColor : "#38BDF8"}
                  transparent
                  opacity={isShowtime ? 0.085 : 0.02}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        </group>
      </group>

      {/* ─── CURVED BOWL TIERS ────────────────────────────────────────────── */}
      {lowerTiers.map((t, i) => (
        <CurvedTierSlab
          key={`lower-${i}`}
          radiusInner={t.rIn}
          radiusOuter={t.rOut}
          y={t.y}
          height={0.85}
          startDeg={-70}
          endDeg={70}
          color={i % 2 === 0 ? "#13131b" : "#161620"}
        />
      ))}

      {/* VIP Mezzanine Deck + Glowing Front Edge */}
      {mezzTiers.map((t, i) => (
        <CurvedTierSlab
          key={`mezz-${i}`}
          radiusInner={t.rIn}
          radiusOuter={t.rOut}
          y={t.y}
          height={0.85}
          startDeg={-38}
          endDeg={38}
          color="#171724"
        />
      ))}
      <CurvedTierSlab
        radiusInner={23.25}
        radiusOuter={23.5}
        y={7.65}
        height={0.7}
        startDeg={-38}
        endDeg={38}
        color="#2e1065"
      />

      {/* Upper Balcony Deck */}
      {upperTiers.map((t, i) => (
        <CurvedTierSlab
          key={`upper-${i}`}
          radiusInner={t.rIn}
          radiusOuter={t.rOut}
          y={t.y}
          height={0.95}
          startDeg={-60}
          endDeg={60}
          color={i % 2 === 0 ? "#12121a" : "#151520"}
        />
      ))}
    </group>
  );
}
