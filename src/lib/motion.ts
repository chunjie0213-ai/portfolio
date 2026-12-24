import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shared motion system for the entire portfolio.
 * Silky, damped architectural physics with calibrated curves and springs.
 */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Silky curtain reveal between pictures: immediate quiet start, smooth travel, long velvet settle */
export const EASE_CURTAIN = [0.65, 0, 0.15, 1] as const;

/** Heavy architectural motion: sheet arrivals, 3D phone turns, framed entries */
export const SPRING_HEAVY = {
  type: 'spring' as const,
  stiffness: 170,
  damping: 28,
  mass: 1.05,
};

/** Smooth pointer-following lag: PCB scan beam and subtle depth */
export const SPRING_FOLLOW = {
  stiffness: 155,
  damping: 26,
  mass: 0.8,
};

/** Crisp tactile response: fault snap-in, magnetic buttons, chat bubbles */
export const SPRING_TACTILE = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 28,
  mass: 0.78,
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

/**
 * Runs an action only once the pointer has rested for a moment, so sweeping quickly across
 * links or skills changes nothing. A newer call replaces the waiting one.
 */
export function useSettled(delay = 140) {
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return useCallback(
    (action: () => void) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(action, delay);
    },
    [delay]
  );
}

/** True while the page is moving. Video waits for this to end, so scrolling gets every frame. */
export function useScrolling(): boolean {
  const [scrolling, setScrolling] = useState(false);

  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      setScrolling(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setScrolling(false), 180);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return scrolling;
}
