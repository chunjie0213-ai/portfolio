import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { nextFeatured, PROFILE_CONFIG, type FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import { EASE_OUT } from '../lib/motion';
import { MaskReveal } from './MotionPrimitives';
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

  const isLightField = Boolean(project.color.light);
  const subtleBorder = isLightField ? 'rgba(29,29,31,0.14)' : 'rgba(255,255,255,0.16)';
  const ctaColor = project.color.accent;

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

  // Where the video is the first picture (ConstructGuard), it sits on top.
  // Where the video is later in the story (MYLawatan map), the cover sits on top and the video plays at its own place in the gallery.
  const videoIsTop = Boolean(project.video && project.video.poster === project.cover);
  const heroImage = videoIsTop && project.video ? project.video.poster : project.cover;
  const gallery = project.images.filter((image) => image.src !== heroImage);

  return (
    <main
      data-topbar-field={project.color.field}
      data-topbar-ink={project.color.ink}
      data-topbar-theme={isLightField ? 'light' : 'dark'}
      data-field={project.color.field}
      data-glass={isLightField ? 'light' : 'dark'}
      className="relative min-h-[100svh] w-full overflow-x-clip"
      style={{
        backgroundColor: project.color.field,
        color: project.color.ink,
      }}
    >

      <article className="page-edge-left page-edge-right relative z-10 pt-24 pb-20 lg:pt-28 lg:pb-24">
        {/* Glass Back button */}
        <div className="mb-8">
          <a
            href={`/#scene-${project.slug}`}
            onClick={(e) => {
              e.preventDefault();
              navigate('/', { hash: `scene-${project.slug}`, viewTransitionSlug: project.slug });
            }}
            className={`glass-control press-tactile group inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[15px] font-medium ${
              isLightField ? '' : 'glass-dark'
            }`}
            style={{ color: project.color.ink }}
          >
            <ArrowLeft
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
              aria-hidden="true"
            />
            <span>Back</span>
          </a>
        </div>

        {/* 1. What it is */}
        <header className="max-w-[980px]">
          <MaskReveal delay={0.0}>
            <p className="mb-3 text-[16px]" style={{ color: ctaColor }}>
              {project.team}, {project.year}
            </p>
          </MaskReveal>
          <MaskReveal delay={0.05}>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display w-fit text-[clamp(2.5rem,5.8vw,5.4rem)] leading-[1.06] font-light focus:outline-none"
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
              className="mt-5 max-w-[44ch] text-[20px] leading-[1.42] sm:text-[24px]"
              style={{ color: project.color.ink }}
            >
              {project.line}
            </p>
          </MaskReveal>
        </header>

        {/* Top visual (sharp, opaque, whole) */}
        <div className="mt-10 lg:mt-14" style={{ viewTransitionName: visualTransitionName }}>
          {project.scene === 'board' ? (
            <div
              className="overflow-hidden rounded-[22px] border"
              style={{ borderColor: subtleBorder }}
            >
              <BoardInspector
                mode="contain-band"
                autoSweepActive
                className="aspect-[16/10] w-full"
              />
            </div>
          ) : videoIsTop && project.video ? (
            <div
              className="overflow-hidden rounded-[22px] border shadow-[0_32px_70px_-24px_rgba(0,0,0,0.45)]"
              style={{ borderColor: subtleBorder }}
            >
              <ProjectVideo
                src={project.video.src}
                poster={project.video.poster}
                alt={project.video.alt}
                className="aspect-[16/10] w-full"
              />
            </div>
          ) : isPortraitGallery ? (
            <div className="flex justify-center py-4">
              <div
                className="w-[260px] overflow-hidden rounded-[34px] border-2 shadow-[0_32px_70px_-24px_rgba(0,0,0,0.45)] sm:w-[300px]"
                style={{ borderColor: subtleBorder }}
              >
                <img
                  src={project.cover}
                  alt={project.images[0]?.alt ?? project.title}
                  width={900}
                  height={1948}
                  className="block h-auto w-full object-contain"
                />
              </div>
            </div>
          ) : (
            <div
              className="overflow-hidden rounded-[22px] border shadow-[0_32px_70px_-24px_rgba(0,0,0,0.28)]"
              style={{ borderColor: subtleBorder }}
            >
              <img
                src={project.cover}
                alt={project.images[0]?.alt ?? project.title}
                width={project.images[0]?.width ?? 2000}
                height={project.images[0]?.height ?? 1250}
                className="block h-auto w-full object-contain"
              />
            </div>
          )}
        </div>

        {/* 2. What I did + 3. Proof */}
        <section
          aria-label="Project details"
          className={`glass-panel mt-12 grid grid-cols-1 gap-10 rounded-[26px] p-6 sm:p-8 lg:mt-16 lg:grid-cols-12 lg:gap-12 lg:p-10 ${
            isLightField ? '' : 'glass-dark'
          }`}
        >
          <div className="flex flex-col gap-5 lg:col-span-5">
            <span className="text-[16px]">My contribution</span>
            <p className="text-[19px] leading-[1.5] font-medium sm:text-[22px]">
              {project.myPart}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="glass-inset rounded-full px-3.5 py-1 text-[14px]"
                >
                  {tech}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <a
                href={project.link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-inset press-tactile group inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[16px] font-medium"
                style={{ color: ctaColor }}
              >
                <span>{project.link.label}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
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
                className="flex items-baseline gap-4 border-b pb-5 text-[18px] leading-[1.5] last:border-b-0 last:pb-0 sm:text-[19px]"
                style={{ borderColor: subtleBorder }}
              >
                <span
                  aria-hidden="true"
                  className="tabular-nums shrink-0 text-[13px]"
                  style={{ color: ctaColor }}
                >
                  0{idx + 1}
                </span>
                <span>{fact}</span>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        {/* 4. More pictures in story order (video renders at its own place when not on top) */}
        {gallery.length > 0 && (
          <section aria-label="Project screenshots" className="mt-16 lg:mt-20">
            <div
              className={
                isPortraitGallery
                  ? 'grid grid-cols-2 gap-4 sm:gap-8 lg:gap-12'
                  : 'flex flex-col gap-12 lg:gap-16'
              }
            >
              {gallery.map((image) => {
                const isInlineVideo = Boolean(
                  !videoIsTop && project.video && image.src === project.video.poster
                );
                return (
                  <motion.figure
                    key={image.src}
                    initial={reducedMotion ? false : { scale: 0.97, opacity: 0.01 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.16 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.68,
                      ease: EASE_OUT,
                    }}
                    className="flex flex-col gap-3.5"
                  >
                    <div
                      className={`overflow-hidden border ${
                        isPortraitGallery
                          ? 'mx-auto w-full max-w-[360px] rounded-[28px]'
                          : 'rounded-[22px]'
                      }`}
                      style={{ borderColor: subtleBorder }}
                    >
                      {isInlineVideo && project.video ? (
                        <ProjectVideo
                          src={project.video.src}
                          poster={project.video.poster}
                          alt={project.video.alt}
                          className="aspect-[16/10] w-full"
                        />
                      ) : (
                        <img
                          src={image.src}
                          alt={image.alt}
                          width={image.width}
                          height={image.height}
                          loading="lazy"
                          className="block h-auto w-full object-contain"
                        />
                      )}
                    </div>
                    <figcaption
                      className={`text-[15px] leading-snug sm:text-[16px] ${
                        isPortraitGallery ? 'text-center' : ''
                      }`}
                      style={{ color: project.color.ink }}
                    >
                      {image.caption}
                    </figcaption>
                  </motion.figure>
                );
              })}
            </div>
          </section>
        )}
      </article>

      {/* Next project handover band + quiet readable demo note */}
      <div
        className="pb-safe relative z-10 w-full overflow-hidden"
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
          className="group press-tactile page-edge-left page-edge-right relative z-10 block w-full pt-16 pb-12 transition-opacity duration-200 hover:opacity-95 lg:pt-20 lg:pb-14"
        >
          <div className="flex items-center justify-between gap-6">
            <div>
              <p className="text-[16px]" style={{ color: next.color.ink }}>
                Next project
              </p>
              <p className="font-display mt-2 text-[clamp(2rem,5vw,4.5rem)] leading-[1.02] font-light">
                {next.title}
              </p>
            </div>
            <ArrowRight
              className="h-8 w-8 shrink-0 transition-transform duration-250 ease-out group-hover:translate-x-2.5 sm:h-10 sm:w-10"
              aria-hidden="true"
            />
          </div>
        </a>

        <div className="page-edge-left page-edge-right relative z-10">
          <p
            className="border-t pt-6 text-[13px] leading-relaxed"
            style={{
              borderColor:
                next.color.light
                  ? 'rgba(29,29,31,0.16)'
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
