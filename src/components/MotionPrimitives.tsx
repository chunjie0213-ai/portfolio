import { useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { EASE_OUT, SPRING_FOLLOW, SPRING_TACTILE } from '../lib/motion';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

interface MagneticProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Light desktop magnetic pull using MotionValues + springs (zero React re-renders per frame).
 * Disabled automatically on touch devices and under prefers-reduced-motion.
 */
export function Magnetic({ children, className = '', strength = 0.22 }: MagneticProps) {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const ref = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, SPRING_TACTILE);
  const y = useSpring(rawY, SPRING_TACTILE);

  const disabled = reducedMotion || isTouchDevice;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    rawX.set(Math.max(-8, Math.min(8, dx)));
    rawY.set(Math.max(-6, Math.min(6, dy)));
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (disabled) {
    return <div className={`inline-flex ${className}`}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ x, y }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface MaskRevealProps {
  children: ReactNode;
  active?: boolean;
  delay?: number;
  className?: string;
}

/** Editorial rise out of a clean horizontal clip mask. Instant when prefers-reduced-motion is on. */
export function MaskReveal({
  children,
  active = true,
  delay = 0,
  className = '',
}: MaskRevealProps) {
  const { reducedMotion } = useMotionPreference();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: '108%', opacity: 0.01 }}
        animate={active ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0.01 }}
        transition={{
          duration: 0.64,
          delay,
          ease: EASE_OUT,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ReactiveFrameProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Subtle pointer-reactive frame for large WorkPage images using MotionValues + springs.
 * Never triggers React state updates during pointer movement.
 */
export function ReactiveFrame({ children, className = '', maxTilt = 2.6 }: ReactiveFrameProps) {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const ref = useRef<HTMLDivElement | null>(null);
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, SPRING_FOLLOW);
  const rotateY = useSpring(rawRy, SPRING_FOLLOW);

  const disabled = reducedMotion || isTouchDevice;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawRy.set(nx * maxTilt);
    rawRx.set(-ny * maxTilt * 0.75);
  };

  const handleLeave = () => {
    rawRx.set(0);
    rawRy.set(0);
  };

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div style={{ perspective: '1400px' }} className={className}>
      <motion.div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
