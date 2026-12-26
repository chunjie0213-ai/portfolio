import { motion } from 'framer-motion';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

interface GlassSegmentedProps {
  id: string;
  label: string;
  options: string[];
  activeIndex: number;
  onChange: (index: number) => void;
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
  className = '',
}: GlassSegmentedProps) {
  const { reducedMotion } = useMotionPreference();

  return (
    <div
      role="group"
      aria-label={label}
      className={`glass-control glass-track inline-flex items-center rounded-full p-1 ${className}`}
    >
      {options.map((opt, i) => {
        const isActive = i === activeIndex;
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(i)}
            className="press-tactile relative inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-4 text-[14px] font-medium text-[#1D1D1F] sm:text-[15px] lg:min-h-[36px]"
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
