import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { FEATURED_PROJECTS, PROFILE_CONFIG, type FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_FOLLOW, SPRING_HEAVY, useTabVisible } from '../lib/motion';

const BASE_CANVAS = '#F6F3EE';

const HERO_TINTS: Record<string, string> = {
  mylawatan: '#F4E7D3',
  mysumber: '#DCEFEA',
  'hripcb-lab': '#DCEFE1',
  'ecosec-constructguard': '#E0E9F7',
  'tarumt-chatbot': '#EAE6DD',
};

const HERO_TILTS: Record<string, number> = {
  mylawatan: -2.4,
  mysumber: 2.8,
  'hripcb-lab': -2,
  'ecosec-constructguard': 2.2,
  'tarumt-chatbot': -1.6,
};

const HERO_UNDERLINES: Record<string, string> = {
  mylawatan: '#A14D12',
  mysumber: '#0F766E',
  'hripcb-lab': '#127A48',
  'ecosec-constructguard': '#1E4A8C',
  'tarumt-chatbot': '#2F7D55',
};

interface FloodWave {
  id: number;
  color: string;
  x: number;
  y: number;
}

function MaskedWords({
  text,
  delay,
  settled,
}: {
  text: string;
  delay: number;
  settled: boolean;
}) {
  // Once the 1.15s intro mask completes (or under reduced motion), render plain text so underlines are unbroken
  if (settled) return <>{text}</>;

  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;
        if (/^\s+$/.test(part)) return <span key={i}>{part}</span>;
        return (
          <span
            key={i}
            className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em]"
          >
            <motion.span
              className="inline-block"
              initial={{ y: '108%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 0.54, delay, ease: EASE_OUT }}
            >
              {part}
            </motion.span>
          </span>
        );
      })}
    </>
  );
}

