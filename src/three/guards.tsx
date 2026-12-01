/**
 * Guard moments: one bespoke prop per project, built from primitives only.
 * Each one stages the single failure the project exists to prevent, plays once
 * (≤ 1.6 s) driven by the stage's GuardClock, then holds its end state.
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useApp, selectReducedMotion } from '../state/store.ts';
import { ACCENT, INK, MUTED, NODE } from './palette.ts';
import { GEO, MAT, railAt, railPoint, type GuardClock } from './Stage.tsx';
import type { TextureCache } from './textureCache.ts';

type Clock = MutableRefObject<GuardClock>;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);

/** Amber ring pulse used when something is rejected. */
function Pulse({ at, clock, position }: { at: number; clock: Clock; position: [number, number, number] }) {
  const m = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    const k = seg(clock.current.t, at, at + 0.45);
    if (!m.current) return;
    const s = 0.15 + easeOut(k) * 0.45;
    m.current.scale.set(s, s, s);
    mat.opacity = k > 0 && k < 1 ? (1 - k) * 0.9 : 0;
  });
  return (
    <mesh ref={m} position={position} rotation={[0, Math.PI / 2, 0]} material={mat}>
      <ringGeometry args={[0.8, 1, 40]} />
    </mesh>
  );
}

function Gate({ x, z = 0, width = 0.5, height = 0.5, bar = true }: { x: number; z?: number; width?: number; height?: number; bar?: boolean }) {
  return (
    <group position={[x, 0.11, z]}>
      <mesh geometry={GEO.box} material={MAT.ink} position={[0, height / 2, -width / 2]} scale={[0.035, height, 0.035]} />
      <mesh geometry={GEO.box} material={MAT.ink} position={[0, height / 2, width / 2]} scale={[0.035, height, 0.035]} />
      {bar && <mesh geometry={GEO.box} material={MAT.accent} position={[0, height, 0]} scale={[0.03, 0.03, width + 0.035]} />}
    </group>
  );
}

/* 1 · MYLawatan — The Gate: a replayed QR pass bounces off the RLS lock. */
function TheGate({ clock }: { clock: Clock }) {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const lockX = railPoint(3).x;
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = clock.current.t;
    if (a.current) {
      railAt(0.04 + easeInOut(seg(t, 0, 1.1)) * 0.94, v);
      a.current.position.set(v.x, v.y + 0.16, v.z);
    }
    if (b.current) {
      const forward = easeInOut(seg(t, 0.3, 0.95)) * 0.7;
      const back = easeOut(seg(t, 0.95, 1.35)) * 0.16;
      const shake = t > 0.95 && t < 1.2 ? Math.sin(t * 90) * 0.02 : 0;
      railAt(0.04 + forward - back, v);
      b.current.position.set(v.x, v.y + 0.16, v.z + shake);
      const fade = 1 - seg(t, 1.35, 1.6);
      // keep the pass's card proportions while it shrinks away
      const k = Math.max(0.001, fade);
      b.current.scale.set(0.17 * k, 0.11 * k, 0.02 * k);
      b.current.visible = fade > 0.01;
    }
  });
  const lockZ = railPoint(3).z;
  return (
    <group>
      <Gate x={lockX} z={lockZ} width={0.42} height={0.52} />
      <mesh ref={a} geometry={GEO.box} material={MAT.accent} scale={[0.17, 0.11, 0.02]} />
      <mesh ref={b} geometry={GEO.box} material={MAT.ink} scale={[0.17, 0.11, 0.02]} />
      <Pulse at={0.95} clock={clock} position={[lockX, 0.42, lockZ]} />
    </group>
  );
}

/* 2 · HRIPCB — The Bench: the detector sits frozen in a glass case; the screen sweep is in Stage. */
function TheBench() {
  const p = railPoint(2);
  const edges = useMemo(() => {
    const box = new THREE.BoxGeometry(0.46, 0.46, 0.46);
    const line = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.6 }));
    box.dispose(); // only the edges are kept
    return line;
  }, []);
  useEffect(
    () => () => {
      edges.geometry.dispose();
      (edges.material as THREE.Material).dispose();
    },
    [edges]
  );
  return (
    <group position={[p.x, p.y + 0.12, p.z]}>
      <mesh geometry={GEO.box} material={MAT.glass} scale={[0.46, 0.46, 0.46]} />
      <primitive object={edges} />
    </group>
  );
}

