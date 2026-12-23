import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

function normalizeForMerge(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (!nonIndexed.getAttribute("normal")) {
    nonIndexed.computeVertexNormals();
  }
  // Keep only position and normal so all merged parts share identical attribute layout
  for (const attr of Object.keys(nonIndexed.attributes)) {
    if (attr !== "position" && attr !== "normal") {
      nonIndexed.deleteAttribute(attr);
    }
  }
  return nonIndexed;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map(normalizeForMerge);
  const merged = mergeGeometries(normalized, false);
  parts.forEach((p) => p.dispose());
  normalized.forEach((n) => n.dispose());
  if (!merged) {
    return new THREE.BoxGeometry(0.6, 0.7, 0.6);
  }
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Contoured modern auditorium/arena/cinema seat (origin at floor y = 0, facing +Z).
 */
export function buildAuditoriumSeatGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Pedestal base
  const base = new THREE.BoxGeometry(0.32, 0.28, 0.28);
  base.translate(0, 0.14, 0);
  parts.push(base);

  // Plush seat cushion
  const cushion = new THREE.BoxGeometry(0.66, 0.14, 0.56);
  cushion.translate(0, 0.34, 0.04);
  parts.push(cushion);

  // Ergonomic angled backrest (behind seat pan at -Z, facing +Z)
  const backrest = new THREE.BoxGeometry(0.64, 0.62, 0.13);
  backrest.rotateX(-0.14);
  backrest.translate(0, 0.68, -0.22);
  parts.push(backrest);

  // Headrest lip
  const headrest = new THREE.BoxGeometry(0.54, 0.12, 0.14);
  headrest.translate(0, 0.99, -0.25);
  parts.push(headrest);

  // Left & Right sleek armrests
  const armL = new THREE.BoxGeometry(0.08, 0.22, 0.52);
  armL.translate(-0.35, 0.49, 0.02);
  parts.push(armL);

  const armR = new THREE.BoxGeometry(0.08, 0.22, 0.52);
  armR.translate(0.35, 0.49, 0.02);
  parts.push(armR);

  return mergeParts(parts);
}

/**
 * Fine Dining Archetype 1: Round Bistro 2-Top with 2 sculpted chairs
 */
export function buildDiningTable2Geometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Pedestal foot + stem
  const foot = new THREE.CylinderGeometry(0.34, 0.38, 0.05, 16);
  foot.translate(0, 0.025, 0);
  parts.push(foot);

  const stem = new THREE.CylinderGeometry(0.06, 0.07, 0.72, 12);
  stem.translate(0, 0.38, 0);
  parts.push(stem);

  // Round tabletop
  const top = new THREE.CylinderGeometry(0.58, 0.56, 0.07, 22);
  top.translate(0, 0.75, 0);
  parts.push(top);

  // Two opposing chairs
  [-0.86, 0.86].forEach((offsetX) => {
    const dir = offsetX > 0 ? -1 : 1;
    const seat = new THREE.BoxGeometry(0.46, 0.09, 0.46);
    seat.translate(offsetX, 0.44, 0);
    parts.push(seat);

    const leg = new THREE.CylinderGeometry(0.05, 0.14, 0.42, 10);
    leg.translate(offsetX, 0.21, 0);
    parts.push(leg);

    const back = new THREE.BoxGeometry(0.09, 0.46, 0.46);
    back.translate(offsetX - dir * 0.21, 0.69, 0);
    parts.push(back);
  });

  return mergeParts(parts);
}

/**
 * Fine Dining Archetype 2: Window Panoramic 2-Top (angled side-by-side lounge view)
 */
export function buildDiningWindowGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const foot = new THREE.BoxGeometry(0.92, 0.06, 0.44);
  foot.translate(0, 0.03, 0);
  parts.push(foot);

  const stem = new THREE.BoxGeometry(0.14, 0.72, 0.14);
  stem.translate(0, 0.39, 0);
  parts.push(stem);

  const top = new THREE.BoxGeometry(1.32, 0.08, 0.78);
  top.translate(0, 0.76, 0);
  parts.push(top);

  // Two plush chairs flanking sides angled subtly toward window (-Z)
  [-0.92, 0.92].forEach((offsetX) => {
    const seat = new THREE.BoxGeometry(0.5, 0.11, 0.5);
    seat.translate(offsetX, 0.44, 0.08);
    parts.push(seat);

    const base = new THREE.CylinderGeometry(0.06, 0.16, 0.42, 10);
    base.translate(offsetX, 0.21, 0.08);
    parts.push(base);

    const back = new THREE.BoxGeometry(0.1, 0.48, 0.5);
    back.translate(offsetX + (offsetX > 0 ? 0.22 : -0.22), 0.7, 0.08);
    parts.push(back);
  });

  return mergeParts(parts);
}

/**
 * Fine Dining Archetype 3: Main Salon 4-Top Rectangular Table + 4 chairs
 */
export function buildDiningTable4Geometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Double legs
  [-0.55, 0.55].forEach((lx) => {
    const leg = new THREE.CylinderGeometry(0.06, 0.08, 0.74, 10);
    leg.translate(lx, 0.37, 0);
    parts.push(leg);
  });

  // Spacious rectangular tabletop
  const top = new THREE.BoxGeometry(1.75, 0.08, 1.05);
  top.translate(0, 0.76, 0);
  parts.push(top);

  // 4 chairs (2 north, 2 south)
  const chairPositions: Array<[number, number, number]> = [
    [-0.45, -0.82, -1],
    [0.45, -0.82, -1],
    [-0.45, 0.82, 1],
    [0.45, 0.82, 1],
  ];
  chairPositions.forEach(([cx, cz, zSign]) => {
    const seat = new THREE.BoxGeometry(0.46, 0.09, 0.46);
    seat.translate(cx, 0.44, cz);
    parts.push(seat);

    const base = new THREE.CylinderGeometry(0.05, 0.14, 0.42, 8);
    base.translate(cx, 0.21, cz);
    parts.push(base);

    const back = new THREE.BoxGeometry(0.46, 0.44, 0.09);
    back.translate(cx, 0.68, cz + zSign * 0.2);
    parts.push(back);
  });

  return mergeParts(parts);
}

/**
 * Fine Dining Archetype 4: Elevated Velvet Banquette Booth (seats up to 6)
 */
export function buildDiningBoothGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Central dining table
  const stem = new THREE.CylinderGeometry(0.1, 0.22, 0.72, 12);
  stem.translate(0, 0.36, -0.15);
  parts.push(stem);

  const top = new THREE.BoxGeometry(1.8, 0.09, 1.05);
  top.translate(0, 0.76, -0.15);
  parts.push(top);

  // Wrap-around U-shaped banquette bench
  const backSeat = new THREE.BoxGeometry(2.65, 0.44, 0.62);
  backSeat.translate(0, 0.22, 0.72);
  parts.push(backSeat);

  const backWall = new THREE.BoxGeometry(2.75, 1.05, 0.22);
  backWall.translate(0, 0.525, 1.02);
  parts.push(backWall);

  [-1.24, 1.24].forEach((sx) => {
    const wingSeat = new THREE.BoxGeometry(0.52, 0.44, 1.48);
    wingSeat.translate(sx, 0.22, 0.02);
    parts.push(wingSeat);

    const wingWall = new THREE.BoxGeometry(0.2, 0.96, 1.62);
    wingWall.translate(sx + (sx > 0 ? 0.2 : -0.2), 0.48, 0.06);
    parts.push(wingWall);
  });

  return mergeParts(parts);
}
