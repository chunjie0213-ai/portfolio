import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Mail, Pause, Play } from 'lucide-react';
import { FEATURED_PROJECTS, PROFILE_CONFIG, type FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { glideToId } from '../lib/glide';
import { EASE_CURTAIN, EASE_OUT, useSettled, useTabVisible } from '../lib/motion';
import { Curtain } from './Curtain';

/** Words rise out of a mask once, then settle to plain inline text */
function MaskedWords({ text, delay, settled }: { text: string; delay: number; settled: boolean }) {
  if (settled) return <>{text}</>;
  return (
    <>
      {text.split(/(\s+)/).map((part, i) =>
        !part || /^\s+$/.test(part) ? (
          <span key={i}>{part}</span>
        ) : (
          <span key={i} className="-mb-[0.2em] inline-block overflow-hidden pb-[0.2em] align-bottom">
            <motion.span
              className="inline-block"
              initial={{ y: '120%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 0.95, delay, ease: EASE_OUT }}
            >
              {part}
            </motion.span>
          </span>
        )
      )}
    </>
  );
}

interface View {
  src: string;
  note: string;
  bg?: string;
}

/** First view is what visitors see; the button reveals what sits behind it. */
const VIEWS: Record<string, { color: string; action: string; short: string; first: View; second: View }> = {
  mylawatan: {
    color: '#A8480B',
    action: 'See the vendor side',
    short: 'Vendor side',
    first: { src: '/projects/mylawatan-home.webp', note: 'What visitors see', bg: '#000000' },
    second: {
      src: '/projects/mylawatan-vendor-portal.webp',
      note: 'The vendor portal I built (mock data)',
      bg: '#F6F8FA',
    },
  },
  mysumber: {
    color: '#0F766E',
    action: 'See the monthly view',
    short: 'Monthly',
    first: { src: '/projects/mysumber-home.webp', note: 'Customer home (mock data)' },
    second: { src: '/projects/mysumber-water-usage.webp', note: 'Monthly water use (mock data)' },
  },
  'ecosec-constructguard': {
    color: '#1F4FA3',
    action: 'See the risk page',
    short: 'Risk page',
    first: {
      src: '/projects/constructguard-energy.webp',
      note: 'Where the energy goes (mock data)',
      bg: '#1D1D1F',
    },
    second: {
      src: '/projects/constructguard-security.webp',
      note: 'What needs fixing first (mock data)',
      bg: '#1D1D1F',
    },
  },
  'hripcb-lab': {
    color: '#0B7A41',
    action: 'Scan the board',
    short: 'Scan it',
    first: { src: '/projects/hripcb-pcb-raw.webp', note: 'Five faults are hiding here', bg: '#000000' },
    second: {
      src: '/projects/hripcb-pcb-yolo-real.webp',
      note: 'Found by a real YOLOv8 run',
      bg: '#000000',
    },
  },
};

const CHAT = {
  color: '#2A7049',
  action: 'Talk to it',
  first: {
    src: '/projects/chatbot-desktop-ui.webp',
    note: 'The real model runs on this page',
    bg: '#E9E9EB',
  },
};

/** Whole, uncropped real screenshot on the project's own tile, with room below for the glass dock */
function Panel({ project, swapped }: { project: FeaturedProject; swapped: boolean }) {
  const views = VIEWS[project.slug];
  const pickView = (i: number) => (views ? (i ? views.second : views.first) : CHAT.first);
  const phone = project.scene === 'phone';

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden px-3 pt-3 pb-[92px] sm:px-5 sm:pt-5 sm:pb-[104px]"
      style={{ backgroundColor: project.color.tile }}
    >

      {phone ? (
        <div className="relative z-10 aspect-[900/1948] h-full rounded-[26px] bg-[#0A1817] p-[6px] shadow-[0_32px_70px_-22px_rgba(0,18,16,0.72)] lg:rounded-[34px] lg:p-[8px]">
          <Curtain
            active={swapped ? 1 : 0}
            className="h-full w-full rounded-[20px] lg:rounded-[26px]"
            render={(i) => (
              <img
                src={pickView(i).src}
                alt=""
                width={900}
                height={1948}
                decoding="sync"
                className="block h-full w-full object-contain object-top"
              />
            )}
          />
        </div>
      ) : (
        <div className="relative z-10 aspect-[16/10] w-full max-h-full overflow-hidden rounded-[16px] shadow-[0_30px_70px_-24px_rgba(0,0,0,0.52)]">
          <Curtain
            active={swapped ? 1 : 0}
            axis="x"
            className="h-full w-full"
            render={(i) => {
              const v = pickView(i);
              return (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ backgroundColor: v.bg ?? project.color.field }}
                >
                  <img
                    src={v.src}
                    alt=""
                    width={2000}
                    height={1250}
                    decoding="sync"
                    className="block h-full w-full object-contain object-center"
                  />
                </div>
              );
            }}
          />
        </div>
      )}
    </div>
  );
}