/* 3 · mySumber — The Vault: only an alert_id token crosses the glass; the key never moves. */
function TheVault({ clock }: { clock: Clock }) {
  const token = useRef<THREE.Mesh>(null);
  const key = useRef<THREE.Group>(null);
  const wall = railAt(0.375);
  const vault = railPoint(3);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = clock.current.t;
    if (token.current) {
      railAt(easeInOut(seg(t, 0, 1.1)) * 0.75, v);
      token.current.position.set(v.x, v.y + 0.1, v.z);
    }
    if (key.current) {
      const glint = Math.sin(seg(t, 1.1, 1.5) * Math.PI);
      key.current.scale.setScalar(1 + glint * 0.18);
    }
  });
  return (
    <group>
      <mesh geometry={GEO.plane} material={MAT.glass} position={[wall.x, 0.45, wall.z]} rotation={[0, Math.PI / 2, 0]} scale={[0.75, 0.68, 1]} />
      <group position={[vault.x, 0.11, vault.z]}>
        <mesh geometry={GEO.box} material={MAT.glass} position={[0, 0.28, 0]} scale={[0.5, 0.5, 0.5]} />
        <group ref={key} position={[0, 0.28, 0]}>
          <mesh material={MAT.accent} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.06, 0.018, 8, 20]} />
          </mesh>
          <mesh geometry={GEO.box} material={MAT.accent} position={[0.11, 0, 0]} scale={[0.14, 0.025, 0.025]} />
        </group>
      </group>
      <mesh ref={token} geometry={GEO.packet} material={MAT.ink} />
    </group>
  );
}

/* 4 · ConstructGuard — Three Gates: auto passes, approval waits, never-auto is welded shut. */
function ThreeGates({ clock }: { clock: Clock }) {
  const x = railPoint(3).x;
  const lanes = [-0.26, 0, 0.26];
  const packets = useRef<(THREE.Mesh | null)[]>([]);
  const ajar = useRef<THREE.Mesh>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = clock.current.t;
    const progress = [
      easeInOut(seg(t, 0, 1.2)),
      seg(t, 0, 0.6) * 0.48 + easeInOut(seg(t, 0.95, 1.5)) * 0.52,
      Math.min(0.46, easeOut(seg(t, 0, 0.75)) * 0.46),
    ];
    packets.current.forEach((m, i) => {
      if (!m) return;
      const tt = 0.5 + progress[i] * 0.5;
      railAt(tt, v);
      m.position.set(v.x, 0.35, v.z + lanes[i]);
      if (i === 2) {
        const fade = 1 - seg(t, 1.0, 1.4);
        m.visible = fade > 0.01;
        m.scale.setScalar(Math.max(0.001, fade));
      }
    });
    if (ajar.current) ajar.current.rotation.x = -0.7 - easeOut(seg(t, 0.8, 1.0)) * 0.8;
  });
  const baseZ = railPoint(3).z;
  return (
    <group>
      <Gate x={x} z={baseZ + lanes[0]} width={0.2} height={0.4} bar={false} />
      <group>
        <Gate x={x} z={baseZ + lanes[1]} width={0.2} height={0.4} bar={false} />
        <mesh ref={ajar} geometry={GEO.box} material={MAT.accent} position={[x, 0.51, baseZ + lanes[1] - 0.1]} scale={[0.03, 0.03, 0.22]} rotation={[-0.7, 0, 0]} />
      </group>
      <Gate x={x} z={baseZ + lanes[2]} width={0.2} height={0.4} />
      <mesh geometry={GEO.box} material={MAT.accent} position={[x, 0.33, baseZ + lanes[2]]} scale={[0.03, 0.03, 0.22]} />
      {[-0.1, 0.1].map((dz) => (
        <mesh key={dz} geometry={GEO.sphere} material={MAT.accent} position={[x, 0.51, baseZ + lanes[2] + dz]} scale={0.04} />
      ))}
      {lanes.map((_, i) => (
        <mesh key={i} ref={(m) => { packets.current[i] = m; }} geometry={GEO.packet} material={i === 2 ? MAT.ink : MAT.accent} />
      ))}
      <Pulse at={0.78} clock={clock} position={[x, 0.36, baseZ + lanes[2]]} />
    </group>
  );
}

