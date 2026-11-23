import { useEffect, useMemo, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  type PanInfo,
} from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import frontendLottie from '../assets/lottie/frontend-grid.json';
import fullstackLottie from '../assets/lottie/fullstack-orbit.json';
import securityLottie from '../assets/lottie/security-shield.json';
import aiVisionLottie from '../assets/lottie/ai-vision.json';
import {
  CAPABILITY_STRATA,
  resolvePortfolioProjects,
  type CapabilityStratum,
  type CapabilityStratumId,
  type ProjectRecord,
} from '../data/portfolio.config';
import { useRouter } from '../hooks/useRouter';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { LocalLottieIcon } from './LocalLottieIcon';
import {
  KineticArrowUpRight,
  TACTILE_SPRING,
} from './TactileButton';

const DOMAIN_LOTTIE: Record<CapabilityStratumId, unknown> = {
  frontend: frontendLottie,
  fullstack: fullstackLottie,
  'data-infra': securityLottie,
  'applied-ai': aiVisionLottie,
};

const ORBIT_SPRING = {
  type: 'spring' as const,
  stiffness: 240,
  damping: 26,
  mass: 0.9,
};

const FLIP_SPRING = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 26,
};

/**
 * Compute shortest signed orbital offset across a 4-card deck:
 * Returns -1 (left wing), 0 (center focus), +1 (right wing), or +2 (rear stack).
 */
function getOrbitalOffset(index: number, activeIndex: number, total: number): number {
  let diff = (index - activeIndex + total) % total;
  if (diff > total / 2) diff -= total;
  return diff;
}

interface StackCardFaceContentProps {
  stratum: CapabilityStratum;
  featuredProjects: ProjectRecord[];
  domainProjects: ProjectRecord[];
  isCenter: boolean;
  isFlipped: boolean;
  onToggleFlip: () => void;
}

