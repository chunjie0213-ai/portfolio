import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_FOLLOW } from '../../lib/motion';
import { ProjectVideo } from '../ProjectVideo';
import { SceneStage } from '../SceneStage';

export function MonitorScene({ project, index }: { project: FeaturedProject; index: number }) {
  return (
    <SceneStage project={project} index={index}>
      {({ enterProgress, hasArrived, viewTransitionName, copyColumn }) => (
        <MonitorInner
          project={project}
          enterProgress={enterProgress}
          hasArrived={hasArrived}
          viewTransitionName={viewTransitionName}
          copyColumn={copyColumn}
        />
      )}
    </SceneStage>
  );
}

interface MonitorInnerProps {
  project: FeaturedProject;
  enterProgress: MotionValue<number>;
  hasArrived: boolean;
  viewTransitionName?: string;
  copyColumn: React.ReactNode;
}

function MonitorInner({
  project,
  enterProgress,
  hasArrived,
  viewTransitionName,
  copyColumn,
}: MonitorInnerProps) {
  const { reducedMotion } = useMotionPreference();

  // Pointer lean MotionValues + springs (zero per-frame setState)
  const rawHoverX = useMotionValue(0);
  const rawHoverY = useMotionValue(0);
  const hoverRx = useSpring(rawHoverX, SPRING_FOLLOW);
  const hoverRy = useSpring(rawHoverY, SPRING_FOLLOW);

  // Scroll-driven swing-in + straightening combined smoothly with live pointer lean
  const smoothEnter = useSpring(enterProgress, { stiffness: 160, damping: 28 });

  const rotateY = useTransform([smoothEnter, hoverRy], ([p, hy]: number[]) => {
    if (reducedMotion) return 0;
    const eased = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3);
    return (1 - eased) * -24 + hy * eased;
  });

  const rotateX = useTransform([smoothEnter, hoverRx], ([p, hx]: number[]) => {
    if (reducedMotion) return 0;
    const eased = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3);
    return (1 - eased) * 11 + hx * eased;
  });

  const rotateZ = useTransform(smoothEnter, (p) => {
    if (reducedMotion) return 0;
    const eased = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3);
    return (1 - eased) * -1.8;
  });

  const scale = useTransform(smoothEnter, (p) => {
    if (reducedMotion) return 1;
    const eased = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3);
    return 0.9 + eased * 0.1;
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawHoverY.set(nx * 7.5);
    rawHoverX.set(-ny * 4.5);
  };

  const handlePointerLeave = () => {
    rawHoverX.set(0);
    rawHoverY.set(0);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex min-h-[100svh] w-full items-center px-5 py-20 sm:px-8 lg:h-[100svh] lg:px-12 lg:py-14"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Editorial Copy */}
        <div className="lg:col-span-5 lg:pr-6">{copyColumn}</div>

        {/* Sculpted Physical Monitor that swings straight, powers on, and leans toward pointer */}
        <div
          style={{ perspective: '1600px' }}
          className="flex flex-col items-center justify-center lg:col-span-7"
        >
          <motion.div
            style={{
              transformStyle: 'preserve-3d',
              rotateY,
              rotateX,
              rotateZ,
              scale,
              viewTransitionName,
            }}
            className="w-full max-w-[740px] will-change-transform"
          >
            {/* Display Enclosure */}
            <div className="relative rounded-[18px] border border-[#EEF4FF]/18 bg-[#121D30] p-2.5 shadow-[0_40px_84px_-24px_rgba(3,9,20,0.88)] sm:rounded-[22px] sm:p-3.5">
              {/* Camera dot + subtle power LED indicator */}
              <div aria-hidden="true" className="mx-auto mb-2 flex items-center justify-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#33486B]" />
                <span
                  className="h-1 w-1 rounded-full transition-colors duration-300"
                  style={{ backgroundColor: hasArrived ? '#FF8A4C' : '#243554' }}
                />
              </div>

              {/* Screen Surface with clean display power-on reveal (no scale on controls, no glass glare) */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[8px] bg-[#050C1B] sm:rounded-[10px]">
                <motion.div
                  initial={
                    reducedMotion
                      ? false
                      : { clipPath: 'inset(48% 0% 48% 0%)', opacity: 0.25 }
                  }
                  animate={
                    hasArrived
                      ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }
                      : { clipPath: 'inset(48% 0% 48% 0%)', opacity: 0.25 }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.5, delay: 0.12, ease: EASE_OUT }
                  }
                  className="h-full w-full"
                >
                  {project.video ? (
                    <ProjectVideo
                      src={project.video.src}
                      poster={project.video.poster}
                      alt={project.video.alt}
                      className="h-full w-full"
                    />
                  ) : (
                    <img
                      src={project.cover}
                      alt={project.images[0]?.alt ?? project.title}
                      width={2000}
                      height={1250}
                      className="block h-full w-full object-cover"
                    />
                  )}
                </motion.div>

                {/* Brief horizontal power-on line when screen wakes */}
                {!reducedMotion && hasArrived && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ opacity: 0.65, scaleX: 0.2 }}
                    animate={{ opacity: 0, scaleX: 1.05 }}
                    transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT }}
                    className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[2px] -translate-y-1/2 bg-[#EEF4FF]"
                  />
                )}
              </div>

              {/* Lower machined chin bar */}
              <div
                aria-hidden="true"
                className="mt-2.5 flex items-center justify-center sm:mt-3"
              >
                <span className="h-[3px] w-9 rounded-full bg-[#EEF4FF]/18" />
              </div>
            </div>

            {/* Sculpted Stand Neck + Foot */}
            <div aria-hidden="true" className="flex flex-col items-center">
              <div
                className="h-7 w-20 sm:h-9 sm:w-24"
                style={{
                  background:
                    'linear-gradient(180deg, #0D1627 0%, #1F2E49 45%, #16233A 100%)',
                  clipPath: 'polygon(14% 0%, 86% 0%, 100% 100%, 0% 100%)',
                }}
              />
              <div className="h-2.5 w-44 rounded-full border-t border-[#EEF4FF]/22 bg-[#1A2842] shadow-[0_14px_28px_rgba(2,7,18,0.8)] sm:w-56" />
            </div>
          </motion.div>

          {/* Soft ground contact shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none mt-4 h-7 w-[72%] max-w-[520px]"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(2, 7, 18, 0.62) 0%, rgba(2, 7, 18, 0.16) 52%, transparent 74%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
