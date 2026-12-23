"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  buildAuditoriumSeatGeometry,
  buildDiningBoothGeometry,
  buildDiningTable2Geometry,
  buildDiningTable4Geometry,
  buildDiningWindowGeometry,
} from "./geometry-utils";
import type { AtmosphereMode, SeatDTO, SeatType, VenueType } from "@/types/booking";

export interface HoverPayload {
  seat: SeatDTO;
  x: number;
  y: number;
}

interface InstancedSeatsProps {
  seats: SeatDTO[];
  venueType: VenueType;
  selectedSeatIds: Set<string>;
  hoveredSeatId: string | null;
  inspectedSeatId: string | null;
  firstPersonSeatId: string | null;
  heatmapEnabled: boolean;
  atmosphere: AtmosphereMode;
  onSeatHover: (payload: HoverPayload | null) => void;
  onSeatClick: (seat: SeatDTO) => void;
}

const COLOR_AVAILABLE = new THREE.Color("#38BDF8");
const COLOR_SELECTED = new THREE.Color("#C084FC");
const COLOR_HELD_ME = new THREE.Color("#A855F7");
const COLOR_HELD_OTHER = new THREE.Color("#FB923C");
const COLOR_SOLD = new THREE.Color("#27272A");
const COLOR_HOVER_TINT = new THREE.Color("#E0F2FE");
const COLOR_HEATMAP_SELECTED = new THREE.Color("#F5D0FE");
const COLOR_HEATMAP_SOLD = new THREE.Color("#18181B");
const COLOR_HEATMAP_HELD = new THREE.Color("#9A3412");

function resolveSeatColor(
  seat: SeatDTO,
  isSelected: boolean,
  isHovered: boolean,
  heatmapEnabled: boolean
): THREE.Color {
  const color = new THREE.Color();

  if (seat.status === "SOLD") {
    color.copy(heatmapEnabled ? COLOR_HEATMAP_SOLD : COLOR_SOLD);
    return color;
  }

  if (seat.status === "HELD_BY_OTHER") {
    color.copy(heatmapEnabled ? COLOR_HEATMAP_HELD : COLOR_HELD_OTHER);
    return color;
  }

  if (isSelected) {
    color.copy(heatmapEnabled ? COLOR_HEATMAP_SELECTED : COLOR_SELECTED);
    return color;
  }

  if (seat.status === "HELD_BY_ME") {
    color.copy(COLOR_HELD_ME);
    return color;
  }

  if (heatmapEnabled) {
    color.set(seat.tierColor);
  } else {
    color.copy(COLOR_AVAILABLE);
  }

  if (isHovered) {
    color.lerp(COLOR_HOVER_TINT, 0.42);
  }

  return color;
}

interface BucketProps {
  geometry: THREE.BufferGeometry;
  seats: SeatDTO[];
  selectedSeatIds: Set<string>;
  hoveredSeatId: string | null;
  firstPersonSeatId: string | null;
  heatmapEnabled: boolean;
  isDining: boolean;
  onSeatHover: (payload: HoverPayload | null) => void;
  onSeatClick: (seat: SeatDTO) => void;
}

function InstancedSeatBucket({
  geometry,
  seats,
  selectedSeatIds,
  hoveredSeatId,
  firstPersonSeatId,
  heatmapEnabled,
  isDining,
  onSeatHover,
  onSeatClick,
}: BucketProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || seats.length === 0) return;

    seats.forEach((seat, index) => {
      const isSelected = selectedSeatIds.has(seat.id);
      const isHovered = hoveredSeatId === seat.id;
      const isSeatedHere = !isDining && firstPersonSeatId === seat.id;

      dummy.position.set(seat.posX, seat.posY + (isHovered && !isSeatedHere ? 0.08 : 0), seat.posZ);
      dummy.rotation.set(0, seat.rotY, 0);

      if (isSeatedHere) {
        dummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        const s = isHovered ? 1.07 : isSelected ? 1.04 : 1.0;
        dummy.scale.set(s, s, s);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);

      const color = resolveSeatColor(seat, isSelected, isHovered, heatmapEnabled);
      mesh.setColorAt(index, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.computeBoundingSphere();
  }, [
    seats,
    selectedSeatIds,
    hoveredSeatId,
    firstPersonSeatId,
    heatmapEnabled,
    isDining,
    dummy,
  ]);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const seat = seats[e.instanceId];
    if (!seat) return;
    document.body.style.cursor = seat.status === "SOLD" ? "not-allowed" : "pointer";
    onSeatHover({ seat, x: e.clientX, y: e.clientY });
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "auto";
    onSeatHover(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const seat = seats[e.instanceId];
    if (!seat) return;
    onSeatClick(seat);
  };

  if (seats.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, seats.length]}
      castShadow
      receiveShadow
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <meshStandardMaterial
        color="#ffffff"
        roughness={isDining ? 0.42 : 0.52}
        metalness={isDining ? 0.24 : 0.18}
      />
    </instancedMesh>
  );
}

/**
 * Animated hover ring + selected seat accent rings + warm dining table candles.
 */
