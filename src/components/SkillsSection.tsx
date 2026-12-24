import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FEATURED_PROJECTS,
  OTHER_PROJECTS,
  SKILL_GROUPS,
} from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_HEAVY, useTabVisible } from '../lib/motion';

const BASE_CANVAS = '#F6F3EE';

const PROJECT_TINTS: Record<string, string> = {
  mylawatan: '#F4E7D3',
  mysumber: '#DCEFEA',
  'hripcb-lab': '#DCEFE1',
  'ecosec-constructguard': '#E0E9F7',
  'tarumt-chatbot': '#EAE6DD',
  truebites: '#F3EAE0',
  'obesity-prediction': '#E4ECE9',
  'tarumt-library': '#E6E8EC',
  'homez-ecommerce': '#F0EAE4',
};

const PROJECT_ACCENTS: Record<string, string> = {
  mylawatan: '#A14D12',
  mysumber: '#0F766E',
  'hripcb-lab': '#127A48',
  'ecosec-constructguard': '#1E4A8C',
  'tarumt-chatbot': '#2F7D55',
  truebites: '#8A4F1E',
  'obesity-prediction': '#1D6B57',
  'tarumt-library': '#2C3D55',
  'homez-ecommerce': '#7C4B2A',
};

interface ResolvedProjectCard {
  slug: string;
  title: string;
  image: string;
  isPortrait: boolean;
  field: string;
}

interface FloodWave {
  id: number;
  color: string;
  x: number;
  y: number;
}

const TOUR_SKILLS = ['React', 'Supabase', 'Python', 'Flutter', 'Playwright'];

