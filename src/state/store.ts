/**
 * App store: the single bridge between the DOM shell and the lazily loaded 3D layer.
 * The 3D layer reads it with `useApp.getState()` inside frames (no React re-renders).
 */
import { create } from 'zustand';
import {
  createAvatarState,
  poseOf,
  transition,
  type AvatarEvent,
  type AvatarState,
  type Pose,
} from './avatarMachine.ts';
import type { QualityTier } from './quality.ts';
import type { Lang } from '../data/projects.ts';

export type WebglState = 'off' | 'loading' | 'ready' | 'lost';
export type QualityOverride = 'auto' | 'high' | 'low';

/** What the 3D camera is looking at inside the active slot. */
export type Station = { kind: 'avatar' } | { kind: 'project'; slug: string };
export type SlotKind = 'vitrine' | 'stage' | 'about' | 'world';
export type Side = 'toy' | 'engine' | 'signal';

export interface PerfSnapshot {
  fps: number;
  calls: number;
  textures: number;
  dpr: number;
  renderer: string;
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode); preferences then last for the session only.
  }
}

function initialLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  const q = new URLSearchParams(window.location.search).get('lang');
  if (q === 'zh' || q === 'en') return q;
  return readStorage('cj-lang') === 'zh' ? 'zh' : 'en';
}

function initialQuickView(): boolean {
  if (typeof window === 'undefined') return false;
  const q = new URLSearchParams(window.location.search).get('view');
  if (q === 'quick') return true;
  if (q === 'full') return false;
  return readStorage('cj-view') === 'quick';
}

function initialReducedMotion(): { os: boolean; manual: boolean | null } {
  if (typeof window === 'undefined') return { os: false, manual: null };
  const os = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stored = readStorage('cj-reduced-motion');
  return { os, manual: stored === 'true' ? true : stored === 'false' ? false : null };
}

const motionInit = initialReducedMotion();

export interface AppState {
  lang: Lang;
  /** Sound preference. Audio itself only starts inside a user gesture. */
  sound: boolean;
  audioRunning: boolean;
  avatar: AvatarState;
  pose: Pose;
  osReducedMotion: boolean;
  manualReducedMotion: boolean | null;
  quickView: boolean;
  quality: QualityOverride;
  tier: QualityTier;
  webgl: WebglState;
  contextLosses: number;
  /** DOM element the 3D layer renders into, and what it should show there. */
  slot: HTMLElement | null;
  slotKind: SlotKind | null;
  station: Station;
  /** 0 = closed seam (fully rendered), 1 = fully open. Driven by hover / press / drag. */
  seamTarget: number;
  seamWidth: number;
  bootDone: boolean;
  paletteOpen: boolean;
  engineOpen: boolean;
  wireframeProps: boolean;
  perf: PerfSnapshot | null;
  /** Scene parts whose textures are on the GPU ('avatar', 'stage:<slug>'): DOM fallbacks hide then. */
  ready: Record<string, true>;
  toast: { id: number; text: string } | null;
  /** Colour side of the world for the current scene; the open Seam flips the hero to engine. */
  sceneSide: Side;
  seamFlip: boolean;

  setLang: (lang: Lang) => void;
  dispatch: (e: AvatarEvent) => void;
  tick: () => void;
  setSound: (on: boolean) => void;
  setAudioRunning: (running: boolean) => void;
  setReducedMotion: (on: boolean) => void;
  setQuickView: (on: boolean) => void;
  setQuality: (q: QualityOverride) => void;
  setTier: (t: QualityTier) => void;
  setWebgl: (s: WebglState) => void;
  noteContextLoss: () => void;
  setSlot: (el: HTMLElement | null, kind: SlotKind | null) => void;
  setStation: (s: Station) => void;
  setSeamTarget: (v: number) => void;
  setSeamWidth: (v: number) => void;
  setBootDone: () => void;
  setPaletteOpen: (open: boolean) => void;
  setEngineOpen: (open: boolean) => void;
  setWireframeProps: (on: boolean) => void;
  setPerf: (p: PerfSnapshot) => void;
  markReady: (key: string) => void;
  clearReady: () => void;
  showToast: (text: string) => void;
  setSceneSide: (side: Side) => void;
  setSeamFlip: (on: boolean) => void;
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : 0);

