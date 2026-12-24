import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { ProjectRecord } from '../data/portfolio.config';
import { getProjectLink } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import { ProjectMediaFrame } from './ProjectMediaFrame';
import { ContributorsBadge } from './ContributorsBadge';
import {
  KineticArrowUpRight,
  KineticCodeIcon,
  TactileButton,
} from './TactileButton';

interface SelectedWorksProps {
  projects: ProjectRecord[];
  totalCount: number;
}

const UNIFIED_STAGE_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Selected Work (Section 1):
 * - All 4 flagship systems share ONE unified dark-glass `16:10` showcase stage
 *   (`MYLawatan`, `HRIPCB Vision Lab`, `mySumber`, `ConstructGuard`).
 * - Uniform scroll entrance across all 4 stages: calm scale settle (`1.03 -> 1.0`) + soft fade-in.
 * - Hover brightens the glass stage border and slides in a bottom-right `Open Case Study ↗` pill.
 */
export function SelectedWorks({ projects, totalCount }: SelectedWorksProps) {
  const { navigate } = useRouter();
  const { reducedMotion } = useMotionPreference();

  return (
    <section
      id="work"
      aria-label="Selected Work"
      className="relative border-t border-white/10 bg-transparent py-16 md:py-32"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 md:px-10">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-12 md:pb-20">
          <div>
            <h2 className="font-display text-[clamp(2.25rem,4vw,3.25rem)] font-semibold leading-tight tracking-[-0.02em] text-[#F3F4F6]">
              Selected Work
            </h2>
            <p className="mt-2.5 text-[16px] text-[#9CA3AF] md:text-[17px]">
              Full-stack, mobile, cloud security, and computer vision systems.
            </p>
          </div>
          <span className="font-mono-meta text-[14px] text-[#9CA3AF]">
            01 - 0{projects.length}
          </span>
        </div>

        {/* Vertical Large-Format Flagship Stack */}
        <div className="space-y-16 md:space-y-36">
          {projects.map((project, index) => {
            const topThreeStack = project.primaryStack.slice(0, 3);

            return (
              <article
                key={project.repoName}
                className="selected-work-item flex flex-col gap-6 md:gap-8"
              >
                {/* Project Header Bar */}
                <motion.div
                  initial={reducedMotion ? undefined : { opacity: 0, y: 18 }}
                  whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.6, ease: UNIFIED_STAGE_EASE }}
                  className="work-text-header flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
                >
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5 font-mono-meta text-[13px] text-[#9CA3AF]">
                      <span className="font-semibold text-[#FF5500]">
                        0{index + 1}
                      </span>
                      <span>·</span>
                      <span>{project.year}</span>
                      <span>·</span>
                      <span>{project.domain}</span>
                      <span>·</span>
                      <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[12px] text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                        {project.highlightMetric}
                      </span>
                      <ContributorsBadge slug={project.slug} variant="compact" className="ml-0.5" />
                    </div>

                    <h3 className="mt-2.5 font-display text-[clamp(1.85rem,3.2vw,2.75rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-[#F3F4F6]">
                      <a
                        href={`/work/${project.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/work/${project.slug}`);
                        }}
                        className="inline-flex min-h-[44px] items-center transition-colors duration-200 hover:text-[#FF5500]"
                      >
                        {project.title}
                      </a>
                    </h3>

                    <p className="mt-3 text-[16px] leading-[1.65] text-[#D1D5DB] md:text-[18px]">
                      {project.shortLine}
                    </p>
                  </div>

                  {/* Right: 3 Core Tech Tags + Tactile GitHub Source + Tactile Case Study CTA */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5 lg:justify-end">
                    <div className="flex flex-wrap items-center gap-2 sm:contents">
                      {topThreeStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono-meta text-[13px] text-[#D1D5DB] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="grid w-full grid-cols-2 gap-2.5 sm:contents">
                      <TactileButton
                        href={getProjectLink(project).url}
                        target="_blank"
                        rel="noopener noreferrer"
                        ariaLabel={`${project.title} ${getProjectLink(project).isSource ? 'GitHub repository' : 'live site'}`}
                        variant="secondary"
                        size="sm"
                        className="w-full font-mono-meta sm:w-auto"
                      >
                        <KineticCodeIcon className="h-3.5 w-3.5" />
                        <span>{getProjectLink(project).isSource ? 'Source' : 'Live Site'}</span>
                      </TactileButton>

                      <TactileButton
                        href={`/work/${project.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/work/${project.slug}`);
                        }}
                        variant="primary"
                        size="sm"
                        className="w-full sm:w-auto"
                      >
                        <span>Case Study</span>
                        <KineticArrowUpRight className="h-4 w-4" />
                      </TactileButton>
                    </div>
                  </div>
                </motion.div>

                {/* Unified 16:10 Dark-Glass Showcase Stage with Uniform Scale Settle (1.03 -> 1.0) */}
                <motion.a
                  href={`/work/${project.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/work/${project.slug}`);
                  }}
                  aria-label={`Open ${project.title} case study`}
                  initial={reducedMotion ? undefined : { opacity: 0, scale: 1.03 }}
                  whileInView={reducedMotion ? undefined : { opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{ duration: 0.72, ease: UNIFIED_STAGE_EASE }}
                  className="group/stage block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] focus-visible:ring-offset-4 focus-visible:ring-offset-[#090A0D]"
                >
                  <ProjectMediaFrame project={project} showHoverCue />
                </motion.a>
              </article>
            );
          })}
        </div>

        {/* Clean Bridge to All Projects & About */}
        <div className="mt-20 flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-12 md:mt-32 md:pt-14">
          <div>
            <div className="text-[14px] text-[#9CA3AF]">
              Explore TrueBites, TAR UMT AI Chatbot, Lumina Health ML, HomeZ, and the TAR UMT Library System:
            </div>
            <a
              href="/projects"
              onClick={(e) => {
                e.preventDefault();
                navigate('/projects');
              }}
              className="group mt-2 inline-flex min-h-[44px] items-center gap-3 font-display text-[clamp(1.35rem,2.4vw,2rem)] font-semibold tracking-[-0.015em] text-[#F3F4F6] transition-colors hover:text-[#FF5500]"
            >
              <span>View all {totalCount} projects</span>
              <ArrowRight
                className="h-5 w-5 stroke-[1.75] transition-transform duration-200 group-hover:translate-x-1.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <TactileButton
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              navigate('/about');
            }}
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
          >
            <span>About &amp; Recognition</span>
            <KineticArrowUpRight className="h-4 w-4" />
          </TactileButton>
        </div>
      </div>
    </section>
  );
}