/* 5 · TrueBites — Ghost Pins: AI drafts hover; only an approved one lands. */
function GhostPins({ clock }: { clock: Clock }) {
  const reduced = useApp(selectReducedMotion);
  const pins = useRef<(THREE.Group | null)[]>([]);
  const stamp = useRef<THREE.Mesh>(null);
  const ghost = useMemo(() => new THREE.MeshStandardMaterial({ color: MUTED, transparent: true, opacity: 0.5, depthWrite: false }), []);
  useEffect(() => () => ghost.dispose(), [ghost]);
  const xs = [-0.95, -0.3, 0.35, 1.0];
  useFrame((f) => {
    const t = clock.current.t;
    pins.current.forEach((g, i) => {
      if (!g) return;
      const bob = reduced ? 0 : Math.sin(f.clock.elapsedTime * 1.3 + i) * 0.03;
      if (i === 0) {
        const drop = easeInOut(seg(t, 0.75, 1.15));
        g.position.y = 0.62 + bob * (1 - drop) - drop * 0.3;
      } else {
        g.position.y = 0.62 + bob;
      }
    });
    if (stamp.current) {
      const down = easeOut(seg(t, 0.2, 0.7));
      const up = easeInOut(seg(t, 0.85, 1.3));
      stamp.current.position.y = 1.35 - down * 0.5 + up * 0.5;
      stamp.current.visible = t < 1.4;
    }
  });
  return (
    <group position={[0, 0, 0.5]}>
      {xs.map((x, i) => (
        <group key={x} ref={(g) => { pins.current[i] = g; }} position={[x, 0.62, 0]}>
          <mesh geometry={GEO.cone} material={i === 0 ? MAT.accent : ghost} position={[0, -0.12, 0]} rotation={[Math.PI, 0, 0]} scale={[0.12, 0.24, 0.12]} />
          <mesh geometry={GEO.sphere} material={i === 0 ? MAT.accent : ghost} scale={0.14} />
        </group>
      ))}
      <mesh ref={stamp} geometry={GEO.cyl} material={MAT.ink} position={[xs[0], 1.35, 0]} scale={[0.22, 0.12, 0.22]} />
    </group>
  );
}

