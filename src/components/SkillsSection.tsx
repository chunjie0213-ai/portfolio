import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { FEATURED_PROJECTS, OTHER_PROJECTS, SKILL_GROUPS } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import { useSettled, useTabVisible } from '../lib/motion';

interface GridProject {
  slug: string;
  title: string;
  image: string;
  stackLabel: string;
  featured: boolean;
  href: string;
  isPortrait?: boolean;
  backdrop?: string;
}

/** Same order as the page: 5 featured projects, then 4 other projects */
const PROJECTS: GridProject[] = [
  ...FEATURED_PROJECTS.map((p) => ({
    slug: p.slug,
    title: p.title,
    image: p.cover,
    stackLabel: p.stack.slice(0, 2).join(', '),
    featured: true,
    href: `/work/${p.slug}`,
    isPortrait: p.scene === 'phone',
    backdrop: p.color.tile,
  })),
  ...OTHER_PROJECTS.map((p) => ({
    slug: p.slug,
    title: p.title,
    image: p.image,
    stackLabel: p.stack,
    featured: false,
    href: p.url,
  })),
];

const SKILLS = SKILL_GROUPS.flatMap((group) => group.skills);
/** Follows SKILL_GROUPS order: Web -> Mobile -> Backend -> AI -> Testing */
const TOUR = ['React', 'Flutter', 'Supabase', 'Python', 'Playwright'];

type Pick = { skill: string } | { project: string } | null;

/**
 * Interactive capability matrix summing up all nine projects.
 * Glass controls on the left, concentric glass project cards with whole screenshots on the right.
 */
