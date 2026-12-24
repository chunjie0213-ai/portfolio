import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { PROFILE_CONFIG, RECOGNITION_ITEMS, findFeatured } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_CURTAIN, EASE_OUT, useSettled, useTabVisible } from '../lib/motion';
import { Curtain } from './Curtain';
import { MaskReveal } from './MotionPrimitives';

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const isFree = (month: number) => month >= 5 && month <= 10; // Jun to Nov

/** Past to future: two results, then the free months */
const ROWS = [
  ...RECOGNITION_ITEMS,
  { year: '2027', title: 'Free for a 5-month internship', note: PROFILE_CONFIG.internshipWindow },
];

const CONTACTS = [
  { label: PROFILE_CONFIG.email, href: `mailto:${PROFILE_CONFIG.email}` },
  { label: 'LinkedIn', href: PROFILE_CONFIG.linkedinUrl },
  { label: 'GitHub', href: PROFILE_CONFIG.githubUrl },
];

/** One full-height plate per row, with whole uncropped screenshots */
function Picture({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#F6B718] text-[#1D1D1F]">
        <p className="font-display relative z-10 flex text-[clamp(7.5rem,min(24vw,42svh),26rem)] leading-[0.82] font-medium">
          1<span className="mt-[0.06em] text-[0.34em] leading-none">st</span>
        </p>
        <p className="absolute bottom-6 left-6 z-10 text-[15px] font-medium sm:left-7 lg:bottom-7">
          Top Coder 2026
        </p>
      </div>
    );
  }

  if (index === 1) {
    const guard = findFeatured('ecosec-constructguard');
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#1D1D1F] p-6 pb-20 text-[#F5F5F7] sm:p-8 sm:pb-20">
        <div className="relative z-10 aspect-[16/10] w-full max-h-full overflow-hidden rounded-[16px] bg-[#1D1D1F] shadow-[0_32px_70px_-24px_rgba(0,0,0,0.65)]">
          <img
            src={guard?.cover}
            alt=""
            width={2000}
            height={1250}
            decoding="sync"
            className="block h-full w-full object-contain object-center"
          />
        </div>
        <p className="absolute bottom-6 left-6 z-10 text-[15px] font-medium sm:left-7 lg:bottom-7">
          ConstructGuard (mock data)
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full items-end gap-1.5 overflow-hidden bg-[#0F766E] px-6 pt-16 pb-20 text-[#F1FFFC] sm:gap-2.5 sm:px-8 lg:pt-24 lg:pb-22">
      {MONTHS.map((month, i) => (
        <div key={i} className="relative z-10 flex h-full flex-1 flex-col justify-end gap-2.5 text-center">
          <div
            className={isFree(i) ? 'rounded-t-md bg-[#CFFBF2]' : 'rounded-t-md bg-[#F1FFFC]/18'}
            style={{ height: isFree(i) ? '88%' : '15%' }}
          />
          <span className="text-[14px] font-medium sm:text-[15px]">{month}</span>
        </div>
      ))}
    </div>
  );
}

