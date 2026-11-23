import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface MotionContextValue {
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  isTouchDevice: boolean;
}

const MotionContext = createContext<MotionContextValue>({
  reducedMotion: false,
  toggleReducedMotion: () => {},
  isTouchDevice: false,
});

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const [osReduced, setOsReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [manualOverride, setManualOverride] = useState<boolean | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const stored = window.localStorage.getItem('cj-reduced-motion');
      if (stored === 'true') return true;
      if (stored === 'false') return false;
    } catch {
      // Ignore storage failures in restricted contexts
    }
    return null;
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

    const onMotionChange = (e: MediaQueryListEvent) => setOsReduced(e.matches);
    const onTouchChange = (e: MediaQueryListEvent) =>
      setIsTouchDevice(e.matches || navigator.maxTouchPoints > 0);

    mqMotion.addEventListener('change', onMotionChange);
    mqTouch.addEventListener('change', onTouchChange);
    return () => {
      mqMotion.removeEventListener('change', onMotionChange);
      mqTouch.removeEventListener('change', onTouchChange);
    };
  }, []);

  const reducedMotion = manualOverride !== null ? manualOverride : osReduced;

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
  }, [reducedMotion]);

  const toggleReducedMotion = () => {
    const next = !reducedMotion;
    setManualOverride(next);
    try {
      window.localStorage.setItem('cj-reduced-motion', String(next));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <MotionContext.Provider value={{ reducedMotion, toggleReducedMotion, isTouchDevice }}>
      {children}
    </MotionContext.Provider>
  );
}

export function useMotionPreference() {
  return useContext(MotionContext);
}
