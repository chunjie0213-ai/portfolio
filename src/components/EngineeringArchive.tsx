import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import {
  CAPABILITY_STRATA,
  type CapabilityStratumId,
  type ProjectRecord,
} from '../data/portfolio.config';
import { getProjectLink } from '../data/portfolio.config';
import { useRouter } from '../hooks/useRouter';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { ContributorsBadge } from './ContributorsBadge';
import {
  KineticArrowUpRight,
  KineticCodeIcon,
  TACTILE_SPRING,
  TactileButton,
} from './TactileButton';

interface EngineeringArchiveProps {
  projects: ProjectRecord[];
}

type FilterOption = 'all' | CapabilityStratumId;

const FORM_FACTOR_LABELS: Record<ProjectRecord['formFactor'], string> = {
  'yolo-hud': 'Real PCB Photo · YOLOv8s Vision',
  'iphone-3d': 'Flutter Mobile App (9:19.5)',
  'web-portal': 'Full-Stack Web Platform',
  'ai-chat': 'Desktop NLP Assistant',
  'ml-predictor': 'Lumina Health Streamlit UI',
  'cli-terminal': 'Java Console, Custom ADTs',
};

const MYSUMBER_SCREENS = [
  '/projects/mysumber-customer.webp',
  '/projects/mysumber-admin.webp',
  '/projects/mysumber-inventory.webp',
];

/**
 * All Projects Page (/projects — Section 1.2, 3.2 & Section 4):
 * - Preloads ALL 9 project preview images + mySumber mobile screens on mount (`0ms` switch lag)
 * - Persistent dark preview card shell + overlapping layered Crossfade (NO `mode="wait"`, ZERO black-screen flicker!)
 * - Strict locked `aspect-[16/10]` media bezel with `object-cover object-top` + `ring-1 ring-inset ring-white/10`
 * - Automatically selects the first item of the filtered list whenever a category pill is clicked
 */
