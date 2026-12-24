import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface MotionContextValue {
  reducedMotion: boolean;
  isTouchDevice: boolean;
}

const MotionContext = createContext<MotionContextValue>({
  reducedMotion: false,
  isTouchDevice: false,
});

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(hover: none), (pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0
    );
  });

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqTouch = window.matchMedia('(hover: none), (pointer: coarse)');

    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    const onTouchChange = (e: MediaQueryListEvent) =>
      setIsTouchDevice(e.matches || navigator.maxTouchPoints > 0);

    mqMotion.addEventListener('change', onMotionChange);
    mqTouch.addEventListener('change', onTouchChange);
    return () => {
      mqMotion.removeEventListener('change', onMotionChange);
      mqTouch.removeEventListener('change', onTouchChange);
    };
  }, []);

  return (
    <MotionContext.Provider value={{ reducedMotion, isTouchDevice }}>
      {children}
    </MotionContext.Provider>
  );
}

export function useMotionPreference() {
  return useContext(MotionContext);
}