function StackDeckCard({
  stratum,
  featuredProjects,
  domainProjects,
  offset,
  isFlipped,
  onSelectCard,
  onToggleFlip,
}: StackCardFaceContentProps & {
  offset: number;
  onSelectCard: () => void;
}) {
  const { navigate } = useRouter();
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const isCenter = offset === 0;
  const isRear = Math.abs(offset) === 2;

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const springTiltX = useSpring(tiltX, { stiffness: 220, damping: 24, mass: 0.5 });
  const springTiltY = useSpring(tiltY, { stiffness: 220, damping: 24, mass: 0.5 });
  const [spot, setSpot] = useState({ x: 220, y: 150 });
  const [hovered, setHovered] = useState(false);

  const orbitAnimate = isCenter
    ? { x: 0, z: 0, rotateY: 0, scale: 1, opacity: 1 }
    : offset === -1
      ? { x: '-66%', z: -165, rotateY: 22, scale: 0.84, opacity: 0.58 }
      : offset === 1
        ? { x: '66%', z: -165, rotateY: -22, scale: 0.84, opacity: 0.58 }
        : { x: 0, z: -280, rotateY: 0, scale: 0.72, opacity: 0.14 };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isCenter || isTouchDevice || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    setSpot({ x: localX, y: localY });

    if (!reducedMotion && !isFlipped) {
      const normX = (localX / rect.width - 0.5) * 2;
      const normY = (localY / rect.height - 0.5) * 2;
      tiltX.set(-normY * 5.5);
      tiltY.set(normX * 6.5);
    }
  };

  const handlePointerLeave = () => {
    setHovered(false);
    tiltX.set(0);
    tiltY.set(0);
  };

  const cardSurfaceStyle =
    'rounded-2xl border bg-[#0D1017]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_28px_72px_rgba(0,0,0,0.75)] backdrop-blur-md';

  return (
    <motion.div
      data-stack-card={stratum.id}
      data-active={isCenter ? 'true' : 'false'}
      data-flipped={isCenter && isFlipped ? 'true' : 'false'}
      initial={false}
      animate={reducedMotion ? { ...orbitAnimate, rotateY: 0, z: 0 } : orbitAnimate}
      transition={reducedMotion ? { duration: 0.18 } : ORBIT_SPRING}
      onClick={() => {
        if (!isCenter && !isRear) onSelectCard();
      }}
      onPointerEnter={(e) => {
        if (isCenter && !isTouchDevice && e.pointerType === 'mouse') {
          setHovered(true);
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        zIndex: isCenter ? 30 : isRear ? 10 : 20,
        transformStyle: 'preserve-3d',
        pointerEvents: isRear ? 'none' : 'auto',
      }}
      className={`absolute top-1/2 left-1/2 h-[508px] w-full max-w-[460px] -translate-x-1/2 -translate-y-1/2 select-none transform-gpu will-change-transform md:h-[438px] md:w-[min(90vw,460px)] lg:w-[490px] ${
        isCenter ? '' : 'cursor-pointer'
      }`}
    >
      {/* Subtle 3D Cursor-Tracking Tilt Wrapper on Center Card */}
      <motion.div
        style={{
          transformStyle: 'preserve-3d',
          rotateX: isCenter && !reducedMotion && !isFlipped ? springTiltX : 0,
          rotateY: isCenter && !reducedMotion && !isFlipped ? springTiltY : 0,
        }}
        className="relative h-full w-full will-change-transform"
      >
        {/* 3D Flipper Container (Front <-> Back) */}
        <motion.div
          animate={{ rotateY: isCenter && isFlipped ? 180 : 0 }}
          transition={reducedMotion ? { duration: 0.15 } : FLIP_SPRING}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative h-full w-full will-change-transform"
        >
          {/* ================= FRONT FACE ================= */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              borderColor: isCenter
                ? `${stratum.accentColor}66`
                : 'rgba(255,255,255,0.1)',
            }}
            className={`absolute inset-0 flex h-full w-full flex-col justify-between overflow-hidden p-6 sm:p-7 ${cardSurfaceStyle} ${
              isCenter && isFlipped ? 'pointer-events-none' : ''
            }`}
          >
            {/* Top 1px Specular Highlight Beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
              style={{
                opacity: isCenter ? 1 : 0.35,
                background: `linear-gradient(90deg, transparent 5%, ${stratum.accentColor}DD 50%, transparent 95%)`,
              }}
            />

            {/* Overhead Accent Wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(90% 60% at 50% 0%, ${stratum.accentColor}${isCenter ? '1C' : '0A'}, transparent 70%)`,
              }}
            />

            {/* Cursor-Tracking Specular Spotlight */}
            {isCenter && !reducedMotion && !isTouchDevice && (
              <div
                aria-hidden="true"
                className="hover-only-glow pointer-events-none absolute inset-0 transition-opacity duration-200"
                style={{
                  opacity: hovered ? 1 : 0,
                  background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, ${stratum.accentColor}26, transparent 56%)`,
                }}
              />
            )}

            {/* Top Header Row: Index + Local Lottie Icon + Flip Action */}
            <div className="relative z-10 flex items-start justify-between gap-2.5 sm:gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border bg-[#090B10]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                  style={{ borderColor: `${stratum.accentColor}4D` }}
                >
                  <LocalLottieIcon
                    animationData={DOMAIN_LOTTIE[stratum.id]}
                    isActive={isCenter}
                    label={`${stratum.title} animated icon`}
                    className="h-9 w-9"
                  />
                </div>
                <div className="min-w-0">
                  <span
                    className="font-mono-meta text-[12px] font-bold tracking-wider uppercase"
                    style={{ color: stratum.accentColor }}
                  >
                    Domain {stratum.index}
                  </span>
                  <div className="font-mono-meta text-[12px] text-[#9CA3AF]">
                    {domainProjects.length} shipped{' '}
                    {domainProjects.length === 1 ? 'project' : 'projects'}
                  </div>
                </div>
              </div>

              {isCenter && (
                <button
                  type="button"
                  data-flip-card-btn
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFlip();
                  }}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/14 bg-white/[0.04] px-3.5 py-2 font-mono-meta text-[12px] font-medium text-[#E5E7EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors hover:border-[#FF5500]/60 hover:bg-[#FF5500]/15 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[34px] sm:px-3 sm:py-1.5"
                >
                  <RotateCw className="h-3.5 w-3.5 text-[#FF5500]" aria-hidden="true" />
                  <span>Flip</span>
                  <span className="hidden sm:inline"> · Projects</span>
                </button>
              )}
            </div>

            {/* Middle Content: Title + Description + Stack Pills */}
            <div className="relative z-10 my-auto pt-3 sm:pt-4">
              <h3 className="font-display text-[22px] font-semibold leading-snug tracking-[-0.005em] text-[#F3F4F6] sm:text-[25px]">
                {stratum.title}
              </h3>

              <p className="mt-2 text-[14.5px] leading-[1.6] text-[#D1D5DB]">
                {stratum.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 sm:mt-5">
                {stratum.technologies.map((tech) => (
                  <span
                    key={tech.name}
                    className="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono-meta text-[12px] text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  >
                    {tech.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Verified Project Entry Row */}
            <div className="relative z-10 border-t border-white/[0.08] pt-3.5 sm:pt-4">
              <div className="mb-2 flex items-center justify-between font-mono-meta text-[12px] tracking-wider text-[#9CA3AF] uppercase">
                <span>Verified In</span>
                {isCenter && (
                  <span className="text-[#9CA3AF]">
                    {isTouchDevice ? 'Swipe · Tap Flip' : 'Drag · Tilt · Flip'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {featuredProjects.map((project) => (
                  <a
                    key={project.slug}
                    href={`/work/${project.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      navigate(`/work/${project.slug}`);
                    }}
                    className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/16 bg-white/[0.05] px-3.5 py-1.5 text-[12.5px] font-medium text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors hover:border-[#FF5500] hover:bg-[#FF5500] hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[34px] sm:px-3"
                  >
                    <span>{project.title}</span>
                    <KineticArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* ================= BACK FACE (3D FLIPPED PROJECTS LIST) ================= */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              borderColor: `${stratum.accentColor}66`,
            }}
            className={`absolute inset-0 flex h-full w-full flex-col justify-between overflow-hidden p-6 sm:p-7 ${cardSurfaceStyle} ${
              isCenter && isFlipped ? '' : 'pointer-events-none'
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
              style={{
                background: `linear-gradient(90deg, transparent 5%, ${stratum.accentColor}DD 50%, transparent 95%)`,
              }}
            />

            <div className="relative z-10 flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
              <div>
                <span
                  className="font-mono-meta text-[12px] font-bold tracking-wider uppercase"
                  style={{ color: stratum.accentColor }}
                >
                  {stratum.index} · Shipped Case Studies
                </span>
                <h3 className="mt-0.5 font-display text-[19px] font-semibold tracking-[-0.005em] text-[#F3F4F6]">
                  {stratum.title}
                </h3>
              </div>

              <button
                type="button"
                data-unflip-card-btn
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFlip();
                }}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/14 bg-white/[0.05] px-3.5 py-2 font-mono-meta text-[12px] font-medium text-[#E5E7EB] transition-colors hover:border-white/30 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[34px] sm:px-3 sm:py-1.5"
              >
                <RotateCw className="h-3.5 w-3.5 -scale-x-100 text-[#FF5500]" aria-hidden="true" />
                <span>Back to Stack</span>
              </button>
            </div>

            <div className="relative z-10 my-3 flex-1 space-y-2 overflow-y-auto pr-1">
              {domainProjects.slice(0, 4).map((project) => (
                <a
                  key={project.slug}
                  href={`/work/${project.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    navigate(`/work/${project.slug}`);
                  }}
                  className="group flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-left transition-colors hover:border-[#FF5500]/55 hover:bg-white/[0.06] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-[14.5px] font-semibold tracking-[-0.005em] text-[#F3F4F6] group-hover:text-[#FF5500]">
                      {project.title}
                    </div>
                    <div className="truncate font-mono-meta text-[12px] text-[#9CA3AF]">
                      {project.highlightMetric}
                    </div>
                  </div>
                  <KineticArrowUpRight className="h-4 w-4 shrink-0 text-[#9CA3AF] group-hover:text-[#FF5500]" />
                </a>
              ))}
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-white/[0.08] pt-3">
              <span className="font-mono-meta text-[12px] text-[#9CA3AF]">
                {domainProjects.length} repositories verified
              </span>
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  navigate('/projects');
                }}
                className="inline-flex min-h-[44px] items-center font-mono-meta text-[12px] font-semibold text-[#FF5500] hover:underline sm:min-h-0"
              >
                All Projects ↗
              </a>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

