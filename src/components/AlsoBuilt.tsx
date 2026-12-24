import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { OTHER_PROJECTS, type OtherProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_FOLLOW } from '../lib/motion';

export function AlsoBuilt() {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [prevSlug, setPrevSlug] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  // Pointer-following MotionValues + springs (zero React re-renders on mousemove)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const previewX = useSpring(rawX, SPRING_FOLLOW);
  const previewY = useSpring(rawY, SPRING_FOLLOW);

  const activeProject: OtherProject | undefined = activeSlug
    ? OTHER_PROJECTS.find((p) => p.slug === activeSlug)
    : undefined;
  const previousProject: OtherProject | undefined = prevSlug
    ? OTHER_PROJECTS.find((p) => p.slug === prevSlug)
    : undefined;

  const activateRow = (slug: string) => {
    setActiveSlug((curr) => {
      if (curr && curr !== slug) {
        setPrevSlug(curr);
      }
      return slug;
    });
  };

  const updatePointer = (e: React.PointerEvent<HTMLAnchorElement>, immediate = false) => {
    if (isTouchDevice || e.pointerType !== 'mouse') return;
    const section = sectionRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const previewW = 296;
    const previewH = 186;
    const preferRight = e.clientX - rect.left < rect.width * 0.62;
    const targetX = preferRight
      ? e.clientX - rect.left + 52
      : e.clientX - rect.left - previewW - 44;
    const rawTop = e.clientY - rect.top - previewH - 18;
    const clampedX = Math.max(24, Math.min(targetX, rect.width - previewW - 24));
    const clampedY = Math.max(
      16,
      Math.min(rawTop < 16 ? e.clientY - rect.top + 28 : rawTop, rect.height - previewH - 16)
    );
    if (immediate) {
      rawX.jump(clampedX);
      rawY.jump(clampedY);
    } else {
      rawX.set(clampedX);
      rawY.set(clampedY);
    }
  };

  const handleFocusRow = (e: React.FocusEvent<HTMLAnchorElement>, slug: string) => {
    const wasNull = activeSlug === null;
    activateRow(slug);
    const section = sectionRef.current;
    if (!section) return;
    const sRect = section.getBoundingClientRect();
    const rRect = e.currentTarget.getBoundingClientRect();
    const previewW = 296;
    const previewH = 186;
    const x = Math.max(16, sRect.width - previewW - 48);
    const y = Math.max(16, Math.min(rRect.top - sRect.top - 40, sRect.height - previewH - 16));
    if (wasNull) {
      rawX.jump(x);
      rawY.jump(y);
    } else {
      rawX.set(x);
      rawY.set(y);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="more"
      data-topbar-field="#F6F3EE"
      data-topbar-ink="#161513"
      data-topbar-theme="light"
      aria-labelledby="also-built-heading"
      className="snap-section-start relative z-20 overflow-x-clip bg-[#F6F3EE] px-5 pt-24 pb-16 text-[#161513] sm:px-8 lg:px-12 lg:pt-28 lg:pb-20"
    >
      <div className="mx-auto max-w-[1360px]">
        <h2
          id="also-built-heading"
          className="font-display mb-10 text-[clamp(2rem,4vw,3.25rem)] leading-[1.06] font-semibold tracking-[-0.03em]"
        >
          Also built
        </h2>

        <ul className="border-t border-[#161513]/14">
          {OTHER_PROJECTS.map((project) => {
            const isActive = activeSlug === project.slug;
            const isDimmed = activeSlug !== null && !isActive;

            return (
              <li key={project.slug} className="border-b border-[#161513]/14">
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onPointerEnter={(e) => {
                    const wasNull = activeSlug === null;
                    activateRow(project.slug);
                    updatePointer(e, wasNull);
                  }}
                  onPointerMove={(e) => updatePointer(e, false)}
                  onPointerLeave={() => {
                    setActiveSlug(null);
                    setPrevSlug(null);
                  }}
                  onFocus={(e) => handleFocusRow(e, project.slug)}
                  onBlur={() => {
                    setActiveSlug(null);
                    setPrevSlug(null);
                  }}
                  style={{ opacity: isDimmed ? 0.28 : 1 }}
                  className="group press-tactile flex min-h-[76px] items-center justify-between gap-4 py-5 transition-opacity duration-220 ease-out sm:py-6"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    {/* Inline thumbnails on touch devices / narrow viewports */}
                    <div
                      className={`shrink-0 overflow-hidden rounded-md bg-[#161513]/8 ${
                        isTouchDevice ? 'block' : 'block lg:hidden'
                      }`}
                    >
                      <img
                        src={project.image}
                        alt={project.title}
                        width={1440}
                        height={900}
                        loading="lazy"
                        className="block h-11 w-[70px] object-cover"
                      />
                    </div>

                    <div className="grid min-w-0 flex-1 grid-cols-1 gap-1 md:grid-cols-12 md:items-baseline md:gap-6">
                      <span className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[#161513] transition-transform duration-220 ease-out group-hover:translate-x-1 sm:text-[23px] md:col-span-4">
                        {project.title}
                      </span>
                      <span className="text-[15px] leading-snug text-[#57534E] sm:text-[16px] md:col-span-6">
                        {project.line}
                      </span>
                      <span className="text-[14px] text-[#57534E] md:col-span-2 md:text-right">
                        {project.stack}
                      </span>
                    </div>
                  </div>

                  <ArrowUpRight
                    className="h-5 w-5 shrink-0 text-[#161513] transition-transform duration-220 ease-out group-hover:translate-x-1 group-hover:-translate-y-1"
                    aria-hidden="true"
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Pointer-lagged floating preview with short clip-path wipe between rows */}
      {!isTouchDevice && (
        <div className="pointer-events-none hidden lg:block" aria-hidden="true">
          <AnimatePresence>
            {activeProject && (
              <motion.div
                key="also-built-preview"
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.93 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                style={{
                  x: previewX,
                  y: previewY,
                }}
                className="absolute top-0 left-0 z-30 aspect-[16/10] w-[296px] overflow-hidden rounded-xl border border-[#161513]/14 bg-[#161513] shadow-[0_28px_60px_-16px_rgba(22,21,19,0.3)] will-change-transform"
              >
                {/* Outgoing image stays underneath while the new row wipes crisply over it */}
                {previousProject && previousProject.slug !== activeProject.slug && (
                  <img
                    src={previousProject.image}
                    alt=""
                    width={1440}
                    height={900}
                    className="absolute inset-0 block h-full w-full object-cover"
                  />
                )}
                <motion.img
                  key={activeProject.slug}
                  src={activeProject.image}
                  alt=""
                  width={1440}
                  height={900}
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.04 }
                  }
                  animate={
                    reducedMotion
                      ? { opacity: 1 }
                      : { clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }
                  }
                  transition={{ duration: reducedMotion ? 0.14 : 0.3, ease: EASE_OUT }}
                  className="absolute inset-0 block h-full w-full object-cover"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
