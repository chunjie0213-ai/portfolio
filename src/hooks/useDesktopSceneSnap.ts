import { useEffect, useRef } from 'react';
import { glideTarget, glideTo } from '../lib/glide';

const SNAP_IDS = [
  'hero',
  'scene-mylawatan',
  'scene-mysumber',
  'scene-hripcb-lab',
  'scene-ecosec-constructguard',
  'scene-tarumt-chatbot',
  'skills',
  'more',
  'contact',
];

/**
 * Desktop single-flick scene glider for the Home route.
 * - One mouse wheel notch or trackpad flick, or PageDown / PageUp / Space, glides smoothly
 *   to the next/previous section anchor and settles cleanly without creeping between scenes.
 * - Uses smart trackpad momentum cooldown so a macOS trackpad flick moves exactly one scene.
 * - Never traps the user, never intercepts horizontal/pinch gestures, never blocks "Also built"
 *   or Contact, and disables itself on mobile (<1024px) and under prefers-reduced-motion.
 */
export function useDesktopSceneSnap(enabled: boolean) {
  const lastWheelRef = useRef({ time: 0, size: 0, dir: 0, stepped: 0 });

  useEffect(() => {
    if (!enabled) return;

    const getTargets = (): number[] => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const pts: number[] = [];
      for (const id of SNAP_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top =
          id === 'contact'
            ? maxScroll
            : Math.min(maxScroll, Math.max(0, Math.round(window.scrollY + el.getBoundingClientRect().top)));
        if (pts.length === 0 || Math.abs(pts[pts.length - 1] - top) > 24) {
          pts.push(top);
        }
      }
      return pts;
    };

    const glideStep = (dir: 1 | -1): boolean => {
      const targets = getTargets();
      if (targets.length === 0) return false;
      // Mid-glide, count from where the page is heading, so a second flick goes one further
      const y = glideTarget() ?? window.scrollY;

      // Find nearest anchor index
      let nearestIdx = 0;
      let minDist = Infinity;
      targets.forEach((t, i) => {
        const d = Math.abs(t - y);
        if (d < minDist) {
          minDist = d;
          nearestIdx = i;
        }
      });

      const nextIdx = Math.max(0, Math.min(targets.length - 1, nearestIdx + dir));
      if (nextIdx === nearestIdx && minDist < 12) {
        return false; // Already at very top or very bottom — let native scroll handle
      }

      const targetY = targets[nextIdx];
      glideTo(targetY);
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      if (window.innerWidth < 1024) return;
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const gliding = glideTarget() !== null;
      const size = Math.abs(e.deltaY);
      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
      const last = lastWheelRef.current;
      const time = e.timeStamp;

      // A trackpad flick keeps sending ever smaller events for a second. Only a pause, a change of
      // direction, or steady full notches count as a new wish to move.
      const paused = time - last.time > 160;
      const turned = dir !== last.dir && size > 12;
      const keepsPushing = time - last.stepped > 850 && size >= 40 && size >= last.size;
      last.time = time;
      last.size = size;

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (!gliding && (dir > 0 ? window.scrollY >= maxScroll - 6 : window.scrollY <= 6)) return;

      e.preventDefault();
      if (size < 4 || !(paused || turned || keepsPushing)) return;
      last.dir = dir;
      last.stepped = time;
      glideStep(dir);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (window.innerWidth < 1024) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isInteractive =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        target?.getAttribute('role') === 'slider';

      if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && !isInteractive)) {
        if (glideStep(1)) {
          e.preventDefault();
        }
      } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !isInteractive)) {
        if (glideStep(-1)) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enabled]);
}
