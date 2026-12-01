import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { easing } from 'maath';
import { useApp, selectReducedMotion, selectSide } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import { wireframeAllowed, type Pose } from '../state/avatarMachine.ts';
import { AVATAR_FRAG, AVATAR_VERT } from './shaders.ts';
import { TextureCache } from './textureCache.ts';
import { SIDES } from './palette.ts';
import { figureState, figureVisible } from './WorldProps.tsx';

export const poseUrl = (pose: Pose | 'wireframe') => `/avatar/cut/${pose}.webp`;
export const depthUrl = (pose: Pose | 'wireframe') => `/avatar/cut/${pose}-depth.png`;

const DISSOLVE = 0.22;
const BOOT_DELAY = 0.35;
const BOOT_SWEEP = 0.9;
const DEPTH = 0.3;

/**
 * The toy. A cut-out pose on a depth-displaced plane: it turns toward the cursor like a solid
 * figure, its head bobbles on a spring, it squashes when poked, spins when dragged, and the
 * Seam opens its engine half (and flips the world to the engine side).
 */
export function Avatar({ cache }: { cache: TextureCache }) {
  const mesh = useRef<THREE.Mesh>(null);
  const reduced = useApp(selectReducedMotion);
  const markReady = useApp((s) => s.markReady);
  const camera = useThree((s) => s.camera);

  const uniforms = useMemo(
    () => ({
      uPoseA: { value: null as THREE.Texture | null },
      uPoseB: { value: null as THREE.Texture | null },
      uWire: { value: null as THREE.Texture | null },
      uDepthA: { value: null as THREE.Texture | null },
      uDepthB: { value: null as THREE.Texture | null },
      uMix: { value: 0 },
      uLine: { value: 1 },
      uScanY: { value: 0.5 },
      uScan: { value: 0 },
      uTime: { value: 0 },
      uHasWire: { value: 0 },
      uFlash: { value: 0 },
      uGlint: { value: 0 },
      uDepth: { value: DEPTH },
      uSway: { value: 0 },
      uSquash: { value: 0 },
      uAccent: { value: new THREE.Color(SIDES.toy.accent) },
    }),
    []
  );

  // Created imperatively: R3F clones a `uniforms` prop, which would detach these references.
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: AVATAR_VERT,
        fragmentShader: AVATAR_FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [uniforms]
  );
  const geometry = useMemo(() => new THREE.PlaneGeometry(2, 2, 96, 96), []);
  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry]
  );

  const tools = useMemo(
    () => ({
      raycaster: new THREE.Raycaster(),
      ndc: new THREE.Vector2(),
      accent: new THREE.Color(),
      spring: { sway: 0, swayV: 0, squash: 0, squashV: 0, lastYaw: 0, pokes: slotPointer.pokes },
      glint: { near: false, cooldown: 0 },
    }),
    []
  );

  const state = useRef({
    shown: null as Pose | null,
    target: null as Pose | null,
    mixing: false,
    bootStart: -1,
    booted: useApp.getState().bootDone,
    hitU: -1,
  });

  useEffect(() => {
    let alive = true;
    const first = useApp.getState().pose;
    Promise.all([
      cache.load(poseUrl(first)),
      cache.load(poseUrl('wireframe')),
      cache.load(depthUrl(first), { linear: true }),
    ])
      .then(([pose, wire, depth]) => {
        if (!alive) return;
        uniforms.uPoseA.value = pose;
        uniforms.uPoseB.value = pose;
        uniforms.uWire.value = wire;
        uniforms.uDepthA.value = depth;
        uniforms.uDepthB.value = depth;
        uniforms.uHasWire.value = 1;
        state.current.shown = first;
        markReady('avatar');
      })
      .catch(() => {
        // Texture failed: the DOM fallback figure stays visible.
      });
    return () => {
      alive = false;
    };
  }, [cache, uniforms, markReady]);

  useFrame((frame, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const s = state.current;
    const app = useApp.getState();
    const now = performance.now();
    const t = frame.clock.elapsedTime;
    uniforms.uTime.value = t;
    if (!s.shown) return;
    const m = mesh.current;
    const worldMode = app.slotKind === 'world';
    if (m) m.visible = figureVisible();

    // Accent follows the world's side (orange on toy, acid on engine).
    tools.accent.set(SIDES[selectSide(app)].accent);
    uniforms.uAccent.value.lerp(tools.accent, Math.min(1, dt * 6));

    // --- Pose changes -------------------------------------------------------
    const wanted = app.pose;
    if (wanted !== s.shown && wanted !== s.target) {
      s.target = wanted;
      Promise.all([cache.load(poseUrl(wanted)), cache.load(depthUrl(wanted), { linear: true })]).then(([tex, depth]) => {
        if (s.target !== wanted) return;
        if (reduced || wanted === 'surprised' || s.shown === 'surprised') {
          uniforms.uPoseA.value = tex;
          uniforms.uPoseB.value = tex;
          uniforms.uDepthA.value = depth;
          uniforms.uDepthB.value = depth;
          uniforms.uMix.value = 0;
          s.shown = wanted;
          s.target = null;
          if (wanted === 'surprised') {
            uniforms.uFlash.value = 1;
            tools.spring.squashV += 9;
          }
          return;
        }
        uniforms.uPoseB.value = tex;
        uniforms.uDepthB.value = depth;
        uniforms.uMix.value = 0.0001;
        s.mixing = true;
        if (!reduced) tools.spring.squashV += 4.5; // the toy "pops" into its new pose
      });
    }
    if (s.mixing) {
      uniforms.uMix.value = Math.min(1, uniforms.uMix.value + dt / DISSOLVE);
      if (uniforms.uMix.value >= 1) {
        uniforms.uPoseA.value = uniforms.uPoseB.value;
        uniforms.uDepthA.value = uniforms.uDepthB.value;
        uniforms.uMix.value = 0;
        s.mixing = false;
        s.shown = s.target ?? s.shown;
        if (s.shown === 'celebrate') {
          uniforms.uFlash.value = 0.8;
          tools.spring.squashV += 6;
        }
        s.target = null;
      }
    }
    uniforms.uFlash.value = Math.max(0, uniforms.uFlash.value - dt * 2.2);

    // --- Picking: where on the figure is the pointer? ----------------------
    s.hitU = -1;
    if (m && (slotPointer.inside || slotPointer.pressed)) {
      tools.ndc.set(slotPointer.x * 2 - 1, -(slotPointer.y * 2 - 1));
      tools.raycaster.setFromCamera(tools.ndc, camera);
      const hit = tools.raycaster.intersectObject(m, false)[0];
      if (hit?.uv) {
        s.hitU = hit.uv.x;
        uniforms.uScanY.value += (hit.uv.y - uniforms.uScanY.value) * Math.min(1, dt * 10);
      }
    }

    // --- The Seam -----------------------------------------------------------
    const canWire = wireframeAllowed(app.avatar, now) && s.shown === 'idle' && !s.mixing;
    let line = 0.5;
    if (!s.booted) {
      if (reduced) {
        s.booted = true;
        app.setBootDone();
      } else {
        if (s.bootStart < 0) s.bootStart = t;
        const k = Math.min(1, Math.max(0, (t - s.bootStart - BOOT_DELAY) / BOOT_SWEEP));
        const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        uniforms.uLine.value = 1 - eased * 0.5;
        if (k >= 1) {
          s.booted = true;
          app.setBootDone();
        }
      }
    } else {
      if (slotPointer.manualLine !== null) line = slotPointer.manualLine;
      else if (canWire && s.hitU >= 0) line = s.hitU > 0.5 ? Math.min(1, s.hitU + 0.05) : 0.5 + app.seamWidth * 0.5;
      if (!canWire && slotPointer.manualLine === null) line = 0.5;
      if (reduced || slotPointer.manualLine !== null) uniforms.uLine.value = line;
      else easing.damp(uniforms.uLine, 'value', line, 0.1, dt);
      // Opening the seam past the figure's midline flips the world to its engine side.
      if (worldMode && app.sceneSide === 'toy') {
        const open = uniforms.uLine.value;
        if (!app.seamFlip && open > 0.66) app.setSeamFlip(true);
        else if (app.seamFlip && open < 0.6) app.setSeamFlip(false);
      }
    }
    easing.damp(uniforms.uScan, 'value', canWire && s.hitU >= 0 ? 1 : 0, 0.2, dt);

    // Glasses glint: when the pointer first comes near the face, one sweep (then a cooldown).
    const gl = tools.glint;
    gl.cooldown = Math.max(0, gl.cooldown - dt);
    const nearFace = s.hitU >= 0 && uniforms.uScanY.value > 0.6 && uniforms.uScanY.value < 0.9;
    if (nearFace && !gl.near && gl.cooldown === 0 && !reduced && uniforms.uGlint.value === 0) {
      uniforms.uGlint.value = 0.0001;
      gl.cooldown = 4;
    }
    gl.near = nearFace;
    if (uniforms.uGlint.value > 0) {
      uniforms.uGlint.value += dt / 0.6;
      if (uniforms.uGlint.value >= 1) uniforms.uGlint.value = 0;
    }
    figureState.lift = uniforms.uSquash.value;

    // --- Body: yaw toward the pointer, drag spin, bobble, squash ------------
    if (!m) return;
    const sp = tools.spring;
    if (slotPointer.pokes !== sp.pokes) {
      sp.pokes = slotPointer.pokes;
      sp.squashV += 7;
    }
    const follow = reduced ? 0 : worldMode ? (slotPointer.x - 0.5) * 0.7 : slotPointer.inside ? (slotPointer.x - 0.5) * 0.4 : 0;
    const yawTarget = follow + slotPointer.drag * 2.2;
    easing.damp(m.rotation, 'y', yawTarget, 0.32, dt);
    const tiltTarget = reduced || !slotPointer.inside ? 0 : (slotPointer.y - 0.5) * 0.12;
    easing.damp(m.rotation, 'x', tiltTarget, 0.3, dt);

    if (!reduced) {
      // Bobble: a damped spring kicked by the body's angular velocity.
      const yawVel = (m.rotation.y - sp.lastYaw) / Math.max(dt, 1e-3);
      sp.lastYaw = m.rotation.y;
      sp.swayV += (-90 * sp.sway - 7 * sp.swayV - yawVel * 1.4) * dt;
      sp.sway += sp.swayV * dt;
      sp.squashV += (-140 * sp.squash - 9 * sp.squashV) * dt;
      sp.squash += sp.squashV * dt;
      uniforms.uSway.value = THREE.MathUtils.clamp(sp.sway, -0.35, 0.35);
      uniforms.uSquash.value = THREE.MathUtils.clamp(sp.squash, -0.6, 0.6);
      m.position.y = Math.sin(t * 1.6) * 0.008;
    } else {
      uniforms.uSway.value = 0;
      uniforms.uSquash.value = 0;
    }
  });

  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={2} />;
}
