import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, useSettled, useTabVisible } from '../../lib/motion';
import { Curtain } from '../Curtain';
import { ProjectVideo } from '../ProjectVideo';
import { SceneStage } from '../SceneStage';
import { MarketWorld } from '../worlds/MarketWorld';

/** Three rules the server keeps, acted out step by step on the vendor side */
const RULES = [
  { label: 'Refund', steps: ['Order is paid', 'Handover pauses', 'Stock goes back'] },
  { label: 'Reuse a pass', steps: ['First scan works', 'Same pass again', 'Server blocks it'] },
  { label: 'Open another outlet', steps: ['Manager signs in', 'Own outlet opens', 'Others stay shut'] },
];

/** Visitor's journey order: Home -> Map (video) -> Event -> Outlet -> Vendor portal last */
const STEPS = [
  { file: 'mylawatan-home.webp', label: 'Home page' },
  { file: 'mylawatan-map.webp', label: 'Map of Malaysia', isVideo: true },
  { file: 'mylawatan-event.webp', label: 'Event page' },
  { file: 'mylawatan-outlet.webp', label: 'Outlet page' },
  { file: 'mylawatan-vendor-portal.webp', label: 'Vendor portal', isVendor: true },
];

export function PostcardsScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const tabVisible = useTabVisible();
  const whenSettled = useSettled(140);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [held, setHeld] = useState(false);
  const [rule, setRule] = useState<number | null>(null);

  const slides = STEPS.map((step) => ({
    ...step,
    image:
      project.images.find((img) => img.src.endsWith(step.file)) ?? project.images[0],
  }));

  const vendorIndex = Math.max(
    0,
    slides.findIndex((s) => s.isVendor)
  );
  const activeSlide = slides[current] ?? slides[0];

  /** Another screen has nothing to do with the rule on show, so its steps make way for the caption */
  const show = (i: number) => {
    setCurrent(i);
    if (i !== vendorIndex) setRule(null);
  };

  const selectRule = (ruleIdx: number) => {
    const next = ruleIdx === rule ? null : ruleIdx;
    setRule(next);
    // "Try to break it" is about the vendor side: bring the vendor portal on screen so it explains the rule
    if (next !== null) {
      setPlaying(false);
      setCurrent(vendorIndex);
    }
  };

  return (
    <SceneStage project={project} index={index}>
      {({ isInView, hasArrived, viewTransitionName, copyColumn }) => (
        <>
          <AutoAdvance
            delay={activeSlide.isVideo ? 8800 : 5400}
            tick={current}
            running={playing && !reducedMotion && !held && isInView && tabVisible}
            onDone={() => setCurrent((i) => (i + 1) % slides.length)}
          />
          {/* Five stalls for the five screens: the one you are looking at is open */}
          <MarketWorld active={isInView} still={reducedMotion} step={current} />
          <div className="page-edge-left page-edge-right grid min-h-[100svh] w-full grid-cols-1 content-center items-center gap-8 pt-24 pb-[62vw] sm:pb-[52vw] lg:h-[100svh] lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:gap-12 lg:pt-22 lg:pb-[18.4vw]">
            {/* Left column on shared baseline grid */}
            <div className="flex flex-col gap-7 lg:gap-8 short:gap-3">
              {copyColumn}

              <ul
                className="-ml-3.5 grid grid-cols-2 justify-items-start gap-x-2 gap-y-1 lg:-ml-4 lg:flex lg:flex-col short:gap-y-0"
                aria-label="MYLawatan screens"
              >
                {slides.map(({ label }, i) => {
                  const isActive = i === current;
                  return (
                    <li key={label}>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setPlaying(false);
                          show(i);
                        }}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== 'mouse') return;
                          whenSettled(() => {
                            setHeld(true);
                            show(i);
                          });
                        }}
                        onPointerLeave={() => whenSettled(() => setHeld(false))}
                        onFocus={() => {
                          setHeld(true);
                          show(i);
                        }}
                        onBlur={() => setHeld(false)}
                        className={`press-tactile flex min-h-[44px] cursor-pointer items-center gap-3 rounded-full px-3.5 text-left text-[15px] transition-colors duration-200 lg:min-h-[40px] lg:w-fit lg:px-4 lg:text-[17px] short:min-h-[34px] short:text-[15px] ${
                          isActive
                            ? 'glass-control font-medium text-[#1D1D1F]'
                            : 'text-[#515154] hover:text-[#1D1D1F]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full transition-opacity duration-200 ${
                            isActive ? 'bg-[#8F430E] opacity-100' : 'bg-[#1D1D1F]/25'
                          }`}
                        />
                        <span>{label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right column flush to page right margin (1740px at 1920, 1422px at 1470) */}
            <motion.div
              initial={reducedMotion ? false : { y: 20 }}
              animate={hasArrived || reducedMotion ? { y: 0 } : { y: 20 }}
              transition={{ duration: 0.68, ease: EASE_OUT }}
              className="flex w-full flex-col items-end"
            >
              {/* Whole screenshot stage — true 16:10 frame with object-contain so zero right/bottom cut */}
              <div
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
                onPointerLeave={() => setHeld(false)}
                style={{ viewTransitionName }}
                className="relative aspect-[16/10] w-full max-w-[min(100%,calc(42svh*1.6))] overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_16px_40px_-28px_rgba(0,0,0,0.22)]"
              >
                <Curtain
                  active={current}
                  axis="x"
                  className="h-full w-full"
                  render={(i, onTop) => {
                    const s = slides[i] ?? slides[0];
                    if (s.isVideo && project.video) {
                      return (
                        <ProjectVideo
                          {...project.video}
                          active={onTop && isInView}
                          playing={playing}
                          className="h-full w-full"
                        />
                      );
                    }
                    return (
                      <div
                        className="flex h-full w-full items-center justify-center"
                        style={{ backgroundColor: '#FFFFFF' }}
                      >
                        <img
                          src={s.image.src}
                          alt={s.image.alt}
                          width={s.image.width}
                          height={s.image.height}
                          decoding="sync"
                          draggable={false}
                          className="block h-full w-full object-contain object-center"
                        />
                      </div>
                    );
                  }}
                />
              </div>

              {/* Caption + glass Play/Pause button flush on the right margin */}
              <div className="mt-2.5 flex w-full max-w-[min(100%,calc(42svh*1.6))] items-center justify-between gap-4">
                {/* The caption makes room for the three steps of the rule you try */}
                <div className="flex min-h-[40px] flex-1 items-center" aria-live="polite">
                  {rule === null ? (
                    <p className="text-[15px] text-[#515154]">{activeSlide.image.caption}</p>
                  ) : (
                <ol className="grid flex-1 grid-cols-3 gap-3">
                  {RULES[rule].steps.map((step, i) => (
                      <li key={`${rule}-${step}`} className="relative pt-3 text-[14px] leading-snug sm:text-[15px]">
                        <motion.span
                          aria-hidden="true"
                          className={`absolute inset-x-0 top-0 h-[2px] origin-left rounded-full ${
                            i === 2 ? 'bg-[#8F430E]' : 'bg-[#1D1D1F]/14'
                          }`}
                          initial={reducedMotion ? false : { scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.42, delay: i * 0.42, ease: EASE_OUT }}
                        />
                        <motion.span
                          className={`block ${i === 2 ? 'font-medium text-[#8F430E]' : 'text-[#515154]'}`}
                          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.42, delay: i * 0.42 + 0.14, ease: EASE_OUT }}
                        >
                          {step}
                        </motion.span>
                      </li>
                    ))}
                </ol>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pause screens' : 'Play screens'}
                  className="glass-control press-tactile inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#1D1D1F]"
                >
                  {playing ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Interactive glass rule buttons */}
              <div className="mt-1.5 w-full max-w-[min(100%,calc(42svh*1.6))]">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Try a server rule">
                  <span className="mr-1 w-full text-[15px] text-[#1D1D1F] sm:w-auto">
                    Try to break it:
                  </span>
                  {RULES.map(({ label }, i) => {
                    const isSelected = i === rule;
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectRule(i)}
                        className={`press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[14px] font-medium transition-colors duration-200 lg:min-h-[40px] lg:px-3 min-[1400px]:px-4 ${
                          isSelected
                            ? 'bg-[#1D1D1F] text-[#F5F5F7]'
                            : 'glass-control text-[#1D1D1F]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </SceneStage>
  );
}

function AutoAdvance({
  delay,
  tick,
  running,
  onDone,
}: {
  delay: number;
  tick: number;
  running: boolean;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(onDone, delay);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, tick, running]);
  return null;
}
