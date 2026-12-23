"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AtmosphereMode, VenueType } from "@/types/booking";

interface VenueLightingProps {
  venueType: VenueType;
  atmosphere: AtmosphereMode;
  accentColor: string;
}

export function VenueLighting({
  venueType,
  atmosphere,
  accentColor,
}: VenueLightingProps) {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const focalPointRef = useRef<THREE.PointLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);

  const isShowtime = atmosphere === "SHOWTIME";

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 3.8);

    const targetAmbient =
      venueType === "FINE_DINING"
        ? isShowtime
          ? 0.42
          : 1.05
        : isShowtime
        ? 0.34
        : 0.92;

    const targetKey =
      venueType === "FINE_DINING"
        ? isShowtime
          ? 0.68
          : 1.55
        : isShowtime
        ? 0.55
        : 1.45;

    const targetFill = isShowtime ? 0.35 : 0.72;
    const targetFocal =
      venueType === "FINE_DINING"
        ? isShowtime
          ? 52
          : 22
        : isShowtime
        ? 85
        : 32;
    const targetHemi = isShowtime ? 0.3 : 0.75;

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        targetAmbient,
        speed
      );
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        targetKey,
        speed
      );
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        targetFill,
        speed
      );
    }
    if (focalPointRef.current) {
      focalPointRef.current.intensity = THREE.MathUtils.lerp(
        focalPointRef.current.intensity,
        targetFocal,
        speed
      );
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        targetHemi,
        speed
      );
    }
  });

  const focalLightPos: [number, number, number] =
    venueType === "CONCERT_ARENA"
      ? [0, 11, -13]
      : venueType === "CINEMA_HALL"
      ? [0, 6.5, -10]
      : [10, 3.2, 0];

  const focalLightColor =
    venueType === "FINE_DINING" ? "#fb923c" : accentColor;

  return (
    <>
      <color attach="background" args={[isShowtime ? "#060609" : "#0b0b12"]} />
      <fog
        attach="fog"
        args={[
          isShowtime ? "#060609" : "#0b0b12",
          venueType === "CONCERT_ARENA" ? 45 : 28,
          venueType === "CONCERT_ARENA" ? 96 : 62,
        ]}
      />

      <ambientLight ref={ambientRef} intensity={0.65} color="#cbd5e1" />
      <hemisphereLight
        ref={hemiRef}
        args={[
          venueType === "FINE_DINING" ? "#fde68a" : "#bae6fd",
          "#09090b",
          0.5,
        ]}
      />

      <directionalLight
        ref={keyLightRef}
        position={[18, 28, 22]}
        intensity={1.1}
        color={venueType === "FINE_DINING" ? "#ffedd5" : "#e2e8f0"}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <directionalLight
        ref={fillLightRef}
        position={[-18, 16, -12]}
        intensity={0.5}
        color={venueType === "FINE_DINING" ? "#fbbf24" : "#38bdf8"}
      />

      {/* Primary Stage / Screen / Hearth Atmosphere Light */}
      <pointLight
        ref={focalPointRef}
        position={focalLightPos}
        intensity={45}
        distance={42}
        decay={1.8}
        color={focalLightColor}
      />

      {/* Dining warm ambient chandelier pool */}
      {venueType === "FINE_DINING" && (
        <pointLight
          position={[0, 5.2, 0]}
          intensity={isShowtime ? 28 : 16}
          distance={24}
          decay={1.7}
          color="#fbbf24"
        />
      )}
    </>
  );
}
