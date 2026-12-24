import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import {
  getPrimaryExternalAction,
  type ArchitecturePoint,
  type ProjectMetricAnchor,
  type ProjectRecord,
} from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import { ProjectMediaSlider } from './ProjectMediaSlider';
import { ContributorsBadge } from './ContributorsBadge';
import {
  KineticArrowUpRight,
  KineticCodeIcon,
  TactileButton,
} from './TactileButton';

interface CaseStudyPageProps {
  project: ProjectRecord;
  nextProject: ProjectRecord;
}

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 28,
};

const TOC_SECTIONS = [
  { id: 'cs-overview', label: '01 · Overview & Challenge', shortLabel: '01 Overview' },
  { id: 'cs-pipeline', label: '02 · Execution Pipeline', shortLabel: '02 Pipeline' },
  { id: 'cs-architecture', label: '03 · System Architecture', shortLabel: '03 Architecture' },
  { id: 'cs-tradeoffs', label: '04 · Key Trade-off', shortLabel: '04 Trade-off' },
] as const;

/**
 * Count-up Metric Visual Anchor (Section 4.1):
 * Animates the project's primary benchmark number from 0 -> target on viewport entry.
 */
function CountUpMetricAnchor({
  anchor,
  reducedMotion,
}: {
  anchor: ProjectMetricAnchor;
  reducedMotion: boolean;
}) {
  const [displayVal, setDisplayVal] = useState(reducedMotion ? anchor.value : 0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayVal(anchor.value);
      return;
    }

    let rafId = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayVal(anchor.value * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayVal(anchor.value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [anchor.value, reducedMotion]);

  const formatted =
    anchor.decimals && anchor.decimals > 0
      ? displayVal.toFixed(anchor.decimals)
      : Math.round(displayVal).toString();

  return (
    <div ref={containerRef} className="pt-2">
      <div className="font-mono-meta text-[12px] tracking-wider text-[#9CA3AF] uppercase">
        Key Engineering Benchmark
      </div>
      <div className="mt-1.5 font-display text-[clamp(2.25rem,3.6vw,3.1rem)] font-bold leading-none tracking-tight text-[#F3F4F6] tabular-nums">
        {anchor.prefix ?? ''}
        {formatted}
        <span className="text-[#FF5500]">{anchor.suffix}</span>
      </div>
      <p className="mt-2 text-[14px] leading-[1.5] text-[#9CA3AF]">
        {anchor.label}
      </p>
    </div>
  );
}

/**
 * Section 4.2: Synchronized Execution Pipeline
 * - Single shared clock (`activeStep`) drives both card activation AND the cumulative
 *   flow trace bar between stages (zero phase drift, zero overflowing laser beam).
 * - Hovering or focusing anywhere inside the pipeline pauses auto-advance cleanly so
 *   gliding across card gaps never snaps back to a running background timer.
 * - Stationary outer `<button>` hit targets prevent hover-lift self-unhover jitter.
 * - Opaque obsidian card fills cleanly mask the connector track behind cards so lines
 *   appear only inside gaps rather than slicing behind card labels.
 */
function AnimatedBeamPipeline({
  steps,
  reducedMotion,
  isTouchDevice,
}: {
  steps: string[];
  reducedMotion: boolean;
  isTouchDevice: boolean;
}) {
  const [activeStep, setActiveStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setActiveStep(0);
    setIsPaused(false);
  }, [steps]);

  useEffect(() => {
    if (reducedMotion || isPaused || steps.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 1500);
    return () => window.clearInterval(interval);
  }, [steps.length, reducedMotion, isPaused]);

  const progress = steps.length > 1 ? activeStep / (steps.length - 1) : 1;

  return (
    <div
      data-pipeline-root
      onMouseEnter={() => {
        if (!isTouchDevice) setIsPaused(true);
      }}
      onMouseLeave={() => {
        if (!isTouchDevice) setIsPaused(false);
      }}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      className="relative mt-4"
    >
      {/* DESKTOP (`sm+`): Horizontal Bounded Track + 5-Stage Grid */}
      <div className="relative hidden sm:block">
        <div
          aria-hidden="true"
          data-pipeline-track-desktop
          className="pointer-events-none absolute top-1/2 right-[10%] left-[10%] z-0 h-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-white/[0.08]"
        >
          <motion.div
            animate={{ scaleX: progress }}
            style={{ transformOrigin: 'left center' }}
            transition={{
              duration: reducedMotion ? 0 : 0.42,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="h-full w-full bg-gradient-to-r from-[#FF5500]/45 via-[#FF5500] to-[#FF8A4C] shadow-[0_0_12px_rgba(255,85,0,0.7)]"
          />
        </div>

        <div className="relative z-10 grid grid-cols-5 gap-3.5">
          {steps.map((step, idx) => {
            const isActive = idx === activeStep;
            const isPassed = idx < activeStep;

            const cardAppearance = isActive
              ? 'border-[#FF5500]/75 bg-[#121620] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_28px_-10px_rgba(255,85,0,0.32)]'
              : isPassed
                ? 'border-[#FF5500]/28 bg-[#0E121A] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'border-white/[0.09] bg-[#0D1017] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-white/20';

            const pillAppearance = isActive
              ? 'bg-[#FF5500] text-[#090A0D] shadow-[0_0_14px_rgba(255,85,0,0.75)]'
              : isPassed
                ? 'bg-[#FF5500]/15 text-[#FF8A4C]'
                : 'bg-white/[0.06] text-[#9CA3AF]';

            const dotAppearance = isActive
              ? 'bg-[#FF5500]'
              : isPassed
                ? 'bg-[#FF5500]/65'
                : 'bg-white/15';

            return (
              <button
                key={step}
                type="button"
                aria-pressed={isActive}
                data-pipeline-stage={idx}
                onMouseEnter={() => {
                  if (!isTouchDevice) setActiveStep(idx);
                }}
                onFocus={() => setActiveStep(idx)}
                onClick={() => setActiveStep(idx)}
                className="group relative z-10 h-full w-full cursor-pointer select-none rounded-xl text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
              >
                <motion.div
                  animate={{
                    y: isActive && !reducedMotion ? -2 : 0,
                  }}
                  transition={SPRING_TRANSITION}
                  className={`flex h-full flex-col justify-between rounded-xl border p-4 transition-[border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${cardAppearance}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono-meta text-[12px] font-bold transition-colors duration-300 ${pillAppearance}`}
                    >
                      0{idx + 1}
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${dotAppearance}`}
                    />
                  </div>

                  <div className="mt-3 text-[14px] font-medium leading-snug text-[#F3F4F6]">
                    {step}
                  </div>
                </motion.div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MOBILE (`< sm`): Vertical Left-Rail Animated Pulse Pipeline */}
      <div className="relative sm:hidden">
        <div
          aria-hidden="true"
          data-pipeline-track-mobile
          className="pointer-events-none absolute top-6 bottom-6 left-[19px] z-0 w-[2px] overflow-hidden rounded-full bg-white/[0.08]"
        >
          <motion.div
            animate={{ scaleY: progress }}
            style={{ transformOrigin: 'top center' }}
            transition={{
              duration: reducedMotion ? 0 : 0.42,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="h-full w-full bg-gradient-to-b from-[#FF5500]/55 via-[#FF5500] to-[#FF8A4C] shadow-[0_0_14px_rgba(255,85,0,0.75)]"
          />
        </div>

        <div className="relative z-10 space-y-3">
          {steps.map((step, idx) => {
            const isActive = idx === activeStep;
            const isPassed = idx < activeStep;

            return (
              <button
                key={`mob-${step}`}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setIsPaused(true);
                  setActiveStep(idx);
                }}
                className="flex min-h-[56px] w-full items-center gap-3.5 text-left select-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
              >
                <span
                  className={`relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono-meta text-[12px] font-bold transition-colors duration-300 ${
                    isActive
                      ? 'border-[#FF5500] bg-[#FF5500] text-[#090A0D] shadow-[0_0_16px_rgba(255,85,0,0.7)]'
                      : isPassed
                        ? 'border-[#FF5500]/45 bg-[#121620] text-[#FF8A4C]'
                        : 'border-white/14 bg-[#0D1017] text-[#9CA3AF]'
                  }`}
                >
                  0{idx + 1}
                </span>

                <span
                  className={`flex flex-1 items-center justify-between gap-3 rounded-xl border px-4 py-3.5 transition-colors duration-300 ${
                    isActive
                      ? 'border-[#FF5500]/75 bg-[#121620] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_24px_-10px_rgba(255,85,0,0.32)]'
                      : isPassed
                        ? 'border-[#FF5500]/28 bg-[#0E121A]'
                        : 'border-white/[0.09] bg-[#0D1017]'
                  }`}
                >
                  <span className="text-[14px] font-medium leading-snug text-[#F3F4F6]">
                    {step}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      isActive
                        ? 'bg-[#FF5500]'
                        : isPassed
                          ? 'bg-[#FF5500]/65'
                          : 'bg-white/15'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Section 4.1 & 4.3: Tactile Spring Accordion Item with Mouse-Tracking Radial Spotlight
 * - Short bold title (<= 6 words) + 1 concise sentence (<= 15 words)
 * - Obsidian 1px inner top highlight + spring physics
 */
function TactileArchitectureItem({
  point,
  index,
  isOpen,
  onToggle,
}: {
  point: ArchitecturePoint;
  index: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { isTouchDevice } = useMotionPreference();
  const [mousePos, setMousePos] = useState({ x: 180, y: 36 });
  const [hovered, setHovered] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isTouchDevice || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <motion.div
      onPointerEnter={(e) => {
        if (!isTouchDevice && e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setHovered(false)}
      whileTap={{ scale: 0.99 }}
      transition={SPRING_TRANSITION}
      className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.025] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:border-white/20"
    >
      {/* Mouse-Tracking Radial Spotlight (hidden on touch devices) */}
      <div
        aria-hidden="true"
        className="hover-only-glow pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: hovered ? 1 : 0,
          background: `radial-gradient(320px circle at ${mousePos.x}px ${mousePos.y}px, rgba(255,85,0,0.13), transparent 55%)`,
        }}
      />

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="relative z-10 flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <div className="flex items-center gap-3.5">
          <span className="font-mono-meta text-[12px] font-bold text-[#FF5500]">
            0{index + 1}
          </span>
          <span className="font-display text-[17px] font-semibold tracking-[-0.005em] text-[#F3F4F6]">
            {point.title}
          </span>
        </div>

        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={SPRING_TRANSITION}
          className="text-[#9CA3AF]"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING_TRANSITION}
            className="relative z-10 overflow-hidden"
          >
            <div className="border-t border-white/[0.06] px-5 pt-3 pb-4 pl-12 text-[15px] leading-[1.6] text-[#D1D5DB]">
              {point.detail}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/**
 * Dedicated /work/:slug Case Study Page (Section 4.1, 4.2 & 4.3):
 * - De-boxed editorial magazine layout (no outer black boxes around right-hand chapters; separated by 1px rgba(255,255,255,0.06) lines)
 * - Left Sticky TOC with Framer Motion `layoutId` spring sliding indicator + Count-Up quantitative metric anchor
 * - Animated Beam Execution Pipeline + Tactile Spring Accordion architecture points
 */
export function CaseStudyPage({ project, nextProject }: CaseStudyPageProps) {
  const { navigate } = useRouter();
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const primaryAction = getPrimaryExternalAction(project);
  const [activeSectionId, setActiveSectionId] = useState<string>('cs-overview');
  const [openItems, setOpenItems] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
    3: true,
  });

  // Track active section while scrolling so the left TOC spring indicator glides smoothly
  useEffect(() => {
    const elements = TOC_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      Boolean
    ) as HTMLElement[];
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -58% 0px', threshold: 0.1 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [project.slug]);

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleItem = (idx: number) => {
    setOpenItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const sectionRevealProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16, filter: 'blur(4px)' },
        whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
        viewport: { once: true, margin: '-60px' },
        transition: { duration: 0.52, ease: [0.23, 1, 0.32, 1] as const },
      };

  return (
    <article className="min-h-[90svh] bg-transparent pt-24 pb-20 md:pt-36 md:pb-36">
      <div className="mx-auto w-full max-w-[1240px] px-5 md:px-10">
        {/* Back link */}
        <a
          href="/projects"
          onClick={(e) => {
            e.preventDefault();
            navigate('/projects');
          }}
          className="inline-flex min-h-[44px] items-center gap-2 text-[14px] font-medium text-[#9CA3AF] transition-colors hover:text-[#F3F4F6]"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
          <span>Back to All Projects</span>
        </a>

        {/* Title & Metadata Header */}
        <header className="mt-4 border-b border-white/[0.06] pb-8 md:mt-6 md:pb-10">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-meta text-[13px] text-[#9CA3AF]">
            <span className="font-semibold text-[#FF5500] tabular-nums">
              {project.year}
            </span>
            <span>·</span>
            <span>{project.domain}</span>
            <span>·</span>
            <span className="text-[#D1D5DB]">{project.role}</span>
          </div>

          <h1 className="mt-3 font-display text-[clamp(2.25rem,5vw,4.25rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F3F4F6]">
            {project.title}
          </h1>

          <p className="mt-4 max-w-3xl text-[16.5px] leading-[1.65] text-[#D1D5DB] sm:text-[18px] md:text-[20px]">
            {project.shortLine}
          </p>

          {/* Action Links */}
          <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-start sm:gap-4">
            {primaryAction && (
              <div className="flex flex-col gap-1.5 sm:w-auto">
                <TactileButton
                  href={primaryAction.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  <span>{primaryAction.label}</span>
                  <KineticArrowUpRight className="h-4 w-4" />
                </TactileButton>
                {primaryAction.caption && (
                  <span className="font-mono-meta text-[12px] text-[#9CA3AF]">
                    {primaryAction.caption}
                  </span>
                )}
              </div>
            )}

            {project.repoUrl && (
              <TactileButton
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
              >
                <KineticCodeIcon className="h-4 w-4" />
                <span>View Source on GitHub</span>
                <KineticArrowUpRight className="h-4 w-4" />
              </TactileButton>
            )}
          </div>
        </header>

        {/* Unified Interactive Case Study Media Slider (Section 2) */}
        <div className="my-8 md:my-12">
          <ProjectMediaSlider key={project.slug} project={project} />
        </div>

        {/* Mobile Quick Anchor Strip (`< lg`) — replaces tall vertical TOC */}
        <nav
          aria-label="Case study quick sections"
          className="no-scrollbar -mx-5 flex flex-nowrap items-center gap-2 overflow-x-auto border-y border-white/[0.06] px-5 py-3 lg:hidden"
        >
          {TOC_SECTIONS.map((sec) => {
            const active = activeSectionId === sec.id;
            return (
              <button
                key={`mob-toc-${sec.id}`}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 py-2 font-mono-meta text-[12px] transition-colors ${
                  active
                    ? 'border-[#FF5500]/55 bg-[#FF5500]/15 font-semibold text-[#F3F4F6]'
                    : 'border-white/10 bg-white/[0.03] text-[#9CA3AF]'
                }`}
              >
                {sec.shortLabel}
              </button>
            );
          })}
        </nav>

        {/* Section 4.1: De-Boxed Asymmetric Editorial Layout */}
        <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-12 lg:border-t lg:border-white/[0.06] lg:pt-14">
          {/* LEFT 4 COLUMNS: Compact summary card on mobile (`< lg`), De-Boxed Sticky TOC + Metrics on desktop (`lg+`) */}
          <aside className="space-y-6 rounded-2xl border border-white/10 bg-white/[0.025] p-5 lg:sticky lg:top-28 lg:col-span-4 lg:space-y-8 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
            <CountUpMetricAnchor
              anchor={project.caseStudy.metricAnchor}
              reducedMotion={reducedMotion}
            />

            <div className="hidden border-t border-white/[0.06] pt-6 lg:block">
              <div className="font-mono-meta text-[12px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
                Contents
              </div>
              <nav aria-label="Case study sections" className="mt-3 space-y-1">
                {TOC_SECTIONS.map((sec) => {
                  const active = activeSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className={`relative flex w-full items-center rounded-lg px-3.5 py-2 text-left font-mono-meta text-[13px] transition-colors ${
                        active
                          ? 'font-semibold text-[#F3F4F6]'
                          : 'text-[#9CA3AF] hover:text-[#D1D5DB]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="casestudy-toc-active"
                          transition={SPRING_TRANSITION}
                          className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-[#FF5500]"
                        />
                      )}
                      <span>{sec.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-white/[0.06] pt-6">
              <ContributorsBadge slug={project.slug} variant="full" className="mb-6 border-b border-white/[0.06] pb-6" />

              <div className="font-mono-meta text-[12px] text-[#9CA3AF] uppercase">
                Role &amp; Ownership
              </div>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#D1D5DB]">
                {project.caseStudy.ownership}
              </p>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {project.primaryStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 font-mono-meta text-[12px] text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </aside>

          {/* RIGHT 8 COLUMNS: Open Editorial Chapters Separated by 1px Hairline Dividers (Zero Outer Boxes) */}
          <div className="divide-y divide-white/[0.06] lg:col-span-8">
            {/* 01. Overview & Challenge */}
            <motion.section
              id="cs-overview"
              {...sectionRevealProps}
              className="pb-10 md:pb-12"
            >
              <div className="font-mono-meta text-[12px] font-semibold tracking-wider text-[#FF5500] uppercase">
                01 · Context &amp; Problem
              </div>
              <h2 className="mt-2 font-display text-[24px] font-semibold tracking-[-0.01em] text-[#F3F4F6]">
                Overview
              </h2>
              <p className="mt-3 text-[16.5px] leading-[1.7] text-[#D1D5DB] sm:text-[17px]">
                {project.caseStudy.overview}
              </p>

              <div className="mt-6 border-l-2 border-[#FF5500] pl-4">
                <div className="font-mono-meta text-[12px] font-semibold text-[#9CA3AF] uppercase">
                  Engineering Challenge
                </div>
                <p className="mt-1 text-[15.5px] leading-[1.65] text-[#F3F4F6] sm:text-[16px]">
                  {project.caseStudy.challenge}
                </p>
              </div>
            </motion.section>

            {/* 02. Animated Beam Execution Pipeline */}
            <motion.section
              id="cs-pipeline"
              {...sectionRevealProps}
              className="py-10 md:py-12"
            >
              <div className="font-mono-meta text-[12px] font-semibold tracking-wider text-[#FF5500] uppercase">
                02 · Execution Pipeline
              </div>
              <h2 className="mt-2 font-display text-[24px] font-semibold tracking-[-0.01em] text-[#F3F4F6]">
                Data &amp; Control Flow
              </h2>
              <p className="mt-1.5 text-[15px] text-[#9CA3AF]">
                {isTouchDevice
                  ? 'Tap any stage to inspect its step in the flow.'
                  : 'Hover any stage to highlight its step in the flow.'}
              </p>

              <AnimatedBeamPipeline
                steps={project.caseStudy.architectureFlow}
                reducedMotion={reducedMotion}
                isTouchDevice={isTouchDevice}
              />
            </motion.section>

            {/* 03. Concise Tactile Spring Accordion Architecture */}
            <motion.section
              id="cs-architecture"
              {...sectionRevealProps}
              className="py-10 md:py-12"
            >
              <div className="font-mono-meta text-[12px] font-semibold tracking-wider text-[#FF5500] uppercase">
                03 · Implementation Highlights
              </div>
              <h2 className="mt-2 font-display text-[24px] font-semibold tracking-[-0.01em] text-[#F3F4F6]">
                System Architecture
              </h2>

              <div className="mt-6 space-y-3">
                {project.caseStudy.architecturePoints.map((pt, idx) => (
                  <TactileArchitectureItem
                    key={pt.title}
                    point={pt}
                    index={idx}
                    isOpen={Boolean(openItems[idx])}
                    onToggle={() => toggleItem(idx)}
                  />
                ))}
              </div>
            </motion.section>

            {/* 04. Key Engineering Trade-off */}
            <motion.section
              id="cs-tradeoffs"
              {...sectionRevealProps}
              className="pt-10 md:pt-12"
            >
              <div className="font-mono-meta text-[12px] font-semibold tracking-wider text-[#FF5500] uppercase">
                04 · Architectural Decision Record
              </div>
              <h2 className="mt-2 font-display text-[24px] font-semibold tracking-[-0.01em] text-[#F3F4F6]">
                Key Engineering Trade-off
              </h2>
              <p className="mt-3 text-[16.5px] leading-[1.7] text-[#D1D5DB] sm:text-[17px]">
                {project.caseStudy.tradeoffs}
              </p>
            </motion.section>
          </div>
        </div>

        {/* Next Project Navigation */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-10 md:mt-20">
          <span className="font-mono-meta text-[13px] text-[#9CA3AF]">
            Next System Case Study
          </span>
          <a
            href={`/work/${nextProject.slug}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/work/${nextProject.slug}`);
            }}
            className="group inline-flex min-h-[44px] items-center gap-3 font-display text-[clamp(1.5rem,3vw,2.25rem)] font-semibold tracking-[-0.02em] text-[#F3F4F6] transition-colors hover:text-[#FF5500]"
          >
            <span>{nextProject.title}</span>
            <ArrowRight
              className="h-5 w-5 stroke-[1.75] transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </article>
  );
}
