import * as THREE from 'three';
import type { Station } from '../state/store.ts';

/**
 * World layout: the vitrine (avatar) sits at the origin; the nine project stages stand on
 * one circular rail around a shared centre. The camera always travels along that rail, so
 * every move between "held shots" reads as one continuous space.
 */
export const RAIL_CENTER = new THREE.Vector3(0, 0, -9);
export const RAIL_RADIUS = 9;
const FIRST_ANGLE = 0.78;
const STEP = 0.52;

export function stationAngle(station: Station, slugs: readonly string[]): number {
  if (station.kind === 'avatar') return 0;
  const i = Math.max(0, slugs.indexOf(station.slug));
  return FIRST_ANGLE + i * STEP;
}

export function onRail(angle: number, radius: number, y = 0, out = new THREE.Vector3()): THREE.Vector3 {
  return out.set(
    RAIL_CENTER.x + Math.sin(angle) * radius,
    RAIL_CENTER.y + y,
    RAIL_CENTER.z + Math.cos(angle) * radius
  );
}

/** Half extents of what must stay in frame for each station kind (world units). */
export const FRAME = {
  avatar: { w: 0.66, h: 0.9, lookY: -0.04 },
  stage: { w: 2.35, h: 1.62, lookY: 1.1 },
};

/** Camera distance so a box of half-size (w, h) fits a camera with this fov/aspect. */
export function fitDistance(halfW: number, halfH: number, fovDeg: number, aspect: number, margin = 1.06): number {
  const t = Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
  const byH = halfH / t;
  const byW = halfW / (t * aspect);
  return Math.max(byH, byW) * margin;
}