export const useApp = create<AppState>((set, get) => {
  const avatar0 = createAvatarState(now());
  return {
    lang: initialLang(),
    sound: false,
    audioRunning: false,
    avatar: avatar0,
    pose: poseOf(avatar0, now()),
    osReducedMotion: motionInit.os,
    manualReducedMotion: motionInit.manual,
    quickView: initialQuickView(),
    quality: (readStorage('cj-quality') as QualityOverride | null) ?? 'auto',
    tier: 'static',
    webgl: 'off',
    contextLosses: 0,
    slot: null,
    slotKind: null,
    station: { kind: 'avatar' },
    seamTarget: 0,
    seamWidth: 0.28,
    bootDone: false,
    paletteOpen: false,
    engineOpen: false,
    wireframeProps: false,
    perf: null,
    ready: {},
    toast: null,
    sceneSide: 'toy',
    seamFlip: false,

    setLang: (lang) => {
      writeStorage('cj-lang', lang);
      set({ lang });
    },
    dispatch: (e) => {
      const t = now();
      const avatar = transition(get().avatar, e, t);
      if (avatar === get().avatar) return;
      const pose = poseOf(avatar, t);
      set(pose === get().pose ? { avatar } : { avatar, pose });
    },
    tick: () => get().dispatch({ type: 'TICK' }),
    setSound: (on) => {
      writeStorage('cj-sound', on ? 'on' : 'off');
      set({ sound: on });
      get().dispatch({ type: 'SOUND', on });
    },
    setAudioRunning: (running) => set({ audioRunning: running }),
    setReducedMotion: (on) => {
      writeStorage('cj-reduced-motion', String(on));
      set({ manualReducedMotion: on });
    },
    setQuickView: (on) => {
      writeStorage('cj-view', on ? 'quick' : 'full');
      set({ quickView: on });
    },
    setQuality: (q) => {
      writeStorage('cj-quality', q);
      set({ quality: q });
    },
    setTier: (tier) => set({ tier }),
    setWebgl: (webgl) => set({ webgl }),
    noteContextLoss: () => set((s) => ({ contextLosses: s.contextLosses + 1 })),
    setSlot: (slot, slotKind) => set({ slot, slotKind }),
    setStation: (station) => {
      const cur = get().station;
      if (cur.kind === station.kind && (cur.kind === 'avatar' || (station.kind === 'project' && cur.slug === station.slug))) return;
      set({ station });
    },
    setSeamTarget: (seamTarget) => set({ seamTarget }),
    setSeamWidth: (seamWidth) => set({ seamWidth }),
    setBootDone: () => set({ bootDone: true }),
    setPaletteOpen: (paletteOpen) => {
      set({ paletteOpen });
      get().dispatch({ type: 'PALETTE', open: paletteOpen });
    },
    setEngineOpen: (engineOpen) => set({ engineOpen }),
    setWireframeProps: (wireframeProps) => set({ wireframeProps }),
    setPerf: (perf) => set({ perf }),
    markReady: (key) => {
      if (get().ready[key]) return;
      set((s) => ({ ready: { ...s.ready, [key]: true } }));
    },
    clearReady: () => set({ ready: {} }),
    setSceneSide: (sceneSide) => {
      if (get().sceneSide !== sceneSide) set({ sceneSide });
    },
    setSeamFlip: (seamFlip) => {
      if (get().seamFlip !== seamFlip) set({ seamFlip });
    },
    showToast: (text) => {
      const id = Date.now();
      set({ toast: { id, text } });
      window.setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null });
      }, 1800);
    },
  };
});

export const selectReducedMotion = (s: AppState) => s.manualReducedMotion ?? s.osReducedMotion;
export const selectSide = (s: AppState): Side => (s.seamFlip && s.sceneSide === 'toy' ? 'engine' : s.sceneSide);
