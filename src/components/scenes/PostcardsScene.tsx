import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, useSettled, useTabVisible } from '../../lib/motion';
import { Curtain } from '../Curtain';
import { ProjectVideo } from '../ProjectVideo';
import { SceneStage } from '../SceneStage';

/** Three rules the server keeps, acted out step by step */
const RULES = [
  { label: 'Refund an order', steps: ['Order is paid', 'Handover pauses', 'Stock goes back'] },
  { label: 'Scan a pass twice', steps: ['First scan works', 'Same pass again', 'Server blocks it'] },
  { label: 'Open another outlet', steps: ['Manager signs in', 'Own outlet opens', 'Others stay shut'] },
];

const ORDER = [
  { image: 0, label: 'Vendor portal' },
  { image: 3, label: 'Map of Malaysia' },
  { image: 1, label: 'Home page' },
  { image: 2, label: 'Outlet page' },
  { image: 4, label: 'Event page' },
];
const VIDEO_AT = 1;

export function PostcardsScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const tabVisible = useTabVisible();
  const whenSettled = useSettled(140);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [held, setHeld] = useState(false);
  const [rule, setRule] = useState<number | null>(null);

  const image = project.images[ORDER[current].image];

  return (
    <SceneStage project={project} index={index}>
      {({ isInView, hasArrived, viewTransitionName, copyColumn }) => (
        <>
          <AutoAdvance
            delay={current === VIDEO_AT ? 8800 : 5400}
            tick={current}
            running={playing && !reducedMotion && !held && isInView && tabVisible}
            onDone={() => setCurrent((i) => (i + 1) % ORDER.length)}
          />
          <div className="page-edge-left page-edge-right grid min-h-[100svh] w-full grid-cols-1 content-center items-center gap-8 pt-24 pb-10 lg:h-[100svh] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12 lg:pt-20 lg:pb-8">
            <div className="flex flex-col gap-6 lg:gap-9">
              {copyColumn}
              <ul className="-mx-1 flex flex-wrap lg:mx-0 lg:flex-col" aria-label="MYLawatan screens">
                {ORDER.map(({ label }, i) => {
                  const isActive = i === current;
                  return (
                    <li key={label}>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setPlaying(false);
                          setCurrent(i);
                        }}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== 'mouse') return;
                          whenSettled(() => {
                            setHeld(true);
                            setCurrent(i);
                          });
                        }}
                        onPointerLeave={() => whenSettled(() => setHeld(false))}
                        onFocus={() => {
                          setHeld(true);
                          setCurrent(i);
                        }}
                        onBlur={() => setHeld(false)}
                        className={`group flex min-h-[44px] w-full cursor-pointer items-center gap-3 px-1 text-left text-[16px] transition-colors duration-300 lg:min-h-[40px] lg:px-0 lg:text-[18px] ${
                          isActive ? 'text-[#FFC629]' : 'text-[#FFF4E3]/78 hover:text-[#FFF4E3]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`hidden h-[2px] w-8 origin-left bg-[#FFC629] transition-transform duration-500 ease-out lg:block ${
                            isActive ? 'scale-x-100' : 'scale-x-0'
                          }`}
                        />
                        <span
                          className={`transition-transform duration-500 ease-out ${
                            isActive ? '' : 'lg:-translate-x-11'
                          }`}
                        >
                          {label}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 40 }}
              animate={hasArrived || reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
              transition={{ duration: 1.1, ease: EASE_OUT }}
            >
              <div
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
                onPointerLeave={() => setHeld(false)}
                style={{ viewTransitionName }}
                className="relative mx-auto aspect-[1900/938] w-full max-w-[126svh] overflow-hidden rounded-xl bg-[#F6F8FA] shadow-[0_44px_90px_-34px_rgba(0,0,0,0.78)] lg:rounded-2xl"
              >
                <Curtain
                  active={current}
                  axis="x"
                  className="h-full w-full"
                  render={(i, onTop) => {
                    const shown = project.images[ORDER[i].image];
                    return i === VIDEO_AT && project.video ? (
                      <ProjectVideo
                        {...project.video}
                        active={onTop && isInView}
                        playing={playing}
                        className="h-full w-full"
                      />
                    ) : (
                      <img
                        src={shown.src}
                        alt={shown.alt}
                        width={shown.width}
                        height={shown.height}
                        decoding="sync"
                        draggable={false}
                        className="block h-full w-full object-cover object-top"
                      />
                    );
                  }}
                />
              </div>

              <div className="mx-auto mt-3 flex max-w-[126svh] items-center justify-between gap-4">
                <p className="text-[15px] text-[#FFF4E3]/85">{image.caption}</p>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pause screens' : 'Play screens'}
                  className="press-tactile inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#FFF4E3] hover:bg-[#FFF4E3]/12"
                >
                  {playing ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="mx-auto mt-4 max-w-[126svh]">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Try a server rule">
                  <span className="mr-2 w-full text-[16px] text-[#FFF4E3] sm:w-auto">
                    Try to break it:
                  </span>
                  {RULES.map(({ label }, i) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={i === rule}
                      onClick={() => setRule(i === rule ? null : i)}
                      className={`press-tactile min-h-[44px] cursor-pointer rounded-full border px-4 text-[15px] ${
                        i === rule
                          ? 'border-[#FFC629] bg-[#FFC629] text-[#2B170C]'
                          : 'border-[#FFF4E3]/30 text-[#FFF4E3] hover:border-[#FFC629]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <ol className="mt-4 grid min-h-[86px] grid-cols-3 gap-3 sm:min-h-[62px]" aria-live="polite">
                  {rule !== null &&
                    RULES[rule].steps.map((step, i) => (
                      <li key={`${rule}-${step}`} className="relative pt-3 text-[15px] leading-snug sm:text-[17px]">
                        <motion.span
                          aria-hidden="true"
                          className={`absolute inset-x-0 top-0 h-[3px] origin-left ${
                            i === 2 ? 'bg-[#FFC629]' : 'bg-[#FFF4E3]/40'
                          }`}
                          initial={reducedMotion ? false : { scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.45, delay: i * 0.45, ease: EASE_OUT }}
                        />
                        <motion.span
                          className={`block ${i === 2 ? 'font-medium text-[#FFC629]' : 'text-[#FFF4E3]/90'}`}
                          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.45, delay: i * 0.45 + 0.15, ease: EASE_OUT }}
                        >
                          {step}
                        </motion.span>
                      </li>
                    ))}
                </ol>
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
