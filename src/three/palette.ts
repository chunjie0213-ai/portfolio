/** Colour tokens mirrored from CSS (`src/index.css` html[data-side]). Keep in sync. */
import type { Side } from '../state/store.ts';

export const SIDES: Record<Side, { bg: string; ink: string; accent: string; muted: string }> = {
  toy: { bg: '#ECE8E0', ink: '#111114', accent: '#FF4F1F', muted: '#5E5E66' },
  engine: { bg: '#2233F0', ink: '#F3F0E8', accent: '#D9FF3E', muted: '#B9C0FF' },
  signal: { bg: '#FF4F1F', ink: '#111114', accent: '#111114', muted: '#3D170B' },
};

/** Project stages always live on the engine side (cobalt blueprint). */
export const ENGINE = SIDES.engine;
export const ACCENT = ENGINE.accent;
export const INK = ENGINE.ink;
export const MUTED = ENGINE.muted;
export const PLINTH = '#1424B8';
export const NODE = '#3A4BFF';
export const BG = ENGINE.bg;