export function SkillsSection() {
  const { reducedMotion } = useMotionPreference();
  const { navigate } = useRouter();
  const tabVisible = useTabVisible();
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { amount: 0.35 });
  const whenSettled = useSettled(140);

  const [pick, setPick] = useState<Pick>(null);
  const [locked, setLocked] = useState<Pick>(null);
  const [touched, setTouched] = useState(false);
  const [paused, setPaused] = useState(false);

  const activePick = locked ?? pick;

  // Slow guided tour in group order until visitor interacts or pauses
  useEffect(() => {
    if (reducedMotion || touched || paused || locked || !inView || !tabVisible) return;
    let step = 0;
    const next = () => {
      setPick({ skill: TOUR[step % TOUR.length] });
      step += 1;
    };
    const first = window.setTimeout(next, 1200);
    const id = window.setInterval(next, 4000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [reducedMotion, touched, paused, locked, inView, tabVisible]);

  const preview = (value: Pick) => {
    if (locked) return;
    setTouched(true);
    setPick(value);
  };

  const hover = (value: Pick) => (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') whenSettled(() => preview(value));
  };

  const toggleSkillLock = (skillName: string) => {
    setTouched(true);
    setLocked((curr) =>
      curr && 'skill' in curr && curr.skill === skillName ? null : { skill: skillName }
    );
    setPick({ skill: skillName });
  };

  const skillLit = (name: string, projects: string[]) =>
    !activePick ||
    ('skill' in activePick ? activePick.skill === name : projects.includes(activePick.project));

  const projectLit = (slug: string) =>
    !activePick ||
    ('project' in activePick
      ? activePick.project === slug
      : Boolean(SKILLS.find((s) => s.name === activePick.skill)?.projects.includes(slug)));

  const matchedCount = activePick
    ? PROJECTS.filter((p) => projectLit(p.slug)).length
    : PROJECTS.length;

  const statusText = !activePick
    ? 'All 9 projects'
    : 'skill' in activePick
      ? `${activePick.skill}: ${matchedCount} ${matchedCount === 1 ? 'project' : 'projects'}`
      : `${PROJECTS.find((p) => p.slug === activePick.project)?.title ?? ''}`;

  return (
    <section
      ref={sectionRef}
      id="skills"
      data-topbar-field="#F5F5F7"
      data-topbar-ink="#1D1D1F"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      aria-labelledby="skills-heading"
      className="snap-scene-anchor page-edge-left page-edge-right relative z-20 flex min-h-[100svh] w-full flex-col justify-center overflow-x-clip bg-[#F5F5F7] pt-24 pb-14 text-[#1D1D1F] lg:h-[100svh] lg:pt-22 lg:pb-8"
    >

      <div className="relative z-10 w-full">
        {/* Top bar aligned cleanly to page left & right margins */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 lg:mb-6">
          <h2
            id="skills-heading"
            className="font-display text-[clamp(2.35rem,3.9vw,4.5rem)] leading-[1.08] font-light"
          >
            Skills
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <span aria-live="polite" className="text-[15px] text-[#515154] tabular-nums">
              {statusText}
            </span>
            {activePick && (
              <button
                type="button"
                onClick={() => {
                  setTouched(true);
                  setLocked(null);
                  setPick(null);
                }}
                className="glass-control press-tactile inline-flex min-h-[44px] cursor-pointer items-center rounded-full px-3.5 text-[13px] font-medium text-[#1D1D1F] lg:min-h-[38px]"
              >
                Show all
              </button>
            )}
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play skill highlight cycle' : 'Pause skill highlight cycle'}
              className="glass-control press-tactile inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[#1D1D1F] lg:h-10 lg:w-10"
            >
              {paused ? (
                <Play className="h-3.5 w-3.5 translate-x-[1px]" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Two columns that start and end level; the cards are sized by screen height so three rows always fit */}
        <div className="flex w-full flex-col gap-8 lg:flex-row lg:items-stretch lg:justify-between lg:gap-12">
          <dl className="flex flex-col border-b border-[#1D1D1F]/12 lg:min-w-0 lg:flex-1">
            {SKILL_GROUPS.map((group) => (
              <div
                key={group.title}
                className="grid grid-cols-[5.25rem_1fr] items-baseline gap-3 border-t border-[#1D1D1F]/12 py-2.5 sm:grid-cols-[6rem_1fr] lg:flex-1 lg:content-center lg:py-1.5"
              >
                <dt className="tabular-nums text-[13px] text-[#515154]">{group.title}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {group.skills.map((skill) => {
                    const lit = skillLit(skill.name, skill.projects);
                    const isSelected = Boolean(
                      activePick && 'skill' in activePick && activePick.skill === skill.name
                    );
                    return (
                      <button
                        key={skill.name}
                        type="button"
                        aria-pressed={isSelected}
                        onPointerEnter={hover({ skill: skill.name })}
                        onPointerLeave={hover(null)}
                        onFocus={() => preview({ skill: skill.name })}
                        onBlur={() => preview(null)}
                        onClick={() => toggleSkillLock(skill.name)}
                        className={`press-tactile inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[14px] leading-tight font-medium tracking-[-0.015em] transition-colors duration-200 lg:min-h-[34px] xl:text-[15px] ${
                          isSelected
                            ? 'bg-[#1D1D1F] text-[#F5F5F7] shadow-[0_6px_16px_-8px_rgba(29,29,31,0.45)]'
                            : lit
                              ? 'glass-control text-[#1D1D1F]'
                              : 'border border-transparent bg-transparent text-[#515154] hover:bg-white/40 hover:text-[#1D1D1F]'
                        }`}
                      >
                        <span>{skill.name}</span>
                        <sup
                          className={`tabular-nums text-[10px] ${
                            isSelected ? 'text-[#F5F5F7]/80' : 'text-[#515154]'
                          }`}
                        >
                          {skill.projects.length}
                        </sup>
                      </button>
                    );
                  })}
                </dd>
              </div>
            ))}
          </dl>

          {/* 3x3 linked glass cards with whole 16:10 screenshots (object-contain, zero right cut) */}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:w-[min(56%,calc(160svh-690px))] lg:min-w-[540px] lg:shrink-0 lg:gap-3 lg:self-start">
            {PROJECTS.map((project) => {
              const lit = projectLit(project.slug);
              const isHighlighted = Boolean(activePick && lit);
              return (
                <li
                  key={project.slug}
                  onPointerEnter={hover({ project: project.slug })}
                  onPointerLeave={hover(null)}
                >
                  <a
                    href={project.href}
                    {...(project.featured
                      ? {
                          onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.preventDefault();
                            navigate(project.href, { viewTransitionSlug: project.slug });
                          },
                        }
                      : { target: '_blank', rel: 'noopener noreferrer' })}
                    onFocus={() => preview({ project: project.slug })}
                    onBlur={() => preview(null)}
                    className={`glass-panel press-tactile group relative block h-full overflow-hidden rounded-[18px] p-2 transition-[transform,box-shadow,border-color] duration-300 ease-out ${
                      isHighlighted
                        ? 'glass-on -translate-y-0.5'
                        : ''
                    }`}
                  >
                    <div
                      className="relative aspect-[16/10] w-full overflow-hidden rounded-[10px]"
                      style={{
                        backgroundColor: project.isPortrait
                          ? project.backdrop
                          : project.slug === 'tarumt-chatbot'
                            ? '#E9E9EB'
                            : project.slug === 'hripcb-lab'
                              ? '#000000'
                              : '#E8E8ED',
                      }}
                    >
                      <img
                        src={project.image}
                        alt=""
                        width={1440}
                        height={900}
                        loading="lazy"
                        className={`block h-full w-full object-contain object-center transition-[opacity,filter,transform] duration-400 ease-out ${
                          project.isPortrait ? 'pt-1.5' : ''
                        } ${
                          lit
                            ? 'opacity-100 saturate-100 group-hover:scale-[1.02]'
                            : 'opacity-40 saturate-[0.25]'
                        }`}
                      />
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-2 px-0.5">
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] leading-tight font-medium transition-colors duration-250 2xl:text-[14px] ${
                            lit ? 'text-[#1D1D1F]' : 'text-[#515154]'
                          }`}
                        >
                          {project.title}
                        </p>
                        <p className="tabular-nums mt-0.5 text-[12px] leading-snug text-[#515154]">
                          {project.stackLabel}
                        </p>
                      </div>
                      <ArrowUpRight
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          lit ? 'text-[#1D1D1F]' : 'text-[#515154]'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