export function SkillsSection() {
  const { reducedMotion } = useMotionPreference();
  const tabVisible = useTabVisible();

  const sectionRef = useRef<HTMLElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const waveIdRef = useRef(0);
  const lastColorRef = useRef(BASE_CANVAS);
  const lastOriginRef = useRef<{ x: number; y: number }>({ x: 720, y: 420 });
  const tourIdxRef = useRef(0);

  const [isInView, setIsInView] = useState(false);
  const [idleStopped, setIdleStopped] = useState(false);
  const [activeSkillName, setActiveSkillName] = useState<string | null>(null);
  const [baseColor, setBaseColor] = useState(BASE_CANVAS);
  const [floodWave, setFloodWave] = useState<FloodWave | null>(null);

  // Build project lookup dynamically from FEATURED_PROJECTS and OTHER_PROJECTS
  const projectMap = useMemo(() => {
    const map = new Map<string, ResolvedProjectCard>();
    FEATURED_PROJECTS.forEach((p) => {
      map.set(p.slug, {
        slug: p.slug,
        title: p.title,
        image: p.cover,
        isPortrait: p.scene === 'phone',
        field: p.color.field,
      });
    });
    OTHER_PROJECTS.forEach((p) => {
      map.set(p.slug, {
        slug: p.slug,
        title: p.title,
        image: p.image,
        isPortrait: false,
        field: '#161513',
      });
    });
    return map;
  }, []);

  const skillLookup = useMemo(() => {
    const map = new Map<string, string[]>();
    SKILL_GROUPS.forEach((group) => {
      group.skills.forEach((skill) => {
        map.set(skill.name, skill.projects);
      });
    });
    return map;
  }, []);

  // Track section visibility so idle auto-tour runs ONLY while on screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting && entries[0].intersectionRatio >= 0.3));
      },
      { threshold: [0, 0.3, 0.6] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const triggerFlood = useCallback(
    (nextColor: string, originX: number, originY: number) => {
      if (nextColor === lastColorRef.current) return;
      const prev = lastColorRef.current;
      lastColorRef.current = nextColor;
      lastOriginRef.current = { x: originX, y: originY };

      if (reducedMotion) {
        setBaseColor(nextColor);
        setFloodWave(null);
        return;
      }

      setBaseColor(prev);
      waveIdRef.current += 1;
      setFloodWave({ id: waveIdRef.current, color: nextColor, x: originX, y: originY });
    },
    [reducedMotion]
  );

  const getButtonOrigin = useCallback((skillName: string) => {
    const btn = btnRefs.current[skillName];
    const sec = sectionRef.current;
    if (!btn || !sec) return { x: 420, y: 360 };
    const bRect = btn.getBoundingClientRect();
    const sRect = sec.getBoundingClientRect();
    return {
      x: bRect.left - sRect.left + bRect.width * 0.5,
      y: bRect.top - sRect.top + bRect.height * 0.5,
    };
  }, []);

  const selectSkill = useCallback(
    (skillName: string, origin?: { x: number; y: number }) => {
      setActiveSkillName(skillName);
      const slugs = skillLookup.get(skillName) ?? [];
      const firstSlug = slugs[0];
      const nextTint = firstSlug ? PROJECT_TINTS[firstSlug] ?? BASE_CANVAS : BASE_CANVAS;
      const pt = origin ?? getButtonOrigin(skillName);
      triggerFlood(nextTint, pt.x, pt.y);
    },
    [skillLookup, getButtonOrigin, triggerFlood]
  );

  // Quiet idle tour when on screen and nobody has touched a skill yet
  useEffect(() => {
    if (reducedMotion || idleStopped || !isInView || !tabVisible) return;

    const validTour = TOUR_SKILLS.filter((name) => skillLookup.has(name));
    if (validTour.length === 0) return;

    const startTimer = window.setTimeout(() => {
      tourIdxRef.current = 0;
      selectSkill(validTour[0]);
    }, 850);

    const interval = window.setInterval(() => {
      tourIdxRef.current = (tourIdxRef.current + 1) % validTour.length;
      selectSkill(validTour[tourIdxRef.current]);
    }, 3400);

    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(interval);
    };
  }, [reducedMotion, idleStopped, isInView, tabVisible, skillLookup, selectSkill]);

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>, skillName: string) => {
    if (e.pointerType !== 'mouse') return;
    setIdleStopped(true);
    const sec = sectionRef.current;
    const sRect = sec?.getBoundingClientRect();
    const pt = sRect
      ? { x: e.clientX - sRect.left, y: e.clientY - sRect.top }
      : getButtonOrigin(skillName);
    selectSkill(skillName, pt);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') return;
    setIdleStopped(true);
    setActiveSkillName(null);
    triggerFlood(BASE_CANVAS, lastOriginRef.current.x, lastOriginRef.current.y);
  };

  const handleFocus = (skillName: string) => {
    setIdleStopped(true);
    selectSkill(skillName);
  };

  const handleClick = (skillName: string) => {
    setIdleStopped(true);
    selectSkill(skillName);
  };

  const activeProjects: ResolvedProjectCard[] = useMemo(() => {
    if (!activeSkillName) return [];
    const slugs = skillLookup.get(activeSkillName) ?? [];
    return slugs
      .map((slug) => projectMap.get(slug))
      .filter((item): item is ResolvedProjectCard => Boolean(item));
  }, [activeSkillName, skillLookup, projectMap]);

  const activeAccent = activeProjects[0]
    ? PROJECT_ACCENTS[activeProjects[0].slug] ?? '#161513'
    : '#161513';

  return (
    <section
      ref={sectionRef}
      id="skills"
      data-topbar-field={BASE_CANVAS}
      data-topbar-ink="#161513"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      aria-labelledby="skills-heading"
      className="snap-scene-anchor relative z-20 flex min-h-[100svh] w-full flex-col justify-between overflow-hidden px-5 pt-22 pb-10 sm:px-8 lg:h-[100svh] lg:px-12 lg:py-16"
      style={{ backgroundColor: baseColor, color: '#161513' }}
    >
      {/* Radial clip-path colour tint flood matching the opening screen */}
      {floodWave && !reducedMotion && (
        <motion.div
          key={floodWave.id}
          aria-hidden="true"
          initial={{
            clipPath: `circle(0% at ${floodWave.x.toFixed(0)}px ${floodWave.y.toFixed(0)}px)`,
          }}
          animate={{
            clipPath: `circle(155% at ${floodWave.x.toFixed(0)}px ${floodWave.y.toFixed(0)}px)`,
          }}
          transition={{ duration: 0.7, ease: EASE_OUT }}
          onAnimationComplete={() => setBaseColor(floodWave.color)}
          style={{ backgroundColor: floodWave.color }}
          className="pointer-events-none absolute inset-0 z-0"
        />
      )}

      <div className="relative z-10 mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-8">
        {/* Flowing giant skills typography grouped quietly by title */}
        <div className="flex flex-col gap-3.5 sm:gap-5 lg:col-span-7">
          <h2
            id="skills-heading"
            className="font-display text-[clamp(2rem,4vw,3.35rem)] leading-[1.02] font-semibold tracking-[-0.03em] transition-opacity duration-200"
            style={{ opacity: activeSkillName ? 0.35 : 1 }}
          >
            Skills
          </h2>

          <div className="flex flex-col gap-2.5 sm:gap-4 lg:gap-3.5">
            {SKILL_GROUPS.map((group) => (
              <div
                key={group.title}
                className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-5"
              >
                <span
                  className="w-20 shrink-0 text-[13px] font-medium text-[#57534E] transition-opacity duration-200 sm:text-[15px]"
                  style={{ opacity: activeSkillName ? 0.28 : 1 }}
                >
                  {group.title}
                </span>

                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-0 sm:gap-x-6 lg:gap-x-7">
                  {group.skills.map((skill) => {
                    const isActive = activeSkillName === skill.name;
                    const isDimmed = activeSkillName !== null && !isActive;

                    return (
                      <button
                        key={skill.name}
                        ref={(el) => {
                          btnRefs.current[skill.name] = el;
                        }}
                        type="button"
                        aria-pressed={isActive}
                        onPointerEnter={(e) => handlePointerEnter(e, skill.name)}
                        onPointerLeave={handlePointerLeave}
                        onFocus={() => handleFocus(skill.name)}
                        onClick={() => handleClick(skill.name)}
                        style={{
                          opacity: isDimmed ? 0.22 : 1,
                          textDecorationLine: isActive ? 'underline' : 'none',
                          textDecorationColor: isActive ? activeAccent : 'transparent',
                          textDecorationThickness: '0.075em',
                          textUnderlineOffset: '0.12em',
                        }}
                        className="font-display press-tactile inline-flex min-h-[44px] cursor-pointer items-center text-left text-[clamp(1.65rem,min(3.8vw,5.4svh),3.5rem)] leading-[1.06] font-semibold tracking-[-0.028em] text-[#161513] transition-opacity duration-200 ease-out"
                      >
                        {skill.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fixed dedicated stage for bold fanned real project cards (never covers skill words!) */}
        <div className="flex min-h-[220px] items-center justify-center sm:min-h-[280px] lg:col-span-5 lg:min-h-[480px]">
          <AnimatePresence mode="wait">
            {activeSkillName && activeProjects.length > 0 && (
              <motion.div
                key={activeSkillName}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                transition={reducedMotion ? { duration: 0.14 } : { duration: 0.24, ease: EASE_OUT }}
                className="relative flex w-full max-w-[560px] flex-wrap items-end justify-center gap-3 py-2 sm:gap-4"
              >
                {activeProjects.map((proj, idx) => {
                  const count = activeProjects.length;
                  const mid = (count - 1) / 2;
                  const offset = idx - mid;
                  const fanRotate = reducedMotion ? 0 : offset * (count >= 4 ? 5.5 : 7.5);
                  const fanY = reducedMotion ? 0 : Math.abs(offset) * 12;
                  const overlapMargin = count === 2 ? -24 : count === 3 ? -28 : count >= 4 ? -16 : 0;

                  const cardWidthClass = proj.isPortrait
                    ? count > 2
                      ? 'w-[120px] sm:w-[152px] lg:w-[min(176px,22svh)]'
                      : count === 2
                        ? 'w-[136px] sm:w-[172px] lg:w-[min(196px,24svh)]'
                        : 'w-[156px] sm:w-[196px] lg:w-[min(224px,26svh)]'
                    : count >= 4
                      ? 'w-[162px] sm:w-[228px] lg:w-[min(258px,32svh)]'
                      : count === 3
                        ? 'w-[180px] sm:w-[254px] lg:w-[min(292px,36svh)]'
                        : count === 2
                          ? 'w-[200px] sm:w-[288px] lg:w-[min(336px,41svh)]'
                          : 'w-[280px] sm:w-[370px] lg:w-[min(430px,52svh)]';

                  return (
                    <motion.figure
                      key={proj.slug}
                      initial={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 28, scale: 0.84, rotate: 0 }
                      }
                      animate={{
                        opacity: 1,
                        y: fanY,
                        scale: 1,
                        rotate: fanRotate,
                      }}
                      transition={
                        reducedMotion
                          ? { duration: 0.14 }
                          : { ...SPRING_HEAVY, delay: idx * 0.055 }
                      }
                      style={{
                        zIndex: idx + 1,
                        marginLeft: idx > 0 && count <= 3 ? overlapMargin : 0,
                      }}
                      className="flex flex-col items-center gap-2"
                    >
                      <div
                        className={`overflow-hidden border bg-white p-1.5 shadow-[0_26px_58px_-18px_rgba(22,21,19,0.34)] sm:p-2 ${cardWidthClass}`}
                        style={{
                          borderColor: 'rgba(22,21,19,0.14)',
                          borderRadius: proj.isPortrait ? 22 : 14,
                        }}
                      >
                        <img
                          src={proj.image}
                          alt={proj.title}
                          width={proj.isPortrait ? 900 : 1440}
                          height={proj.isPortrait ? 1948 : 900}
                          className={`block w-full rounded-[8px] object-cover ${
                            proj.isPortrait ? 'aspect-[900/1948]' : 'aspect-[16/10]'
                          }`}
                        />
                      </div>
                      <figcaption className="rounded bg-[#F6F3EE]/94 px-2.5 py-0.5 text-[13px] font-medium text-[#161513] sm:text-[14px]">
                        {proj.title}
                      </figcaption>
                    </motion.figure>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
