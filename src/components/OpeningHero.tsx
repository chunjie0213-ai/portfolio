import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FEATURED_PROJECTS, PROFILE_CONFIG, type FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

const HERO_TINTS: Record<string, string> = {
  mylawatan: '#F4E8D6',
  mysumber: '#DFEFEA',
  'hripcb-lab': '#DFEFE3',
  'ecosec-constructguard': '#E2EAF6',
  'tarumt-chatbot': '#EAE7DF',
};

const HERO_TILTS: Record<string, number> = {
  mylawatan: -2.5,
  mysumber: 3,
  'hripcb-lab': -2,
  'ecosec-constructguard': 2.2,
  'tarumt-chatbot': -1.8,
};

const HERO_UNDERLINES: Record<string, string> = {
  mylawatan: '#A14D12',
  mysumber: '#0F766E',
  'hripcb-lab': '#127A48',
  'ecosec-constructguard': '#1E4A8C',
  'tarumt-chatbot': '#2F7D55',
};

interface AnchorRect {
  x: number;
  y: number;
  w: number;
  h: number;
  containerW: number;
  containerH: number;
}

export function OpeningHero() {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [idleStopped, setIdleStopped] = useState(false);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const idleIndexRef = useRef<number>(0);

  const measureAnchor = useCallback((slug: string) => {
    const linkEl = linkRefs.current[slug];
    const sectionEl = sectionRef.current;
    if (!linkEl || !sectionEl) return;

    const lRect = linkEl.getBoundingClientRect();
    const sRect = sectionEl.getBoundingClientRect();
    setAnchor({
      x: lRect.left - sRect.left,
      y: lRect.top - sRect.top,
      w: lRect.width,
      h: lRect.height,
      containerW: sRect.width,
      containerH: sRect.height,
    });
  }, []);

  // Stop idle cycling on scroll so it never fights the user
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 60) {
        setIdleStopped(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Gentle auto-tour on touch and when idle; stops immediately upon any user interaction
  useEffect(() => {
    if (reducedMotion || idleStopped) return;

    const startDelay = window.setTimeout(() => {
      const firstSlug = FEATURED_PROJECTS[0].slug;
      idleIndexRef.current = 0;
      setActiveSlug(firstSlug);
      measureAnchor(firstSlug);
    }, isTouchDevice ? 1100 : 1700);

    const interval = window.setInterval(() => {
      idleIndexRef.current = (idleIndexRef.current + 1) % FEATURED_PROJECTS.length;
      const slug = FEATURED_PROJECTS[idleIndexRef.current].slug;
      setActiveSlug(slug);
      measureAnchor(slug);
    }, 3400);

    return () => {
      window.clearTimeout(startDelay);
      window.clearInterval(interval);
    };
  }, [reducedMotion, idleStopped, isTouchDevice, measureAnchor]);

  // Re-measure active anchor on resize
  useEffect(() => {
    if (!activeSlug) return;
    const onResize = () => measureAnchor(activeSlug);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [activeSlug, measureAnchor]);

  const handleActivate = (slug: string) => {
    setIdleStopped(true);
    setActiveSlug(slug);
    measureAnchor(slug);
  };

  const handleDeactivate = () => {
    setIdleStopped(true);
    setActiveSlug(null);
  };

  const handleJumpToScene = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    e.preventDefault();
    setIdleStopped(true);
    const target = document.getElementById(`scene-${slug}`);
    if (target) {
      target.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const activeProject: FeaturedProject | undefined = activeSlug
    ? FEATURED_PROJECTS.find((p) => p.slug === activeSlug)
    : undefined;

  const isPortrait = activeProject?.scene === 'phone';
  const canvasBg = activeProject ? HERO_TINTS[activeProject.slug] ?? '#F6F3EE' : '#F6F3EE';

  // Compute safe desktop floating coordinates near the active phrase without covering it
  const desktopCardStyle = (() => {
    if (!anchor || !activeProject) return null;
    const cardW = isPortrait ? 186 : 340;
    const cardH = isPortrait ? 390 : 214;
    const pad = 28;

    const placeAbove = anchor.y > anchor.containerH * 0.48;
    const rawLeft = anchor.x + anchor.w * 0.5 - cardW * 0.5;
    const clampedLeft = Math.max(pad, Math.min(rawLeft, anchor.containerW - cardW - pad));
    const rawTop = placeAbove ? anchor.y - cardH - 22 : anchor.y + anchor.h + 22;
    const clampedTop = Math.max(76, Math.min(rawTop, anchor.containerH - cardH - 68));

    return { left: clampedLeft, top: clampedTop, width: cardW };
  })();

  const fadedOpacity = activeSlug ? 0.24 : 1;

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-label="Introduction"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip px-5 pt-24 pb-8 transition-colors duration-300 ease-out sm:px-8 sm:pt-28 lg:px-12 lg:pb-10"
      style={{ backgroundColor: canvasBg, color: '#161513' }}
    >
      {/* Giant Opening Sentence */}
      <div className="relative z-10 my-auto mx-auto w-full max-w-[1360px] py-4 lg:py-8">
        <h1 className="font-display text-[clamp(2.4rem,min(6.9vw,12svh),7.4rem)] leading-[1.04] font-semibold tracking-[-0.03em] text-[#161513]">
          <span
            className="transition-opacity duration-200 ease-out"
            style={{ opacity: fadedOpacity }}
          >
            I&apos;m Chun Jie. I built{' '}
          </span>

          {FEATURED_PROJECTS.map((project, idx) => {
            const isActive = activeSlug === project.slug;
            const sep = idx < FEATURED_PROJECTS.length - 2 ? ', ' : idx === FEATURED_PROJECTS.length - 2 ? ' and ' : '.';
            const underlineColor = HERO_UNDERLINES[project.slug] ?? '#161513';

            return (
              <span key={project.slug}>
                <a
                  ref={(el) => {
                    linkRefs.current[project.slug] = el;
                  }}
                  href={`#scene-${project.slug}`}
                  onClick={(e) => handleJumpToScene(e, project.slug)}
                  onMouseEnter={() => handleActivate(project.slug)}
                  onMouseLeave={handleDeactivate}
                  onFocus={() => handleActivate(project.slug)}
                  onBlur={handleDeactivate}
                  className="relative inline cursor-pointer rounded-sm transition-opacity duration-200 ease-out"
                  style={{
                    opacity: activeSlug ? (isActive ? 1 : 0.22) : 1,
                    textDecorationLine: 'underline',
                    textDecorationColor: isActive ? underlineColor : 'rgba(22, 21, 19, 0.26)',
                    textDecorationThickness: isActive ? '0.07em' : '0.045em',
                    textUnderlineOffset: '0.13em',
                  }}
                >
                  {project.heroPhrase}
                </a>
                <span
                  className="transition-opacity duration-200 ease-out"
                  style={{ opacity: fadedOpacity }}
                >
                  {sep}
                </span>
              </span>
            );
          })}
        </h1>

        {/* Mobile / Tablet preview stage directly below sentence (never obscures text) */}
        <div className="mt-8 flex min-h-[210px] items-center justify-start lg:hidden">
          <AnimatePresence mode="wait">
            {activeProject && (
              <motion.div
                key={activeProject.slug}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 14 }}
                animate={
                  reducedMotion
                    ? { opacity: 1 }
                    : {
                        opacity: 1,
                        scale: 1,
                        y: 0,
                        rotate: HERO_TILTS[activeProject.slug] ?? 0,
                      }
                }
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
                transition={
                  reducedMotion
                    ? { duration: 0.14 }
                    : { type: 'spring', stiffness: 360, damping: 28 }
                }
                className="overflow-hidden border shadow-[0_24px_48px_-16px_rgba(22,21,19,0.28)]"
                style={{
                  borderColor: `${activeProject.color.field}33`,
                  backgroundColor: activeProject.color.field,
                  borderRadius: isPortrait ? 20 : 12,
                  width: isPortrait ? 116 : 280,
                }}
              >
                <img
                  src={activeProject.cover}
                  alt={activeProject.images[0]?.alt ?? activeProject.title}
                  width={isPortrait ? 900 : 2000}
                  height={isPortrait ? 1948 : 1250}
                  className="block h-auto w-full object-cover"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Desktop springing cover card anchored to active phrase */}
      <div className="pointer-events-none hidden lg:block" aria-hidden="true">
        <AnimatePresence>
          {activeProject && desktopCardStyle && (
            <motion.div
              key={activeProject.slug}
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 0.72,
                      y: 18,
                      rotate: (HERO_TILTS[activeProject.slug] ?? 0) * 1.8,
                    }
              }
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : {
                      opacity: 1,
                      scale: 1,
                      y: 0,
                      rotate: HERO_TILTS[activeProject.slug] ?? 0,
                    }
              }
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.85, y: 10, transition: { duration: 0.16 } }
              }
              transition={
                reducedMotion
                  ? { duration: 0.16 }
                  : { type: 'spring', stiffness: 340, damping: 25 }
              }
              className="absolute z-20 overflow-hidden shadow-[0_32px_70px_-20px_rgba(22,21,19,0.34)]"
              style={{
                left: desktopCardStyle.left,
                top: desktopCardStyle.top,
                width: desktopCardStyle.width,
                borderRadius: isPortrait ? 26 : 14,
                backgroundColor: activeProject.color.field,
                border: `2px solid ${activeProject.color.field}`,
              }}
            >
              <img
                src={activeProject.cover}
                alt=""
                width={isPortrait ? 900 : 2000}
                height={isPortrait ? 1948 : 1250}
                className="block h-auto w-full object-cover"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quiet internship line in the bottom-left corner */}
      <div className="relative z-10 mx-auto w-full max-w-[1360px]">
        <p className="text-[14px] leading-snug text-[#57534E] sm:text-[15px]">
          {PROFILE_CONFIG.internshipLine}
        </p>
      </div>
    </section>
  );
}