/* 6 · Chatbot — The Sieve: a query passes 256 → 128 → 64 units and lands in one of 50 intents. */
function TheSieve({ clock }: { clock: Clock }) {
  const layers = useMemo(
    () => [
      { x: -1.05, cols: 16, rows: 16 },
      { x: -0.2, cols: 16, rows: 8 },
      { x: 0.55, cols: 8, rows: 8 },
    ],
    []
  );
  const total = layers.reduce((n, l) => n + l.cols * l.rows, 0);
  const inst = useRef<THREE.InstancedMesh>(null);
  const slots = useRef<THREE.InstancedMesh>(null);
  const query = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), c: new THREE.Color(), dim: new THREE.Color(NODE), hot: new THREE.Color(ACCENT), soft: new THREE.Color(MUTED) }), []);
  const dotMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const slotMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useEffect(() => () => { dotMat.dispose(); slotMat.dispose(); }, [dotMat, slotMat]);
  const WINNER = 17;

  useEffect(() => {
    const m = inst.current;
    if (!m) return;
    let k = 0;
    for (const l of layers) {
      const step = 0.042;
      for (let r = 0; r < l.rows; r++) {
        for (let c = 0; c < l.cols; c++) {
          const y = 0.28 + (r + (16 - l.rows) / 2) * step;
          const x = l.x + (c - (l.cols - 1) / 2) * step;
          tmp.m.makeScale(0.026, 0.026, 0.026).setPosition(x, y, 0.55);
          m.setMatrixAt(k, tmp.m);
          m.setColorAt(k, tmp.dim);
          k++;
        }
      }
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    const s = slots.current;
    if (s) {
      for (let i = 0; i < 50; i++) {
        const r = Math.floor(i / 10);
        const c = i % 10;
        tmp.m.makeScale(0.045, 0.045, 0.045).setPosition(1.08 + c * 0.075, 0.32 + r * 0.075, 0.55);
        s.setMatrixAt(i, tmp.m);
        s.setColorAt(i, tmp.soft);
      }
      s.instanceMatrix.needsUpdate = true;
      if (s.instanceColor) s.instanceColor.needsUpdate = true;
    }
  }, [layers, tmp]);

  useFrame(() => {
    const t = clock.current.t;
    const qx = -1.75 + easeInOut(seg(t, 0, 1.2)) * 3.1;
    if (query.current) {
      query.current.position.set(qx, 0.62, 0.62);
      query.current.visible = t < 1.25;
    }
    const m = inst.current;
    if (m) {
      let k = 0;
      for (const l of layers) {
        const near = Math.max(0, 1 - Math.abs(qx - l.x) / 0.42);
        tmp.c.copy(tmp.dim).lerp(tmp.hot, near);
        for (let i = 0; i < l.cols * l.rows; i++) m.setColorAt(k++, tmp.c);
      }
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    const s = slots.current;
    if (s) {
      s.setColorAt(WINNER, t > 1.2 ? tmp.hot : tmp.soft);
      if (s.instanceColor) s.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={inst} args={[GEO.sphere, dotMat, total]} />
      <instancedMesh ref={slots} args={[GEO.box, slotMat, 50]} />
      <mesh ref={query} geometry={GEO.box} material={MAT.accent} scale={[0.12, 0.06, 0.02]} />
    </group>
  );
}

/* 7 · Obesity — Honest Tower: the leaky BMI tower dissolves; four honest bars remain. */
function HonestTower({ clock }: { clock: Clock }) {
  const tower = useRef<THREE.Mesh>(null);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  const towerMat = useMemo(() => new THREE.MeshStandardMaterial({ color: INK, transparent: true, opacity: 0.3, depthWrite: false }), []);
  useEffect(() => () => towerMat.dispose(), [towerMat]);
  const values = [87.23, 86.52, 84.16, 73.52]; // RF, LightGBM, XGBoost, DT (verified against app.py)
  useFrame(() => {
    const t = clock.current.t;
    const gone = easeInOut(seg(t, 0.1, 0.8));
    if (tower.current) {
      tower.current.scale.y = Math.max(0.001, 1.5 * (1 - gone));
      tower.current.position.y = 0.11 + (1.5 * (1 - gone)) / 2;
      towerMat.opacity = 0.3 * (1 - gone);
      tower.current.visible = gone < 0.99;
    }
    bars.current.forEach((b, i) => {
      if (!b) return;
      const k = easeOut(seg(t, 0.55 + i * 0.12, 1.25 + i * 0.12));
      const h = Math.max(0.001, (values[i] / 100) * 1.25 * k);
      b.scale.y = h;
      b.position.y = 0.11 + h / 2;
    });
  });
  return (
    <group position={[0.15, 0, 0.36]}>
      <mesh ref={tower} geometry={GEO.box} material={towerMat} position={[-0.75, 0.86, 0]} scale={[0.3, 1.5, 0.3]} />
      {values.map((v, i) => (
        <mesh key={v} ref={(m) => { bars.current[i] = m; }} geometry={GEO.box} material={i === 0 ? MAT.accent : MAT.ink} position={[-0.25 + i * 0.32, 0.11, 0]} scale={[0.2, 0.001, 0.2]} />
      ))}
    </group>
  );
}

/* 8 · Library — Hash Shelf: a book hashes into one bucket and walks its collision chain. */
function HashShelf({ clock }: { clock: Clock }) {
  const book = useRef<THREE.Mesh>(null);
  const links = useRef<(THREE.Mesh | null)[]>([]);
  const BUCKET = 5;
  const bx = (i: number) => -1.55 + i * 0.44;
  useFrame(() => {
    const t = clock.current.t;
    if (book.current) {
      const fall = easeInOut(seg(t, 0, 0.7));
      const walk = easeInOut(seg(t, 0.75, 1.4));
      const x = -1.9 + (bx(BUCKET) + 1.9) * fall;
      const y = t < 0.75 ? 1.25 - fall * 0.83 : 0.42 + walk * 0.68;
      book.current.position.set(x, y, 0.53);
    }
    links.current.forEach((l, i) => {
      if (!l) return;
      const on = seg(t, 0.75 + i * 0.22, 0.85 + i * 0.22);
      (l.material as THREE.MeshStandardMaterial).emissiveIntensity = on;
    });
  });
  const linkMats = useMemo(
    () =>
      [0, 1, 2].map(() => {
        const m = MAT.node.clone();
        m.emissive = new THREE.Color(ACCENT);
        m.emissiveIntensity = 0;
        return m;
      }),
    []
  );
  useEffect(() => () => linkMats.forEach((m) => m.dispose()), [linkMats]);
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} geometry={GEO.box} material={i === BUCKET ? MAT.ink : MAT.node} position={[bx(i), 0.23, 0.35]} scale={[0.3, 0.2, 0.22]} />
      ))}
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <mesh ref={(m) => { links.current[i] = m; }} geometry={GEO.box} material={linkMats[i]} position={[bx(BUCKET), 0.5 + i * 0.3, 0.35]} scale={[0.18, 0.14, 0.18]} />
          <mesh geometry={GEO.box} material={MAT.muted} position={[bx(BUCKET), 0.36 + i * 0.3, 0.35]} scale={[0.02, 0.12, 0.02]} />
        </group>
      ))}
      <mesh ref={book} geometry={GEO.box} material={MAT.accent} scale={[0.14, 0.18, 0.04]} />
    </group>
  );
}

