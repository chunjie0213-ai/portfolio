import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotionValue, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';
import { MaskReveal } from './MotionPrimitives';

interface SceneStageProps {
  project: FeaturedProject;
  index: number;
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
 * - The flat page colour sits inside innerRef so frosted glass
 *   surfaces always sit in the same backdrop root even while clip-path enters.
 * - Uses MotionValue + direct compositor DOM updates in rAF (zero React setState per frame).
 */
export function SceneStage({ project, index, children }: SceneStageProps) {
  const isLightField = Boolean(project.color.light);
  const { reducedMotion } = useMotionPreference();
  const { navigate, activeTransitionSlug } = useRouter();

  const anchorRef = useRef<HTMLDivElement | null>(null);
  const outerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);

  const enterProgress = useMotionValue(reducedMotion ? 1 : 0);
  const [isInView, setIsInView] = useState(false);
  const [isCovered, setIsCovered] = useState(false);
  const [hasArrived, setHasArrived] = useState(reducedMotion);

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

  // Pure rAF compositor-only rounded-sheet entrance & sink-back recede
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

      const enter = Math.max(0, Math.min(1, 1 - anchorTop / vh));
      enterProgress.set(enter);

      const isDesktop = window.innerWidth >= 1024;

      if (isDesktop && enter > 0.01 && enter < 0.992) {
        const openT = Math.min(1, Math.max(0, (enter - 0.1) / 0.86));
        const easedOpen = 1 - Math.pow(1 - openT, 3);
        const insetX = (1 - easedOpen) * 18;
        const radius = (1 - easedOpen) * 24;
        inner.style.clipPath = `inset(0px ${insetX.toFixed(1)}px 0px ${insetX.toFixed(1)}px round ${radius.toFixed(1)}px ${radius.toFixed(1)}px 0px 0px)`;
      } else {
        inner.style.clipPath = '';
      }

      const nextAnchor = outer.nextElementSibling as HTMLElement | null;
      if (isDesktop && nextAnchor && nextAnchor.hasAttribute('data-scene-anchor')) {
        const nextTop = nextAnchor.getBoundingClientRect().top;
        const cover = Math.max(0, Math.min(1, 1 - nextTop / vh));
        setIsCovered(cover > 0.55);
        const scale = 1 - cover * 0.048;
        const shiftY = -cover * 22;
        inner.style.transform =
          cover > 0.002 ? `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})` : '';
        if (scrim) {
          scrim.style.opacity = (cover * 0.36).toFixed(3);
        }
      } else {
        setIsCovered(false);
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
    <MaskReveal active={hasArrived} delay={0.05}>
      <h2
        className={`font-display w-fit text-[clamp(2.35rem,min(3.8vw,7.6svh),4.9rem)] leading-[1.08] font-light ${
          project.slug === 'tarumt-chatbot' ? 'min-[1280px]:whitespace-nowrap' : ''
        }`}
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
    <MaskReveal active={hasArrived} delay={0.2}>
      <a
        href={`/work/${project.slug}`}
        onClick={handleLookCloser}
        className="group press-tactile inline-flex min-h-[44px] w-fit items-center gap-2 text-[16px] font-medium sm:text-[17px]"
        style={{ color: project.color.accent }}
      >
        <span className="link-draw-always pb-0.5">Look closer</span>
        <ArrowUpRight
          className="h-4 w-4 transition-transform duration-250 ease-out group-hover:translate-x-1 group-hover:-translate-y-1"
          aria-hidden="true"
        />
      </a>
    </MaskReveal>
  );

  const copyColumn = (
    <div className="flex flex-col gap-4">
      {titleElement}
      <MaskReveal active={hasArrived} delay={0.13}>
        <p
          className="max-w-[34ch] text-[17px] leading-[1.48] sm:text-[19px] xl:text-[21px]"
          style={{ color: project.color.ink }}
        >
          {project.line}
        </p>
      </MaskReveal>
      <div className="pt-0.5">{lookCloserLink}</div>
    </div>
  );

  return (
    <>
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
        data-field={project.color.field}
        data-glass={isLightField ? 'light' : 'dark'}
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

          <div className="relative z-10">
            {children({
              enterProgress,
              isInView: isInView && !isCovered,
              hasArrived,
              viewTransitionName: visualTransitionName,
              onLookCloser: handleLookCloser,
              copyColumn,
              lookCloserLink,
              titleElement,
            })}
          </div>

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