interface SpotlightCapabilitiesProps {
  showHeading?: boolean;
}

/**
 * Core Engineering Stack — Interactive 3D Stack Deck (Section 2):
 * - Desktop (`md+`): 3D orbital perspective carousel across 4 domains with drag-to-rotate,
 *   side-card click focus, arrow controls, cursor-tracking 3D tilt & specular glare,
 *   3D card flip for project deep links, and local bundled Lottie domain icons.
 * - Mobile (`< md`): Graceful 3D touch-swipe card deck with fixed height & zero horizontal overflow.
 */
export function SpotlightCapabilities({ showHeading = true }: SpotlightCapabilitiesProps) {
  const { allProjects } = useMemo(() => resolvePortfolioProjects(), []);
  const { reducedMotion } = useMotionPreference();
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileDirection, setMobileDirection] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 768px)').matches
      : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const projectBySlug = useMemo(
    () => new Map(allProjects.map((p) => [p.slug, p])),
    [allProjects]
  );

  const total = CAPABILITY_STRATA.length;
  const activeStratum = CAPABILITY_STRATA[activeIndex] ?? CAPABILITY_STRATA[0];

  const paginate = (delta: number) => {
    setIsFlipped(false);
    setMobileDirection(delta);
    setActiveIndex((curr) => (curr + delta + total) % total);
  };

  const selectIndex = (target: number) => {
    if (target === activeIndex) return;
    setIsFlipped(false);
    setMobileDirection(target > activeIndex ? 1 : -1);
    setActiveIndex(target);
  };

  const handleStageDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const threshold = 48;
    const vel = 380;
    if (info.offset.x < -threshold || info.velocity.x < -vel) {
      paginate(1);
    } else if (info.offset.x > threshold || info.velocity.x > vel) {
      paginate(-1);
    }
  };

  const mobileFeatured = activeStratum.featuredProjectSlugs
    .map((slug) => projectBySlug.get(slug))
    .filter((p): p is ProjectRecord => Boolean(p));
  const mobileDomainProjects = allProjects.filter((p) =>
    p.strata.includes(activeStratum.id)
  );

  return (
    <section
      id="capabilities"
      aria-label="Capabilities and Verified Stack"
      data-stack-deck
      data-active-stratum={activeStratum.id}
      className="relative overflow-x-clip border-t border-white/10 bg-transparent py-20 md:py-28"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 md:px-10">
        {showHeading && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-meta text-[12px] font-semibold tracking-wider text-[#FF5500] uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Interactive 3D Stack Deck</span>
              </div>
              <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-[-0.02em] text-[#F3F4F6]">
                Core Engineering Stack
              </h2>
              <p className="mt-2 max-w-2xl text-[15.5px] text-[#D1D5DB] sm:text-[16px]">
                Drag, tap domain pills, or flip the active stratum card to inspect technologies and shipped repositories.
              </p>
            </div>
            <span className="font-mono-meta text-[13px] text-[#9CA3AF] tabular-nums">
              0{activeIndex + 1} / 0{total}
            </span>
          </div>
        )}

        {/* Domain Selector Pills: single-row horizontal scroll on mobile, wrapped centered rail on md+ */}
        <div
          role="tablist"
          aria-label="Engineering Stack Domains"
          className="no-scrollbar -mx-5 mb-6 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:mb-8 md:flex-wrap md:justify-center md:px-0"
        >
          {CAPABILITY_STRATA.map((s, idx) => {
            const active = idx === activeIndex;
            return (
              <motion.button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-deck-tab={s.id}
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                transition={TACTILE_SPRING}
                onClick={() => selectIndex(idx)}
                className={`relative min-h-[44px] shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 py-2 font-mono-meta text-[12.5px] transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[38px] ${
                  active
                    ? 'border-white/25 font-semibold text-[#090A0D]'
                    : 'border-white/10 bg-white/[0.03] text-[#D1D5DB] hover:border-white/25 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="stack-deck-active-pill"
                    transition={TACTILE_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <span style={{ color: active ? '#FF5500' : s.accentColor }}>
                    {s.index}
                  </span>
                  <span>{s.title}</span>
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Render ONLY the active breakpoint deck to avoid duplicate hidden Lottie/card nodes */}
        {isDesktop ? (
          <div className="relative">
            <motion.div
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.08}
              onDragEnd={handleStageDragEnd}
              className="relative mx-auto h-[476px] w-full cursor-grab active:cursor-grabbing"
              style={{ perspective: '1400px' }}
            >
              {CAPABILITY_STRATA.map((stratum, idx) => {
                const offset = getOrbitalOffset(idx, activeIndex, total);
                const featuredProjects = stratum.featuredProjectSlugs
                  .map((slug) => projectBySlug.get(slug))
                  .filter((p): p is ProjectRecord => Boolean(p));
                const domainProjects = allProjects.filter((p) =>
                  p.strata.includes(stratum.id)
                );

                return (
                  <StackDeckCard
                    key={stratum.id}
                    stratum={stratum}
                    featuredProjects={featuredProjects}
                    domainProjects={domainProjects}
                    offset={offset}
                    isCenter={offset === 0}
                    isFlipped={isFlipped}
                    onSelectCard={() => selectIndex(idx)}
                    onToggleFlip={() => setIsFlipped((prev) => !prev)}
                  />
                );
              })}
            </motion.div>

            {/* Flanking Obsidian Orbit Controls */}
            <button
              type="button"
              aria-label="Rotate previous engineering stack"
              onClick={() => paginate(-1)}
              className="absolute top-1/2 left-2 z-40 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#0B0D12]/80 text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-md transition-colors hover:border-[#FF5500]/65 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Rotate next engineering stack"
              onClick={() => paginate(1)}
              className="absolute top-1/2 right-2 z-40 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#0B0D12]/80 text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-md transition-colors hover:border-[#FF5500]/65 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div>
            <div
              className="relative h-[516px] w-full overflow-hidden"
              style={{ perspective: '1200px' }}
            >
              <AnimatePresence initial={false} custom={mobileDirection} mode="popLayout">
                <motion.div
                  key={activeStratum.id}
                  custom={mobileDirection}
                  variants={
                    reducedMotion
                      ? {
                          enter: { opacity: 0 },
                          center: { opacity: 1 },
                          exit: { opacity: 0 },
                        }
                      : {
                          enter: (dir: number) => ({
                            x: dir >= 0 ? '24%' : '-24%',
                            rotateY: dir >= 0 ? -14 : 14,
                            opacity: 0,
                            scale: 0.94,
                          }),
                          center: {
                            x: '0%',
                            rotateY: 0,
                            opacity: 1,
                            scale: 1,
                          },
                          exit: (dir: number) => ({
                            x: dir >= 0 ? '-24%' : '24%',
                            rotateY: dir >= 0 ? 14 : -14,
                            opacity: 0,
                            scale: 0.94,
                          }),
                        }
                  }
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={reducedMotion ? { duration: 0.16 } : ORBIT_SPRING}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.14}
                  onDragEnd={handleStageDragEnd}
                  className="relative h-full w-full touch-pan-y"
                >
                  <StackDeckCard
                    stratum={activeStratum}
                    featuredProjects={mobileFeatured}
                    domainProjects={mobileDomainProjects}
                    offset={0}
                    isCenter
                    isFlipped={isFlipped}
                    onSelectCard={() => {}}
                    onToggleFlip={() => setIsFlipped((prev) => !prev)}
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <motion.button
                type="button"
                aria-label="Previous engineering stack"
                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                transition={TACTILE_SPRING}
                onClick={() => paginate(-1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </motion.button>

              <div
                role="tablist"
                aria-label="Select stack stratum"
                className="flex items-center justify-center gap-0.5"
              >
                {CAPABILITY_STRATA.map((s, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={`mob-dot-${s.id}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Select ${s.title}`}
                      onClick={() => selectIndex(idx)}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
                    >
                      <span
                        className={`relative block h-2 rounded-full transition-[width,background-color] duration-300 ${
                          active ? 'w-7 bg-transparent' : 'w-2 bg-white/25'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="stack-mobile-dot"
                            transition={TACTILE_SPRING}
                            className="absolute inset-0 rounded-full bg-[#FF5500] shadow-[0_0_10px_rgba(255,85,0,0.65)]"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <motion.button
                type="button"
                aria-label="Next engineering stack"
                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                transition={TACTILE_SPRING}
                onClick={() => paginate(1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
