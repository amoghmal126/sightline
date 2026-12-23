"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { VenueLighting } from "./VenueLighting";
import { VenueModelSwitch } from "./VenueModelSwitch";
import { InstancedSeats, type HoverPayload } from "./InstancedSeats";
import { CameraRig, type CameraCommand } from "./CameraRig";
import { SceneEffects } from "./SceneEffects";
import type { AtmosphereMode, SeatDTO, VenueDTO } from "@/types/booking";

interface VenueCanvasProps {
  venue: VenueDTO;
  seats: SeatDTO[];
  accentColor: string;
  atmosphere: AtmosphereMode;
  heatmapEnabled: boolean;
  selectedSeatIds: Set<string>;
  hoveredSeatId: string | null;
  inspectedSeatId: string | null;
  firstPersonSeatId: string | null;
  cameraCommand: CameraCommand;
  onSeatHover: (payload: HoverPayload | null) => void;
  onSeatClick: (seat: SeatDTO) => void;
}

export function VenueCanvas({
  venue,
  seats,
  accentColor,
  atmosphere,
  heatmapEnabled,
  selectedSeatIds,
  hoveredSeatId,
  inspectedSeatId,
  firstPersonSeatId,
  cameraCommand,
  onSeatHover,
  onSeatClick,
}: VenueCanvasProps) {
  return (
    <div className="fixed inset-0 h-screen w-screen bg-[#09090B]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: [venue.overviewCamX, venue.overviewCamY, venue.overviewCamZ],
          fov: 50,
          near: 0.08,
          far: 180,
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onPointerMissed={() => onSeatHover(null)}
      >
        <Suspense fallback={null}>
          <VenueLighting
            venueType={venue.type}
            atmosphere={atmosphere}
            accentColor={accentColor}
          />
          <VenueModelSwitch
            venue={venue}
            atmosphere={atmosphere}
            accentColor={accentColor}
          />
          <InstancedSeats
            seats={seats}
            venueType={venue.type}
            selectedSeatIds={selectedSeatIds}
            hoveredSeatId={hoveredSeatId}
            inspectedSeatId={inspectedSeatId}
            firstPersonSeatId={firstPersonSeatId}
            heatmapEnabled={heatmapEnabled}
            atmosphere={atmosphere}
            onSeatHover={onSeatHover}
            onSeatClick={onSeatClick}
          />
          <CameraRig venue={venue} command={cameraCommand} />
          <SceneEffects atmosphere={atmosphere} />
        </Suspense>
      </Canvas>
    </div>
  );
}
