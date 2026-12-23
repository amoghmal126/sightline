"use client";

import { ComponentRef, useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import type { CameraMode, SeatDTO, VenueDTO } from "@/types/booking";

export interface CameraCommand {
  id: number;
  mode: CameraMode;
  camPos?: [number, number, number];
  target?: [number, number, number];
  seat?: SeatDTO | null;
}

interface CameraRigProps {
  venue: VenueDTO;
  command: CameraCommand;
}

export function CameraRig({ venue, command }: CameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const activeTimeline = useRef<gsap.core.Timeline | null>(null);

  const isFirstPerson = command.mode === "FIRST_PERSON" && Boolean(command.seat);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    // Kill any in-flight camera flight
    activeTimeline.current?.kill();

    let destPos: THREE.Vector3;
    let destTarget: THREE.Vector3;

    if (command.mode === "FIRST_PERSON" && command.seat) {
      const seat = command.seat;
      const eyeHeight = venue.type === "FINE_DINING" ? 1.24 : 1.18;
      const eye = new THREE.Vector3(seat.posX, seat.posY + eyeHeight, seat.posZ);
      const focal = new THREE.Vector3(seat.lookAtX, seat.lookAtY, seat.lookAtZ);
      const dir = focal.clone().sub(eye).normalize();

      // Place camera slightly behind eye pivot (0.14m) looking directly through eye toward stage/screen
      // so OrbitControls operates as a natural seated look-around head rig without clipping.
      destTarget = eye.clone();
      destPos = eye.clone().sub(dir.multiplyScalar(0.14));
    } else if (command.mode === "ZONE_FOCUS" && command.camPos && command.target) {
      destPos = new THREE.Vector3(...command.camPos);
      destTarget = new THREE.Vector3(...command.target);
    } else {
      destPos = new THREE.Vector3(
        venue.overviewCamX,
        venue.overviewCamY,
        venue.overviewCamZ
      );
      destTarget = new THREE.Vector3(
        venue.focalPointX,
        venue.focalPointY,
        venue.focalPointZ
      );
    }

    // Temporarily lift angle limits during flight so GSAP interpolation is unrestricted
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI - 0.05;
    controls.minDistance = 0.05;
    controls.maxDistance = 90;

    const tl = gsap.timeline({
      defaults: { duration: command.mode === "FIRST_PERSON" ? 1.15 : 0.95, ease: "power3.inOut" },
      onUpdate: () => {
        controls.update();
      },
      onComplete: () => {
        if (command.mode === "FIRST_PERSON" && command.seat) {
          // Lock into smooth seated look-around constraints
          const currentAzimuth = controls.getAzimuthalAngle();
          controls.minAzimuthAngle = currentAzimuth - Math.PI * 0.38;
          controls.maxAzimuthAngle = currentAzimuth + Math.PI * 0.38;
          controls.minPolarAngle = Math.PI * 0.3;
          controls.maxPolarAngle = Math.PI * 0.68;
          controls.minDistance = 0.14;
          controls.maxDistance = 0.14;
          controls.update();
        } else {
          controls.minAzimuthAngle = -Infinity;
          controls.maxAzimuthAngle = Infinity;
          controls.minPolarAngle = 0.12;
          controls.maxPolarAngle = Math.PI * 0.48;
          controls.minDistance = 5;
          controls.maxDistance = 68;
          controls.update();
        }
      },
    });

    tl.to(
      camera.position,
      {
        x: destPos.x,
        y: destPos.y,
        z: destPos.z,
      },
      0
    ).to(
      controls.target,
      {
        x: destTarget.x,
        y: destTarget.y,
        z: destTarget.z,
      },
      0
    );

    activeTimeline.current = tl;

    return () => {
      tl.kill();
    };
  }, [command, camera, venue]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      enablePan={!isFirstPerson}
      enableZoom={!isFirstPerson}
      rotateSpeed={isFirstPerson ? -0.45 : 0.65}
      zoomSpeed={0.85}
      panSpeed={0.75}
    />
  );
}
