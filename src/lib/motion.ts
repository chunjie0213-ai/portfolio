import { useEffect, useState } from 'react';
import type { Transition } from 'framer-motion';

/**
 * Shared motion system for the entire portfolio.
 * Slow, heavy, confident physics with one ease curve and three calibrated springs.
 */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Heavy architectural motion: sheet arrivals, dealt postcards, 3D phone turns, monitor swing */
export const SPRING_HEAVY = {
  type: 'spring' as const,
  stiffness: 185,
  damping: 28,
  mass: 1.05,
};

/** Smooth pointer-following lag: hero cover, PCB scan beam, tilted objects, preview cards */
export const SPRING_FOLLOW = {
  stiffness: 165,
  damping: 25,
  mass: 0.75,
};

/** Crisp tactile response: fault snap-in, magnetic buttons, chat bubbles */
export const SPRING_TACTILE = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 28,
  mass: 0.75,
};

export const MASK_TRANSITION: Transition = {
  duration: 0.62,
  ease: EASE_OUT,
};

/** Returns true only while the browser tab is active and visible. */
export function useTabVisible(): boolean {
  const [visible, setVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );

  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return visible;
}
