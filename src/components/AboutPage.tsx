import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { PROFILE_CONFIG, RECOGNITION_ITEMS } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_OUT } from '../lib/motion';
import { Magnetic, MaskReveal } from './MotionPrimitives';

export function AboutPage() {
  const { reducedMotion } = useMotionPreference();
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <main
      data-topbar-field="#F6F3EE"
      data-topbar-ink="#161513"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      className="flex min-h-[100svh] flex-col justify-between bg-[#F6F3EE] px-5 pt-20 pb-8 text-[#161513] sm:px-8 sm:pt-24 lg:px-12"
      style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto my-auto flex w-full max-w-[1120px] flex-col gap-9 py-2 lg:gap-11">
        <div className="max-w-[820px]">
          <MaskReveal delay={0.04}>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.13] font-semibold tracking-[-0.03em] text-[#161513] focus:outline-none"
            >
              {PROFILE_CONFIG.bio}
            </h1>
          </MaskReveal>
          <MaskReveal delay={0.14}>
            <p className="mt-4 text-[16px] text-[#57534E] sm:text-[17px]">
              {PROFILE_CONFIG.internshipLine}
            </p>
          </MaskReveal>
        </div>

        <ul className="border-t border-[#161513]/14">
          {RECOGNITION_ITEMS.map((item, idx) => (
            <motion.li
              key={item.title}
              initial={
                reducedMotion
                  ? false
                  : { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0.25 }
              }
              animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
              transition={{
                duration: reducedMotion ? 0 : 0.6,
                delay: reducedMotion ? 0 : 0.2 + idx * 0.08,
                ease: EASE_OUT,
              }}
              className="grid grid-cols-1 gap-1 border-b border-[#161513]/14 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-6 sm:py-5"
            >
              <span className="tabular-nums text-[15px] text-[#57534E] sm:col-span-3">
                {item.year}
              </span>
              <span className="font-display text-[18px] font-semibold tracking-[-0.015em] text-[#161513] sm:col-span-5 sm:text-[20px]">
                {item.title}
              </span>
              <span className="text-[15px] text-[#57534E] sm:col-span-4 sm:text-right">
                {item.note}
              </span>
            </motion.li>
          ))}
        </ul>

        <nav aria-label="Contact links" className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <Magnetic strength={0.2}>
            <a
              href={`mailto:${PROFILE_CONFIG.email}`}
              className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] sm:text-[17px]"
            >
              <span className="link-draw pb-0.5">{PROFILE_CONFIG.email}</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </Magnetic>
          <Magnetic strength={0.2}>
            <a
              href={PROFILE_CONFIG.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] sm:text-[17px]"
            >
              <span className="link-draw pb-0.5">LinkedIn</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </Magnetic>
          <Magnetic strength={0.2}>
            <a
              href={PROFILE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] sm:text-[17px]"
            >
              <span className="link-draw pb-0.5">GitHub</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </Magnetic>
        </nav>
      </div>
    </main>
  );
}
