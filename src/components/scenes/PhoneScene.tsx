import { useCallback, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { SceneStage } from '../SceneStage';

export function PhoneScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const screens = project.images;
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragDeltaX, setDragDeltaX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startRef = useRef<{ x: number; y: number; locked: 'none' | 'x' | 'y'; pointerId: number } | null>(null);

  const step = useCallback(
    (dir: 1 | -1) => {
      setActiveIndex((prev) => (prev + dir + screens.length) % screens.length);
    },
    [screens.length]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    startRef.current = { x: e.clientX, y: e.clientY, locked: 'none', pointerId: e.pointerId };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (start.locked === 'none') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dx) >= Math.abs(dy)) {
        start.locked = 'x';
        setIsDragging(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } else {
        start.locked = 'y';
        return;
      }
    }

    if (start.locked === 'x') {
      // Clamp visual turn to feel physical and springy
      const clamped = Math.max(-160, Math.min(160, dx));
      setDragDeltaX(clamped);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    if (start.locked === 'x') {
      if (dragDeltaX < -58) {
        step(1);
      } else if (dragDeltaX > 58) {
        step(-1);
      }
    }
    startRef.current = null;
    setIsDragging(false);
    setDragDeltaX(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  // Resting sculptural yaw shifts gently per screen so turning feels genuinely 3D
  const restingAngles = [-11, -4, 4, 11];
  const baseYaw = reducedMotion ? 0 : restingAngles[activeIndex % restingAngles.length];
  const liveYaw = reducedMotion ? 0 : baseYaw + dragDeltaX * 0.24;
  const liveTiltX = reducedMotion ? 0 : 3.5 - Math.abs(liveYaw) * 0.06;
  const glareOffset = -liveYaw * 2.2;
  const shadowShift = -liveYaw * 1.4;

  const currentScreen = screens[activeIndex] ?? screens[0];

  return (
    <SceneStage project={project} index={index}>
      {({ viewTransitionName, lookCloserLink, titleElement }) => (
        <div className="relative flex min-h-[100svh] w-full items-center px-5 pt-20 pb-8 sm:px-8 sm:py-24 lg:px-12">
          <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-6 sm:gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Editorial Copy */}
            <div className="flex flex-col gap-3.5 sm:gap-5 lg:col-span-5 lg:pr-4">
              {titleElement}
              <p
                className="max-w-[34ch] text-[18px] leading-[1.45] sm:text-[21px]"
                style={{ color: project.color.ink }}
              >
                {project.line}
              </p>
              <div className="pt-1">{lookCloserLink}</div>
            </div>

            {/* 3D CSS Sculpted Phone Stage */}
            <div className="flex flex-col items-center justify-center lg:col-span-7">
              <div
                tabIndex={0}
                role="region"
                aria-label={`mySumber phone preview, screen ${activeIndex + 1} of ${screens.length}. Drag sideways or use left and right arrow keys to turn.`}
                onKeyDown={handleKeyDown}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                style={{
                  perspective: '1400px',
                  touchAction: 'pan-y',
                  viewTransitionName,
                }}
                className={`relative flex flex-col items-center justify-center py-4 select-none rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#A7F3E4] ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                {/* 3D Hardware Chassis */}
                <div
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: `rotateY(${liveYaw.toFixed(2)}deg) rotateX(${liveTiltX.toFixed(2)}deg)`,
                    transition: isDragging
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className="relative w-[212px] sm:w-[276px] lg:w-[306px]"
                >
                  {/* Layered back thickness slabs for tangible physical side depth */}
                  {!reducedMotion &&
                    [1, 2, 3, 4, 5].map((layer) => (
                      <div
                        key={layer}
                        aria-hidden="true"
                        style={{
                          transform: `translateZ(${-layer * 2.4}px)`,
                          backgroundColor: layer === 5 ? '#061B1A' : '#133130',
                          borderColor: layer === 1 ? 'rgba(167,243,228,0.28)' : 'rgba(6,27,26,0.9)',
                        }}
                        className="pointer-events-none absolute inset-0 rounded-[44px] border"
                      />
                    ))}

                  {/* Side Hardware Buttons */}
                  <div
                    aria-hidden="true"
                    style={{ transform: 'translateZ(-5px)' }}
                    className="pointer-events-none absolute top-28 -right-[3px] h-14 w-[3px] rounded-r bg-[#234E4B]"
                  />
                  <div
                    aria-hidden="true"
                    style={{ transform: 'translateZ(-5px)' }}
                    className="pointer-events-none absolute top-24 -left-[3px] h-9 w-[3px] rounded-l bg-[#234E4B]"
                  />
                  <div
                    aria-hidden="true"
                    style={{ transform: 'translateZ(-5px)' }}
                    className="pointer-events-none absolute top-36 -left-[3px] h-9 w-[3px] rounded-l bg-[#234E4B]"
                  />

                  {/* Front Face Bezel */}
                  <div className="relative overflow-hidden rounded-[44px] border-[2px] border-[#A7F3E4]/35 bg-[#0C1918] p-[11px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]">
                    {/* Inner Display */}
                    <div className="relative aspect-[900/1948] w-full overflow-hidden rounded-[34px] bg-[#0B2D2A]">
                      {/* Minimal Speaker / Camera Island */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-2.5 left-1/2 z-20 h-[20px] w-[76px] -translate-x-1/2 rounded-full bg-[#091312]"
                      />

                      {screens.map((img, i) => (
                        <img
                          key={img.src}
                          src={img.src}
                          alt={img.alt}
                          width={img.width}
                          height={img.height}
                          draggable={false}
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-250 ease-out"
                          style={{
                            opacity: i === activeIndex ? 1 : 0,
                          }}
                        />
                      ))}

                      {/* Dynamic Glass Specular Highlight tied to rotation */}
                      {!reducedMotion && (
                        <div
                          aria-hidden="true"
                          style={{
                            transform: `translate3d(${glareOffset.toFixed(1)}px, 0, 0) skewX(-16deg)`,
                            transition: isDragging ? 'none' : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                            background:
                              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 48%, transparent 100%)',
                          }}
                          className="pointer-events-none absolute inset-y-0 left-1/4 z-10 w-1/2"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Soft Contact Shadow underneath the phone */}
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${shadowShift.toFixed(1)}px, 0, 0)`,
                    transition: isDragging ? 'none' : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                    background:
                      'radial-gradient(ellipse at center, rgba(3, 27, 25, 0.56) 0%, rgba(3, 27, 25, 0.16) 52%, transparent 74%)',
                  }}
                  className="pointer-events-none mt-3 h-7 w-[200px] sm:mt-5 sm:h-8 sm:w-[260px]"
                />
              </div>

              {/* Screen controls: arrows + 4 accessible screen buttons (all >= 48px touch target) */}
              <div className="mt-1 flex items-center gap-1.5 sm:mt-2 sm:gap-2">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Turn phone to previous screen"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#F1FFFC]/35 text-[#F1FFFC] transition-transform duration-150 hover:scale-105 hover:border-[#A7F3E4] active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="flex items-center">
                  {screens.map((img, i) => (
                    <button
                      key={img.src}
                      type="button"
                      onClick={() => setActiveIndex(i)}
                      aria-label={`Show screen ${i + 1} of ${screens.length}: ${img.caption}`}
                      aria-current={i === activeIndex ? 'true' : undefined}
                      className="inline-flex h-12 w-12 items-center justify-center"
                    >
                      <span
                        className="block rounded-full transition-transform duration-200"
                        style={{
                          width: i === activeIndex ? 20 : 8,
                          height: 8,
                          backgroundColor: i === activeIndex ? '#A7F3E4' : 'rgba(241, 255, 252, 0.38)',
                        }}
                      />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Turn phone to next screen"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#F1FFFC]/35 text-[#F1FFFC] transition-transform duration-150 hover:scale-105 hover:border-[#A7F3E4] active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <span className="sr-only" aria-live="polite">
                {currentScreen.caption}
              </span>
            </div>
          </div>
        </div>
      )}
    </SceneStage>
  );
}