export function EngineeringArchive({ projects }: EngineeringArchiveProps) {
  const { navigate } = useRouter();
  const { reducedMotion } = useMotionPreference();
  const [filter, setFilter] = useState<FilterOption>('all');
  const [selectedRepo, setSelectedRepo] = useState<string>(
    projects[0]?.repoName ?? ''
  );

  // Preload every project preview image on mount so hovering rows never flashes black
  useEffect(() => {
    const urls = [
      ...projects.map((p) => p.previewImage),
      ...MYSUMBER_SCREENS,
    ];
    urls.forEach((src) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, [projects]);

  const filtered = useMemo(() => {
    if (filter === 'all') return projects;
    return projects.filter((p) => p.strata.includes(filter));
  }, [projects, filter]);

  const activeProject =
    filtered.find((p) => p.repoName === selectedRepo) ??
    filtered[0] ??
    projects[0];

  const filters: { id: FilterOption; label: string }[] = [
    { id: 'all', label: `All (${projects.length})` },
    ...CAPABILITY_STRATA.map((s) => ({
      id: s.id as FilterOption,
      label: s.title,
    })),
  ];

  return (
    <section
      aria-label="All Projects"
      className="min-h-[88svh] bg-transparent pt-24 pb-20 md:pt-36 md:pb-36"
    >
      <div className="mx-auto w-full max-w-[1340px] px-5 md:px-10">
        {/* Page Header + Shared-Element layoutId Filter Pills */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:pb-10 lg:flex-row lg:items-end">
          <div>
            <h1 className="font-display text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F3F4F6]">
              All Projects
            </h1>
            <p className="mt-3 max-w-2xl text-[15.5px] leading-[1.6] text-[#D1D5DB] md:text-[18px]">
              Complete index of {projects.length} full-stack platforms, Flutter mobile apps, and applied AI systems.
            </p>
          </div>

          {/* Single-row horizontal scroll on mobile/tablet; wraps on lg+ */}
          <div
            className="no-scrollbar -mx-5 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0"
            role="tablist"
            aria-label="Filter projects by domain"
          >
            {filters.map((f) => {
              const isActive = filter === f.id;
              return (
                <motion.button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={() => {
                    setFilter(f.id);
                    const nextList =
                      f.id === 'all'
                        ? projects
                        : projects.filter((p) =>
                            p.strata.includes(f.id as CapabilityStratumId)
                          );
                    if (nextList[0]) {
                      setSelectedRepo(nextList[0].repoName);
                    }
                  }}
                  className={`relative min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border px-4 py-2 text-[14px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 sm:min-h-[38px] ${
                    isActive
                      ? 'border-white/25 font-semibold text-[#090A0D]'
                      : 'border-white/10 bg-white/[0.03] text-[#D1D5DB] hover:border-white/25 hover:text-[#F3F4F6]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="projects-filter-active-pill"
                      transition={TACTILE_SPRING}
                      className="absolute inset-0 rounded-xl bg-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* MOBILE & TABLET (`< xl`): Touch-first Vertical Editorial Card Stream (No Hover Dependency) */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:hidden">
          {filtered.map((project) => (
            <article
              key={`${project.repoName}-card`}
              className="flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0E1118]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_20px_52px_rgba(0,0,0,0.65)]"
            >
              <a
                href={`/work/${project.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/work/${project.slug}`);
                }}
                aria-label={`Open ${project.title} case study`}
                className="block p-2.5 pb-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#090A0D] ring-1 ring-inset ring-white/10">
                  {project.formFactor === 'iphone-3d' ? (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#081214] to-[#090A0D] py-3">
                      <div className="h-full aspect-[390/844] overflow-hidden rounded-[14px] border-2 border-teal-300/60 bg-[#12141A] p-[3px] shadow-lg">
                        <img
                          src="/projects/mysumber-admin.webp"
                          alt={`${project.title} mobile app`}
                          loading="lazy"
                          className="h-full w-full rounded-[10px] object-cover object-top"
                        />
                      </div>
                    </div>
                  ) : (
                    <img
                      src={project.previewImage}
                      alt={`${project.title} preview`}
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </div>
              </a>

              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono-meta text-[12px] text-[#9CA3AF]">
                      <span className="font-semibold text-[#FF5500] tabular-nums">
                        {project.year}
                      </span>
                      <span>·</span>
                      <span>{project.domain}</span>
                    </div>
                    <ContributorsBadge slug={project.slug} variant="compact" />
                  </div>

                  <h2 className="mt-2.5 font-display text-[21px] font-semibold tracking-[-0.01em] text-[#F3F4F6]">
                    <a
                      href={`/work/${project.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/work/${project.slug}`);
                      }}
                      className="inline-flex min-h-[44px] items-center hover:text-[#FF5500]"
                    >
                      {project.title}
                    </a>
                  </h2>

                  <p className="mt-1 text-[14.5px] leading-[1.6] text-[#D1D5DB]">
                    {project.shortLine}
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {project.primaryStack.slice(0, 3).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full border border-white/10 bg-white/[0.035] px-2.5 py-1 font-mono-meta text-[12px] text-[#D1D5DB]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 border-t border-white/[0.08] pt-4">
                  <TactileButton
                    href={getProjectLink(project).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="md"
                    className="w-full whitespace-nowrap px-3 font-mono-meta text-[12px]"
                  >
                    <KineticCodeIcon className="h-3.5 w-3.5" />
                    <span>{getProjectLink(project).isSource ? 'Source Code' : 'Live Site'}</span>
                  </TactileButton>

                  <TactileButton
                    href={`/work/${project.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/work/${project.slug}`);
                    }}
                    variant="primary"
                    size="md"
                    className="w-full whitespace-nowrap px-3"
                  >
                    <span>Case Study</span>
                    <KineticArrowUpRight className="h-4 w-4" />
                  </TactileButton>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* DESKTOP (`xl+`): 12-Column Editorial Split: Left Clean Index (7 cols) + Right Sticky Preview Card (5 cols) */}
        <div className="hidden xl:mt-8 xl:grid xl:grid-cols-12 xl:items-start xl:gap-8">
          {/* LEFT 7 COLUMNS: Minimal Single-Line Editorial Index */}
          <div className="xl:col-span-7">
            <div className="hidden md:grid md:grid-cols-12 gap-3 border-b border-white/10 pb-3 font-mono-meta text-[12px] text-[#9CA3AF] uppercase">
              <div className="col-span-2">Year</div>
              <div className="col-span-5">Project</div>
              <div className="col-span-4">Core Stack</div>
              <div className="col-span-1 text-right">View</div>
            </div>

            <div role="list" className="divide-y divide-white/[0.08] border-b border-white/10">
              {filtered.map((project) => {
                const isSelected = activeProject?.repoName === project.repoName;

                return (
                  <div key={project.repoName} role="listitem">
                    <motion.a
                      href={`/work/${project.slug}`}
                      whileTap={reducedMotion ? undefined : { scale: 0.99 }}
                      transition={TACTILE_SPRING}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/work/${project.slug}`);
                      }}
                      onMouseEnter={() => setSelectedRepo(project.repoName)}
                      onFocus={() => setSelectedRepo(project.repoName)}
                      className={`group relative grid w-full grid-cols-1 gap-2.5 py-5 text-left transition-colors duration-150 focus:outline-none md:grid-cols-12 md:items-center md:gap-3 md:px-3.5 ${
                        isSelected
                          ? 'text-[#F3F4F6]'
                          : 'text-[#D1D5DB] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="projects-index-active-row"
                          transition={TACTILE_SPRING}
                          className="pointer-events-none absolute inset-0 rounded-xl border border-white/12 bg-white/[0.045] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          aria-hidden="true"
                        />
                      )}

                      <div className="relative z-10 font-mono-meta text-[13px] text-[#9CA3AF] tabular-nums md:col-span-2">
                        {project.year}
                      </div>

                      <div className="relative z-10 flex items-center gap-3.5 pr-2 md:col-span-5">
                        {/* Compact 16:10 thumbnail on mobile/tablet where sticky right card is hidden */}
                        <div className="relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-lg border border-white/12 bg-[#080A0F] ring-1 ring-inset ring-white/10 xl:hidden">
                          {project.formFactor === 'iphone-3d' ? (
                            <div className="flex h-full w-full items-center justify-center gap-1 bg-gradient-to-b from-[#081214] to-[#090A0D] px-2 py-1">
                              {MYSUMBER_SCREENS.map((imgSrc, idx) => (
                                <img
                                  key={imgSrc}
                                  src={imgSrc}
                                  alt={`${project.title} screen ${idx + 1}`}
                                  loading="lazy"
                                  className="h-full aspect-[390/844] rounded-[3px] border border-white/20 object-cover object-top"
                                />
                              ))}
                            </div>
                          ) : (
                            <img
                              src={project.previewImage}
                              alt={`${project.title} thumbnail`}
                              loading="lazy"
                              className="h-full w-full object-cover object-top"
                            />
                          )}
                        </div>
                        <span
                          className={`font-display text-[19px] font-semibold tracking-[-0.005em] transition-colors md:text-[21px] ${
                            isSelected
                              ? 'text-[#FF5500]'
                              : 'text-[#F3F4F6] group-hover:text-[#FF5500]'
                          }`}
                        >
                          {project.title}
                        </span>
                      </div>

                      <div className="relative z-10 flex flex-wrap gap-1.5 md:col-span-4">
                        {project.primaryStack.slice(0, 3).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full border border-white/10 bg-white/[0.035] px-2.5 py-1 font-mono-meta text-[12px] text-[#D1D5DB] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div
                        className={`relative z-10 hidden justify-end transition-colors md:col-span-1 md:flex ${
                          isSelected
                            ? 'text-[#FF5500]'
                            : 'text-[#9CA3AF] group-hover:text-[#FF5500]'
                        }`}
                      >
                        <KineticArrowUpRight className="h-5 w-5" />
                      </div>
                    </motion.a>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT 5 COLUMNS: Persistent Sticky Preview Card (Desktop xl+ only; rows show inline 16:10 thumbs below xl) */}
          {activeProject && (
            <aside
              aria-label="Selected project live preview"
              className="hidden xl:sticky xl:top-24 xl:col-span-5 xl:block"
            >
              <div className="overflow-hidden rounded-2xl border border-white/14 bg-[#0E1118]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_28px_72px_rgba(0,0,0,0.75)] backdrop-blur-md">
                {/* Persistent Header Shell */}
                <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.02] px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 font-mono-meta text-[12px] font-semibold text-[#FF5500]">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {FORM_FACTOR_LABELS[activeProject.formFactor]}
                      </span>
                    </div>
                    <h2 className="mt-0.5 truncate font-display text-[20px] font-semibold tracking-[-0.005em] text-[#F3F4F6]">
                      {activeProject.title}
                    </h2>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono-meta text-[12px] text-[#D1D5DB] tabular-nums">
                      {activeProject.year}
                    </span>
                    <ContributorsBadge slug={activeProject.slug} variant="compact" />
                  </div>
                </div>

                {/* Strict 16:10 Dark-Glass Inner Bezel + Overlapping Crossfade (NEVER empties or flashes black!) */}
                <div className="bg-[#080A0F] p-3">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/12 bg-[#0B0E14] ring-1 ring-inset ring-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.6)]">
                    <AnimatePresence initial={false}>
                      <motion.div
                        key={activeProject.slug}
                        initial={
                          reducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 1.015 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{
                          duration: 0.22,
                          ease: [0.23, 1, 0.32, 1],
                        }}
                        className="absolute inset-0 h-full w-full"
                      >
                        {activeProject.formFactor === 'iphone-3d' ? (
                          <div className="relative flex h-full w-full items-center justify-center gap-4 overflow-hidden bg-gradient-to-b from-[#081214] to-[#090A0D] px-6 py-4">
                            {MYSUMBER_SCREENS.map((imgSrc, idx) => (
                              <div
                                key={imgSrc}
                                className={`h-full aspect-[390/844] overflow-hidden rounded-[18px] border-2 bg-[#12141A] p-1 shadow-xl ${
                                  idx === 1
                                    ? 'z-10 scale-105 border-teal-300/60'
                                    : 'scale-95 border-white/20 opacity-90'
                                }`}
                              >
                                <img
                                  src={imgSrc}
                                  alt={`${activeProject.title} mobile screen ${idx + 1}`}
                                  loading="eager"
                                  decoding="sync"
                                  className="h-full w-full rounded-[13px] object-cover object-top"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <img
                            src={activeProject.previewImage}
                            alt={`${activeProject.title} real screenshot`}
                            loading="eager"
                            decoding="sync"
                            className="h-full w-full object-cover object-top"
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>

                    {/* Soft inner edge vignette so bright/white UI screenshots integrate gently */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 rounded-xl ring-1 ring-inset ring-black/25 shadow-[inset_0_0_24px_rgba(9,10,13,0.28)]"
                    />
                  </div>
                </div>

                {/* Persistent Summary & Tactile Actions Footer */}
                <div className="border-t border-white/[0.08] p-5">
                  <p className="min-h-[48px] text-[15px] leading-[1.6] text-[#D1D5DB]">
                    {activeProject.shortLine}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <TactileButton
                      href={getProjectLink(activeProject).url}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="md"
                      className="font-mono-meta text-[12px]"
                    >
                      <KineticCodeIcon className="h-3.5 w-3.5" />
                      <span>{getProjectLink(activeProject).isSource ? 'Source Code' : 'Live Site'}</span>
                    </TactileButton>

                    <TactileButton
                      href={`/work/${activeProject.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/work/${activeProject.slug}`);
                      }}
                      variant="primary"
                      size="md"
                    >
                      <span>Case Study</span>
                      <KineticArrowUpRight className="h-4 w-4" />
                    </TactileButton>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
