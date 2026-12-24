import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';

interface SceneStageProps {
  project: FeaturedProject;
  index: number;
  isLightField?: boolean;
  children: (args: {
    enterProgress: number;
    viewTransitionName?: string;
    onLookCloser: (e: React.MouseEvent<HTMLAnchorElement>) => void;
    lookCloserLink: ReactNode;
    titleElement: ReactNode;
  }) => ReactNode;
}

/**
 * Full-screen sticky stacking handover wrapper for each of the five featured scenes.
 * - As the next scene rises over this one, this scene subtly recedes (scale + dim scrim)
 *   using compositor-only transform and opacity.
 * - Tracks `enterProgress` (0 when entering from bottom -> 1 when centered in viewport)
 *   so objects like the ConstructGuard monitor can straighten smoothly as they arrive.
 */
export function SceneStage({ project, index, isLightField = false, children }: SceneStageProps) {
  const { reducedMotion } = useMotionPreference();
  const { navigate, activeTransitionSlug } = useRouter();
  const outerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const [enterProgress, setEnterProgress] = useState(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      setEnterProgress(1);
      if (innerRef.current) {
        innerRef.current.style.transform = '';
      }
      if (scrimRef.current) {
        scrimRef.current.style.opacity = '0';
      }
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const outer = outerRef.current;
      const inner = innerRef.current;
      const scrim = scrimRef.current;
      if (!outer || !inner) return;

      const rect = outer.getBoundingClientRect();
      const vh = window.innerHeight || 900;

      // 0 when section top is at bottom of viewport -> 1 when top reaches top of viewport
      const enter = Math.max(0, Math.min(1, 1 - rect.top / vh));
      setEnterProgress((prev) => (Math.abs(prev - enter) > 0.004 ? enter : prev));

      // Recede smoothly as the next stacked scene slides over this one (desktop sticky only)
      const isDesktopSticky = window.innerWidth >= 1024;
      const nextEl = outer.nextElementSibling as HTMLElement | null;
      if (isDesktopSticky && nextEl && nextEl.hasAttribute('data-scene-stack')) {
        const nextRect = nextEl.getBoundingClientRect();
        const cover = Math.max(0, Math.min(1, 1 - nextRect.top / vh));
        const scale = 1 - cover * 0.055;
        const shiftY = -cover * 24;
        inner.style.transform =
          cover > 0.002 ? `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})` : '';
        if (scrim) {
          scrim.style.opacity = (cover * 0.34).toFixed(3);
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
  }, [reducedMotion]);

  const handleLookCloser = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(`/work/${project.slug}`, { viewTransitionSlug: project.slug });
  };

  const isTransitioning = activeTransitionSlug === project.slug;
  const visualTransitionName = isTransitioning ? `work-visual-${project.slug}` : undefined;
  const titleTransitionName = isTransitioning ? `work-title-${project.slug}` : undefined;

  const titleElement = (
    <h2
      className="font-display w-fit text-[clamp(2.35rem,4.75vw,4.65rem)] leading-[0.99] font-bold tracking-[-0.035em]"
      style={{
        color: project.color.ink,
        viewTransitionName: titleTransitionName,
      }}
    >
      {project.title}
    </h2>
  );

  const lookCloserLink = (
    <a
      href={`/work/${project.slug}`}
      onClick={handleLookCloser}
      className="group inline-flex min-h-[44px] w-fit items-center gap-2 text-[16px] font-medium transition-opacity duration-200 hover:opacity-80 sm:text-[17px]"
      style={{ color: isLightField ? project.color.ink : project.color.accent }}
    >
      <span
        className="border-b-[1.5px] pb-0.5 transition-colors duration-200"
        style={{ borderColor: 'currentColor' }}
      >
        Look closer
      </span>
      <ArrowUpRight
        className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        aria-hidden="true"
      />
    </a>
  );

  return (
    <section
      ref={outerRef}
      id={`scene-${project.slug}`}
      data-scene-stack="true"
      data-topbar-field={project.color.field}
      data-topbar-ink={project.color.ink}
      data-topbar-theme={isLightField ? 'light' : 'dark'}
      aria-label={project.title}
      className={reducedMotion ? 'relative w-full' : 'relative w-full lg:sticky lg:top-0'}
      style={{
        zIndex: 10 + index,
        backgroundColor: project.color.field,
        color: project.color.ink,
      }}
    >
      <div
        ref={innerRef}
        className="relative min-h-[100svh] w-full overflow-x-clip will-change-transform"
        style={{
          backgroundColor: project.color.field,
          boxShadow: index > 0 ? '0 -24px 64px -20px rgba(0, 0, 0, 0.35)' : undefined,
        }}
      >
        {children({
          enterProgress,
          viewTransitionName: visualTransitionName,
          onLookCloser: handleLookCloser,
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
  );
}
