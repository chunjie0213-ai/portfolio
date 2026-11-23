import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

interface PreloaderProps {
  onComplete: () => void;
}

const SESSION_KEY = 'tcj_portfolio_preloaded_v2';

/**
 * Section 4.2: Text-Mask + Split Curtain Preloader (0.75s counter + split reveal, once per session)
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const { reducedMotion } = useMotionPreference();
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (done || reducedMotion) {
      setDone(true);
      onComplete();
      return;
    }

    const duration = 720;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        try {
          window.sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // ignore storage errors
        }
        window.setTimeout(() => {
          setExiting(true);
          window.setTimeout(() => onComplete(), 90);
          window.setTimeout(() => setDone(true), 560);
        }, 50);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [done, reducedMotion, onComplete]);

  if (done) return null;

  return (
    <AnimatePresence>
      {!done && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[100] select-none overflow-hidden"
        >
          {/* Top Split Panel */}
          <motion.div
            initial={{ y: '0%' }}
            animate={{ y: exiting ? '-102%' : '0%' }}
            transition={{ duration: 0.52, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 top-0 flex h-1/2 flex-col justify-between border-b border-white/10 bg-[#090A0D] px-6 pt-8 pb-6 md:px-10 md:pt-10"
          >
            <div className="flex items-center justify-between text-[14px] text-[#9CA3AF]">
              <span className="font-display font-semibold text-[#F3F4F6]">
                {PROFILE_CONFIG.name}
              </span>
              <span className="font-mono-meta text-[13px]">
                {PROFILE_CONFIG.headline}
              </span>
            </div>

            <div className="overflow-hidden">
              <div className="font-display text-[clamp(1.75rem,4vw,3rem)] font-semibold tracking-tight text-[#F3F4F6]">
                Full-Stack &amp; Applied AI Systems
              </div>
            </div>
          </motion.div>

          {/* Bottom Split Panel */}
          <motion.div
            initial={{ y: '0%' }}
            animate={{ y: exiting ? '102%' : '0%' }}
            transition={{ duration: 0.52, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 bottom-0 flex h-1/2 flex-col justify-end bg-[#090A0D] px-6 pb-8 md:px-10 md:pb-10"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-end justify-between">
                <span className="font-mono-meta text-[13px] text-[#9CA3AF]">
                  Loading portfolio
                </span>
                <div className="font-mono-meta text-[clamp(2.75rem,8vw,5.25rem)] leading-none tracking-tight text-[#F3F4F6] tabular-nums">
                  {String(progress).padStart(2, '0')}
                  <span className="ml-1 align-top text-[0.42em] text-[#FF5500]">
                    %
                  </span>
                </div>
              </div>

              <div className="h-[1.5px] w-full overflow-hidden bg-white/10">
                <div
                  className="h-full w-full origin-left bg-[#FF5500]"
                  style={{
                    transform: `scaleX(${progress / 100})`,
                    transition: 'transform 45ms linear',
                  }}
                />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
