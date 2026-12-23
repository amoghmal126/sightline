"use client";

import { Suspense } from "react";
import { useGLTF } from "@react-three/drei";
import { ConcertArenaVenue } from "./venues/ConcertArenaVenue";
import { CinemaHallVenue } from "./venues/CinemaHallVenue";
import { FineDiningVenue } from "./venues/FineDiningVenue";
import type { AtmosphereMode, VenueDTO } from "@/types/booking";

function DracoGlbVenue({ url }: { url: string }) {
  // Clean swap-in adapter for custom Draco-compressed Blender .glb venue models
  const gltf = useGLTF(url, true);
  return <primitive object={gltf.scene} />;
}

interface VenueModelSwitchProps {
  venue: VenueDTO;
  atmosphere: AtmosphereMode;
  accentColor: string;
}

export function VenueModelSwitch({
  venue,
  atmosphere,
  accentColor,
}: VenueModelSwitchProps) {
  if (venue.glbUrl) {
    return (
      <Suspense fallback={null}>
        <DracoGlbVenue url={venue.glbUrl} />
      </Suspense>
    );
  }

  switch (venue.type) {
    case "CONCERT_ARENA":
      return <ConcertArenaVenue atmosphere={atmosphere} accentColor={accentColor} />;
    case "CINEMA_HALL":
      return (
        <CinemaHallVenue
          atmosphere={atmosphere}
          accentColor={accentColor}
          metadata={venue.metadata}
        />
      );
    case "FINE_DINING":
      return <FineDiningVenue atmosphere={atmosphere} />;
  }
}
