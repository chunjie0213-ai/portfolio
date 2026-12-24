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

const PROJECTS: GridProject[] = [
  ...FEATURED_PROJECTS.map((p) => ({
    slug: p.slug,
    title: p.title,
    image: p.cover,
    stackLabel: p.stack.slice(0, 2).join(', '),
    featured: true,
    href: `/work/${p.slug}`,
    isPortrait: p.scene === 'phone',
    backdrop: p.color.field,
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
const TOUR = ['React', 'Supabase', 'Python', 'Flutter', 'Playwright'];

type Pick = { skill: string } | { project: string } | null;

/**
 * Interactive capability matrix: skills on the left, all 9 real projects on the right.
 * Nothing shifts position or chases the pointer. Every dimmed label keeps >= 7:1 contrast.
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

  // Slow guided tour until visitor interacts or pauses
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
      data-topbar-field="#F5F5F3"
      data-topbar-ink="#151412"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      aria-labelledby="skills-heading"
      className="snap-scene-anchor page-edge-left page-edge-right relative z-20 flex min-h-[100svh] w-full flex-col justify-center bg-[#F5F5F3] pt-24 pb-14 text-[#151412] lg:pt-22 lg:pb-7"
    >
      <div className="w-full">
        {/* Top architectural header bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 lg:mb-7">
          <h2
              id="skills-heading"
              className="font-display text-[clamp(2.4rem,4.4vw,4.75rem)] leading-[1.08] font-light "
            >
              Skills
            </h2>

          <div className="flex flex-wrap items-center gap-3">
            <span
              aria-live="polite"
              className="text-[16px] text-[#524E48] tabular-nums"
            >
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
                className="press-tactile inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#151412]/20 px-3.5 text-[13px] font-medium text-[#151412] transition-colors hover:bg-[#151412] hover:text-[#F5F5F3] lg:min-h-[36px]"
              >
                Show all
              </button>
            )}
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play skill highlight cycle' : 'Pause skill highlight cycle'}
              className="press-tactile inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#151412]/18 text-[#151412] transition-colors hover:bg-[#151412] hover:text-[#F5F5F3] lg:h-9 lg:w-9"
            >
              {paused ? (
                <Play className="h-3.5 w-3.5 translate-x-[1px]" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Two-column interactive matrix */}
        <div className="grid w-full items-start gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: categorized skills with superscript project counts */}
          <dl className="border-b border-[#151412]/12 lg:col-span-5">
            {SKILL_GROUPS.map((group) => (
              <div
                key={group.title}
                className="grid grid-cols-[5.25rem_1fr] items-baseline gap-3 border-t border-[#151412]/12 py-3 sm:grid-cols-[6.5rem_1fr] sm:py-3.5"
              >
                <dt className="tabular-nums text-[13px] text-[#524E48]">
                  {group.title}
                </dt>
                <dd className="flex flex-wrap gap-x-2 gap-y-1.5">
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
                        className={`press-tactile inline-flex min-h-[44px] cursor-pointer items-baseline gap-1 rounded-full border px-3 py-1 text-[15px] leading-tight font-medium tracking-[-0.015em] transition-colors duration-250 lg:min-h-[36px] xl:text-[16px] ${
                          isSelected
                            ? 'border-[#151412] bg-[#151412] text-[#F5F5F3]'
                            : lit
                              ? 'border-[#151412]/22 bg-[#E9E9E5]/80 text-[#151412] hover:border-[#151412]'
                              : 'border-transparent bg-transparent text-[#524E48] hover:border-[#151412]/18 hover:text-[#151412]'
                        }`}
                      >
                        <span>{skill.name}</span>
                        <sup
                          className={`tabular-nums text-[11px] ${
                            isSelected ? 'text-[#F5F5F3]/80' : 'text-[#524E48]'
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

          {/* Right: 3x3 linked project exhibition cards with readable high-contrast titles */}
          <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:col-span-7">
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
                    className={`group relative block overflow-hidden rounded-xl border p-2 transition-[border-color,background-color,transform] duration-300 ease-out sm:p-2.5 ${
                      isHighlighted
                        ? 'border-[#151412]/65 bg-white shadow-[0_14px_30px_-20px_rgba(21,20,18,0.35)] -translate-y-0.5'
                        : lit
                          ? 'border-[#151412]/12 bg-[#EDEDE9]/70 hover:border-[#151412]/40'
                          : 'border-[#151412]/10 bg-[#EDEDE9]/35 hover:border-[#151412]/30'
                    }`}
                  >
                    <div
                      className="relative aspect-[16/10] w-full overflow-hidden rounded-lg lg:aspect-auto lg:h-[clamp(74px,calc(20svh-66px),190px)]"
                      style={{
                        backgroundColor: project.isPortrait ? project.backdrop : '#E4E4DF',
                      }}
                    >
                      <img
                        src={project.image}
                        alt=""
                        width={1440}
                        height={900}
                        loading="lazy"
                        className={`block h-full w-full transition-[opacity,filter,transform] duration-400 ease-out ${
                          project.isPortrait
                            ? 'object-contain pt-2'
                            : 'object-cover object-top'
                        } ${
                          lit
                            ? 'opacity-100 saturate-100 group-hover:scale-[1.03]'
                            : 'opacity-40 saturate-[0.25]'
                        }`}
                      />
                    </div>

                    <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                      <div className="min-w-0">
                        <p
                          className={`truncate text-[13px] leading-snug font-medium transition-colors duration-250 sm:text-[14px] ${
                            lit ? 'text-[#151412]' : 'text-[#524E48]'
                          }`}
                        >
                          {project.title}
                        </p>
                        <p className="tabular-nums mt-0.5 truncate text-[13px] text-[#524E48]">
                          {project.stackLabel}
                        </p>
                      </div>
                      <ArrowUpRight
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          lit ? 'text-[#151412]' : 'text-[#524E48]'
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
