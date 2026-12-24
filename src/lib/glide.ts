import { animate } from 'framer-motion';

const EASE_GLIDE = [0.42, 0, 0.12, 1] as const;

let stopCurrent: (() => void) | null = null;
let target: number | null = null;

/** Where the page is heading right now, or null when it is at rest. */
export const glideTarget = () => target;

export function stopGlide() {
  stopCurrent?.();
}

/**
 * Scrolls the page on one silky, immediate-start curve. Scroll snapping is off while it runs,
 * because the browser would otherwise pull at every step. Touch, a mouse press or a scroll key takes over.
 */
export function glideTo(top: number, reducedMotion = false) {
  stopGlide();
  const root = document.documentElement;
  const end = Math.max(0, Math.min(Math.round(top), root.scrollHeight - window.innerHeight));
  if (reducedMotion || Math.abs(end - window.scrollY) < 2) {
    window.scrollTo(0, end);
    return;
  }

  root.style.scrollSnapType = 'none';
  target = end;
  const screens = Math.abs(end - window.scrollY) / Math.max(1, window.innerHeight);
  const events = ['touchstart', 'pointerdown', 'keydown'] as const;

  const finish = () => {
    controls.stop();
    root.style.scrollSnapType = '';
    target = null;
    stopCurrent = null;
    events.forEach((name) => window.removeEventListener(name, finish));
  };
  const controls = animate(window.scrollY, end, {
    duration: Math.min(1.5, 0.86 + Math.max(0, screens - 1) * 0.11),
    ease: EASE_GLIDE,
    onUpdate: (y) => window.scrollTo(0, y),
    onComplete: finish,
  });
  stopCurrent = finish;
  events.forEach((name) => window.addEventListener(name, finish, { passive: true }));
}

export function glideToId(id: string, reducedMotion = false) {
  const el = document.getElementById(id);
  if (el) glideTo(el.getBoundingClientRect().top + window.scrollY, reducedMotion);
}