/* 9 · HomeZ — Three Doors: a customer key bounces off the admin door, then opens its own. */
function ThreeDoors({ clock }: { clock: Clock }) {
  const key = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const xs = [-0.9, 0, 0.9];
  useFrame(() => {
    const t = clock.current.t;
    if (key.current) {
      const toAdmin = easeInOut(seg(t, 0, 0.5));
      const bounce = easeOut(seg(t, 0.5, 0.75));
      const toOwn = easeInOut(seg(t, 0.8, 1.25));
      const x = toOwn > 0 ? 0.9 + (-0.9 - 0.9) * toOwn : 0.9 * toAdmin;
      const z = toOwn > 0 ? 0.6 + (0.15 - 0.6) * toOwn : 0.85 + (0.15 - 0.85) * toAdmin + bounce * 0.45;
      key.current.position.set(x, 0.45, z);
      key.current.visible = t < 1.45;
    }
    if (door.current) door.current.rotation.y = -easeOut(seg(t, 1.25, 1.6)) * 1.2;
  });
  return (
    <group position={[0, 0, 0.42]}>
      {xs.map((x, i) => (
        <group key={x} position={[x, 0.11, 0]}>
          <mesh geometry={GEO.box} material={MAT.ink} position={[-0.2, 0.36, 0]} scale={[0.04, 0.72, 0.04]} />
          <mesh geometry={GEO.box} material={MAT.ink} position={[0.2, 0.36, 0]} scale={[0.04, 0.72, 0.04]} />
          <mesh geometry={GEO.box} material={MAT.ink} position={[0, 0.72, 0]} scale={[0.44, 0.04, 0.04]} />
          {i === 0 ? (
            <group ref={door} position={[-0.18, 0.35, 0]}>
              <mesh geometry={GEO.box} material={MAT.node} position={[0.18, 0, 0]} scale={[0.36, 0.68, 0.03]} />
            </group>
          ) : (
            <mesh geometry={GEO.box} material={MAT.node} position={[0, 0.35, 0]} scale={[0.36, 0.68, 0.03]} />
          )}
        </group>
      ))}
      <group ref={key}>
        <mesh material={MAT.accent} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.06, 0.018, 8, 20]} />
        </mesh>
        <mesh geometry={GEO.box} material={MAT.accent} position={[0.11, 0, 0]} scale={[0.14, 0.025, 0.025]} />
      </group>
      <Pulse at={0.5} clock={clock} position={[0.9, 0.5, 0.05]} />
    </group>
  );
}

export function GuardProp({ slug, clock }: { slug: string; clock: Clock; cache: TextureCache }) {
  switch (slug) {
    case 'mylawatan':
      return <TheGate clock={clock} />;
    case 'hripcb-lab':
      return <TheBench />;
    case 'mysumber':
      return <TheVault clock={clock} />;
    case 'ecosec-constructguard':
      return <ThreeGates clock={clock} />;
    case 'truebites':
      return <GhostPins clock={clock} />;
    case 'tarumt-chatbot':
      return <TheSieve clock={clock} />;
    case 'obesity-prediction':
      return <HonestTower clock={clock} />;
    case 'tarumt-library':
      return <HashShelf clock={clock} />;
    case 'homez-ecommerce':
      return <ThreeDoors clock={clock} />;
    default:
      return null;
  }
}
