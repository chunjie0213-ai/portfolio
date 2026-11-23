import { useRef, useState, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Code2 } from 'lucide-react';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

/**
 * Spring physics specification from `apple-design` & `emil-design-eng`:
 * - Press / Tap feedback: `scale: 0.96`
 * - Damped spring settle: `stiffness: 400, damping: 25`
 */
export const TACTILE_SPRING = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 25,
};

/**
 * Kinetic Diagonal Arrow (`↗`):
 * On parent `.group:hover`, the primary arrow flies out top-right while a
 * replacement arrow glides in from bottom-left (Origin-aware / Continuity transition).
 */
export function KineticArrowUpRight({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
    >
      <ArrowUpRight className="h-full w-full stroke-[1.85] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-3.5 group-hover:-translate-y-3.5" />
      <ArrowUpRight className="absolute h-full w-full -translate-x-3.5 translate-y-3.5 stroke-[1.85] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0 group-hover:translate-y-0" />
    </span>
  );
}

/**
 * Kinetic Downward Arrow (`↓`):
 * On parent `.group:hover`, the arrow drops out downward and re-enters from top.
 */
export function KineticArrowDown({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
    >
      <ArrowDown className="h-full w-full stroke-[2] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-y-3.5" />
      <ArrowDown className="absolute h-full w-full -translate-y-3.5 stroke-[2] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-y-0" />
    </span>
  );
}

/**
 * Kinetic Source Code (`</>`) Icon:
 * Subtle scale + accent highlight on parent `.group:hover`.
 */
export function KineticCodeIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <Code2
      aria-hidden="true"
      className={`shrink-0 stroke-[1.8] transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-110 group-hover:text-[#FF5500] ${className}`}
    />
  );
}

interface TactileActionProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  magnetic?: boolean;
  magneticStrength?: number;
  href?: string;
  target?: string;
  rel?: string;
  download?: boolean;
  ariaLabel?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  className?: string;
}

/**
 * Unified Hardware-Grade Tactile Button / Link (Section 3):
 * 1. Tactile Spring Press: `whileTap={{ scale: 0.96 }}` with `{ type: "spring", stiffness: 400, damping: 25 }`
 * 2. Magnetic Hover Pull: Spring-damped X/Y magnetic attraction toward cursor
 * 3. Cursor-Tracking Specular Highlight + 1px Top Inner Highlight (`shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]`)
 */
export function TactileButton({
  children,
  variant = 'secondary',
  size = 'md',
  magnetic = true,
  magneticStrength = 0.22,
  href,
  target,
  rel,
  download,
  ariaLabel,
  onClick,
  className = '',
}: TactileActionProps) {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const ref = useRef<HTMLElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [spot, setSpot] = useState({ x: 60, y: 20 });

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const springX = useSpring(mx, { stiffness: 380, damping: 24, mass: 0.4 });
  const springY = useSpring(my, { stiffness: 380, damping: 24, mass: 0.4 });

  const disableMagnetic = reducedMotion || isTouchDevice || !magnetic;

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (isTouchDevice || e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    setSpot({ x: localX, y: localY });

    if (!disableMagnetic) {
      const dx = (e.clientX - (rect.left + rect.width / 2)) * magneticStrength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * magneticStrength;
      mx.set(Math.max(-10, Math.min(10, dx)));
      my.set(Math.max(-7, Math.min(7, dy)));
    }
  };

  const handlePointerLeave = () => {
    setHovered(false);
    mx.set(0);
    my.set(0);
  };

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[44px] sm:min-h-[38px] rounded-full px-4 sm:px-3.5 py-2 sm:py-1.5 text-[13px]'
      : size === 'lg'
        ? 'min-h-[48px] rounded-xl px-6 py-3 text-[15px]'
        : 'min-h-[44px] sm:min-h-[42px] rounded-xl px-4 py-2 text-[14px]';

  const variantClasses =
    variant === 'primary'
      ? 'border border-white/20 bg-[#F3F4F6] font-semibold text-[#090A0D] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_10px_28px_-10px_rgba(255,85,0,0.35)] hover:border-[#FF5500] hover:bg-[#FF5500] hover:text-white'
      : variant === 'accent'
        ? 'border border-[#FF5500] bg-[#FF5500] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_28px_-8px_rgba(255,85,0,0.5)] hover:bg-[#ff661a]'
        : 'border border-white/12 bg-white/[0.035] font-medium text-[#E5E7EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:border-white/28 hover:bg-white/[0.06] hover:text-white';

  const specularGradient =
    variant === 'primary'
      ? `radial-gradient(120px circle at ${spot.x}px ${spot.y}px, rgba(255,255,255,0.35), transparent 70%)`
      : `radial-gradient(130px circle at ${spot.x}px ${spot.y}px, rgba(255,85,0,0.22), transparent 70%)`;

  const commonProps = {
    onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
      if (isTouchDevice || e.pointerType !== 'mouse') return;
      setHovered(true);
    },
    onPointerMove: handlePointerMove,
    onPointerLeave: handlePointerLeave,
    whileTap: reducedMotion ? undefined : { scale: 0.96 },
    transition: TACTILE_SPRING,
    style: disableMagnetic ? undefined : { x: springX, y: springY },
    'aria-label': ariaLabel,
    onClick,
    className: `group relative inline-flex select-none items-center justify-center gap-2 overflow-hidden transition-colors duration-200 will-change-transform ${sizeClasses} ${variantClasses} ${className}`,
  };

  const innerContent = (
    <>
      <span
        aria-hidden="true"
        className="hover-only-glow pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: hovered ? 1 : 0,
          background: specularGradient,
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );

  if (href) {
    return (
      <motion.a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        target={target}
        rel={rel}
        download={download}
        {...commonProps}
      >
        {innerContent}
      </motion.a>
    );
  }

  return (
    <motion.button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type="button"
      {...commonProps}
    >
      {innerContent}
    </motion.button>
  );
}