export function OpeningHero() {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const tabVisible = useTabVisible();

  const [introDone, setIntroDone] = useState(reducedMotion);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [idleStopped, setIdleStopped] = useState(false);
  const [baseColor, setBaseColor] = useState(BASE_CANVAS);
  const [floodWave, setFloodWave] = useState<FloodWave | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const idleIndexRef = useRef<number>(0);
  const waveIdRef = useRef<number>(0);
  const lastColorRef = useRef<string>(BASE_CANVAS);
  const lastOriginRef = useRef<{ x: number; y: number }>({ x: 720, y: 420 });

  // Switch from masked word spans to unbroken inline text right after the 1.15s intro finishes
  useEffect(() => {
    if (reducedMotion) {
      setIntroDone(true);
      return;
    }
    const id = window.setTimeout(() => setIntroDone(true), 1200);
    return () => window.clearTimeout(id);
  }, [reducedMotion]);

  // Pointer-following MotionValues for the floating desktop cover (zero React re-renders per frame!)
  const cardX = useSpring(560, SPRING_FOLLOW);
  const cardY = useSpring(520, SPRING_FOLLOW);
  const cardTiltZ = useSpring(0, SPRING_FOLLOW);
  const cardRotateY = useTransform(cardTiltZ, [-8, 8], [-9, 9]);

  const activeProject: FeaturedProject | undefined = activeSlug
    ? FEATURED_PROJECTS.find((p) => p.slug === activeSlug)
    : undefined;
  const isPortrait = activeProject?.scene === 'phone';

  const triggerFlood = useCallback(
    (nextColor: string, originX: number, originY: number) => {
      if (nextColor === lastColorRef.current) return;
      const previous = lastColorRef.current;
      lastColorRef.current = nextColor;
      lastOriginRef.current = { x: originX, y: originY };

      if (reducedMotion) {
        setBaseColor(nextColor);
        setFloodWave(null);
        return;
      }

      setBaseColor(previous);
      waveIdRef.current += 1;
      setFloodWave({ id: waveIdRef.current, color: nextColor, x: originX, y: originY });
    },
    [reducedMotion]
  );

  const positionCardAt = useCallback(
    (localX: number, localY: number, slug: string, immediate = false) => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const linkEl = linkRefs.current[slug];
      const lRect = linkEl?.getBoundingClientRect();
      const linkTop = lRect ? lRect.top - rect.top : localY - 40;
      const linkBottom = lRect ? lRect.bottom - rect.top : localY + 40;

      const portrait = slug === 'mysumber';
      const cardW = portrait ? 188 : 344;
      const cardH = portrait ? 400 : 216;
      const pad = 28;

      const placeAbove = linkBottom > rect.height * 0.62;
      const targetX = Math.max(pad, Math.min(localX - cardW * 0.45, rect.width - cardW - pad));
      const targetY = placeAbove
        ? Math.max(76, Math.min(localY - cardH - 36, linkTop - cardH - 20))
        : Math.min(rect.height - cardH - 52, Math.max(localY + 48, linkBottom + 20));

      const baseTilt = HERO_TILTS[slug] ?? 0;
      const dx = targetX - cardX.get();
      const dynamicTilt = Math.max(-7, Math.min(7, baseTilt + dx * 0.018));

      cardX.set(targetX);
      cardY.set(targetY);
      cardTiltZ.set(immediate ? baseTilt : dynamicTilt);
    },
    [cardX, cardY, cardTiltZ]
  );

  const getLinkCenter = useCallback((slug: string) => {
    const linkEl = linkRefs.current[slug];
    const section = sectionRef.current;
    if (!linkEl || !section) return { x: 640, y: 380 };
    const lRect = linkEl.getBoundingClientRect();
    const sRect = section.getBoundingClientRect();
    return {
      x: lRect.left - sRect.left + lRect.width * 0.5,
      y: lRect.top - sRect.top + lRect.height * 0.5,
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 50) {
        setIdleStopped(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion || idleStopped || !tabVisible) return;

    const activateTourItem = (index: number) => {
      const slug = FEATURED_PROJECTS[index].slug;
      const center = getLinkCenter(slug);
      setActiveSlug(slug);
      positionCardAt(center.x, center.y, slug, false);
      triggerFlood(HERO_TINTS[slug] ?? BASE_CANVAS, center.x, center.y);
    };

    const startDelay = window.setTimeout(() => {
      idleIndexRef.current = 0;
      activateTourItem(0);
    }, isTouchDevice ? 1350 : 2100);

    const interval = window.setInterval(() => {
      idleIndexRef.current = (idleIndexRef.current + 1) % FEATURED_PROJECTS.length;
      activateTourItem(idleIndexRef.current);
    }, 3600);

    return () => {
      window.clearTimeout(startDelay);
      window.clearInterval(interval);
    };
  }, [reducedMotion, idleStopped, tabVisible, isTouchDevice, getLinkCenter, positionCardAt, triggerFlood]);

  const handlePhrasePointerEnter = (e: React.PointerEvent<HTMLAnchorElement>, slug: string) => {
    setIdleStopped(true);
    const section = sectionRef.current;
    const sRect = section?.getBoundingClientRect();
    const localX = sRect ? e.clientX - sRect.left : 640;
    const localY = sRect ? e.clientY - sRect.top : 380;

    const wasInactive = activeSlug === null;
    setActiveSlug(slug);
    positionCardAt(localX, localY, slug, wasInactive);
    triggerFlood(HERO_TINTS[slug] ?? BASE_CANVAS, localX, localY);
  };

  const handlePhrasePointerMove = (e: React.PointerEvent<HTMLAnchorElement>, slug: string) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const section = sectionRef.current;
    if (!section) return;
    const sRect = section.getBoundingClientRect();
    positionCardAt(e.clientX - sRect.left, e.clientY - sRect.top, slug, false);
  };

  const handlePhraseFocus = (slug: string) => {
    setIdleStopped(true);
    const center = getLinkCenter(slug);
    setActiveSlug(slug);
    positionCardAt(center.x, center.y, slug, activeSlug === null);
    triggerFlood(HERO_TINTS[slug] ?? BASE_CANVAS, center.x, center.y);
  };

  const handleDeactivate = () => {
    setIdleStopped(true);
    setActiveSlug(null);
    triggerFlood(BASE_CANVAS, lastOriginRef.current.x, lastOriginRef.current.y);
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

  const fadedOpacity = activeSlug ? 0.22 : 1;

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-label="Introduction"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      className="snap-scene-anchor relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-5 pt-24 pb-8 sm:px-8 sm:pt-28 lg:px-12 lg:pb-10"
      style={{ backgroundColor: baseColor, color: '#161513' }}
    >
      {/* Radial clip-path colour flood expanding outward from pointer */}
      {floodWave && !reducedMotion && (
        <motion.div
          key={floodWave.id}
          aria-hidden="true"
          initial={{ clipPath: `circle(0% at ${floodWave.x.toFixed(0)}px ${floodWave.y.toFixed(0)}px)` }}
          animate={{ clipPath: `circle(155% at ${floodWave.x.toFixed(0)}px ${floodWave.y.toFixed(0)}px)` }}
          transition={{ duration: 0.72, ease: EASE_OUT }}
          onAnimationComplete={() => {
            setBaseColor(floodWave.color);
          }}
          style={{ backgroundColor: floodWave.color }}
          className="pointer-events-none absolute inset-0 z-0"
        />
      )}

      {/* Giant Opening Sentence assembling phrase-by-phrase out of a mask (< 1.2s total) */}
      <div className="relative z-10 my-auto mx-auto w-full max-w-[1360px] py-4 lg:py-8">
        <h1 className="font-display text-[clamp(2.2rem,5.7vw,5.4rem)] leading-[1.09] font-semibold tracking-[-0.03em] text-[#161513]">
          <span
            className="transition-opacity duration-220 ease-out"
            style={{ opacity: fadedOpacity }}
          >
            <MaskedWords text="I'm Chun Jie. I built " delay={0.04} settled={introDone} />
          </span>

          {FEATURED_PROJECTS.map((project, idx) => {
            const isActive = activeSlug === project.slug;
            const sep =
              idx < FEATURED_PROJECTS.length - 2
                ? ', '
                : idx === FEATURED_PROJECTS.length - 2
                  ? ' and '
                  : '.';
            const underlineColor = HERO_UNDERLINES[project.slug] ?? '#161513';
            const phraseDelay = 0.14 + idx * 0.1;

            return (
              <span key={project.slug}>
                <a
                  ref={(el) => {
                    linkRefs.current[project.slug] = el;
                  }}
                  href={`#scene-${project.slug}`}
                  onClick={(e) => handleJumpToScene(e, project.slug)}
                  onPointerEnter={(e) => handlePhrasePointerEnter(e, project.slug)}
                  onPointerMove={(e) => handlePhrasePointerMove(e, project.slug)}
                  onPointerLeave={handleDeactivate}
                  onFocus={() => handlePhraseFocus(project.slug)}
                  onBlur={handleDeactivate}
                  className="press-tactile relative inline cursor-pointer rounded-sm transition-opacity duration-220 ease-out"
                  style={{
                    opacity: activeSlug ? (isActive ? 1 : 0.22) : 1,
                    textDecorationLine: introDone ? 'underline' : 'none',
                    textDecorationColor: isActive ? underlineColor : 'rgba(22, 21, 19, 0.26)',
                    textDecorationThickness: isActive ? '0.07em' : '0.045em',
                    textUnderlineOffset: '0.13em',
                  }}
                >
                  <MaskedWords
                    text={project.heroPhrase}
                    delay={phraseDelay}
                    settled={introDone}
                  />
                </a>
                <span
                  className="transition-opacity duration-220 ease-out"
                  style={{ opacity: fadedOpacity }}
                >
                  <MaskedWords text={sep} delay={phraseDelay + 0.03} settled={introDone} />
                </span>
              </span>
            );
          })}
        </h1>

        {/* Mobile / Tablet preview stage directly below sentence */}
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
                transition={reducedMotion ? { duration: 0.14 } : SPRING_HEAVY}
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

      {/* Desktop pointer-following cover card anchored to full-hero absolute inset-0 layer */}
      <div
        className="pointer-events-none absolute inset-0 z-20 hidden lg:block"
        style={{ perspective: '1200px' }}
        aria-hidden="true"
      >
        <AnimatePresence>
          {activeProject && (
            <motion.div
              key={activeProject.slug}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.88, transition: { duration: 0.18, ease: EASE_OUT } }
              }
              transition={reducedMotion ? { duration: 0.15 } : SPRING_HEAVY}
              style={{
                x: cardX,
                y: cardY,
                rotateZ: reducedMotion ? 0 : cardTiltZ,
                rotateY: reducedMotion ? 0 : cardRotateY,
                width: isPortrait ? 188 : 344,
                borderRadius: isPortrait ? 26 : 14,
                backgroundColor: activeProject.color.field,
                border: `2px solid ${activeProject.color.field}`,
              }}
              className="absolute top-0 left-0 overflow-hidden shadow-[0_34px_76px_-20px_rgba(22,21,19,0.36)] will-change-transform"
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
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.55, delay: 0.68, ease: EASE_OUT }}
          className="text-[14px] leading-snug text-[#57534E] sm:text-[15px]"
        >
          {PROFILE_CONFIG.internshipLine}
        </motion.p>
      </div>
    </section>
  );
}
