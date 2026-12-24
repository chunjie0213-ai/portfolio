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
}

/** Two real pictures per project. The button swaps between them. */
const VIEWS: Record<string, { color: string; action: string; first: View; second: View }> = {
  mylawatan: {
    color: '#A8480B',
    action: 'See the vendor side',
    first: { src: '/projects/mylawatan-home.webp', note: 'What visitors see' },
    second: { src: '/projects/mylawatan-vendor-portal.webp', note: 'The vendor portal I built (mock data)' },
  },
  mysumber: {
    color: '#0F766E',
    action: 'See the monthly view',
    first: { src: '/projects/mysumber-home.webp', note: 'Customer home (mock data)' },
    second: { src: '/projects/mysumber-water-usage.webp', note: 'Monthly water use (mock data)' },
  },
  'hripcb-lab': {
    color: '#0B7A41',
    action: 'Scan the board',
    first: { src: '/projects/hripcb-pcb-raw.webp', note: 'Five faults are hiding here' },
    second: { src: '/projects/hripcb-pcb-yolo-real.webp', note: 'Found by a real YOLOv8 run' },
  },
  'ecosec-constructguard': {
    color: '#1F4FA3',
    action: 'See the risk page',
    first: { src: '/projects/constructguard-energy.webp', note: 'Where the energy goes (mock data)' },
    second: { src: '/projects/constructguard-security.webp', note: 'What needs fixing first (mock data)' },
  },
};

const CHAT = {
  color: '#2A7049',
  action: 'Talk to it',
  first: { src: '/projects/chatbot-desktop-ui.webp', note: 'The real model runs on this page' },
};

function Panel({ project, swapped }: { project: FeaturedProject; swapped: boolean }) {
  const views = VIEWS[project.slug];
  const picture = (i: number) => (views ? (i ? views.second : views.first) : CHAT.first).src;

  if (project.scene === 'board') {
    return (
      <Curtain
        active={swapped ? 1 : 0}
        axis="x"
        className="h-full w-full"
        render={(i) => (
          <img
            src={picture(i)}
            alt=""
            width={1440}
            height={900}
            decoding="sync"
            className="h-full w-full object-cover object-[64%_50%]"
          />
        )}
      />
    );
  }

  const phone = project.scene === 'phone';
  return (
    <div
      className={`absolute inset-0 flex items-center px-5 pt-10 pb-24 sm:px-8 lg:pt-20 lg:pb-32 ${
        phone ? 'justify-center' : 'justify-center lg:justify-start lg:pr-0 lg:pl-[8%]'
      }`}
      style={{ backgroundColor: project.color.field }}
    >
      {phone ? (
        <div className="aspect-[900/1948] h-full max-h-[620px] rounded-[30px] bg-[#0A1817] p-[7px] shadow-[0_38px_80px_-24px_rgba(0,18,16,0.72)] lg:rounded-[40px] lg:p-[10px]">
          <Curtain
            active={swapped ? 1 : 0}
            className="h-full w-full rounded-[23px] lg:rounded-[30px]"
            render={(i) => (
              <img
                src={picture(i)}
                alt=""
                width={900}
                height={1948}
                decoding="sync"
                className="block h-full w-full object-cover object-top"
              />
            )}
          />
        </div>
      ) : (
        <div className="aspect-[16/10] w-full max-w-[740px] overflow-hidden rounded-xl shadow-[0_40px_90px_-30px_rgba(0,0,0,0.55)] lg:w-[116%] lg:max-w-none lg:shrink-0 lg:rounded-r-none lg:rounded-l-2xl">
          <Curtain
            active={swapped ? 1 : 0}
            axis="x"
            className="h-full w-full"
            render={(i) => (
              <img
                src={picture(i)}
                alt=""
                width={2000}
                height={1250}
                decoding="sync"
                className="block h-full w-full object-cover object-left-top"
              />
            )}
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

  // Load the pictures early, so a curtain never opens on an empty frame
  useEffect(() => {
    [...Object.values(VIEWS).flatMap((v) => [v.first, v.second]), CHAT.first].forEach(({ src }) => {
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
      className="snap-scene-anchor relative flex min-h-[100svh] flex-col bg-[#F5F5F3] text-[#151412] lg:grid lg:h-[100svh] lg:grid-cols-[minmax(0,54fr)_minmax(0,46fr)]"
    >
      <div className="page-edge-left flex flex-1 flex-col justify-between gap-8 pt-24 pr-5 pb-7 sm:pr-8 lg:pt-28 lg:pr-12 lg:pb-9">
        <h1 className="font-display max-w-[17ch] text-[clamp(2.2rem,min(4.5vw,7.8svh),5.6rem)] leading-[1.16] font-light">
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

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
          <p className="max-w-[34ch] text-[15px] leading-snug text-[#524E48] sm:text-[16px]">
            {PROFILE_CONFIG.internshipLine}
          </p>
          <div className="flex items-center gap-6">
            <a
              href={`mailto:${PROFILE_CONFIG.email}`}
              className="group press-tactile inline-flex min-h-[44px] items-center gap-2 text-[16px] font-medium"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span className="link-draw pb-0.5">Email me</span>
            </a>
            <button
              type="button"
              onClick={() => glideToId('scene-mylawatan', reducedMotion)}
              className="group press-tactile inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[16px] font-medium"
            >
              <span className="link-draw pb-0.5">See the work</span>
              <ArrowDown
                className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>

      <motion.div
        initial={reducedMotion ? false : { clipPath: 'inset(100% 0% 0% 0%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        transition={{ duration: 1.15, delay: 0.16, ease: EASE_CURTAIN }}
        className="relative h-[54svh] min-h-[370px] sm:h-[58svh] lg:h-[100svh]"
      >
        <Curtain
          active={active}
          className="h-full w-full"
          render={(index) => (
            <Panel
              project={FEATURED_PROJECTS[index]}
              swapped={Boolean(swapped[FEATURED_PROJECTS[index].slug])}
            />
          )}
        />

        <div
          className="absolute inset-x-4 bottom-4 z-20 flex items-center gap-3 rounded-2xl bg-[#151412] py-2.5 pr-2.5 pl-4 text-[#F5F5F3] sm:inset-x-6 sm:bottom-6 sm:pl-5 lg:inset-x-8 lg:bottom-8"
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
          onPointerLeave={() => setHeld(false)}
        >
          <div className="min-w-0 flex-1">
            <p className="text-[15px] leading-tight font-medium">{project.title}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-[#F5F5F3]/78">{note}</p>
          </div>
          <button
            type="button"
            onClick={runAction}
            {...(views ? { 'aria-pressed': isSwapped } : {})}
            className="press-tactile inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-[14px] font-medium text-[#151412] hover:bg-white"
          >
            {views ? (isSwapped ? 'Go back' : views.action) : CHAT.action}
            {!views && <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play project previews' : 'Pause project previews'}
            className="press-tactile inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#F5F5F3] hover:bg-white/12"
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
