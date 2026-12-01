import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { easing } from 'maath';
import { useApp, selectReducedMotion } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import type { ViewProject } from '../data/projects.ts';
import { SCREEN_FRAG, VERT_UV } from './shaders.ts';
import { TextureCache } from './textureCache.ts';
import { ACCENT, INK, MUTED, NODE, PLINTH } from './palette.ts';
import { world } from '../state/world.ts';
import { GuardProp } from './guards.tsx';
import { ExplodedShots } from './ExplodedShots.tsx';
import { onRail, RAIL_RADIUS, stationAngle } from './stations.ts';

export const GUARD_SECONDS = 1.6;

/** Shared geometries: created once, reused by every stage. */
export const GEO = {
  plinth: new THREE.CylinderGeometry(2.15, 2.3, 0.22, 64),
  ring: new THREE.TorusGeometry(2.16, 0.012, 6, 96),
  node: new THREE.BoxGeometry(0.2, 0.2, 0.2),
  packet: new THREE.SphereGeometry(0.055, 16, 12),
  plane: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 20),
  sphere: new THREE.SphereGeometry(0.5, 20, 14),
  cone: new THREE.ConeGeometry(0.5, 1, 20),
};

export const MAT = {
  plinth: new THREE.MeshStandardMaterial({ color: PLINTH, roughness: 0.62, metalness: 0.25 }),
  node: new THREE.MeshStandardMaterial({ color: NODE, roughness: 0.5, metalness: 0.2 }),
  accent: new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false }),
  ink: new THREE.MeshStandardMaterial({ color: INK, roughness: 0.45, metalness: 0.05 }),
  muted: new THREE.MeshStandardMaterial({ color: MUTED, roughness: 0.6 }),
  dark: new THREE.MeshStandardMaterial({ color: '#0E0E14', roughness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: '#E4E8FF', transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false }),
  line: new THREE.LineBasicMaterial({ color: MUTED, transparent: true, opacity: 0.55 }),
};

/** Flow rail node positions in stage-local space (5 nodes, gentle arc in front of the screen). */
export function railPoint(i: number, count = 5, out = new THREE.Vector3()): THREE.Vector3 {
  const t = count === 1 ? 0.5 : i / (count - 1);
  const x = -1.7 + t * 3.4;
  const z = 1.05 - 0.32 * Math.pow((x / 1.7), 2);
  return out.set(x, 0.27, z);
}

export function railAt(t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const x = -1.7 + t * 3.4;
  return out.set(x, 0.27, 1.05 - 0.32 * Math.pow(x / 1.7, 2));
}

/** Seconds since this stage's guard moment started (null until it plays). */
export interface GuardClock {
  t: number;
  playing: boolean;
}

interface StageProps {
  project: ViewProject;
  cache: TextureCache;
  slugs: readonly string[];
  /** Play the guard moment (case page, once the camera arrives). */
  play: boolean;
  /** Home world: this stage's index in the scroll spline; it plays when the scroll holds it. */
  worldIndex?: number;
}