function SeatOverlays({
  seats,
  selectedSeatIds,
  hoveredSeatId,
  inspectedSeatId,
  firstPersonSeatId,
  isDining,
  atmosphere,
}: {
  seats: SeatDTO[];
  selectedSeatIds: Set<string>;
  hoveredSeatId: string | null;
  inspectedSeatId: string | null;
  firstPersonSeatId: string | null;
  isDining: boolean;
  atmosphere: AtmosphereMode;
}) {
  const hoverRingRef = useRef<THREE.Mesh>(null);
  const candleMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const hoveredSeat = useMemo(
    () => seats.find((s) => s.id === hoveredSeatId) ?? null,
    [seats, hoveredSeatId]
  );

  const highlightedSeats = useMemo(
    () =>
      seats.filter(
        (s) =>
          (selectedSeatIds.has(s.id) || s.id === inspectedSeatId) &&
          s.id !== firstPersonSeatId
      ),
    [seats, selectedSeatIds, inspectedSeatId, firstPersonSeatId]
  );

  // Place warm glowing candle gems on every dining table via a single InstancedMesh
  useLayoutEffect(() => {
    if (!isDining || !candleMeshRef.current) return;
    seats.forEach((seat, idx) => {
      dummy.position.set(seat.posX, seat.posY + 0.88, seat.posZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      candleMeshRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    candleMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [isDining, seats, dummy]);

  useFrame(({ clock }) => {
    if (hoverRingRef.current) {
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 6) * 0.08;
      hoverRingRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const ringInner = isDining ? 0.92 : 0.42;
  const ringOuter = isDining ? 1.08 : 0.54;

  return (
    <group>
      {/* Hover ring halo */}
      {hoveredSeat && hoveredSeat.id !== firstPersonSeatId && (
        <mesh
          ref={hoverRingRef}
          position={[hoveredSeat.posX, hoveredSeat.posY + 0.05, hoveredSeat.posZ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[ringInner, ringOuter, 32]} />
          <meshBasicMaterial
            color="#E0F2FE"
            transparent
            opacity={0.95}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Selected / Inspected seat radiant base beacons */}
      {highlightedSeats.map((seat) => {
        const isSelected = selectedSeatIds.has(seat.id);
        return (
          <mesh
            key={seat.id}
            position={[seat.posX, seat.posY + 0.04, seat.posZ]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[ringInner * 0.95, ringOuter * 1.05, 32]} />
            <meshBasicMaterial
              color={isSelected ? "#C084FC" : "#38BDF8"}
              transparent
              opacity={isSelected ? 0.95 : 0.7}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}

      {/* Warm tabletop candlelight accents for Fine Dining */}
      {isDining && seats.length > 0 && (
        <instancedMesh ref={candleMeshRef} args={[undefined, undefined, seats.length]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial
            color="#fef3c7"
            emissive="#f59e0b"
            emissiveIntensity={atmosphere === "SHOWTIME" ? 3.2 : 1.1}
            toneMapped={false}
          />
        </instancedMesh>
      )}
    </group>
  );
}

export function InstancedSeats({
  seats,
  venueType,
  selectedSeatIds,
  hoveredSeatId,
  inspectedSeatId,
  firstPersonSeatId,
  heatmapEnabled,
  atmosphere,
  onSeatHover,
  onSeatClick,
}: InstancedSeatsProps) {
  const isDining = venueType === "FINE_DINING";

  // Split dining seats into 4 procedural table archetypes; arena/cinema stay a single 1-draw-call bucket
  const buckets = useMemo(() => {
    if (!isDining) {
      return [
        {
          key: "auditorium",
          geometry: buildAuditoriumSeatGeometry(),
          items: seats,
        },
      ];
    }

    const byType: Record<SeatType, SeatDTO[]> = {
      STANDARD: [],
      VIP: [],
      FLOOR: [],
      SWEET_SPOT: [],
      BALCONY: [],
      TABLE_2: [],
      TABLE_4: [],
      BOOTH: [],
      WINDOW: [],
    };
    seats.forEach((s) => byType[s.seatType].push(s));

    return [
      { key: "window", geometry: buildDiningWindowGeometry(), items: byType.WINDOW },
      { key: "table2", geometry: buildDiningTable2Geometry(), items: byType.TABLE_2 },
      { key: "table4", geometry: buildDiningTable4Geometry(), items: byType.TABLE_4 },
      { key: "booth", geometry: buildDiningBoothGeometry(), items: byType.BOOTH },
    ].filter((b) => b.items.length > 0);
  }, [seats, isDining]);

  return (
    <group>
      {buckets.map((bucket) => (
        <InstancedSeatBucket
          key={bucket.key}
          geometry={bucket.geometry}
          seats={bucket.items}
          selectedSeatIds={selectedSeatIds}
          hoveredSeatId={hoveredSeatId}
          firstPersonSeatId={firstPersonSeatId}
          heatmapEnabled={heatmapEnabled}
          isDining={isDining}
          onSeatHover={onSeatHover}
          onSeatClick={onSeatClick}
        />
      ))}
      <SeatOverlays
        seats={seats}
        selectedSeatIds={selectedSeatIds}
        hoveredSeatId={hoveredSeatId}
        inspectedSeatId={inspectedSeatId}
        firstPersonSeatId={firstPersonSeatId}
        isDining={isDining}
        atmosphere={atmosphere}
      />
    </group>
  );
}
