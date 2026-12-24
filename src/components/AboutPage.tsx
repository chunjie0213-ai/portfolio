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

const ROWS = [
  ...RECOGNITION_ITEMS,
  { year: '2027', title: 'Free for a 5-month internship', note: PROFILE_CONFIG.internshipWindow },
];

const CONTACTS = [
  { label: PROFILE_CONFIG.email, href: `mailto:${PROFILE_CONFIG.email}` },
  { label: 'LinkedIn', href: PROFILE_CONFIG.linkedinUrl },
  { label: 'GitHub', href: PROFILE_CONFIG.githubUrl },
];

/** One full-height picture for each row on the left */
function Picture({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FFC629] text-[#151412]">
        <p className="font-display flex text-[clamp(9rem,min(30vw,56svh),34rem)] leading-[0.8] font-medium">
          1<span className="mt-[0.06em] text-[0.34em] leading-none">st</span>
        </p>
        <p className="absolute bottom-7 left-5 text-[16px] sm:left-8 lg:bottom-9 lg:left-12">
          Top Coder 2026
        </p>
      </div>
    );
  }

  if (index === 1) {
    const guard = findFeatured('ecosec-constructguard');
    return (
      <div className="absolute inset-0 flex items-center bg-[#0B1B36] pl-5 text-[#EEF4FF] sm:pl-8 lg:pl-12">
        <img
          src={guard?.cover}
          alt=""
          width={2000}
          height={1250}
          decoding="sync"
          className="aspect-[16/11] w-full rounded-l-2xl object-cover object-left-top shadow-[0_32px_70px_-24px_rgba(0,0,0,0.65)]"
        />
        <p className="absolute bottom-7 left-5 text-[16px] sm:left-8 lg:bottom-9 lg:left-12">
          ConstructGuard (mock data)
        </p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex items-end gap-1.5 bg-[#0F766E] px-5 pt-24 pb-20 text-[#F1FFFC] sm:gap-2.5 sm:px-8 lg:px-12 lg:pt-40 lg:pb-28">
      {MONTHS.map((month, i) => (
        <div key={i} className="flex h-full flex-1 flex-col justify-end gap-3 text-center">
          <div
            className={isFree(i) ? 'bg-[#CFFBF2]' : 'bg-[#F1FFFC]/16'}
            style={{ height: isFree(i) ? '100%' : '14%' }}
          />
          <span className="text-[15px]">{month}</span>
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
      data-topbar-field="#F5F5F3"
      data-topbar-ink="#151412"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      className="flex min-h-[100svh] flex-col bg-[#F5F5F3] text-[#151412] lg:grid lg:h-[100svh] lg:grid-cols-[minmax(0,50fr)_minmax(0,50fr)] lg:overflow-hidden"
    >
      {/* Left editorial bio & interactive milestone column — calibrated to fit 1280x720 cleanly */}
      <div className="page-edge-left flex flex-1 flex-col justify-between gap-6 pt-20 pr-5 pb-6 sm:pr-8 lg:gap-4 lg:pt-[min(6rem,11svh)] lg:pr-14 lg:pb-[min(2.25rem,3.6svh)]">
        <div>
          <MaskReveal delay={0.05}>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-[clamp(2.2rem,min(4.5vw,7.4svh),5.4rem)] leading-[1.1] font-light text-balance focus:outline-none"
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
            <p className="mt-6 max-w-[36ch] text-[17px] leading-[1.45] text-[#524E48] lg:text-[clamp(16px,1.3vw,20px)]">
              {PROFILE_CONFIG.studyLine}
            </p>
          </MaskReveal>
        </div>

        <ul className="border-b border-[#151412]/14">
          {ROWS.map((row, i) => {
            const isActive = i === active;
            return (
              <motion.li
                key={row.title}
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.28 + i * 0.08, ease: EASE_OUT }}
                className="relative border-t border-[#151412]/14"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-px left-0 h-[1.5px] w-full origin-left bg-[#151412] transition-transform duration-800 ease-[cubic-bezier(0.65,0,0.15,1)] motion-reduce:transition-none"
                  style={{ transform: `scaleX(${isActive ? 1 : 0})` }}
                />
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
                  className="flex w-full cursor-pointer items-baseline justify-between gap-4 py-3 text-left transition-colors duration-200 lg:py-[min(1.15rem,1.9svh)]"
                >
                  <span className="flex items-baseline gap-3.5 sm:gap-4">
                    <span>
                      <span
                        className={`block text-[17px] leading-tight font-medium tracking-[-0.015em] transition-colors duration-200 sm:text-[19px] lg:text-[clamp(17px,1.4vw,22px)] ${
                          isActive ? 'text-[#151412]' : 'text-[#44403B]'
                        }`}
                      >
                        {row.title}
                      </span>
                      <span className="mt-0.5 block text-[14px] text-[#524E48] sm:text-[15px]">
                        {row.note}
                      </span>
                    </span>
                  </span>
                  <span className="tabular-nums shrink-0 text-[15px] text-[#524E48]">
                    {row.year}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>

        <nav aria-label="Contact links" className="flex flex-wrap items-center gap-x-6 gap-y-0">
          {CONTACTS.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-medium text-[#151412] sm:text-[16px]"
            >
              <span className="link-draw pb-0.5">{label}</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          ))}
        </nav>
      </div>

      {/* Right full-bleed editorial plate */}
      <motion.div
        initial={reducedMotion ? false : { clipPath: 'inset(100% 0% 0% 0%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        transition={{ duration: 1.15, delay: 0.14, ease: EASE_CURTAIN }}
        className="relative h-[48svh] min-h-[310px] lg:h-[100svh]"
      >
        <Curtain active={active} className="h-full w-full" render={(i) => <Picture index={i} />} />
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play highlight cycle' : 'Pause highlight cycle'}
          className="press-tactile absolute right-5 bottom-4 z-20 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 sm:right-8 lg:right-12 lg:bottom-6"
          style={{ color: panelIsLight ? '#151412' : '#F5F5F3' }}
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
