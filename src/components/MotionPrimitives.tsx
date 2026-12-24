import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_OUT } from '../lib/motion';

interface MaskRevealProps {
  children: ReactNode;
  active?: boolean;
  delay?: number;
  className?: string;
}

/** Rises out of a mask. The extra room below keeps the tails of letters like y and g. */
export function MaskReveal({ children, active = true, delay = 0, className = '' }: MaskRevealProps) {
  const { reducedMotion } = useMotionPreference();
  if (reducedMotion) return <div className={className}>{children}</div>;

  return (
    <div className={`-mb-3 pb-3 [clip-path:inset(0_-50vw)] ${className}`}>
      <motion.div
        initial={{ y: '115%', opacity: 0.01 }}
        animate={active ? { y: '0%', opacity: 1 } : { y: '115%', opacity: 0.01 }}
        transition={{ duration: 1, delay, ease: EASE_OUT }}
      >
        {children}
      </motion.div>
    </div>
  );
}
