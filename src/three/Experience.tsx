/**
 * The WebGL layer (lazy chunk). One persistent, fixed, transparent canvas renders the world
 * into whichever DOM "slot" is active (vitrine on Home/About, stage on a case page) using a
 * scissor viewport, so all text and layout stay real DOM. Nothing here is required for the
 * site to work: if this chunk fails or the context is lost, DOM fallbacks stay visible.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useApp, selectReducedMotion } from '../state/store.ts';
import { stepTier, tierSettings } from '../state/quality.ts';
import { getProjects, PROJECT_SLUGS } from '../data/projects.ts';
import { Avatar, poseUrl, depthUrl } from './Avatar.tsx';
import { ContactShadow, FloatingCubes, PlinthRing, SideAtmosphere, nearProjects } from './WorldProps.tsx';
import { world } from '../state/world.ts';
import { CameraRig } from './CameraRig.tsx';
import { Stage, MAT } from './Stage.tsx';
import { TextureCache } from './textureCache.ts';
import { SIDES } from './palette.ts';




/** Renders the scene into the active slot's rect every frame (priority 1 = manual render). */
function SlotRenderer() {
  const { gl, scene, camera } = useThree();
  useFrame(() => {
    const { slot, webgl } = useApp.getState();
    gl.setScissorTest(false);
    gl.clear(true, true, false);
    // First frame, and the first frame after a context restore (three re-uploads resources).
    if (webgl === 'loading') useApp.getState().setWebgl('ready');
    if (!slot) return;
    const r = slot.getBoundingClientRect();
    const c = gl.domElement.getBoundingClientRect();
    if (r.bottom < c.top || r.top > c.bottom || r.width < 2 || r.height < 2) return;
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = r.width / r.height;
    if (Math.abs(cam.aspect - aspect) > 1e-4) {
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
    const x = r.left - c.left;
    const y = c.height - (r.bottom - c.top);
    gl.setViewport(x, y, r.width, r.height);
    gl.setScissor(x, y, r.width, r.height);
    gl.setScissorTest(true);
    gl.render(scene, cam);
    gl.setScissorTest(false);
  }, 1);
  return null;
}

/** FPS + renderer counters; steps the quality tier down when frames stay slow. */
function PerfProbe() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('debug')) {
      (window as unknown as { __three?: unknown }).__three = { gl, scene, THREE, get camera() { return camera; } };
    }
  }, [gl, scene, camera]);
  const debug = useMemo(() => new URLSearchParams(window.location.search).has('debug'), []);
  const acc = useRef({ frames: 0, start: performance.now(), slow: 0, lastStep: 0, warm: performance.now() });
  const renderer = useMemo(() => {
    const ctx = gl.getContext();
    const ext = ctx.getExtension('WEBGL_debug_renderer_info');
    return String(ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER));
  }, [gl]);

  useFrame(() => {
    const a = acc.current;
    a.frames++;
    const now = performance.now();
    if (now - a.start < 1000) return;
    const fps = (a.frames * 1000) / (now - a.start);
    a.frames = 0;
    a.start = now;
    const app = useApp.getState();
    const snapshot = {
      fps: Math.round(fps),
      calls: gl.info.render.calls,
      textures: gl.info.memory.textures,
      dpr: Math.round(gl.getPixelRatio() * 100) / 100,
      renderer,
    };
    if (debug) (window as unknown as { __perf?: typeof snapshot }).__perf = snapshot;
    if (app.engineOpen) app.setPerf(snapshot);

    // Adaptive quality: only while animating, visible, after warm-up, user on "auto".
    const animating = !selectReducedMotion(app) && !document.hidden && app.slot !== null;
    if (!animating || app.quality !== 'auto' || now - a.warm < 3000) return;
    a.slow = fps < 40 ? a.slow + 1 : 0;
    if (a.slow >= 2 && now - a.lastStep > 4000 && app.tier !== 'low') {
      a.slow = 0;
      a.lastStep = now;
      app.setTier(stepTier(app.tier, -1));
    }
  }, 2);
  return null;
}

/** Re-renders on demand when reduced motion pauses the loop (scroll moves the slot). */
function DemandInvalidator({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active) return;
    const kick = () => invalidate();
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    const unsub = useApp.subscribe(kick);
    kick();
    return () => {
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      unsub();
    };
  }, [active, invalidate]);
  return null;
}

function WireframeToggle() {
  const on = useApp((s) => s.wireframeProps);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    Object.values(MAT).forEach((m) => {
      if ('wireframe' in m) (m as THREE.MeshStandardMaterial).wireframe = on;
    });
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (mesh.isMesh && mat && mat.type === 'MeshStandardMaterial') mat.wireframe = on;
    });
  }, [on, scene]);
  return null;
}

