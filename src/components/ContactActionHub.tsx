import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Mail, Phone } from 'lucide-react';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import {
  KineticArrowUpRight,
  TACTILE_SPRING,
  TactileButton,
} from './TactileButton';

function LinkedInMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function GitHubMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z" />
    </svg>
  );
}

interface SplitActionPillProps {
  label: string;
  href: string;
  tooltip: string;
  copyValue: string;
  copyAriaLabel: string;
  icon: 'mail' | 'phone';
  compact?: boolean;
  className?: string;
}

/**
 * Split Action Pill (Section 1):
 * - Left zone: direct action (`mailto:` or `tel:`) with frosted tooltip & animated icon
 * - Right standalone copy zone: copies to clipboard and spring-morphs Copy -> Check
 * - Obsidian frosted glass surface with 1px top highlight & cursor-tracking glare (mouse-only)
 */
function SplitActionPill({
  label,
  href,
  tooltip,
  copyValue,
  copyAriaLabel,
  icon,
  compact = false,
  className = '',
}: SplitActionPillProps) {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const [copied, setCopied] = useState(false);
  const [primaryHovered, setPrimaryHovered] = useState(false);
  const [containerHovered, setContainerHovered] = useState(false);
  const [spot, setSpot] = useState({ x: 80, y: 24 });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyValue);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = copyValue;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const IconComp = icon === 'mail' ? Mail : Phone;
  const heightCls = compact ? 'min-h-[46px]' : 'min-h-[48px]';
  const leftPadCls = compact
    ? 'min-h-[44px] px-3 sm:px-4 py-2 text-[13.5px]'
    : 'min-h-[46px] px-3 sm:px-5 py-2.5 sm:py-3 text-[14px] sm:text-[15px]';
  const rightPadCls = compact
    ? 'min-h-[44px] min-w-[44px] px-3 sm:px-3.5 py-2'
    : 'min-h-[46px] min-w-[44px] px-3 sm:px-4 py-2.5 sm:py-3';

  return (
    <div
      onPointerEnter={(e) => {
        if (!isTouchDevice && e.pointerType === 'mouse') {
          setContainerHovered(true);
        }
      }}
      onPointerLeave={() => setContainerHovered(false)}
      onPointerMove={(e) => {
        if (isTouchDevice || e.pointerType !== 'mouse') return;
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      className={`group/split relative inline-flex items-stretch rounded-xl border bg-white/[0.035] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_28px_-14px_rgba(0,0,0,0.75)] backdrop-blur-sm transition-colors duration-200 ${heightCls} ${
        copied
          ? 'border-[#FF5500]/65 bg-[#FF5500]/[0.08]'
          : 'border-white/14 hover:border-white/28 hover:bg-white/[0.05]'
      } ${className}`}
    >
      {/* Cursor-tracking specular highlight (hidden on touch devices) */}
      <span
        aria-hidden="true"
        className="hover-only-glow pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-200"
        style={{
          opacity: containerHovered ? 1 : 0,
          background: `radial-gradient(150px circle at ${spot.x}px ${spot.y}px, rgba(255,85,0,0.22), transparent 68%)`,
        }}
      />

      {/* Left Primary Zone: mailto / tel */}
      <motion.a
        href={href}
        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
        transition={TACTILE_SPRING}
        onMouseEnter={() => {
          if (!isTouchDevice) setPrimaryHovered(true);
        }}
        onMouseLeave={() => setPrimaryHovered(false)}
        onFocus={() => setPrimaryHovered(true)}
        onBlur={() => setPrimaryHovered(false)}
        className={`relative z-10 inline-flex min-w-0 flex-1 items-center gap-2 rounded-l-xl font-medium text-[#F3F4F6] transition-colors hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:gap-2.5 ${leftPadCls}`}
      >
        <IconComp
          className={`h-4 w-4 shrink-0 stroke-[1.85] transition-transform duration-200 ${
            primaryHovered
              ? 'scale-110 -rotate-6 text-[#FF5500]'
              : 'text-[#D1D5DB]'
          }`}
          aria-hidden="true"
        />
        <span className="truncate whitespace-nowrap tabular-nums">{label}</span>

        <AnimatePresence>
          {primaryHovered && !isTouchDevice && (
            <motion.span
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 2 }}
              transition={{ duration: 0.14 }}
              className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/15 bg-[#111318]/95 px-2.5 py-1 font-mono-meta text-[12px] text-[#F3F4F6] shadow-lg backdrop-blur-md"
            >
              {tooltip}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.a>

      {/* Hairline divider */}
      <span
        aria-hidden="true"
        className="relative z-10 my-2.5 w-[1px] shrink-0 bg-white/12"
      />

      {/* Right Standalone Copy Icon Button (48px+ width touch zone) */}
      <motion.button
        type="button"
        onClick={handleCopy}
        aria-label={copyAriaLabel}
        whileTap={reducedMotion ? undefined : { scale: 0.94 }}
        transition={TACTILE_SPRING}
        className={`relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-r-xl text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-[#F3F4F6] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] ${rightPadCls}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.span
              key="check"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
              transition={TACTILE_SPRING}
              className="inline-flex items-center gap-1.5 text-[#FF5500]"
            >
              <Check className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
              <span className="font-mono-meta text-[12px] font-semibold">
                Copied
              </span>
            </motion.span>
          ) : (
            <motion.span
              key="copy"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center"
            >
              <Copy className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}

interface ContactActionHubProps {
  compact?: boolean;
  className?: string;
}

/**
 * Unified Pro Contact Hub (Section 1):
 * Renders the unified Contact Hub across Footer & /about with:
 * - Email Split Action Pill (`mailto:` + standalone Copy)
 * - Phone Split Action Pill (`+60 14-388 2368` `tel:` + standalone Copy)
 * - LinkedIn & GitHub Tactile Buttons with brand marks & kinetic `↗`
 */
export function ContactActionHub({
  compact = false,
  className = '',
}: ContactActionHubProps) {
  const btnSize = compact ? 'md' : 'lg';

  return (
    <div className={`grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5 ${className}`}>
      <SplitActionPill
        icon="mail"
        label={PROFILE_CONFIG.email}
        href={`mailto:${PROFILE_CONFIG.email}`}
        tooltip="Open in Mail"
        copyValue={PROFILE_CONFIG.email}
        copyAriaLabel="Copy email address"
        compact={compact}
        className="w-full sm:w-auto"
      />

      <SplitActionPill
        icon="phone"
        label={PROFILE_CONFIG.phoneDisplay}
        href={PROFILE_CONFIG.phoneHref}
        tooltip="Call Phone"
        copyValue={PROFILE_CONFIG.phoneCopyValue}
        copyAriaLabel="Copy phone number"
        compact={compact}
        className="w-full sm:w-auto"
      />

      <div className="grid grid-cols-2 gap-3 sm:contents">
        <TactileButton
          href={PROFILE_CONFIG.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="secondary"
          size={btnSize}
          ariaLabel="LinkedIn profile"
          className="w-full sm:w-auto"
        >
          <LinkedInMark className="h-4 w-4 shrink-0 text-[#0A66C2]" />
          <span>LinkedIn</span>
          <KineticArrowUpRight className="h-4 w-4" />
        </TactileButton>

        <TactileButton
          href={PROFILE_CONFIG.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="secondary"
          size={btnSize}
          ariaLabel="GitHub profile"
          className="w-full sm:w-auto"
        >
          <GitHubMark className="h-4 w-4 shrink-0 text-[#F3F4F6]" />
          <span>GitHub</span>
          <KineticArrowUpRight className="h-4 w-4" />
        </TactileButton>
      </div>
    </div>
  );
}
