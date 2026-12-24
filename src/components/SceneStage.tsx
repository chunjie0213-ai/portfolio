import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotionValue, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import { Magnetic, MaskReveal } from './MotionPrimitives';

interface SceneStageProps {
  project: FeaturedProject;
  index: number;
  isLightField?: boolean;
  children: (args: {
    enterProgress: MotionValue<number>;
    isInView: boolean;
    hasArrived: boolean;
    viewTransitionName?: string;
    onLookCloser: (e: React.MouseEvent<HTMLAnchorElement>) => void;
    copyColumn: ReactNode;
    lookCloserLink: ReactNode;
    titleElement: ReactNode;
  }) => ReactNode;
}

/**
 * Full-screen sticky stacking handover stage for each of the five featured scenes.
 * - Uses MotionValue + direct compositor DOM updates in rAF (zero React setState per frame).
 * - Plain non-sticky snap anchor sits cleanly before the sticky sheet so CSS scroll-snap
 *   glides and settles accurately without fighting sticky positioning.
 * - Next scene arrives as a rounded sheet (clip-path inset + round corners) that opens
 *   smoothly to full bleed while the previous scene sinks back and darkens.
 * - Title rises out of a mask, then the line, then the "Look closer" link.
 */
export function SceneStage({ project, index, isLightField = false, children }: SceneStageProps) {
  const { reducedMotion } = useMotionPreference();
  const { navigate, activeTransitionSlug } = useRouter();

  const anchorRef = useRef<HTMLDivElement | null>(null);
  const outerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);

  const enterProgress = useMotionValue(reducedMotion ? 1 : 0);
  const [isInView, setIsInView] = useState(false);
  const [hasArrived, setHasArrived] = useState(reducedMotion);

  // Track when this scene is actively on screen (for pausing timers + firing entrance choreography)
  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    if (reducedMotion) {
      setHasArrived(true);
    }

    if (typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      setHasArrived(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.35);
        setIsInView(visible);
        if (visible) {
          setHasArrived(true);
        }
      },
      { threshold: [0, 0.35, 0.7] }
    );
    observer.observe(outer);
    return () => observer.disconnect();
  }, [reducedMotion]);

  // Pure rAF compositor-only rounded-sheet entrance & sink-back recede (zero setState per frame!)
  useEffect(() => {
    if (reducedMotion) {
      enterProgress.set(1);
      if (innerRef.current) {
        innerRef.current.style.transform = '';
        innerRef.current.style.clipPath = '';
      }
      if (scrimRef.current) {
        scrimRef.current.style.opacity = '0';
      }
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const anchor = anchorRef.current;
      const outer = outerRef.current;
      const inner = innerRef.current;
      const scrim = scrimRef.current;
      if (!anchor || !outer || !inner) return;

      const vh = window.innerHeight || 900;
      const anchorTop = anchor.getBoundingClientRect().top;

      // 0 when scene top is at bottom of viewport -> 1 when scene reaches top of viewport
      const enter = Math.max(0, Math.min(1, 1 - anchorTop / vh));
      enterProgress.set(enter);

      const isDesktop = window.innerWidth >= 1024;

      // Incoming rounded sheet that opens to full bleed as it reaches top (desktop only, compositor clip-path)
      if (isDesktop && enter > 0.01 && enter < 0.992) {
        const openT = Math.min(1, Math.max(0, (enter - 0.12) / 0.84));
        const easedOpen = 1 - Math.pow(1 - openT, 3);
        const insetX = (1 - easedOpen) * 26;
        const radius = (1 - easedOpen) * 32;
        inner.style.clipPath = `inset(0px ${insetX.toFixed(1)}px 0px ${insetX.toFixed(1)}px round ${radius.toFixed(1)}px ${radius.toFixed(1)}px 0px 0px)`;
      } else {
        inner.style.clipPath = '';
      }

      // Sink back and darken as the NEXT scene's anchor rises over this scene
      const nextAnchor = outer.nextElementSibling as HTMLElement | null;
      if (isDesktop && nextAnchor && nextAnchor.hasAttribute('data-scene-anchor')) {
        const nextTop = nextAnchor.getBoundingClientRect().top;
        const cover = Math.max(0, Math.min(1, 1 - nextTop / vh));
        const scale = 1 - cover * 0.065;
        const shiftY = -cover * 28;
        inner.style.transform =
          cover > 0.002 ? `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})` : '';
        if (scrim) {
          scrim.style.opacity = (cover * 0.42).toFixed(3);
        }
      } else {
        inner.style.transform = '';
        if (scrim) scrim.style.opacity = '0';
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [reducedMotion, enterProgress]);

  const handleLookCloser = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(`/work/${project.slug}`, { viewTransitionSlug: project.slug });
  };

  const isTransitioning = activeTransitionSlug === project.slug;
  const visualTransitionName = isTransitioning ? `work-visual-${project.slug}` : undefined;
  const titleTransitionName = isTransitioning ? `work-title-${project.slug}` : undefined;

  const titleElement = (
    <MaskReveal active={hasArrived} delay={0.04}>
      <h2
        className="font-display w-fit text-[clamp(2.35rem,4.75vw,4.65rem)] leading-[0.99] font-bold tracking-[-0.035em]"
        style={{
          color: project.color.ink,
          viewTransitionName: titleTransitionName,
        }}
      >
        {project.title}
      </h2>
    </MaskReveal>
  );

  const lookCloserLink = (
    <MaskReveal active={hasArrived} delay={0.22}>
      <Magnetic strength={0.22}>
        <a
          href={`/work/${project.slug}`}
          onClick={handleLookCloser}
          className="group press-tactile inline-flex min-h-[44px] w-fit items-center gap-2 text-[16px] font-medium sm:text-[17px]"
          style={{ color: isLightField ? project.color.ink : project.color.accent }}
        >
          <span className="link-draw-always pb-0.5">Look closer</span>
          <ArrowUpRight
            className="h-4 w-4 transition-transform duration-250 ease-out group-hover:translate-x-1 group-hover:-translate-y-1"
            aria-hidden="true"
          />
        </a>
      </Magnetic>
    </MaskReveal>
  );

  const copyColumn = (
    <div className="flex flex-col gap-4 sm:gap-5">
      {titleElement}
      <MaskReveal active={hasArrived} delay={0.13}>
        <p
          className="max-w-[34ch] text-[18px] leading-[1.45] sm:text-[21px]"
          style={{ color: project.color.ink }}
        >
          {project.line}
        </p>
      </MaskReveal>
      <div className="pt-1">{lookCloserLink}</div>
    </div>
  );

  return (
    <>
      {/* Plain non-sticky snap anchor so CSS scroll-snap settles accurately without fighting sticky */}
      <div
        ref={anchorRef}
        id={`scene-${project.slug}`}
        data-scene-anchor="true"
        aria-hidden="true"
        className="snap-scene-anchor pointer-events-none h-0 w-full"
      />
      <section
        ref={outerRef}
        data-scene-stack="true"
        data-topbar-field={project.color.field}
        data-topbar-ink={project.color.ink}
        data-topbar-theme={isLightField ? 'light' : 'dark'}
        aria-label={project.title}
        className={reducedMotion ? 'relative w-full' : 'relative w-full lg:sticky lg:top-0'}
        style={{
          zIndex: 10 + index,
          backgroundColor: 'transparent',
          color: project.color.ink,
        }}
      >
      <div
        ref={innerRef}
        className="relative min-h-[100svh] w-full overflow-x-clip will-change-transform"
        style={{
          backgroundColor: project.color.field,
          contain: 'layout paint',
        }}
      >
          {children({
            enterProgress,
            isInView,
            hasArrived,
            viewTransitionName: visualTransitionName,
            onLookCloser: handleLookCloser,
            copyColumn,
            lookCloserLink,
            titleElement,
          })}

          {/* Receding depth veil when next scene rises over this one */}
          <div
            ref={scrimRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 bg-black opacity-0"
          />
        </div>
      </section>
    </>
  );
}
