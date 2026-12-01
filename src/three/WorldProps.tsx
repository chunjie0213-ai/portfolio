import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useApp, selectReducedMotion, selectSide } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import { world } from '../state/world.ts';
import { SIDES, PLINTH, ACCENT } from './palette.ts';
import { onRail, RAIL_RADIUS, stationAngle } from './stations.ts';

/** Scene fog + background tint follow the world's current side. */
export function SideAtmosphere() {
  const scene = useThree((s) => s.scene);
  const target = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const app = useApp.getState();
    const side = app.slotKind === 'stage' ? 'engine' : selectSide(app);
    target.set(SIDES[side].bg);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.color.lerp(target, Math.min(1, dt * 4));
      fog.near = app.slotKind === 'world' ? 18 : 14;
      fog.far = app.slotKind === 'world' ? 75 : 34;
    }
  });
  return null;
}

/** Live figure state shared between the avatar and its props (written each frame, read each frame). */
export const figureState = { lift: 0 };

/** Soft contact shadow under the figure's pedestal. */
export function ContactShadow() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uColor: { value: new THREE.Color('#111114') }, uAlpha: { value: 0.28 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv; void main(){ float d = length((vUv-0.5)*vec2(2.0,2.0)); float a = smoothstep(1.0, 0.15, d) * uAlpha; gl_FragColor = vec4(uColor, a); }',
      }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const m = mesh.current;
    if (m) {
      m.visible = figureVisible();
      // Lift-aware: the figure's squash/hop shrinks and fades its shadow a little.
      const lift = Math.abs(figureState.lift);
      const k = 1 - Math.min(0.1, lift * 0.25);
      m.scale.set(1.25 * k, 0.42 * k, 1);
    }
    const app = useApp.getState();
    const side = selectSide(app);
    const a = (side === 'engine' ? 0.42 : 0.24) * (1 - Math.min(0.35, Math.abs(figureState.lift)));
    mat.uniforms.uAlpha.value += (a - mat.uniforms.uAlpha.value) * Math.min(1, dt * 4);
  });
  return (
    <mesh ref={mesh} position={[0, -0.9, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.25, 0.42, 1]} material={mat} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

/**
 * Wireframe cubes orbiting the figure: real 3D depth, accent-coloured, pushed away by the
 * pointer (a small gravity field). They replace the glow cubes baked into the renders.
 */
export function FloatingCubes() {
  const reduced = useApp(selectReducedMotion);
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);
  const spec = useMemo(
    () =>
      [
        [-0.95, 0.55, 0.35, 0.2],
        [0.92, 0.62, -0.25, 0.24],
        [-0.78, -0.18, -0.45, 0.14],
        [0.86, -0.05, 0.42, 0.15],
        [-1.25, 0.12, 0.1, 0.1],
        [1.2, 0.35, 0.2, 0.09],
        [0.4, 0.98, -0.5, 0.12],
        [-0.45, 0.95, 0.45, 0.08],
      ] as const,
    []
  );
  const { geo, mat } = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const g = new THREE.EdgesGeometry(box);
    box.dispose(); // only the edges are kept
    const m = new THREE.LineBasicMaterial({ color: SIDES.toy.accent, transparent: true, opacity: 0.95 });
    return { geo: g, mat: m };
  }, []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat]
  );
  const tmp = useMemo(
    () => ({
      c: new THREE.Color(),
      ndc: new THREE.Vector3(),
      push: spec.map(() => new THREE.Vector2()),
      // Easter egg (R14 fling-and-spring): offset + velocity per cube, sprung back home.
      off: spec.map(() => new THREE.Vector3()),
      vel: spec.map(() => new THREE.Vector3()),
      spin: spec.map(() => 0),
      lastEggs: 0,
    }),
    [spec]
  );

  useFrame((frame, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const app = useApp.getState();
    tmp.c.set(SIDES[selectSide(app)].accent);
    mat.color.lerp(tmp.c, Math.min(1, dt * 5));
    const g = group.current;
    if (!g) return;
    g.visible = figureVisible();
    const t = frame.clock.elapsedTime;
    if (app.avatar.eggs !== tmp.lastEggs) {
      if (!reduced) {
        spec.forEach(([x, y, z], i) => {
          const dir = new THREE.Vector3(x, y - 0.1, z + 0.6).normalize();
          tmp.vel[i].copy(dir.multiplyScalar(5.5 + (i % 3) * 1.4)).add(new THREE.Vector3(0, 1.6, 0));
          tmp.spin[i] = 14 + i * 2;
        });
      }
      tmp.lastEggs = app.avatar.eggs;
    }
    g.children.forEach((child, i) => {
      const [x, y, z, s] = spec[i];
      const o = tmp.off[i];
      const v = tmp.vel[i];
      // damped spring home: stiffness 60, damping 6 (soft enough to read the throw)
      v.addScaledVector(o, -60 * dt).multiplyScalar(Math.max(0, 1 - 6 * dt));
      o.addScaledVector(v, dt);
      tmp.spin[i] *= Math.max(0, 1 - 3 * dt);
      const bob = reduced ? 0 : Math.sin(t * 0.8 + i * 1.7) * 0.05;
      // pointer repulsion in screen space
      tmp.ndc.set(x, y, z).project(camera);
      const px = slotPointer.x * 2 - 1;
      const py = -(slotPointer.y * 2 - 1);
      const dx = tmp.ndc.x - px;
      const dy = tmp.ndc.y - py;
      const dist = Math.hypot(dx, dy);
      const force = !reduced && dist < 0.35 ? (0.35 - dist) * 1.4 : 0;
      const p = tmp.push[i];
      p.x += ((dist > 0 ? (dx / dist) * force : 0) - p.x) * Math.min(1, dt * 6);
      p.y += ((dist > 0 ? (dy / dist) * force : 0) - p.y) * Math.min(1, dt * 6);
      child.position.set(x + p.x + o.x, y + bob + p.y + o.y, z + o.z);
      if (!reduced) {
        child.rotation.x += dt * (0.25 + i * 0.03 + tmp.spin[i]);
        child.rotation.y += dt * (0.35 - i * 0.02 + tmp.spin[i] * 0.7);
      }
      child.scale.setScalar(s);
    });
  });

  return (
    <group ref={group}>
      {spec.map((_, i) => (
        <lineSegments key={i} geometry={geo} material={mat} />
      ))}
    </group>
  );
}

