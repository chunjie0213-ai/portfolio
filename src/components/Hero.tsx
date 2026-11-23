import { useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import {
  KineticArrowDown,
  KineticArrowUpRight,
  TactileButton,
} from './TactileButton';

gsap.registerPlugin(useGSAP);

interface HeroProps {
  ready: boolean;
  onExploreWork: () => void;
}

/**
 * Hero First Screen (Section 2):
 * - Removes the awkward half-peek MYLawatan preview box so there is zero duplication with Selected Work
 * - Full-viewport editorial composition with generous negative space, magnetic tactile CTAs,
 *   and a minimal animated Scroll Indicator leading cleanly into Selected Work
 */
export function Hero({ ready, onExploreWork }: HeroProps) {
  const { navigate } = useRouter();
  const { reducedMotion } = useMotionPreference();
  const sectionRef = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      if (!ready) return;

      if (reducedMotion) {
        gsap.set(['.hero-mask-line', '.hero-fade-item'], {
          y: 0,
          opacity: 1,
        });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo(
        '.hero-mask-line',
        { y: '105%', opacity: 0.01 },
        { y: '0%', opacity: 1, duration: 0.78, stagger: 0.08 }
      ).fromTo(
        '.hero-fade-item',
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.06 },
        '-=0.42'
      );
    },
    { scope: sectionRef, dependencies: [ready, reducedMotion] }
  );

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-transparent pt-20 pb-6 md:pt-36 md:pb-12"
    >
      {/* Vertically Centered Editorial Typography Block */}
      <div className="relative z-10 mx-auto my-auto w-full max-w-[1280px] px-5 py-4 sm:py-10 md:px-10 md:py-12">
        <div className="hero-fade-item mb-5 inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-1.5 text-[12px] font-medium text-[#D1D5DB] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-sm sm:mb-7 sm:px-4 sm:text-[13px]">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF5500]" aria-hidden="true" />
          <span>Top Coders Malaysia 2026 Campus Champion · {PROFILE_CONFIG.internshipWindowShort} Internship</span>
        </div>

        <h1 className="font-display text-[clamp(2.2rem,8.5vw,5rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F3F4F6]">
          <span className="block overflow-hidden pb-1">
            <span
              className="hero-mask-line block will-change-transform"
              style={{
                opacity: ready || reducedMotion ? undefined : 0,
                transform: ready || reducedMotion ? undefined : 'translateY(105%)',
              }}
            >
              {PROFILE_CONFIG.name}
              <span className="text-[#FF5500]">.</span>
            </span>
          </span>
          <span className="block overflow-hidden pb-2">
            <span
              className="hero-mask-line block text-[#9CA3AF] will-change-transform"
              style={{
                opacity: ready || reducedMotion ? undefined : 0,
                transform: ready || reducedMotion ? undefined : 'translateY(105%)',
              }}
            >
              {PROFILE_CONFIG.headline}
            </span>
          </span>
        </h1>

        <p className="hero-fade-item mt-4 max-w-2xl text-[15.5px] leading-[1.6] text-[#D1D5DB] sm:mt-7 sm:text-[17px] md:text-[19px]">
          {PROFILE_CONFIG.heroSummary}
        </p>

        <div className="hero-fade-item mt-6 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <TactileButton
            onClick={onExploreWork}
            variant="primary"
            size="lg"
            magneticStrength={0.24}
            className="w-full sm:w-auto"
          >
            <span>Explore Selected Work</span>
            <KineticArrowDown className="h-4 w-4" />
          </TactileButton>

          <TactileButton
            href="/projects"
            onClick={(e) => {
              e.preventDefault();
              navigate('/projects');
            }}
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
          >
            <span>All Projects (9)</span>
            <KineticArrowUpRight className="h-4 w-4" />
          </TactileButton>
        </div>
      </div>

      {/* Minimal Animated Scroll Indicator */}
      <div className="hero-fade-item relative z-10 mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 md:px-10">
        <button
          type="button"
          onClick={onExploreWork}
          className="group inline-flex min-h-[44px] items-center gap-3.5 py-2 text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
        >
          <span
            aria-hidden="true"
            className="relative flex h-9 w-[1px] overflow-hidden bg-white/15"
          >
            <motion.span
              animate={
                reducedMotion
                  ? undefined
                  : { y: ['-100%', '220%'] }
              }
              transition={{
                duration: 1.8,
                repeat: Infinity,
                ease: [0.4, 0, 0.2, 1],
              }}
              className="absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-transparent via-[#FF5500] to-transparent"
            />
          </span>
          <span className="font-mono-meta text-[12px] tracking-wider text-[#9CA3AF] uppercase transition-colors group-hover:text-[#F3F4F6]">
            Scroll to Selected Work
          </span>
        </button>

        <span className="hidden font-mono-meta text-[12px] text-[#9CA3AF]/80 sm:inline">
          Kuala Lumpur, MY · 04 Selected Systems
        </span>
      </div>
    </section>
  );
}
