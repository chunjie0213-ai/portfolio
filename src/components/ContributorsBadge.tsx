import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import contributorsData from '../data/contributors.json';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

export interface GitHubContributor {
  login: string;
  role?: string;
  isOwner?: boolean;
  avatarUrl: string;
  htmlUrl: string;
}

export interface ProjectContributorsEntry {
  repo: string;
  isSolo: boolean;
  badge?: string;
  mode: 'github-api' | 'verified-team' | 'snapshot-repo';
  contributors: GitHubContributor[];
}

const REGISTRY = contributorsData as Record<string, ProjectContributorsEntry>;

export function getProjectContributors(slug: string): ProjectContributorsEntry | null {
  return REGISTRY[slug] ?? null;
}

const AVATAR_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 24,
};

function ContributorAvatarItem({
  person,
  visualSizeClass,
  showTooltip,
  alignStart = false,
  isTouchDevice,
  isTouchOpen,
  onToggleTouch,
}: {
  person: GitHubContributor;
  visualSizeClass: string;
  showTooltip: boolean;
  alignStart?: boolean;
  isTouchDevice: boolean;
  isTouchOpen: boolean;
  onToggleTouch: () => void;
}) {
  const { reducedMotion } = useMotionPreference();
  const [hovered, setHovered] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const metaLine = person.role ?? 'Team Contributor';
  const initials = person.login.slice(0, 2).toUpperCase();
  const isPopoverVisible = showTooltip && (isTouchDevice ? isTouchOpen : hovered);

  const ringClass = `relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#161922] ring-2 transition-shadow ${
    person.isOwner
      ? 'ring-[#FF5500]/65 shadow-[0_0_0_1px_rgba(10,10,11,0.9)]'
      : 'ring-[#0A0A0B]'
  } ${visualSizeClass}`;

  const avatarVisual = (
    <span className={ringClass}>
      {!imgFailed ? (
        <img
          src={person.avatarUrl}
          alt={person.login}
          loading="eager"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-mono-meta text-[12px] font-semibold text-[#F3F4F6]">
          {initials}
        </span>
      )}
    </span>
  );

  return (
    <div
      className="relative inline-flex"
      style={{ zIndex: isPopoverVisible ? 40 : 1 }}
      onMouseEnter={() => {
        if (!isTouchDevice) setHovered(true);
      }}
      onMouseLeave={() => {
        if (!isTouchDevice) setHovered(false);
      }}
    >
      {isTouchDevice ? (
        <motion.button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleTouch();
          }}
          aria-expanded={isTouchOpen}
          aria-label={`Inspect ${person.login} contributor details (${metaLine})`}
          whileTap={reducedMotion ? undefined : { scale: 0.94 }}
          transition={AVATAR_SPRING}
          className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
        >
          {avatarVisual}
        </motion.button>
      ) : (
        <motion.a
          href={person.htmlUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          aria-label={`Open ${person.login} on GitHub (${metaLine})`}
          whileHover={reducedMotion ? undefined : { y: -4, scale: 1.12 }}
          whileTap={reducedMotion ? undefined : { scale: 0.95 }}
          transition={AVATAR_SPRING}
          className="relative inline-flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
        >
          {avatarVisual}
        </motion.a>
      )}

      <AnimatePresence>
        {isPopoverVisible && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 2, scale: 0.96 }}
            transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`absolute bottom-full z-50 mb-2 whitespace-nowrap rounded-lg border border-white/15 bg-[#111318]/96 px-3 py-2 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_28px_rgba(0,0,0,0.75)] backdrop-blur-md ${
              isTouchDevice ? 'pointer-events-auto' : 'pointer-events-none'
            } ${alignStart ? 'left-0' : 'left-1/2 -translate-x-1/2'}`}
          >
            <div className="flex items-center gap-1 font-mono-meta text-[12px] font-semibold text-[#F3F4F6]">
              <span>@{person.login}</span>
              <ArrowUpRight className="h-3 w-3 text-[#FF5500]" aria-hidden="true" />
            </div>
            <div className="font-mono-meta text-[12px] text-[#9CA3AF]">
              {metaLine}
            </div>
            {isTouchDevice && (
              <a
                href={person.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="mt-1 inline-flex min-h-[36px] items-center gap-1 font-mono-meta text-[12px] font-semibold text-[#FF5500] underline-offset-2 hover:underline"
              >
                <span>Open GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ContributorsBadgeProps {
  slug: string;
  variant?: 'full' | 'compact';
  className?: string;
}

/**
 * Real GitHub Contributors Component:
 * - Desktop: hover/focus tooltip + direct GitHub link
 * - Touch (`isTouchDevice`): 44×44px tap targets; first tap opens role popover with explicit GitHub link; outside tap closes
 */
export function ContributorsBadge({
  slug,
  variant = 'full',
  className = '',
}: ContributorsBadgeProps) {
  const { isTouchDevice } = useMotionPreference();
  const [activeTouchLogin, setActiveTouchLogin] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isTouchDevice || activeTouchLogin === null) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setActiveTouchLogin(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isTouchDevice, activeTouchLogin]);

  const entry = getProjectContributors(slug);
  if (!entry || entry.contributors.length === 0) return null;

  const orderedContributors = [...entry.contributors].sort(
    (a, b) => Number(Boolean(b.isOwner)) - Number(Boolean(a.isOwner))
  );
  const count = orderedContributors.length;

  const handleToggleTouch = (login: string) => {
    setActiveTouchLogin((curr) => (curr === login ? null : login));
  };

  if (variant === 'compact') {
    return (
      <div
        ref={rootRef}
        className={`inline-flex items-center gap-2 ${className}`}
        aria-label={`${count} repository ${count === 1 ? 'contributor' : 'contributors'}`}
      >
        <div
          className={`flex items-center ${
            isTouchDevice ? '-space-x-5 sm:-space-x-2' : '-space-x-2'
          }`}
        >
          {orderedContributors.map((person, idx) => (
            <ContributorAvatarItem
              key={person.login}
              person={person}
              visualSizeClass="h-7 w-7 sm:h-6 sm:w-6"
              showTooltip
              alignStart={idx === 0}
              isTouchDevice={isTouchDevice}
              isTouchOpen={activeTouchLogin === person.login}
              onToggleTouch={() => handleToggleTouch(person.login)}
            />
          ))}
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono-meta text-[12px] text-[#D1D5DB] tabular-nums">
          <span>{count}</span>
          {entry.badge && (
            <span className="text-[#9CA3AF]">· {entry.badge}</span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      data-contributors-full={slug}
      className={className}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono-meta text-[12px] font-medium tracking-wider text-[#9CA3AF] uppercase">
            Contributors
          </span>
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/12 bg-white/[0.06] px-1.5 font-mono-meta text-[12px] font-semibold text-[#F3F4F6] tabular-nums">
            {count}
          </span>
        </div>

        {entry.badge && (
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono-meta text-[12px] ${
              entry.isSolo
                ? 'border-[#FF5500]/35 bg-[#FF5500]/12 text-[#FF8A4C]'
                : 'border-white/10 bg-white/[0.03] text-[#9CA3AF]'
            }`}
          >
            {entry.badge}
          </span>
        )}
      </div>

      <div
        className={`mt-3 flex flex-wrap items-center transition-[margin] duration-200 ${
          isTouchDevice ? '-space-x-4 sm:-space-x-2' : '-space-x-2 hover:space-x-1'
        }`}
      >
        {orderedContributors.map((person, idx) => (
          <ContributorAvatarItem
            key={person.login}
            person={person}
            visualSizeClass="h-8 w-8"
            showTooltip
            alignStart={idx === 0}
            isTouchDevice={isTouchDevice}
            isTouchOpen={activeTouchLogin === person.login}
            onToggleTouch={() => handleToggleTouch(person.login)}
          />
        ))}
      </div>

      {entry.mode === 'snapshot-repo' && (
        <p className="mt-2 font-mono-meta text-[12px] text-[#9CA3AF]">
          GitHub mirror holds snapshot upload ({entry.badge})
        </p>
      )}
    </div>
  );
}
