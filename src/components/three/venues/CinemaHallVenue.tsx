"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AtmosphereMode, VenueMetadata } from "@/types/booking";

interface CinemaHallVenueProps {
  atmosphere: AtmosphereMode;
  accentColor: string;
  metadata: VenueMetadata | null;
}

/**
 * Generates an atmospheric procedural cinema projection texture (deep cosmic IMAX frame)
 * so the curved screen glows vividly without relying on external URLs.
 */
function useCinemaScreenTexture(accentColor: string): THREE.CanvasTexture | null {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Deep cinematic gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, 1024, 512);
    bg.addColorStop(0, "#050714");
    bg.addColorStop(0.45, "#0c1b33");
    bg.addColorStop(0.75, "#191032");
    bg.addColorStop(1, "#050711");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Anamorphic glowing planetary ring / horizon
    const glow = ctx.createRadialGradient(512, 265, 24, 512, 265, 360);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.14, accentColor);
    glow.addColorStop(0.42, "rgba(56, 189, 248, 0.35)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle cinema horizon flare
    const flare = ctx.createLinearGradient(100, 265, 924, 265);
    flare.addColorStop(0, "rgba(56,189,248,0)");
    flare.addColorStop(0.5, "rgba(224,242,254,0.85)");
    flare.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = flare;
    ctx.fillRect(80, 261, 864, 8);

    // Dark event-horizon core circle
    ctx.beginPath();
    ctx.arc(512, 265, 62, 0, Math.PI * 2);
    ctx.fillStyle = "#04060d";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(186, 230, 253, 0.9)";
    ctx.stroke();

    // Letterbox bars + IMAX 70MM calibration watermark
    ctx.fillStyle = "rgba(4,4,8,0.88)";
    ctx.fillRect(0, 0, 1024, 38);
    ctx.fillRect(0, 474, 1024, 38);
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.font = "600 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("LUMIÈRE GRAND IMAX · 70MM DUAL-LASER · DOLBY ATMOS CALIBRATED", 512, 498);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [accentColor]);
}

export function CinemaHallVenue({
  atmosphere,
  accentColor,
  metadata,
}: CinemaHallVenueProps) {
  const isShowtime = atmosphere === "SHOWTIME";
  const screenTexture = useCinemaScreenTexture(accentColor);
  const sweetSpotRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (sweetSpotRef.current) {
      const t = clock.getElapsedTime();
      sweetSpotRef.current.opacity =
        (isShowtime ? 0.55 : 0.38) + Math.sin(t * 2.2) * 0.14;
    }
  });

  // Curved IMAX screen geometry facing +Z (concave inner wall of cylinder centered at z = +18.5)
  const screenGeometry = useMemo(() => {
    const radius = 32;
    const arc = 0.65; // ~20.8m wide
    const geo = new THREE.CylinderGeometry(
      radius,
      radius,
      9.4,
      48,
      1,
      true,
      Math.PI - arc / 2,
      arc
    );
    return geo;
  }, []);

  const sweet = metadata?.sweetSpotBounds ?? {
    x: 0,
    y: 2.95,
    z: 0.92,
    width: 8.8,
    depth: 6.4,
  };

  return (
    <group>
      {/* Main Hall Floor */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 34]} />
        <meshStandardMaterial color="#0b0b11" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Sloped Stadium Risers matching rows A..H */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((rIdx) => {
        const z = -5.2 + rIdx * 1.75 + (rIdx >= 6 ? 0.4 : 0);
        const y = 0.55 + rIdx * 0.68 + (rIdx >= 6 ? 0.35 : 0);
        return (
          <group key={rIdx}>
            <mesh position={[0, y / 2, z]} receiveShadow>
              <boxGeometry args={[21.8, y, 1.78]} />
              <meshStandardMaterial
                color={rIdx % 2 === 0 ? "#12121a" : "#151520"}
                roughness={0.82}
                metalness={0.18}
              />
            </mesh>
            {/* Glowing Recessed Aisle Step Guides */}
            {[-4.45, 4.45].map((aisleX) => (
              <mesh key={aisleX} position={[aisleX, y + 0.02, z - 0.85]}>
                <boxGeometry args={[0.72, 0.04, 0.06]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={isShowtime ? 2.2 : 0.8}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* ─── CURVED IMAX SCREEN ───────────────────────────────────────────── */}
      <group position={[0, 5.15, 18.2]}>
        <mesh geometry={screenGeometry}>
          <meshStandardMaterial
            map={screenTexture ?? undefined}
            emissive="#ffffff"
            emissiveMap={screenTexture ?? undefined}
            emissiveIntensity={isShowtime ? 1.45 : 0.72}
            roughness={0.35}
            side={THREE.BackSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Screen Lower Stage Apron */}
      <mesh position={[0, 0.25, -13.6]}>
        <boxGeometry args={[22, 0.5, 2.2]} />
        <meshStandardMaterial color="#0e0e14" roughness={0.6} metalness={0.4} />
      </mesh>

      {/* ─── ACOUSTIC SIDEWALLS & COVE SCONCES ────────────────────────────── */}
      {[-11.2, 11.2].map((wallX) => (
        <group key={wallX} position={[wallX, 0, 0]}>
          <mesh position={[0, 5.8, -1.5]}>
            <boxGeometry args={[0.5, 12.2, 28]} />
            <meshStandardMaterial color="#0d0d14" roughness={0.88} metalness={0.12} />
          </mesh>
          {/* Ribbed Acoustic Columns + Warm Recessed Light Strips */}
          {[-9, -5, -1, 3, 7].map((z) => (
            <group key={z} position={[wallX < 0 ? 0.32 : -0.32, 5.2, z]}>
              <mesh>
                <boxGeometry args={[0.32, 9.2, 0.7]} />
                <meshStandardMaterial color="#171722" roughness={0.7} metalness={0.25} />
              </mesh>
              <mesh position={[wallX < 0 ? 0.17 : -0.17, 0.4, 0]}>
                <boxGeometry args={[0.05, 5.8, 0.09]} />
                <meshStandardMaterial
                  color="#F59E0B"
                  emissive="#F59E0B"
                  emissiveIntensity={isShowtime ? 0.35 : 1.75}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Dark Rear Projection Wall */}
      <mesh position={[0, 6.2, 11.2]}>
        <boxGeometry args={[23, 12.6, 0.6]} />
        <meshStandardMaterial color="#0b0b11" roughness={0.9} />
      </mesh>
      {/* Projector Lens Glint */}
      <mesh position={[0, 8.8, 10.85]}>
        <boxGeometry args={[1.4, 0.48, 0.12]} />
        <meshStandardMaterial
          color="#e0f2fe"
          emissive="#38BDF8"
          emissiveIntensity={isShowtime ? 2.8 : 0.6}
          toneMapped={false}
        />
      </mesh>

      {/* ─── ACOUSTIC SWEET SPOT HOLOGRAPHIC ZONE INDICATOR ──────────────── */}
      <group
        position={[sweet.x, sweet.y, sweet.z]}
        rotation={[-0.36, 0, 0]}
      >
        {/* Soft glowing translucent perimeter frame */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
          <ringGeometry args={[4.45, 4.62, 64]} />
          <meshBasicMaterial
            ref={sweetSpotRef}
            color="#22D3EE"
            transparent
            opacity={0.48}
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <circleGeometry args={[4.45, 64]} />
          <meshBasicMaterial
            color="#22D3EE"
            transparent
            opacity={isShowtime ? 0.075 : 0.045}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
