import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { easing } from 'maath';
import { useApp, selectReducedMotion, selectSide } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import { wireframeAllowed, type Pose } from '../state/avatarMachine.ts';
import { SIDES } from './palette.ts';
import { figureState, figureVisible } from './WorldProps.tsx';

/** The 3D figure (a real mesh: it can be turned all the way round). */
export const AVATAR_GLB = '/avatar/avatar.glb';

const BOOT_DELAY = 0.35;
const BOOT_SWEEP = 0.9;
/** Model is 1 unit tall in the file; the old cut-out plane was 2 units. */
const SCALE = 1.85;
const HALF_W = 0.27 * SCALE;
const TAU = Math.PI * 2;

/** What each state of the figure's mood machine does with a single, fixed mesh. */
const POSE_MOTION: Record<Pose, { yaw: number; roll: number }> = {
  idle: { yaw: 0, roll: 0 },
  welcome: { yaw: 0, roll: 0 },
  thinking: { yaw: 0.55, roll: 0.07 },
  presenting: { yaw: -0.5, roll: 0 },
  celebrate: { yaw: 0, roll: 0 },
  headphones: { yaw: 0, roll: 0 },
  coffee: { yaw: 0.2, roll: 0 },
};

/**
 * The toy: a real 3D mesh. It turns toward the cursor, can be dragged all the way round (and
 * turns back to face you a few seconds later), squashes when poked, spins when celebrating, and
 * the Seam opens its right half into the engine wireframe (and flips the world to its engine side).
 */