export function OpeningHero() {
  const { reducedMotion } = useMotionPreference();
  const tabVisible = useTabVisible();
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { amount: 0.45 });
  const whenSettled = useSettled(140);

  const [introDone, setIntroDone] = useState(reducedMotion);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [swapped, setSwapped] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (reducedMotion) {
      setIntroDone(true);
      return;
    }
    const id = window.setTimeout(() => setIntroDone(true), 1450);
    return () => window.clearTimeout(id);
  }, [reducedMotion]);

  // Preload project covers so curtains never reveal unpainted frames
  useEffect(() => {
    [
      ...Object.values(VIEWS).flatMap((v) => [v.first.src, v.second.src]),
      CHAT.first.src,
    ].forEach((src) => {
      new Image().src = src;
    });
  }, []);

  useEffect(() => {
    if (reducedMotion || held || paused || !inView || !tabVisible) return;
    const id = window.setTimeout(
      () => setActive((current) => (current + 1) % FEATURED_PROJECTS.length),
      5200
    );
    return () => window.clearTimeout(id);
  }, [active, reducedMotion, held, paused, inView, tabVisible]);

  const project = FEATURED_PROJECTS[active];
  const views = VIEWS[project.slug];
  const isSwapped = Boolean(swapped[project.slug]);
  const note = views ? (isSwapped ? views.second.note : views.first.note) : CHAT.first.note;

  const runAction = () => {
    setPaused(true);
    if (views) {
      setSwapped((all) => ({ ...all, [project.slug]: !all[project.slug] }));
      return;
    }
    glideToId(`scene-${project.slug}`, reducedMotion);
  };

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-label="Introduction"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      className="snap-scene-anchor page-edge-left page-edge-right relative flex min-h-[100svh] flex-col justify-between gap-8 overflow-x-clip bg-[#F5F5F7] pt-24 pb-8 text-[#1D1D1F] lg:grid lg:h-[100svh] lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:content-center lg:items-stretch lg:gap-12 lg:pt-22 lg:pb-8"
    >

      {/* Left column: Who -> What I built -> When free -> Actions ("See the work" first, "Email me" second) */}
      <div className="relative z-10 flex flex-1 flex-col justify-between gap-8">
        <h1 className="font-display max-w-[16.5ch] text-[clamp(2.15rem,min(3.85vw,7svh),5.15rem)] leading-[1.15] lg:-mt-[0.16em] font-light">
          <MaskedWords text="I'm Chun Jie. I built " delay={0.08} settled={introDone} />
          {FEATURED_PROJECTS.map((item, idx) => {
            const last = FEATURED_PROJECTS.length - 1;
            const sep = idx < last - 1 ? ', ' : idx === last - 1 ? ' and ' : '.';
            const delay = 0.15 + idx * 0.06;
            const isActive = idx === active;
            return (
              <span key={item.slug}>
                <a
                  href={`#scene-${item.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    glideToId(`scene-${item.slug}`, reducedMotion);
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    whenSettled(() => {
                      setHeld(true);
                      setActive(idx);
                    });
                  }}
                  onPointerLeave={() => whenSettled(() => setHeld(false))}
                  onFocus={() => {
                    setHeld(true);
                    setActive(idx);
                  }}
                  onBlur={() => setHeld(false)}
                  className={`phrase-line ${introDone ? 'is-ready' : ''} ${isActive ? 'is-active' : ''}`}
                  style={{ '--phrase': VIEWS[item.slug]?.color ?? CHAT.color } as React.CSSProperties}
                >
                  <MaskedWords
                    text={item.heroPhrase.replace(/^a /, 'a\u00A0')}
                    delay={delay}
                    settled={introDone}
                  />
                </a>
                <MaskedWords text={sep} delay={delay + 0.03} settled={introDone} />
              </span>
            );
          })}
        </h1>

        <div className="flex flex-col gap-4">
          <p className="text-[15px] leading-snug text-balance text-[#515154] sm:text-[16px]">
            {PROFILE_CONFIG.internshipLine.replace('Jun to Nov 2027.', 'Jun\u00A0to\u00A0Nov\u00A02027.')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => glideToId(`scene-${FEATURED_PROJECTS[0].slug}`, reducedMotion)}
              className="glass-control press-tactile group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 text-[15px] font-medium text-[#1D1D1F]"
            >
              <span>See the work</span>
              <ArrowDown
                className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </button>
            <a
              href={`mailto:${PROFILE_CONFIG.email}`}
              className="glass-control press-tactile group inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[15px] font-medium text-[#1D1D1F]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Email me</span>
            </a>
          </div>
        </div>
      </div>

      {/* Right column: the sentence on the left starts and ends level with this frame */}
      <motion.div
        initial={reducedMotion ? false : { clipPath: 'inset(100% 0% 0% 0% round 26px)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0% round 26px)' }}
        transition={{ duration: 1.1, delay: 0.16, ease: EASE_CURTAIN }}
        className="relative z-10 w-full overflow-hidden rounded-[26px] lg:max-w-[calc((100svh-244px)*1.6+40px)] lg:self-center lg:justify-self-end"
      >
        {/* Gives the frame its height: one whole 16:10 screen plus the dock */}
        <div aria-hidden="true" className="px-3 pt-3 pb-[92px] sm:px-5 sm:pt-5 sm:pb-[104px]">
          <div className="aspect-[16/10] w-full" />
        </div>
        <Curtain
          active={active}
          className="!absolute inset-0"
          render={(index) => (
            <Panel
              project={FEATURED_PROJECTS[index]}
              swapped={Boolean(swapped[FEATURED_PROJECTS[index].slug])}
            />
          )}
        />

        {/* Glass dock below the picture, in the tone of the project's tile */}
        <div
          className={`glass-bar absolute inset-x-3 bottom-3 z-20 flex items-center gap-2.5 rounded-[20px] p-2 pl-4 transition-colors duration-500 sm:inset-x-5 sm:bottom-5 sm:gap-3 sm:pl-5 ${
            project.color.light ? 'text-[#1D1D1F]' : 'glass-dark text-[#F5F5F7]'
          }`}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
          onPointerLeave={() => setHeld(false)}
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] leading-tight font-medium">{project.title}</p>
            <p className="mt-0.5 text-[12px] leading-[1.3] opacity-85 sm:truncate sm:text-[13px]">
              {note}
            </p>
          </div>
          <button
            type="button"
            onClick={runAction}
            {...(views ? { 'aria-pressed': isSwapped } : {})}
            className="press-tactile inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[14px] px-4 text-[14px] font-medium"
            style={!project.color.light ? { backgroundColor: '#F5F5F7', color: '#1D1D1F' } : { backgroundColor: '#1D1D1F', color: '#F5F5F7' }}
          >
            {views && !isSwapped ? (
              <>
                <span className="hidden sm:inline">{views.action}</span>
                <span className="sm:hidden">{views.short}</span>
              </>
            ) : views ? (
              'Go back'
            ) : (
              CHAT.action
            )}
            {!views && <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play project previews' : 'Pause project previews'}
            className="glass-inset press-tactile inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[14px]"
          >
            {paused ? (
              <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </motion.div>
    </section>
  );
}
