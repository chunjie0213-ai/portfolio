import { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_FOLLOW, SPRING_HEAVY, useTabVisible } from '../../lib/motion';
import { Magnetic } from '../MotionPrimitives';
import { SceneStage } from '../SceneStage';

function restingAngleFor(index: number, total: number): number {
  if (total <= 1) return 0;
  return -11 + (index / (total - 1)) * 22;
}

export function PhoneScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const tabVisible = useTabVisible();

  return (
    <SceneStage project={project} index={index}>
      {({ isInView, hasArrived, viewTransitionName, copyColumn }) => (
        <PhoneInner
          project={project}
          isInView={isInView}
          hasArrived={hasArrived}
          tabVisible={tabVisible}
          reducedMotion={reducedMotion}
          viewTransitionName={viewTransitionName}
          copyColumn={copyColumn}
        />
      )}
    </SceneStage>
  );
}

interface PhoneInnerProps {
  project: FeaturedProject;
  isInView: boolean;
  hasArrived: boolean;
  tabVisible: boolean;
  reducedMotion: boolean;
  viewTransitionName?: string;
  copyColumn: React.ReactNode;
}

function PhoneInner({
  project,
  isInView,
  hasArrived,
  tabVisible,
  reducedMotion,
  viewTransitionName,
  copyColumn,
}: PhoneInnerProps) {
  const screens = project.images;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Composed MotionValues: turnYaw (arrival + 3D screen-switch turns) + pointerYaw/Tilt + dragYaw
  const turnYaw = useMotionValue<number>(reducedMotion ? 0 : -46);
  const pointerYawRaw = useMotionValue<number>(0);
  const pointerTiltXRaw = useMotionValue<number>(0);
  const dragYawRaw = useMotionValue<number>(0);

  const smoothTurnYaw = useSpring(turnYaw, SPRING_HEAVY);
  const smoothPointerYaw = useSpring(pointerYawRaw, SPRING_FOLLOW);
  const smoothPointerTiltX = useSpring(pointerTiltXRaw, SPRING_FOLLOW);
  const smoothDragYaw = useSpring(dragYawRaw, { stiffness: 320, damping: 28 });

  // Combined 3D rotation, sliding glass highlight, and shifting ground shadow (zero per-frame setState!)
  const totalYaw = useTransform(
    [smoothTurnYaw, smoothPointerYaw, smoothDragYaw],
    ([a, b, c]: number[]) => (reducedMotion ? 0 : a + b + c)
  );
  const totalTiltX = useTransform(
    [smoothPointerTiltX, totalYaw],
    ([tx, yaw]: number[]) => (reducedMotion ? 0 : 3.5 + tx - Math.abs(yaw) * 0.05)
  );
  const shadowX = useTransform(totalYaw, [-45, 45], [46, -46]);

  const startRef = useRef<{ x: number; y: number; locked: 'none' | 'x' | 'y'; pointerId: number } | null>(null);
  const hasEnteredRef = useRef(false);

  // Turn in from the side when the scene arrives
  useEffect(() => {
    if (reducedMotion) {
      turnYaw.jump(0);
      return;
    }
    if (hasArrived && !hasEnteredRef.current) {
      hasEnteredRef.current = true;
      turnYaw.set(restingAngleFor(0, screens.length));
    }
  }, [hasArrived, reducedMotion, turnYaw, screens.length]);

  // Execute a genuine 3D physical turn (showing the metallic side edge) as screen switches
  const turnToIndex = useCallback(
    (nextIdx: number, direction: 1 | -1) => {
      const targetAngle = restingAngleFor(nextIdx, screens.length);
      if (reducedMotion) {
        setActiveIndex(nextIdx);
        turnYaw.jump(0);
        return;
      }

      const swingAngle = targetAngle + direction * 30;
      animate(turnYaw, swingAngle, {
        duration: 0.28,
        ease: EASE_OUT,
        onComplete: () => {
          setActiveIndex(nextIdx);
          turnYaw.set(targetAngle);
        },
      });
    },
    [reducedMotion, turnYaw, screens.length]
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      const next = (activeIndex + dir + screens.length) % screens.length;
      turnToIndex(next, dir);
    },
    [activeIndex, screens.length, turnToIndex]
  );

  // Auto-rotate to a new screen every 3.5s while on screen, tab visible, and not hovered/focused/dragging
  useEffect(() => {
    if (reducedMotion || !isInView || !tabVisible || isHovered || isFocused || isDragging) {
      return;
    }
    const id = window.setInterval(() => {
      setActiveIndex((curr) => {
        const next = (curr + 1) % screens.length;
        const targetAngle = restingAngleFor(next, screens.length);
        animate(turnYaw, targetAngle + 28, {
          duration: 0.28,
          ease: EASE_OUT,
          onComplete: () => {
            turnYaw.set(targetAngle);
          },
        });
        return next;
      });
    }, 3500);
    return () => window.clearInterval(id);
  }, [reducedMotion, isInView, tabVisible, isHovered, isFocused, isDragging, screens.length, turnYaw]);

  // Pointer lean across the scene (no pressing required)
  const handleScenePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerYawRaw.set(nx * 14);
    pointerTiltXRaw.set(-ny * 7);
  };

  const handleScenePointerLeave = () => {
    pointerYawRaw.set(0);
    pointerTiltXRaw.set(0);
  };

  // Bonus horizontal drag-to-turn
  const handlePhonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    startRef.current = { x: e.clientX, y: e.clientY, locked: 'none', pointerId: e.pointerId };
  };

  const handlePhonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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
      const clamped = Math.max(-150, Math.min(150, dx));
      dragYawRaw.set(clamped * 0.26);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const delta = dragYawRaw.get();
    if (start.locked === 'x') {
      if (delta < -14) step(1);
      else if (delta > 14) step(-1);
    }
    startRef.current = null;
    setIsDragging(false);
    dragYawRaw.set(0);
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

  const currentScreen = screens[activeIndex] ?? screens[0];

  return (
    <div
      onPointerMove={handleScenePointerMove}
      onPointerLeave={handleScenePointerLeave}
      className="relative flex min-h-[100svh] w-full items-center px-5 pt-20 pb-8 sm:px-8 sm:py-16 lg:h-[100svh] lg:px-12 lg:py-12"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-6 sm:gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Editorial Copy */}
        <div className="lg:col-span-5 lg:pr-4">{copyColumn}</div>

        {/* 3D CSS Sculpted Phone Stage */}
        <div className="flex flex-col items-center justify-center lg:col-span-7">
          <div
            tabIndex={0}
            role="region"
            aria-label={`mySumber phone preview, screen ${activeIndex + 1} of ${screens.length}. Hover pauses auto-turn; drag sideways or use left and right arrow keys to turn.`}
            onKeyDown={handleKeyDown}
            onPointerEnter={() => setIsHovered(true)}
            onPointerLeave={() => setIsHovered(false)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onPointerDown={handlePhonePointerDown}
            onPointerMove={handlePhonePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            style={{
              perspective: '1400px',
              touchAction: 'pan-y',
              viewTransitionName,
            }}
            className={`relative flex flex-col items-center justify-center py-4 select-none rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#CFFBF2] ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* 3D Hardware Chassis turning in from side & leaning toward pointer */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, x: 46 }}
              animate={hasArrived ? { opacity: 1, x: 0 } : { opacity: 0, x: 46 }}
              transition={reducedMotion ? { duration: 0.14 } : SPRING_HEAVY}
              style={{
                transformStyle: 'preserve-3d',
                rotateY: totalYaw,
                rotateX: totalTiltX,
              }}
              className="relative w-[min(212px,29svh)] will-change-transform sm:w-[min(254px,30svh)] lg:w-[min(292px,31.5svh)]"
            >
              {/* Layered metallic back slabs for unmistakable 3D side edge depth */}
              {!reducedMotion &&
                [1, 2, 3, 4, 5, 6].map((layer) => (
                  <div
                    key={layer}
                    aria-hidden="true"
                    style={{
                      transform: `translateZ(${-layer * 2.5}px)`,
                      backgroundColor: layer === 6 ? '#051817' : layer === 1 ? '#1E4643' : '#12312F',
                      borderColor:
                        layer === 1 ? 'rgba(207,251,242,0.34)' : 'rgba(6,27,26,0.9)',
                    }}
                    className="pointer-events-none absolute inset-0 rounded-[44px] border"
                  />
                ))}

              {/* Side Hardware Keys */}
              <div
                aria-hidden="true"
                style={{ transform: 'translateZ(-6px)' }}
                className="pointer-events-none absolute top-28 -right-[3px] h-14 w-[3px] rounded-r bg-[#2B5E5A]"
              />
              <div
                aria-hidden="true"
                style={{ transform: 'translateZ(-6px)' }}
                className="pointer-events-none absolute top-24 -left-[3px] h-9 w-[3px] rounded-l bg-[#2B5E5A]"
              />
              <div
                aria-hidden="true"
                style={{ transform: 'translateZ(-6px)' }}
                className="pointer-events-none absolute top-36 -left-[3px] h-9 w-[3px] rounded-l bg-[#2B5E5A]"
              />

              {/* Front Bezel */}
              <div className="relative overflow-hidden rounded-[44px] border-[2px] border-[#CFFBF2]/32 bg-[#0C1918] p-[11px]">
                <div className="relative aspect-[900/1948] w-full overflow-hidden rounded-[34px] bg-[#0B2D2A]">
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
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out"
                      style={{ opacity: i === activeIndex ? 1 : 0 }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Shifting Ground Contact Shadow */}
            <motion.div
              aria-hidden="true"
              style={{
                x: reducedMotion ? 0 : shadowX,
                background:
                  'radial-gradient(ellipse at center, rgba(3, 27, 25, 0.56) 0%, rgba(3, 27, 25, 0.16) 52%, transparent 74%)',
              }}
              className="pointer-events-none mt-2.5 h-6 w-[min(196px,26svh)] sm:mt-3.5 sm:h-7 sm:w-[min(244px,28svh)]"
            />
          </div>

          {/* Screen controls (all >= 48x48px) */}
          <div className="mt-1 flex items-center gap-1.5 sm:mt-2 sm:gap-2">
            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Turn phone to previous screen"
                className="press-tactile inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#F1FFFC]/35 text-[#F1FFFC] transition-colors duration-150 hover:border-[#CFFBF2]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            </Magnetic>

            <div className="flex items-center">
              {screens.map((img, i) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => turnToIndex(i, i >= activeIndex ? 1 : -1)}
                  aria-label={`Show screen ${i + 1} of ${screens.length}: ${img.caption}`}
                  aria-current={i === activeIndex ? 'true' : undefined}
                  className="press-tactile inline-flex h-12 w-12 items-center justify-center"
                >
                  <span
                    className="block rounded-full transition-all duration-250"
                    style={{
                      width: i === activeIndex ? 22 : 8,
                      height: 8,
                      backgroundColor:
                        i === activeIndex ? '#CFFBF2' : 'rgba(241, 255, 252, 0.38)',
                    }}
                  />
                </button>
              ))}
            </div>

            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Turn phone to next screen"
                className="press-tactile inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#F1FFFC]/35 text-[#F1FFFC] transition-colors duration-150 hover:border-[#CFFBF2]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </Magnetic>
          </div>
          <span className="sr-only" aria-live="polite">
            {currentScreen.caption}
          </span>
        </div>
      </div>
    </div>
  );
}