function World() {
  const lang = useApp((s) => s.lang);
  const station = useApp((s) => s.station);
  const slotKind = useApp((s) => s.slotKind);
  const tier = useApp((s) => s.tier);
  const gl = useThree((s) => s.gl);
  const projects = useMemo(() => getProjects(lang), [lang]);
  const touch = useMemo(() => window.matchMedia('(hover: none), (pointer: coarse)').matches, []);
  const settings = tierSettings(tier, touch);

  const avatarCache = useMemo(
    () => new TextureCache(10, [poseUrl('idle'), poseUrl('wireframe'), depthUrl('idle'), depthUrl('wireframe')]),
    []
  );
  const screenCache = useMemo(() => new TextureCache(9), []);
  useEffect(() => {
    avatarCache.attach(gl);
    screenCache.attach(gl);
    return () => {
      avatarCache.disposeAll();
      screenCache.disposeAll();
    };
  }, [gl, avatarCache, screenCache]);

  const worldMode = slotKind === 'world';

  // Slot mode: keep the current project stage plus the previous one (for the flight between).
  const [mounted, setMounted] = useState<string[]>([]);
  useEffect(() => {
    if (worldMode || station.kind !== 'project') return;
    setMounted((m) => {
      if (m[m.length - 1] === station.slug) return m;
      const keep = settings.stageRadius === 0 ? [] : m.filter((s) => s !== station.slug).slice(-1);
      return [...keep, station.slug];
    });
  }, [station, settings.stageRadius, worldMode]);

  // World mode: mount the stages around the scroll position (re-render only when the set changes).
  const [near, setNear] = useState<string[]>([]);
  useFrame(() => {
    if (!worldMode) return;
    const next = nearProjects(settings.stageRadius === 0 ? 0 : 1);
    if (next.join() !== near.join()) setNear(next);
  });

  const list = worldMode ? near : mounted;
  return (
    <>
      <SideAtmosphere />
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 6, 5]} intensity={1.6} />
      <directionalLight position={[-4, 3, -2]} intensity={0.45} color="#C9D2FF" />
      <Avatar cache={avatarCache} />
      <ContactShadow />
      {slotKind !== 'stage' && <FloatingCubes />}
      {worldMode && <PlinthRing slugs={PROJECT_SLUGS} />}
      {list.map((slug) => {
        const p = projects.find((x) => x.slug === slug);
        if (!p) return null;
        const play = slotKind === 'stage' && station.kind === 'project' && station.slug === slug;
        const worldIndex = worldMode ? world.entries.findIndex((e) => e.stop.kind === 'project' && e.stop.slug === slug) : undefined;
        return <Stage key={slug} project={p} cache={screenCache} slugs={PROJECT_SLUGS} play={play} worldIndex={worldIndex} />;
      })}
      <CameraRig slugs={PROJECT_SLUGS} parallax={settings.pointerParallax} />
    </>
  );
}

export default function Experience() {
  const tier = useApp((s) => s.tier);
  const reduced = useApp(selectReducedMotion);
  const slot = useApp((s) => s.slot);
  const engineOpen = useApp((s) => s.engineOpen);
  const touch = useMemo(() => window.matchMedia('(hover: none), (pointer: coarse)').matches, []);
  const settings = tierSettings(tier, touch);
  const [hidden, setHidden] = useState(document.hidden);
  const [slotVisible, setSlotVisible] = useState(true);

  // Per-instance: true while this layer is being torn down on purpose (quick view, static
  // tier). R3F then forces a context loss that must not count as a real GPU failure.
  const disposing = useRef(false);
  useLayoutEffect(() => {
    disposing.current = false;
    return () => {
      disposing.current = true;
    };
  }, []);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!slot) return;
    const io = new IntersectionObserver(([e]) => setSlotVisible(e.isIntersecting), { rootMargin: '80px' });
    io.observe(slot);
    return () => io.disconnect();
  }, [slot]);

  const active = !!slot && slotVisible && !hidden;
  // No slot (e.g. the projects table): render on demand only, so the layer still reports ready.
  const frameloop: 'always' | 'demand' | 'never' = !slot
    ? 'demand'
    : !active
      ? engineOpen
        ? 'demand'
        : 'never'
      : reduced
        ? 'demand'
        : 'always';

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('debug')) {
      (window as unknown as { __frameloop?: string }).__frameloop = frameloop;
    }
  }, [frameloop]);

  return (
    <Canvas
      className="webgl-layer"
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
      frameloop={frameloop}
      dpr={settings.dpr}
      gl={{
        alpha: true,
        antialias: tier === 'high',
        stencil: false,
        depth: true,
        powerPreference: tier === 'low' ? 'default' : 'high-performance',
        preserveDrawingBuffer: false,
      }}
      camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0, 6] }}
      resize={{ scroll: false, debounce: { scroll: 50, resize: 150 } }}
      events={undefined}
      onCreated={({ gl, scene }) => {
        gl.setClearColor(0x000000, 0);
        gl.autoClear = false;
        scene.fog = new THREE.Fog(SIDES.toy.bg, 18, 52);
        const canvas = gl.domElement;
        canvas.addEventListener('webglcontextlost', (e) => {
          if (disposing.current) return;
          e.preventDefault(); // allow the browser to restore the context
          const app = useApp.getState();
          app.noteContextLoss();
          app.setWebgl('lost');
        });
        canvas.addEventListener('webglcontextrestored', () => {
          if (disposing.current) return;
          // three.js rebuilds programs and re-uploads textures lazily; the next frame marks ready.
          useApp.getState().setWebgl('loading');
        });
        document.documentElement.dataset.webglGuard = 'on';
      }}
    >
      <SlotRenderer />
      <PerfProbe />
      <DemandInvalidator active={frameloop === 'demand'} />
      <WireframeToggle />
      <World />
    </Canvas>
  );
}