export function Avatar() {
  const group = useRef<THREE.Group>(null);
  const reduced = useApp(selectReducedMotion);
  const markReady = useApp((s) => s.markReady);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);

  // Clipping planes (world space) split the figure along the Seam.
  const planes = useMemo(
    () => ({
      wire: [new THREE.Plane(), new THREE.Plane()],
      skin: [new THREE.Plane(), new THREE.Plane()],
    }),
    []
  );
  const skin = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.85, clippingPlanes: planes.skin, clipIntersection: true });
    // The texture carries baked light; mix it in as emissive so the figure keeps its look on every side.
    m.color.setScalar(0.62);
    m.emissive.setScalar(1);
    m.emissiveIntensity = 0.5;
    return m;
  }, [planes]);
  const wire = useMemo(
    () => new THREE.MeshBasicMaterial({ wireframe: true, color: SIDES.toy.accent, clippingPlanes: planes.wire, transparent: true, opacity: 0.95 }),
    [planes]
  );
  const meshes = useRef<{ skin: THREE.Mesh; wire: THREE.Mesh } | null>(null);

  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  useEffect(() => {
    let alive = true;
    const disposables: { dispose(): void }[] = [];
    new GLTFLoader()
      .loadAsync(AVATAR_GLB)
      .then((gltf) => {
        if (!alive || !group.current) return;
        let src: THREE.Mesh | null = null;
        gltf.scene.traverse((o) => {
          if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
        });
        if (!src) return;
        const geo = (src as THREE.Mesh).geometry;
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const map = ((src as THREE.Mesh).material as THREE.MeshStandardMaterial).map;
        if (map) {
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = 4;
          skin.map = map;
          skin.emissiveMap = map;
          skin.needsUpdate = true;
          disposables.push(map);
        }
        disposables.push(geo);
        const skinMesh = new THREE.Mesh(geo, skin);
        const wireMesh = new THREE.Mesh(geo, wire);
        wireMesh.renderOrder = 3;
        const body = new THREE.Group();
        body.name = 'body';
        body.scale.setScalar(SCALE);
        body.add(skinMesh, wireMesh);
        group.current.add(body);
        meshes.current = { skin: skinMesh, wire: wireMesh };
        markReady('avatar');
      })
      .catch(() => {
        // Model failed to load: the DOM fallback figure stays visible.
      });
    return () => {
      alive = false;
      disposables.forEach((d) => d.dispose());
      skin.dispose();
      wire.dispose();
    };
  }, [skin, wire, markReady]);

  const tools = useMemo(
    () => ({
      raycaster: new THREE.Raycaster(),
      ndc: new THREE.Vector2(),
      accent: new THREE.Color(),
      right: new THREE.Vector3(),
      center: new THREE.Vector3(),
      tmp: new THREE.Vector3(),
      spring: { sway: 0, swayV: 0, squash: 0, squashV: 0, lastYaw: 0, pokes: slotPointer.pokes, eggs: 0 },
      turn: { base: 0, lastDrag: 0, idleFor: 0, spin: 0, jump: 0 },
    }),
    []
  );

  const state = useRef({
    shown: null as Pose | null,
    bootStart: -1,
    booted: useApp.getState().bootDone,
    line: 1,
    hitU: -1,
  });

  useFrame((frame, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const s = state.current;
    const app = useApp.getState();
    const now = performance.now();
    const t = frame.clock.elapsedTime;
    const g = group.current;
    const ms = meshes.current;
    if (!g || !ms) return;
    const body = g.children.find((c) => c.name === 'body') as THREE.Group | undefined;
    if (!body) return;
    const worldMode = app.slotKind === 'world';
    g.visible = figureVisible();
    const sp = tools.spring;
    const tn = tools.turn;

    // Accent follows the world's side (orange on toy, acid on engine).
    tools.accent.set(SIDES[selectSide(app)].accent);
    wire.color.lerp(tools.accent, Math.min(1, dt * 6));

    // --- Mood changes: one mesh, different motion --------------------------
    const pose = app.pose;
    if (pose !== s.shown) {
      if (s.shown !== null && !reduced) {
        sp.squashV += 4.5; // the toy "pops" into its new mood
        if (pose === 'celebrate') {
          tn.spin = 1;
          tn.jump = 1;
          sp.squashV += 6;
        }
        if (pose === 'welcome') tn.jump = 0.7;
      }
      s.shown = pose;
    }

    // --- Where is the camera's "right", and where is the figure? -------------
    tools.right.set(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize();
    g.getWorldPosition(tools.center);
    const cR = tools.right.dot(tools.center);

    // --- Picking: where across the figure is the pointer? --------------------
    s.hitU = -1;
    if (slotPointer.inside || slotPointer.pressed) {
      tools.ndc.set(slotPointer.x * 2 - 1, -(slotPointer.y * 2 - 1));
      tools.raycaster.setFromCamera(tools.ndc, camera);
      const hit = tools.raycaster.intersectObject(ms.skin, false)[0];
      if (hit) s.hitU = 0.5 + (tools.right.dot(hit.point) - cR) / (2 * HALF_W * g.scale.x);
    }

    // --- The Seam -------------------------------------------------------------
    const canWire = wireframeAllowed(app.avatar, now) && (pose === 'idle' || pose === 'welcome');
    if (!s.booted) {
      if (reduced) {
        s.booted = true;
        s.line = 0.5;
        app.setBootDone();
      } else {
        if (s.bootStart < 0) s.bootStart = t;
        const k = Math.min(1, Math.max(0, (t - s.bootStart - BOOT_DELAY) / BOOT_SWEEP));
        const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        s.line = 1 - eased * 0.5;
        if (k >= 1) {
          s.booted = true;
          app.setBootDone();
        }
      }
    } else {
      let line = 0.5;
      if (slotPointer.manualLine !== null) line = slotPointer.manualLine;
      // the mesh is narrower than the old cut-out plane, so the right half opens more generously
      else if (canWire && s.hitU >= 0) line = s.hitU > 0.5 ? Math.min(1, 0.6 + (s.hitU - 0.5) * 1.6) : 0.5 + app.seamWidth * 0.5;
      if (!canWire && slotPointer.manualLine === null) line = 0.5;
      if (reduced || slotPointer.manualLine !== null) s.line = line;
      else s.line += (line - s.line) * (1 - Math.exp(-dt / 0.1));
      // Opening the seam past the figure's midline flips the world to its engine side.
      if (worldMode && app.sceneSide === 'toy') {
        if (!app.seamFlip && s.line > 0.66) app.setSeamFlip(true);
        else if (app.seamFlip && s.line < 0.6) app.setSeamFlip(false);
      }
    }
    // wire shows between the midline and the seam line; the skin everywhere else
    const open = Math.max(0, s.line - 0.5) * 2 * HALF_W * g.scale.x * 1.15;
    planes.wire[0].set(tools.right, -cR);
    planes.wire[1].set(tools.tmp.copy(tools.right).negate(), cR + open);
    planes.skin[0].set(tools.tmp.copy(tools.right).negate(), cR);
    planes.skin[1].set(tools.right, -(cR + open));
    ms.wire.visible = open > 0.004;
    figureState.lift = sp.squash;

    // --- Turning: follow the pointer; drag spins it round and it stays there a while ----
    if (app.avatar.eggs !== sp.eggs) {
      sp.eggs = app.avatar.eggs;
      if (!reduced) sp.squashV += 9;
    }
    if (slotPointer.pokes !== sp.pokes) {
      sp.pokes = slotPointer.pokes;
      sp.squashV += 7;
    }
    const dragYaw = slotPointer.drag * 4;
    if (slotPointer.drag === 0 && tn.lastDrag !== 0) {
      tn.base += tn.lastDrag; // released: keep facing where it was turned
      tn.idleFor = 0;
    }
    tn.lastDrag = dragYaw;
    tn.idleFor += dt;
    if (slotPointer.drag === 0 && tn.idleFor > 3.2) {
      // after a while, turn back to face the visitor (the nearest full turn)
      easing.damp(tn, 'base', Math.round(tn.base / TAU) * TAU, 0.45, dt);
    }
    if (tn.spin > 0) tn.spin = Math.max(0, tn.spin - dt / 0.9);
    const spinYaw = (1 - tn.spin) * TAU * (tn.spin > 0 ? 1 : 0);
    const follow = reduced ? 0 : worldMode ? (slotPointer.x - 0.5) * 0.7 : slotPointer.inside ? (slotPointer.x - 0.5) * 0.4 : 0;
    const mo = POSE_MOTION[pose];
    const yawTarget = follow + tn.base + dragYaw + (reduced ? 0 : mo.yaw);
    easing.damp(g.rotation, 'y', yawTarget, slotPointer.drag !== 0 ? 0.08 : 0.32, dt);
    body.rotation.y = reduced ? 0 : spinYaw;
    const probe = window as unknown as { __avatarYaw?: number; __avatarSeam?: number };
    probe.__avatarYaw = g.rotation.y; // read by e2e tests
    probe.__avatarSeam = s.line;
    const tiltTarget = reduced || !slotPointer.inside ? 0 : (slotPointer.y - 0.5) * 0.12;
    easing.damp(g.rotation, 'x', tiltTarget, 0.3, dt);

    if (!reduced) {
      // Wobble: a damped spring kicked by the body's angular velocity; squash on pokes.
      const yawVel = (g.rotation.y - sp.lastYaw) / Math.max(dt, 1e-3);
      sp.lastYaw = g.rotation.y;
      sp.swayV += (-90 * sp.sway - 7 * sp.swayV - yawVel * 1.4) * dt;
      sp.sway += sp.swayV * dt;
      sp.squashV += (-140 * sp.squash - 9 * sp.squashV) * dt;
      sp.squash += sp.squashV * dt;
      const sq = THREE.MathUtils.clamp(sp.squash, -0.6, 0.6);
      const breathe = Math.sin(t * 1.6) * 0.006;
      body.scale.set(SCALE * (1 + sq * 0.12), SCALE * (1 - sq * 0.22 + breathe), SCALE * (1 + sq * 0.12));
      if (tn.jump > 0) tn.jump = Math.max(0, tn.jump - dt / 0.7);
      const hop = tn.jump > 0 ? Math.sin((1 - tn.jump) * Math.PI) * 0.35 : 0;
      const groove = pose === 'headphones' ? Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.05 : 0;
      body.position.y = Math.sin(t * 1.6) * 0.008 + hop + groove;
      const sipSway = pose === 'coffee' ? Math.sin(t * 0.9) * 0.03 : 0;
      easing.damp(body.rotation, 'z', THREE.MathUtils.clamp(sp.sway, -0.35, 0.35) * 0.25 + mo.roll + sipSway, 0.2, dt);
    } else {
      body.scale.setScalar(SCALE);
      body.position.y = 0;
      body.rotation.z = 0;
    }
  });

  return <group ref={group} />;
}
