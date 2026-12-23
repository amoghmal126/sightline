"use client";

import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { AtmosphereMode } from "@/types/booking";

export function SceneEffects({ atmosphere }: { atmosphere: AtmosphereMode }) {
  const isShowtime = atmosphere === "SHOWTIME";

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.0}
        luminanceSmoothing={0.28}
        intensity={isShowtime ? 0.72 : 0.34}
        radius={0.64}
      />
    </EffectComposer>
  );
}
