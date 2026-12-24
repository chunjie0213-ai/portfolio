import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { nextFeatured, PROFILE_CONFIG, type FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import { EASE_OUT } from '../lib/motion';
import { Magnetic, MaskReveal, ReactiveFrame } from './MotionPrimitives';
import { ProjectVideo } from './ProjectVideo';
import { BoardInspector } from './scenes/BoardScene';

interface WorkPageProps {
  project: FeaturedProject;
}

export function WorkPage({ project }: WorkPageProps) {
  const { reducedMotion } = useMotionPreference();
  const { navigate, activeTransitionSlug } = useRouter();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const next = nextFeatured(project.slug);

  const isLightField = project.slug === 'tarumt-chatbot';
  const subtleBorder = isLightField ? 'rgba(23,23,26,0.14)' : 'rgba(255,255,255,0.16)';
  const ctaColor = isLightField ? project.color.ink : project.color.accent;

  // Programmatic focus routing after navigation / View Transition
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [project.slug]);

  const isTransitioning = activeTransitionSlug === project.slug;
  const visualTransitionName = isTransitioning ? `work-visual-${project.slug}` : undefined;
  const titleTransitionName = isTransitioning ? `work-title-${project.slug}` : undefined;

  const isPortraitGallery = project.scene === 'phone';

  // The picture at the top is not shown a second time below
  const heroImage = project.video?.poster ?? project.cover;
  const gallery = project.images.filter((image) => image.src !== heroImage);

  return (
    <main
      data-topbar-field={project.color.field}
      data-topbar-ink={project.color.ink}
      data-topbar-theme={isLightField ? 'light' : 'dark'}
      className="min-h-[100svh] w-full"
      style={{
        backgroundColor: project.color.field,
        color: project.color.ink,
      }}
    >
      <article className="mx-auto max-w-[1280px] px-5 pt-24 pb-20 sm:px-8 lg:px-12 lg:pt-28 lg:pb-28">
        {/* Quiet back link */}
        <div className="mb-8">
          <Magnetic strength={0.2}>
            <a
              href={`/#scene-${project.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate('/', { hash: `scene-${project.slug}`, viewTransitionSlug: project.slug });
              }}
              className="group press-tactile inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium"
              style={{ color: project.color.ink }}
            >
              <ArrowLeft
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
                aria-hidden="true"
              />
              <span className="link-draw pb-0.5">Back</span>
            </a>
          </Magnetic>
        </div>

        {/* Title and plain one-line summary rising cleanly out of a mask */}
        <header className="max-w-[920px]">
          <MaskReveal delay={0.04}>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display w-fit text-[clamp(2.6rem,6.6vw,5.75rem)] leading-[0.98] font-bold tracking-[-0.035em] focus:outline-none"
              style={{
                color: project.color.ink,
                viewTransitionName: titleTransitionName,
              }}
            >
              {project.title}
            </h1>
          </MaskReveal>
          <MaskReveal delay={0.14}>
            <p
              className="mt-5 max-w-[44ch] text-[20px] leading-[1.4] sm:text-[24px]"
              style={{ color: project.color.ink }}
            >
              {project.line}
            </p>
          </MaskReveal>
        </header>

        {/* Hero object or cover that flies into place from the home scene */}
        <div className="mt-10 lg:mt-14" style={{ viewTransitionName: visualTransitionName }}>
          {project.scene === 'board' ? (
            <div
              className="overflow-hidden rounded-2xl border"
              style={{ borderColor: subtleBorder }}
            >
              <BoardInspector
                mode="contain-band"
                autoSweepActive
                className="aspect-[16/10] w-full"
              />
            </div>
          ) : project.video ? (
            <ReactiveFrame maxTilt={1.8}>
              <div
                className="overflow-hidden rounded-2xl border shadow-[0_32px_70px_-24px_rgba(0,0,0,0.45)]"
                style={{ borderColor: subtleBorder }}
              >
                <ProjectVideo
                  src={project.video.src}
                  poster={project.video.poster}
                  alt={project.video.alt}
                  className="aspect-[16/10] w-full"
                />
              </div>
            </ReactiveFrame>
          ) : isPortraitGallery ? (
            <div className="flex justify-center py-4">
              <ReactiveFrame maxTilt={4}>
                <div
                  className="w-[260px] overflow-hidden rounded-[34px] border-2 shadow-[0_32px_70px_-24px_rgba(0,0,0,0.45)] sm:w-[300px]"
                  style={{ borderColor: subtleBorder }}
                >
                  <img
                    src={project.cover}
                    alt={project.images[0]?.alt ?? project.title}
                    width={900}
                    height={1948}
                    className="block h-auto w-full object-cover"
                  />
                </div>
              </ReactiveFrame>
            </div>
          ) : (
            <ReactiveFrame maxTilt={2}>
              <div
                className="overflow-hidden rounded-2xl border shadow-[0_32px_70px_-24px_rgba(0,0,0,0.2)]"
                style={{ borderColor: subtleBorder }}
              >
                <img
                  src={project.cover}
                  alt={project.images[0]?.alt ?? project.title}
                  width={project.images[0]?.width ?? 1440}
                  height={project.images[0]?.height ?? 900}
                  className="block h-auto w-full object-cover"
                />
              </div>
            </ReactiveFrame>
          )}
        </div>

        {/* Team, myPart, three facts, stack as one plain line, and link */}
        <section
          aria-label="Project details"
          className="mt-12 grid grid-cols-1 gap-10 border-t pt-10 lg:mt-16 lg:grid-cols-12 lg:gap-12 lg:pt-12"
          style={{ borderColor: subtleBorder }}
        >
          <div className="flex flex-col gap-5 lg:col-span-5">
            <p className="text-[16px] leading-[1.5] opacity-90 sm:text-[17px]">
              {project.team}, {project.year}
            </p>
            <p className="text-[19px] leading-[1.5] font-medium sm:text-[21px]">
              {project.myPart}
            </p>
            <p className="text-[16px] leading-[1.5] opacity-90">
              {project.stack.join(', ')}
            </p>
            <div className="pt-2">
              <Magnetic strength={0.22}>
                <a
                  href={project.link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group press-tactile inline-flex min-h-[44px] items-center gap-2 text-[17px] font-medium"
                  style={{ color: ctaColor }}
                >
                  <span className="link-draw-always pb-0.5">{project.link.label}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1"
                    aria-hidden="true"
                  />
                </a>
              </Magnetic>
            </div>
          </div>

          {/* The list is observed, not the items: a fully clipped item never counts as in view */}
          <motion.ul
            initial={reducedMotion ? false : 'hidden'}
            whileInView="shown"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-col gap-5 lg:col-span-7"
          >
            {project.facts.map((fact, idx) => (
              <motion.li
                key={fact}
                variants={{
                  hidden: { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0.25 },
                  shown: { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 },
                }}
                transition={{
                  duration: reducedMotion ? 0 : 0.62,
                  delay: reducedMotion ? 0 : idx * 0.08,
                  ease: EASE_OUT,
                }}
                className="flex items-start gap-4 border-b pb-5 text-[18px] leading-[1.5] last:border-b-0 last:pb-0 sm:text-[19px]"
                style={{ borderColor: subtleBorder }}
              >
                <span
                  aria-hidden="true"
                  className="mt-2.5 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: ctaColor }}
                />
                <span>{fact}</span>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        {/* Big images revealing cleanly once with slight scale settle + pointer reaction */}
        {gallery.length > 0 && (
          <section aria-label="Project screenshots" className="mt-16 lg:mt-24">
            <div
              className={
                isPortraitGallery
                  ? 'grid grid-cols-2 gap-4 sm:gap-8 lg:gap-12'
                  : 'flex flex-col gap-12 lg:gap-16'
              }
            >
              {gallery.map((image) => (
                <motion.figure
                  key={image.src}
                  initial={
                    reducedMotion
                      ? false
                      : { scale: 0.96, opacity: 0.01 }
                  }
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true, amount: 0.16 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.68,
                    ease: EASE_OUT,
                  }}
                  className="flex flex-col gap-3.5"
                >
                  <ReactiveFrame maxTilt={isPortraitGallery ? 3.5 : 2}>
                    <div
                      className={`overflow-hidden border ${
                        isPortraitGallery
                          ? 'mx-auto w-full max-w-[360px] rounded-[28px]'
                          : 'rounded-2xl'
                      }`}
                      style={{ borderColor: subtleBorder }}
                    >
                      <img
                        src={image.src}
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        loading="lazy"
                        className="block h-auto w-full object-cover"
                      />
                    </div>
                  </ReactiveFrame>
                  <figcaption
                    className={`text-[15px] leading-snug sm:text-[16px] ${
                      isPortraitGallery ? 'text-center' : ''
                    }`}
                    style={{ color: project.color.ink }}
                  >
                    {image.caption}
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          </section>
        )}
      </article>

      {/* Next project handover band + quiet readable demo note at the very end */}
      <div
        className="pb-safe w-full"
        style={{
          backgroundColor: next.color.field,
          color: next.color.ink,
        }}
      >
        <a
          href={`/work/${next.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/work/${next.slug}`, { viewTransitionSlug: next.slug });
          }}
          className="group press-tactile block w-full px-5 pt-16 pb-12 transition-opacity duration-200 hover:opacity-95 sm:px-8 lg:px-12 lg:pt-20 lg:pb-14"
        >
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-6">
            <div>
              <p className="text-[15px]" style={{ color: next.color.ink }}>
                Next project
              </p>
              <p className="font-display mt-2 text-[clamp(2rem,5vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.03em]">
                {next.title}
              </p>
            </div>
            <ArrowRight
              className="h-8 w-8 shrink-0 transition-transform duration-250 ease-out group-hover:translate-x-2.5 sm:h-10 sm:w-10"
              aria-hidden="true"
            />
          </div>
        </a>

        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
          <p
            className="border-t pt-6 text-[13px] leading-relaxed"
            style={{
              borderColor:
                next.slug === 'tarumt-chatbot'
                  ? 'rgba(23,23,26,0.16)'
                  : 'rgba(255,255,255,0.18)',
              color: next.color.ink,
            }}
          >
            {PROFILE_CONFIG.demoNote}
          </p>
        </div>
      </div>
    </main>
  );
}
