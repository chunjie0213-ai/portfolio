import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT } from '../../lib/motion';

interface WideSceneProps {
  copy: ReactNode;
  hasArrived: boolean;
  viewTransitionName?: string;
  screen: ReactNode;
  below?: ReactNode;
}

/** Copy on the page margin, one large real screen running off the right edge of the window */
export function WideScene({ copy, hasArrived, viewTransitionName, screen, below }: WideSceneProps) {
  const { reducedMotion } = useMotionPreference();
  const away = { opacity: 0, x: 140 };
  return (
    <div className="page-edge-left relative grid min-h-[100svh] w-full content-center items-center gap-10 overflow-x-clip pt-20 pb-10 lg:h-[100svh] lg:grid-cols-[minmax(0,36fr)_minmax(0,64fr)] lg:gap-12 lg:py-16">
      <div className="pr-5 lg:pr-0">{copy}</div>
      <motion.div
        initial={reducedMotion ? false : away}
        animate={hasArrived || reducedMotion ? { opacity: 1, x: 0 } : away}
        transition={{ duration: 1.3, ease: EASE_OUT }}
      >
        <div
          className="relative aspect-[16/10] max-h-[74svh] w-full overflow-hidden rounded-l-xl shadow-[0_50px_110px_-40px_rgba(0,0,0,0.75)] lg:rounded-l-2xl"
          style={{ viewTransitionName }}
        >
          {screen}
          {/* A fine edge, so a dark sidebar does not melt into a dark page */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] border border-r-0 border-white/16"
          />
        </div>
        {below}
      </motion.div>
    </div>
  );
}
