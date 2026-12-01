import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useApp, selectReducedMotion } from '../state/store.ts';
import type { ViewProject } from '../data/projects.ts';
import type { TextureCache } from './textureCache.ts';
import { GEO, MAT, type GuardClock } from './Stage.tsx';

/** The project's other REAL screenshots (never generated): up to two, excluding the main one. */
export function extraShots(p: ViewProject): string[] {
  const out: string[] = [];
  const add = (src?: string) => {
    if (src && src !== p.previewImage && !out.includes(src)) out.push(src);
  };
  add(p.secondaryImage);
  for (const s of p.slides) {
    if (s.kind === 'image') add(s.src);
    if (s.kind === 'mobile-pair') s.images.forEach(add);
  }
  return out.slice(0, 2);
}

interface Props {
  project: ViewProject;
  cache: TextureCache;
  clock: React.MutableRefObject<GuardClock>;
  screen: { w: number; h: number; y: number; z: number };
}

/**
 * Exploded view (R14): when the stage's moment plays, the project's other real screens burst
 * out from behind the main screen on a spring (overshoot, then settle), fanned left and right
 * in depth. Reduced motion shows them already settled.
 */
export function ExplodedShots({ project, cache, clock, screen }: Props) {
  const reduced = useApp(selectReducedMotion);
  // Low tier (phones by default): skip the extra screenshots — ~5 MB of GPU memory each.
  const low = useApp((s) => s.tier === 'low');
  const shots = useMemo(() => (low ? [] : extraShots(project)), [project, low]);
  const meshes = useRef<(THREE.Group | null)[]>([]);
  const mats = useMemo(() => shots.map(() => new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0 })), [shots]);
  const aspects = useRef<number[]>(shots.map(() => 1.6));
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);

  useEffect(() => {
    let alive = true;
    shots.forEach((src, i) => {
      cache
        .load(src)
        .then((tex) => {
          if (!alive) return;
          const img = tex.image as { width: number; height: number };
          aspects.current[i] = img.width / img.height;
          mats[i].map = tex;
          mats[i].needsUpdate = true;
        })
        .catch(() => {});
    });
    return () => {
      alive = false;
    };
  }, [shots, cache, mats]);

  // Spring state per card: progress 0 (stacked behind the screen) → 1 (fanned out).
  const spring = useRef(shots.map(() => ({ x: 0, v: 0 })));

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const t = clock.current.t;
    meshes.current.forEach((g, i) => {
      if (!g) return;
      const s = spring.current[i];
      const target = reduced || t > 0.15 + i * 0.12 ? 1 : 0;
      if (reduced) {
        s.x = 1;
        s.v = 0;
      } else {
        // stiffness 170, damping 14: visible overshoot, settles in ~0.6 s
        s.v += (170 * (target - s.x) - 14 * s.v) * dt;
        s.x += s.v * dt;
      }
      const side = i === 0 ? -1 : 1;
      const a = aspects.current[i];
      const h = Math.min(screen.h * 0.62, 1.3);
      const w = Math.min(h * a, 2.1);
      const hh = w / a;
      const k = s.x;
      g.position.set(side * (screen.w * 0.5 + w * 0.32) * k, screen.y + 0.18 * k + (i === 0 ? 0.1 : -0.12) * k, screen.z - 0.25 - 0.35 * k);
      g.rotation.set(0, -side * 0.42 * k, side * 0.05 * k);
      g.scale.set(w, hh, 1);
      mats[i].opacity = Math.min(1, Math.max(0, k * 1.4)) * (mats[i].map ? 1 : 0);
    });
  });

  return (
    <>
      {shots.map((src, i) => (
        <group
          key={src}
          ref={(g) => {
            meshes.current[i] = g;
          }}
        >
          <mesh geometry={GEO.plane} material={mats[i]} />
          <mesh geometry={GEO.box} material={MAT.dark} position={[0, 0, -0.012]} scale={[1.04, 1.06, 0.01]} />
        </group>
      ))}
    </>
  );
}
