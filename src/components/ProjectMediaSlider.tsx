import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  type PanInfo,
} from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProjectMediaSlide, ProjectRecord } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { HripcbYoloHud } from './showcases/HripcbYoloHud';
import { MySumberIphoneShowcase } from './showcases/MySumberIphoneShowcase';

interface ProjectMediaSliderProps {
  project: ProjectRecord;
}

const SLIDE_SPRING = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 28,
};

const DOT_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
};

const slideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? '12%' : '-12%',
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: '0%',
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? '-12%' : '12%',
    opacity: 0,
    scale: 0.985,
  }),
};

const reducedSlideVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

/**
 * Magnetic Frosted-Glass Edge Arrow Control (Section 2.1):
 * - Symmetric circular glass pill (`backdrop-blur-md bg-black/45 border-white/15`)
 * - Subtle spring-damped magnetic micro-shift on fine pointer hover
 * - Tactile press compression (`whileTap={{ scale: 0.92 }}`)
 */
function MagneticSliderButton({
  direction,
  onClick,
  ariaLabel,
}: {
  direction: 'prev' | 'next';
  onClick: () => void;
  ariaLabel: string;
}) {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const springX = useSpring(mx, { stiffness: 360, damping: 24, mass: 0.45 });
  const springY = useSpring(my, { stiffness: 360, damping: 24, mass: 0.45 });

  const disableMagnetic = reducedMotion || isTouchDevice;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disableMagnetic || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.28;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
    mx.set(Math.max(-6, Math.min(6, dx)));
    my.set(Math.max(-6, Math.min(6, dy)));
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileTap={reducedMotion ? undefined : { scale: 0.92 }}
      style={disableMagnetic ? undefined : { x: springX, y: springY }}
      className={`group/nav absolute top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] ${
        direction === 'prev' ? 'left-1.5 sm:left-4' : 'right-1.5 sm:right-4'
      }`}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/22 bg-[#090A0D]/62 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_30px_rgba(0,0,0,0.65)] backdrop-blur-md transition-colors duration-200 group-hover/nav:border-white/45 group-hover/nav:bg-[#090A0D]/92 sm:h-11 sm:w-11 sm:border-white/25 sm:bg-[#090A0D]/76">
        <Icon
          className={`h-4 w-4 stroke-[1.9] transition-transform duration-200 sm:h-5 sm:w-5 ${
            direction === 'prev'
              ? 'group-hover/nav:-translate-x-0.5'
              : 'group-hover/nav:translate-x-0.5'
          }`}
          aria-hidden="true"
        />
      </span>
    </motion.button>
  );
}

/**
 * Video Slide Renderer with deterministic lifecycle:
 * Restarts from 0s and plays silently when active & visible; pauses cleanly on slide exit.
 */
function SliderVideoView({
  src,
  poster,
  alt,
}: {
  src: string;
  poster: string;
  alt: string;
}) {
  const { reducedMotion } = useMotionPreference();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion || failed) return;

    video.currentTime = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(video);
    return () => {
      video.pause();
      observer.disconnect();
    };
  }, [src, reducedMotion, failed]);

  if (reducedMotion || failed) {
    return (
      <img
        src={poster}
        alt={alt}
        loading="eager"
        decoding="sync"
        draggable={false}
        className="h-full w-full object-cover object-top select-none"
      />
    );
  }

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      autoPlay
      loop
      muted
      playsInline
      {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
      preload="auto"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover object-top select-none"
    />
  );
}

/**
 * Unified 3D Floating Dual-iPhone Stage inside the 16:10 dark studio viewport:
 * Matches Slide 1's 3D iPhone bezel, Dynamic Island pill, subtle perspective tilt,
 * and generous vertical breathing room so top and bottom edges never crop.
 */
