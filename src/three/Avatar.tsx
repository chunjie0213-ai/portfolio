import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { easing } from 'maath';
import { useApp, selectReducedMotion } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import { wireframeAllowed, type Pose } from '../state/avatarMachine.ts';
import { AVATAR_FRAG, VERT_UV } from './shaders.ts';
import { TextureCache } from './textureCache.ts';
import { ACCENT, BG } from './palette.ts';

export const poseUrl = (pose: Pose) => `/avatar/avatar-${pose}.jpeg`;
const WIRE_URL = '/avatar/avatar-wireframe.jpeg';

/** Pose crossfade length (s). Surprised is a hard cut: its legs do not align with other poses. */
const DISSOLVE = 0.45;
const BOOT_DELAY = 0.35;
const BOOT_SWEEP = 0.9;

export function Avatar({ cache }: { cache: TextureCache }) {
  const mesh = useRef<THREE.Mesh>(null);
  const reduced = useApp(selectReducedMotion);
  const markReady = useApp((s) => s.markReady);

  const uniforms = useMemo(
    () => ({
      uPoseA: { value: null as THREE.Texture | null },
      uPoseB: { value: null as THREE.Texture | null },
      uWire: { value: null as THREE.Texture | null },
      uMix: { value: 0 },
      uLine: { value: 1 },
      uScanY: { value: 0.5 },
      uScan: { value: 0 },
      uTime: { value: 0 },
      uHasWire: { value: 0 },
      uFlash: { value: 0 },
      uAccent: { value: new THREE.Color(ACCENT) },
      // Plate background in linear space (textures are sampled linear).
      uBgLin: { value: new THREE.Color(BG) },
    }),
    []
  );

  // Created imperatively: R3F clones a `uniforms` prop, which would detach these references.
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT_UV,
        fragmentShader: AVATAR_FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [uniforms]
  );
  useEffect(() => () => material.dispose(), [material]);

  const state = useRef({
    shown: null as Pose | null,
    target: null as Pose | null,
    mixing: false,
    bootStart: -1,
    booted: useApp.getState().bootDone,
  });

  // Initial textures: idle + wireframe (both pinned in the cache).
  useEffect(() => {
    let alive = true;
    const first = useApp.getState().pose;
    Promise.all([cache.load(poseUrl(first)), cache.load(WIRE_URL)])
      .then(([pose, wire]) => {
        if (!alive) return;
        uniforms.uPoseA.value = pose;
        uniforms.uPoseB.value = pose;
        uniforms.uWire.value = wire;
        uniforms.uHasWire.value = 1;
        state.current.shown = first;
        markReady('avatar');
      })
      .catch(() => {
        // Texture failed: the DOM fallback image stays visible (no blank vitrine).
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
    uniforms.uTime.value = frame.clock.elapsedTime;
    if (!s.shown) return;

    // --- Pose changes -------------------------------------------------------
    const wanted = app.pose;
    if (wanted !== s.shown && wanted !== s.target) {
      s.target = wanted;
      cache.load(poseUrl(wanted)).then((tex) => {
        if (s.target !== wanted) return;
        if (reduced || wanted === 'surprised' || s.shown === 'surprised') {
          uniforms.uPoseA.value = tex;
          uniforms.uPoseB.value = tex;
          uniforms.uMix.value = 0;
          s.shown = wanted;
          s.target = null;
          if (wanted === 'surprised') uniforms.uFlash.value = 1;
          return;
        }
        uniforms.uPoseB.value = tex;
        uniforms.uMix.value = 0.0001;
        s.mixing = true;
      });
    }
    if (s.mixing) {
      uniforms.uMix.value = Math.min(1, uniforms.uMix.value + dt / DISSOLVE);
      if (uniforms.uMix.value >= 1) {
        uniforms.uPoseA.value = uniforms.uPoseB.value;
        uniforms.uMix.value = 0;
        s.mixing = false;
        s.shown = s.target ?? s.shown;
        if (s.shown === 'celebrate') uniforms.uFlash.value = 0.8;
        s.target = null;
      }
    }
    uniforms.uFlash.value = Math.max(0, uniforms.uFlash.value - dt * 2.2);

    // --- The Seam -----------------------------------------------------------
    const canWire = wireframeAllowed(app.avatar, now) && s.shown === 'idle' && !s.mixing;
    let line = 0.5;
    if (!s.booted) {
      // Boot: the figure arrives half-rendered; an amber line completes the render.
      if (reduced) {
        s.booted = true;
        app.setBootDone();
      } else {
        if (s.bootStart < 0) s.bootStart = frame.clock.elapsedTime;
        const t = (frame.clock.elapsedTime - s.bootStart - BOOT_DELAY) / BOOT_SWEEP;
        const k = Math.min(1, Math.max(0, t));
        const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        line = 1 - eased * 0.5;
        uniforms.uLine.value = line;
        if (k >= 1) {
          s.booted = true;
          app.setBootDone();
        }
        return;
      }
    }
    if (slotPointer.manualLine !== null) {
      line = slotPointer.manualLine;
    } else if (canWire && (slotPointer.inside || slotPointer.pressed)) {
      const px = slotPointer.x;
      line = px > 0.5 ? Math.min(1, px + 0.04) : 0.5 + app.seamWidth * 0.5;
    }
    if (!canWire && slotPointer.manualLine === null) line = 0.5;
    if (reduced || slotPointer.manualLine !== null) uniforms.uLine.value = line;
    else easing.damp(uniforms.uLine, 'value', line, 0.12, dt);

    const scanOn = canWire && slotPointer.inside ? 1 : 0;
    easing.damp(uniforms.uScan, 'value', scanOn, 0.2, dt);
    easing.damp(uniforms.uScanY, 'value', 1 - slotPointer.y, 0.08, dt);

    // --- Breathing + parallax tilt -----------------------------------------
    const m = mesh.current;
    if (m) {
      const breathe = reduced ? 0 : Math.sin(frame.clock.elapsedTime * 1.6) * 0.004;
      m.scale.set(1, 1 + breathe, 1);
      const tiltX = !reduced && slotPointer.inside ? (slotPointer.y - 0.5) * 0.08 : 0;
      const tiltY = !reduced && slotPointer.inside ? (slotPointer.x - 0.5) * 0.12 : 0;
      easing.dampE(m.rotation, [tiltX, tiltY, 0], 0.25, dt);
    }
  });

  return (
    <mesh ref={mesh} position={[0, 0, 0]} renderOrder={1} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