/** Ghost plinths for every project on the rail (cheap instanced ring, seen from the air). */
export function PlinthRing({ slugs }: { slugs: readonly string[] }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    // Only among the project scenes (hidden in the hero, the stack list and contact).
    // The ring of plinths only shows while flying between stages (it is the sense of one world);
    // once settled it would crowd the frame around the current stage.
    const settle = Math.abs(world.f - Math.round(world.f));
    if (group.current) group.current.visible = world.f > 1.6 && world.f < world.entries.length - 2.45 && settle > 0.14;
  });
  const plinths = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.InstancedMesh>(null);
  const { pg, rg, pm, rm } = useMemo(
    () => ({
      pg: new THREE.CylinderGeometry(2.15, 2.3, 0.22, 48),
      rg: new THREE.TorusGeometry(2.16, 0.02, 6, 72),
      pm: new THREE.MeshStandardMaterial({ color: PLINTH, roughness: 0.6 }),
      rm: new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false }),
    }),
    []
  );
  useEffect(
    () => () => {
      pg.dispose();
      rg.dispose();
      pm.dispose();
      rm.dispose();
    },
    [pg, rg, pm, rm]
  );
  useEffect(() => {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qr = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    slugs.forEach((slug, i) => {
      const a = stationAngle({ kind: 'project', slug }, slugs);
      const pos = onRail(a, RAIL_RADIUS, -0.03);
      q.setFromEuler(new THREE.Euler(0, a, 0));
      m4.compose(pos, q, new THREE.Vector3(1, 1, 1));
      plinths.current?.setMatrixAt(i, m4);
      m4.compose(pos.clone().setY(0.112), q.clone().multiply(qr), new THREE.Vector3(1, 1, 1));
      rings.current?.setMatrixAt(i, m4);
    });
    if (plinths.current) plinths.current.instanceMatrix.needsUpdate = true;
    if (rings.current) rings.current.instanceMatrix.needsUpdate = true;
  }, [slugs]);
  return (
    <group ref={group}>
      <instancedMesh ref={plinths} args={[pg, pm, slugs.length]} />
      <instancedMesh ref={rings} args={[rg, rm, slugs.length]} />
    </group>
  );
}

/**
 * Home world: the figure (and its cubes and shadow) appears in the hero, beside the stack list
 * and at contact — never drifting through the intro or the project scenes.
 */
export function figureVisible(): boolean {
  const app = useApp.getState();
  if (app.slotKind !== 'world') return true;
  const n = world.entries.length;
  return world.f < 0.55 || world.f > n - 2.6;
}

/** Which project stages should be mounted in world mode: the stop under the scroll ± 1. */
export function nearProjects(radius: number): string[] {
  const i = Math.round(world.f);
  const out: string[] = [];
  for (let k = i - radius; k <= i + radius; k++) {
    const e = world.entries[k];
    if (e && e.stop.kind === 'project') out.push(e.stop.slug);
  }
  return out;
}