function MobilePairSlideView({
  images,
  labels,
}: {
  images: [string, string];
  labels: [string, string];
}) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#081214] via-[#090D12] to-[#07090D] px-3 py-3 sm:px-10 sm:py-6">
      {/* Matching Dual-Spotlight Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[500px] -translate-x-1/2 rounded-full bg-teal-500/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-52 w-72 rounded-full bg-indigo-500/14 blur-3xl"
      />

      <div
        className="relative z-10 flex h-full w-full max-w-[820px] items-center justify-center gap-4 sm:gap-12 md:gap-16"
        style={{ perspective: '1400px' }}
      >
        {images.map((src, idx) => (
          <div
            key={src}
            className="flex h-full min-h-0 flex-col items-center justify-center gap-1.5 sm:gap-2.5"
            style={{
              transform: idx === 0 ? 'rotateY(10deg)' : 'rotateY(-10deg)',
            }}
          >
            <div className="h-[75%] sm:h-[82%] aspect-[390/844] shrink-0 rounded-[12px] border-[1.5px] border-white/24 bg-[#12141A] p-[3px] shadow-[0_28px_68px_rgba(0,0,0,0.78)] sm:rounded-[34px] sm:border-[2.5px] sm:p-2">
              <div className="relative h-full w-full overflow-hidden rounded-[9px] bg-[#F3F4F6] sm:rounded-[26px]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1 left-1/2 z-20 flex h-1.5 w-6 -translate-x-1/2 items-center justify-end rounded-full bg-black/90 px-0.5 sm:top-2 sm:h-3.5 sm:w-16 sm:px-1.5"
                >
                  <span className="h-[3px] w-[3px] rounded-full bg-teal-400/80 sm:h-1.5 sm:w-1.5" />
                </div>
                <img
                  src={src}
                  alt={labels[idx]}
                  loading="eager"
                  decoding="sync"
                  draggable={false}
                  className="h-full w-full object-cover object-top select-none"
                />
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono-meta text-[12px] leading-tight tracking-wide text-[#D1D5DB]">
              {labels[idx]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function renderSlideContent(slide: ProjectMediaSlide, projectTitle: string) {
  switch (slide.kind) {
    case 'video':
      return (
        <SliderVideoView
          src={slide.src}
          poster={slide.poster}
          alt={`${projectTitle} - ${slide.caption}`}
        />
      );
    case 'yolo-hud':
      return <HripcbYoloHud isActive />;
    case 'iphone-3d':
      return <MySumberIphoneShowcase isActive />;
    case 'mobile-pair':
      return <MobilePairSlideView images={slide.images} labels={slide.labels} />;
    case 'image':
      return (
        <img
          src={slide.src}
          alt={`${projectTitle} - ${slide.caption}`}
          loading="eager"
          decoding="sync"
          draggable={false}
          className="h-full w-full object-cover object-top select-none"
        />
      );
  }
}

/**
 * Unified Interactive Case Study Slider (`<ProjectMediaSlider />` — Section 2):
 * - Shared across ALL `/work/:slug` Case Study pages inside the exact same `16:10`
 *   dark-glass stage container as Homepage `Selected Work`.
 * - Manual-first control: frosted-glass magnetic edge arrows (`←`/`→`), global keyboard
 *   `ArrowLeft`/`ArrowRight`, and velocity-aware drag/swipe gestures.
 * - Spring physics transitions (`stiffness: 260, damping: 28`) with subtle scale + opacity.
 * - External unobstructed control bar below the viewport: concise 1-line slide caption on
 *   the left + clickable `layoutId`-morphing active capsule progress indicators on the right.
 */
export function ProjectMediaSlider({ project }: ProjectMediaSliderProps) {
  const { reducedMotion } = useMotionPreference();
  const slides = project.slides;
  const total = slides.length;
  const [[activeIndex, direction], setSlideState] = useState<[number, number]>([0, 0]);

  // Preload static image slides so manual scrubbing feels instantaneous with zero flicker
  useEffect(() => {
    const urls: string[] = [];
    slides.forEach((s) => {
      if (s.kind === 'image') urls.push(s.src);
      else if (s.kind === 'video') urls.push(s.poster);
      else if (s.kind === 'mobile-pair') urls.push(...s.images);
    });
    urls.forEach((src) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, [slides]);

  const paginate = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setSlideState(([curr]) => {
        const next = (curr + delta + total) % total;
        return [next, delta];
      });
    },
    [total]
  );

  const goToIndex = useCallback(
    (targetIdx: number) => {
      if (targetIdx === activeIndex || targetIdx < 0 || targetIdx >= total) return;
      setSlideState([targetIdx, targetIdx > activeIndex ? 1 : -1]);
    },
    [activeIndex, total]
  );

  // Keyboard ArrowLeft / ArrowRight navigation (ignores inputs & modal dialogs)
  useEffect(() => {
    if (total <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('[role="dialog"]'))
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        paginate(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        paginate(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paginate, total]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (total <= 1) return;
    const swipeThreshold = 44;
    const velocityThreshold = 300;
    if (info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold) {
      paginate(1);
    } else if (info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold) {
      paginate(-1);
    }
  };

  const currentSlide = slides[activeIndex] ?? slides[0];
  const indexLabel = `${String(activeIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={`${project.title} interactive media gallery`}
      className="relative"
    >
      {/* Project-Adaptive Bottom Ambient Glow (matches Homepage Selected Work) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 bottom-8 h-40 rounded-full opacity-80 blur-3xl"
        style={{
          background: `radial-gradient(65% 80% at 50% 90%, ${project.ambientGlow}, transparent 80%)`,
        }}
      />

      {/* Unified Dark-Glass 16:10 Showcase Stage */}
      <div className="relative z-10 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0E14]/92 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_72px_rgba(0,0,0,0.75)] sm:p-2.5">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#090A0D] ring-1 ring-inset ring-white/10">
          {/* Interactive Spring Slide Viewport with Drag/Swipe */}
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={`${project.slug}-slide-${activeIndex}`}
              custom={direction}
              variants={reducedMotion ? reducedSlideVariants : slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={
                reducedMotion
                  ? { duration: 0.18 }
                  : {
                      x: SLIDE_SPRING,
                      scale: SLIDE_SPRING,
                      opacity: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                    }
              }
              drag={total > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={handleDragEnd}
              className={`absolute inset-0 h-full w-full touch-pan-y ${
                total > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              {currentSlide && renderSlideContent(currentSlide, project.title)}
            </motion.div>
          </AnimatePresence>

          {/* Subtle Inner Edge Ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-xl ring-1 ring-inset ring-black/20"
          />

          {/* Symmetric Left & Right Frosted-Glass Edge Arrows */}
          {total > 1 && (
            <>
              <MagneticSliderButton
                direction="prev"
                onClick={() => paginate(-1)}
                ariaLabel={`Previous ${project.title} slide`}
              />
              <MagneticSliderButton
                direction="next"
                onClick={() => paginate(1)}
                ariaLabel={`Next ${project.title} slide`}
              />
            </>
          )}
        </div>
      </div>

      {/* External Bottom Indicator Bar (STRICTLY OUTSIDE the viewport — zero media occlusion) */}
      <div className="relative z-10 mt-4 flex flex-col gap-2.5 px-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {/* Left: Monospace Slide Index + 1-Line Caption */}
        <div
          aria-live="polite"
          className="flex min-w-0 items-center gap-2.5 text-[14px]"
        >
          <span className="shrink-0 font-mono-meta text-[13px] font-semibold text-[#FF5500] tabular-nums">
            {indexLabel}
          </span>
          <span className="shrink-0 text-white/25" aria-hidden="true">
            ·
          </span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={currentSlide?.caption}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="leading-snug text-[#D1D5DB] sm:truncate"
            >
              {currentSlide?.caption}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Right: Clickable Morphing Capsule Progress Indicators (44px touch hits on mobile) */}
        {total > 1 && (
          <div
            className="flex shrink-0 items-center gap-0.5 sm:gap-2"
            role="tablist"
            aria-label="Choose slide"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`${project.slug}-dot-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${idx + 1}: ${slide.caption}`}
                  onClick={() => goToIndex(idx)}
                  className="group/dot relative flex min-h-[44px] min-w-[44px] items-center justify-center px-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[32px] sm:min-w-[24px] sm:px-0.5"
                >
                  <span
                    className={`relative block h-2 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'w-7 bg-transparent'
                        : 'w-2 bg-white/22 group-hover/dot:bg-white/45'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`slider-active-pill-${project.slug}`}
                        transition={DOT_SPRING}
                        className="absolute inset-0 rounded-full bg-[#FF5500] shadow-[0_0_12px_rgba(255,85,0,0.65)]"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