export function Stage({ project, cache, slugs, play, worldIndex }: StageProps) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const reduced = useApp(selectReducedMotion);
  const markReady = useApp((s) => s.markReady);
  const [aspect, setAspect] = useState(16 / 10);
  const clock = useRef<GuardClock>({ t: GUARD_SECONDS, playing: false });
  const played = useRef(false);
  const portrait = project.formFactor === 'iphone-3d';
  const isBench = project.formFactor === 'yolo-hud';

  const angle = stationAngle({ kind: 'project', slug: project.slug }, slugs);
  const position = useMemo(() => onRail(angle, RAIL_RADIUS, 0), [angle]);

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uMapB: { value: null as THREE.Texture | null },
      uHasB: { value: 0 },
      uSweep: { value: 0 },
      uReveal: { value: 0 },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uAccent: { value: new THREE.Color(ACCENT) },
    }),
    []
  );

  const screenMat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: VERT_UV, fragmentShader: SCREEN_FRAG, uniforms, toneMapped: false }),
    [uniforms]
  );
  useEffect(() => () => screenMat.dispose(), [screenMat]);

  // Screen textures. The HRIPCB bench sweeps from the raw board to the real YOLO output
  // (two pixel-aligned screenshots), so no box coordinates are re-drawn by hand.
  useEffect(() => {
    let alive = true;
    const base = isBench ? '/projects/hripcb-pcb-raw.webp' : project.previewImage;
    const loads = [cache.load(base)];
    if (isBench) loads.push(cache.load(project.previewImage));
    Promise.all(loads)
      .then(([a, b]) => {
        if (!alive) return;
        const img = a.image as { width: number; height: number };
        setAspect(img.width / img.height);
        uniforms.uMap.value = a;
        if (b) {
          uniforms.uMapB.value = b;
          uniforms.uHasB.value = 1;
        }
        markReady(`stage:${project.slug}`);
      })
      .catch(() => {
        // Keep the DOM screenshot fallback.
      });
    return () => {
      alive = false;
    };
  }, [cache, isBench, project.previewImage, project.slug, uniforms, markReady]);

  const screen = useMemo(() => {
    if (portrait) {
      const h = 2.35;
      return { w: h * aspect, h, y: 0.11 + h / 2 + 0.12, z: -0.35 };
    }
    const w = 3.3;
    const h = w / aspect;
    return { w, h, y: 0.11 + h / 2 + 0.16, z: -0.75 };
  }, [aspect, portrait]);

  const railLine = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) pts.push(railAt(i / 40));
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), MAT.line);
  }, []);
  useEffect(() => () => railLine.geometry.dispose(), [railLine]);

  const nodes = useRef<(THREE.Mesh | null)[]>([]);
  const packet = useRef<THREE.Mesh>(null);

  useFrame((frame, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    uniforms.uTime.value = frame.clock.elapsedTime;
    const hasTex = uniforms.uMap.value !== null;

    // Reveal: glitch-in when the texture is ready (instant under reduced motion).
    if (hasTex) {
      if (reduced) uniforms.uReveal.value = 1;
      else uniforms.uReveal.value = Math.min(1, uniforms.uReveal.value + dt / 0.28);
    }

    // Guard moment clock: plays once per mount on the case page, after the texture is up.
    // Home-page previews and reduced motion show the finished state, no theatrics.
    const c = clock.current;
    const playing = worldIndex !== undefined ? Math.abs(world.f - worldIndex) < 0.2 : play;
    if (playing && hasTex && !played.current && !reduced) {
      played.current = true;
      c.t = worldIndex !== undefined ? -0.15 : -0.6; // let the camera arrive first
      c.playing = true;
    }
    if (c.playing) {
      c.t = Math.min(GUARD_SECONDS + 0.6, c.t + dt);
      if (c.t >= GUARD_SECONDS + 0.6) c.playing = false;
    }
    if (isBench) uniforms.uSweep.value = Math.min(1, Math.max(0, c.t / GUARD_SECONDS));

    // Home world: stages leave the shot once the scroll is past the project scenes.
    if (group.current && worldIndex !== undefined) group.current.visible = world.f < world.entries.length - 2.45;

    // Drag-to-turn with a spring back to rest.
    if (spin.current) {
      const target = slotPointer.drag;
      easing.damp(spin.current.rotation, 'y', target, 0.18, dt);
    }

    // Flow rail: mirror the DOM hover focus and run one packet along the rail.
    nodes.current.forEach((m, i) => {
      if (!m) return;
      const focused = slotPointer.flowFocus === i;
      const s = focused ? 1.35 : 1;
      easing.damp3(m.scale, [s, s, s], 0.12, dt);
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = focused ? 1.4 : 0;
    });
    if (packet.current) {
      const loop = reduced ? 0.5 : (frame.clock.elapsedTime * 0.18) % 1;
      railAt(loop, packet.current.position);
      packet.current.visible = !reduced;
    }
  });

  const nodeMaterials = useMemo(
    () =>
      Array.from({ length: 5 }, () => {
        const m = MAT.node.clone();
        m.emissive = new THREE.Color(ACCENT);
        m.emissiveIntensity = 0;
        return m;
      }),
    []
  );
  useEffect(() => () => nodeMaterials.forEach((m) => m.dispose()), [nodeMaterials]);

  return (
    <group ref={group} position={position} rotation={[0, angle, 0]}>
      <group ref={spin}>
        <mesh geometry={GEO.plinth} material={MAT.plinth} position={[0, 0, 0]} />
        <mesh geometry={GEO.ring} material={MAT.accent} position={[0, 0.112, 0]} rotation={[Math.PI / 2, 0, 0]} />

        {/* Screen with a thin bezel */}
        <mesh geometry={GEO.box} material={MAT.dark} position={[0, screen.y, screen.z - 0.04]} scale={[screen.w + 0.09, screen.h + 0.09, 0.05]} />
        <mesh position={[0, screen.y, screen.z]} scale={[screen.w, screen.h, 1]} geometry={GEO.plane} material={screenMat} />
        {!portrait && (
          <mesh geometry={GEO.box} material={MAT.dark} position={[0, 0.11 + 0.08, screen.z - 0.04]} scale={[0.5, 0.16, 0.18]} />
        )}

        {/* 5-node flow rail from architectureFlow */}
        <primitive object={railLine} />
        {project.flow.map((_, i) => (
          <mesh
            key={i}
            ref={(m) => {
              nodes.current[i] = m;
            }}
            geometry={GEO.node}
            material={nodeMaterials[i]}
            position={railPoint(i)}
          />
        ))}
        <mesh ref={packet} geometry={GEO.packet} material={MAT.accent} />

        <GuardProp slug={project.slug} clock={clock} cache={cache} />
        {/* Home world only: case pages frame the main screen and list every shot below. */}
        {worldIndex !== undefined && <ExplodedShots project={project} cache={cache} clock={clock} screen={screen} />}
      </group>
      <pointLight position={[0.6, 2.4, 2.2]} color={ACCENT} intensity={5} distance={7} decay={1.6} />
    </group>
  );
}