export function AboutPage() {
  const { reducedMotion } = useMotionPreference();
  const tabVisible = useTabVisible();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const whenSettled = useSettled(140);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (reducedMotion || held || paused || !tabVisible) return;
    const id = window.setTimeout(() => setActive((i) => (i + 1) % ROWS.length), 5000);
    return () => window.clearTimeout(id);
  }, [active, reducedMotion, held, paused, tabVisible]);

  const panelIsLight = active === 0;

  return (
    <main
      data-topbar-field="#F5F5F7"
      data-topbar-ink="#1D1D1F"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      className="page-edge-left page-edge-right relative flex min-h-[100svh] flex-col gap-7 overflow-x-clip bg-[#F5F5F7] pt-22 pb-8 text-[#1D1D1F] lg:grid lg:h-[100svh] lg:grid-cols-[minmax(0,50fr)_minmax(0,50fr)] lg:items-stretch lg:gap-12 lg:overflow-hidden lg:pt-24 lg:pb-10"
    >

      {/* Left column: bio, 3 glass milestone rows (past -> future), glass contact links */}
      <div className="relative z-10 flex flex-1 flex-col justify-between gap-5 lg:gap-4 lg:py-1">
        <div>
          <MaskReveal delay={0.05}>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-[clamp(2.05rem,min(4.0vw,6.4svh),4.8rem)] leading-[1.14] font-light text-balance focus:outline-none"
            >
              I like turning ideas into something people can{' '}
              <button
                type="button"
                onClick={() => {
                  setPaused(true);
                  setActive((i) => (i + 1) % ROWS.length);
                }}
                aria-label="click. Show the next picture"
                className="click-word press-tactile cursor-pointer"
              >
                click.
              </button>
            </h1>
          </MaskReveal>
          <MaskReveal delay={0.16}>
            <p className="mt-3.5 max-w-[38ch] text-[15px] leading-[1.45] text-[#515154] lg:mt-4 lg:text-[clamp(15px,1.2vw,18px)]">
              {PROFILE_CONFIG.studyLine}
            </p>
          </MaskReveal>
        </div>

        <ul className="flex flex-col gap-2.5">
          {ROWS.map((row, i) => {
            const isActive = i === active;
            return (
              <motion.li
                key={row.title}
                initial={reducedMotion ? false : { y: 18 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.85, delay: 0.24 + i * 0.08, ease: EASE_OUT }}
              >
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setHeld(true);
                    setActive(i);
                  }}
                  onFocus={() => {
                    setHeld(true);
                    setActive(i);
                  }}
                  onBlur={() => setHeld(false)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    whenSettled(() => {
                      setHeld(true);
                      setActive(i);
                    });
                  }}
                  onPointerLeave={() => whenSettled(() => setHeld(false))}
                  className={`glass-panel press-tactile flex w-full cursor-pointer items-baseline justify-between gap-4 rounded-[18px] px-4 py-3 text-left transition-colors duration-200 sm:px-5 lg:py-[min(1rem,1.65svh)] ${
                    isActive
                      ? 'glass-on'
                      : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <span>
                    <span
                      className={`block text-[16px] leading-tight font-medium tracking-[-0.015em] sm:text-[18px] lg:text-[clamp(16px,1.3vw,20px)] ${
                        isActive ? 'text-[#1D1D1F]' : 'text-[#3A3A3C]'
                      }`}
                    >
                      {row.title}
                    </span>
                    <span className="mt-0.5 block text-[14px] text-[#515154]">
                      {row.note}
                    </span>
                  </span>
                  <span className="tabular-nums shrink-0 text-[14px] font-medium text-[#515154]">
                    {row.year}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>

        <nav aria-label="Contact links" className="flex flex-wrap items-center gap-2.5">
          {CONTACTS.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="glass-control press-tactile group inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[14px] font-medium text-[#1D1D1F] sm:text-[15px]"
            >
              <span>{label}</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          ))}
        </nav>
      </div>

      {/* Right framed plate aligned cleanly to exact page right margin (1740px at 1920, 1422px at 1470) */}
      <motion.div
        initial={reducedMotion ? false : { clipPath: 'inset(100% 0% 0% 0%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        transition={{ duration: 1.1, delay: 0.14, ease: EASE_CURTAIN }}
        className="relative z-10 h-[44svh] min-h-[290px] overflow-hidden rounded-[26px] shadow-[0_26px_60px_-28px_rgba(29,29,31,0.28)] lg:h-full"
      >
        <Curtain active={active} className="h-full w-full" render={(i) => <Picture index={i} />} />
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play highlight cycle' : 'Pause highlight cycle'}
          className={`glass-control press-tactile absolute right-4 bottom-4 z-20 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full sm:right-5 sm:bottom-5 ${
            panelIsLight ? 'text-[#1D1D1F]' : 'glass-dark text-[#F5F5F7]'
          }`}
        >
          {paused ? (
            <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </motion.div>
    </main>
  );
}
