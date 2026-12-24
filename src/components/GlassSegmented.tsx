import { motion } from 'framer-motion';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

interface GlassSegmentedProps {
  id: string;
  label: string;
  options: string[];
  activeIndex: number;
  onChange: (index: number) => void;
  dark?: boolean;
  activeTextColor?: string;
  inactiveTextColor?: string;
  className?: string;
}

const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.72,
};

/**
 * iOS-style frosted glass segmented control with a sliding spring thumb.
 * Preserves role="group", aria-label, and aria-pressed on every option.
 */
export function GlassSegmented({
  id,
  label,
  options,
  activeIndex,
  onChange,
  dark = true,
  activeTextColor = '#1D1D1F',
  inactiveTextColor,
  className = '',
}: GlassSegmentedProps) {
  const { reducedMotion } = useMotionPreference();

  const inactiveColor =
    inactiveTextColor ?? (dark ? 'rgba(255, 255, 255, 0.88)' : 'rgba(29, 29, 31, 0.78)');

  return (
    <div
      role="group"
      aria-label={label}
      className={`glass-control inline-flex items-center rounded-full p-1 ${
        dark ? 'glass-dark' : ''
      } ${className}`}
    >
      {options.map((opt, i) => {
        const isActive = i === activeIndex;
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(i)}
            className="press-tactile relative inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-4 text-[14px] font-medium transition-colors duration-200 sm:text-[15px] lg:min-h-[38px]"
            style={{ color: isActive ? activeTextColor : inactiveColor }}
          >
            {isActive && (
              <motion.span
                layoutId={`glass-seg-${id}`}
                aria-hidden="true"
                transition={reducedMotion ? { duration: 0 } : IOS_SPRING}
                className="glass-thumb pointer-events-none absolute inset-0 rounded-full"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{opt}</span>
          </button>
        );
      })}
    </div>
  );
}
