import { useState } from 'react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { ProjectVideo } from '../ProjectVideo';
import { SceneStage } from '../SceneStage';

export function MonitorScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const [hoverTilt, setHoverTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setHoverTilt({ x: -ny * 3.5, y: nx * 4.5 });
  };

  const handlePointerLeave = () => {
    setHoverTilt({ x: 0, y: 0 });
  };

  return (
    <SceneStage project={project} index={index}>
      {({ enterProgress, viewTransitionName, lookCloserLink, titleElement }) => {
        // Eased arrival: monitor begins at a pronounced 3D angle and straightens cleanly into centre
        const eased = reducedMotion ? 1 : 1 - Math.pow(1 - Math.min(1, enterProgress * 1.15), 3);
        const angleY = (1 - eased) * -22 + hoverTilt.y * eased;
        const angleX = (1 - eased) * 11 + hoverTilt.x * eased;
        const angleZ = (1 - eased) * -1.8;
        const scale = 0.9 + eased * 0.1;

        return (
          <div className="relative flex min-h-[100svh] w-full items-center px-5 py-24 sm:px-8 lg:px-12">
            <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
              {/* Editorial Copy */}
              <div className="flex flex-col gap-5 lg:col-span-5 lg:pr-6">
                {titleElement}
                <p
                  className="max-w-[34ch] text-[18px] leading-[1.45] sm:text-[21px]"
                  style={{ color: project.color.ink }}
                >
                  {project.line}
                </p>
                <div className="pt-1">{lookCloserLink}</div>
              </div>

              {/* Physical Sculpted Monitor that straightens into view */}
              <div
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                style={{ perspective: '1600px' }}
                className="flex flex-col items-center justify-center lg:col-span-7"
              >
                <div
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: `rotateY(${angleY.toFixed(2)}deg) rotateX(${angleX.toFixed(2)}deg) rotateZ(${angleZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
                    transition:
                      hoverTilt.x !== 0 || hoverTilt.y !== 0
                        ? 'transform 180ms ease-out'
                        : 'transform 120ms linear',
                    viewTransitionName,
                  }}
                  className="w-full max-w-[740px]"
                >
                  {/* Display Enclosure */}
                  <div className="relative rounded-[18px] border border-[#EEF4FF]/18 bg-[#121D30] p-2.5 shadow-[0_38px_80px_-24px_rgba(3,9,20,0.85),inset_0_1px_0_rgba(238,244,255,0.22)] sm:rounded-[22px] sm:p-3.5">
                    {/* Subtle webcam dot */}
                    <div
                      aria-hidden="true"
                      className="mx-auto mb-2 h-1.5 w-1.5 rounded-full bg-[#33486B]"
                    />

                    {/* Real Product Video / Screen */}
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-[8px] bg-[#071022] sm:rounded-[10px]">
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
                    </div>

                    {/* Machined lower chin accent */}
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
                </div>

                {/* Soft ground contact shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none mt-4 h-7 w-[72%] max-w-[520px]"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(2, 7, 18, 0.6) 0%, rgba(2, 7, 18, 0.16) 52%, transparent 74%)',
                  }}
                />
              </div>
            </div>
          </div>
        );
      }}
    </SceneStage>
  );
}
