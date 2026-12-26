import { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { SPRING_HEAVY, useTabVisible } from '../../lib/motion';
import { Curtain } from '../Curtain';
import { GlassSegmented } from '../GlassSegmented';
import { SceneStage } from '../SceneStage';
import { WaterWorld } from '../worlds/WaterWorld';

const SCREEN_SPEC = [
  { file: 'mysumber-home.webp', label: 'Home' },
  { file: 'mysumber-water-usage.webp', label: 'Monthly use' },
  { file: 'mysumber-admin-home.webp', label: 'Admin' },
];

function restingAngleFor(index: number, total: number): number {
  if (total <= 1) return 0;
  return -9 + (index / (total - 1)) * 18;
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
  const screens = SCREEN_SPEC.map((spec) => ({
    ...spec,
    image: project.images.find((img) => img.src.endsWith(spec.file)) ?? project.images[0],
  }));
  const homeIndex = 0;
  const adminIndex = 2;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [paused, setPaused] = useState(false);
  const [use, setUse] = useState(46);

  const turnYaw = useMotionValue<number>(reducedMotion ? 0 : -36);
  const dragYawRaw = useMotionValue<number>(0);

  const smoothTurnYaw = useSpring(turnYaw, SPRING_HEAVY);
  const smoothDragYaw = useSpring(dragYawRaw, { stiffness: 320, damping: 28 });

  const totalYaw = useTransform(
    [smoothTurnYaw, smoothDragYaw],
    ([a, b]: number[]) => (reducedMotion ? 0 : a + b)
  );
  const totalTiltX = useTransform(totalYaw, (yaw) =>
    reducedMotion ? 0 : 2.5 - Math.abs(yaw) * 0.04
  );
  const shadowX = useTransform(totalYaw, [-40, 40], [38, -38]);

  const startRef = useRef<{ x: number; y: number; locked: 'none' | 'x' | 'y'; pointerId: number } | null>(null);
  const hasEnteredRef = useRef(false);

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

  const turnToIndex = useCallback(
    (nextIdx: number) => {
      const targetAngle = restingAngleFor(nextIdx, screens.length);
      setActiveIndex(nextIdx);
      if (reducedMotion) {
        turnYaw.jump(0);
        return;
      }
      turnYaw.set(targetAngle);
    },
    [reducedMotion, turnYaw, screens.length]
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      const next = (activeIndex + dir + screens.length) % screens.length;
      turnToIndex(next);
    },
    [activeIndex, screens.length, turnToIndex]
  );

  useEffect(() => {
    if (reducedMotion || paused || !isInView || !tabVisible || isHovered || isFocused || isDragging) {
      return;
    }
    const id = window.setInterval(() => {
      setActiveIndex((curr) => {
        const next = (curr + 1) % screens.length;
        turnYaw.set(restingAngleFor(next, screens.length));
        return next;
      });
    }, 5200);
    return () => window.clearInterval(id);
  }, [reducedMotion, paused, isInView, tabVisible, isHovered, isFocused, isDragging, screens.length, turnYaw]);

  // Cause -> Effect: normal reading shows Home ("My Usage vs Selangor"); crossing into odd flips to Admin (anomaly queue)
  const handleUsageStateChange = useCallback(
    (isOdd: boolean) => {
      setPaused(true);
      turnToIndex(isOdd ? adminIndex : homeIndex);
    },
    [turnToIndex]
  );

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
      dragYawRaw.set(clamped * 0.22);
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
    <div className="page-edge-left page-edge-right relative flex min-h-[100svh] w-full items-center pt-24 pb-24 lg:h-[100svh] lg:pt-22 lg:pb-8">
      {/* The page holds the water: the slider moves the surface */}
      <WaterWorld active={isInView} still={reducedMotion} level={use} odd={use > ODD_THRESHOLD} />
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left column on shared baseline grid */}
        <div className="flex flex-col gap-7 lg:col-span-6 lg:gap-8">
          {copyColumn}

          <div className="flex flex-wrap items-center gap-2.5">
            <GlassSegmented
              id="mysumber-screens"
              label="mySumber screens"
              options={screens.map((s) => s.label)}
              activeIndex={activeIndex}
              onChange={(i) => {
                setPaused(true);
                turnToIndex(i);
              }}
            />
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play phone screens' : 'Pause phone screens'}
              className="glass-control press-tactile inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[#1D1D1F]"
            >
              {paused ? (
                <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <UsageCheck use={use} setUse={setUse} onStateChange={handleUsageStateChange} />
        </div>

        {/* Right 3D Sculpted Phone Stage */}
        <div className="flex flex-col items-center justify-center lg:col-span-6">
          <div
            tabIndex={0}
            role="region"
            aria-label={`mySumber phone preview, screen ${activeIndex + 1} of ${screens.length}. Use buttons or left and right arrow keys to switch screens.`}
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
            className={`relative flex flex-col items-center justify-center rounded-3xl py-3 select-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#0F766E] ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <motion.div
              initial={reducedMotion ? false : { x: 32 }}
              animate={hasArrived ? { x: 0 } : { x: 32 }}
              transition={reducedMotion ? { duration: 0.14 } : SPRING_HEAVY}
              style={{
                transformStyle: 'preserve-3d',
                rotateY: totalYaw,
                rotateX: totalTiltX,
              }}
              className="relative w-[min(230px,31svh)] will-change-transform sm:w-[min(254px,30svh)] lg:w-[min(360px,34svh)]"
            >
              {!reducedMotion &&
                [1, 2, 3, 4, 5, 6].map((layer) => (
                  <div
                    key={layer}
                    aria-hidden="true"
                    style={{
                      transform: `translateZ(${-layer * 2.5}px)`,
                      backgroundColor: layer === 6 ? '#000000' : layer === 1 ? '#48484A' : '#2C2C2E',
                      borderColor:
                        layer === 1 ? 'rgba(255,255,255,0.38)' : 'rgba(0,0,0,0.9)',
                    }}
                    className="pointer-events-none absolute inset-0 rounded-[44px] border"
                  />
                ))}

              <div
                aria-hidden="true"
                style={{ transform: 'translateZ(-6px)' }}
                className="pointer-events-none absolute top-28 -right-[3px] h-14 w-[3px] rounded-r bg-[#48484A]"
              />
              <div
                aria-hidden="true"
                style={{ transform: 'translateZ(-6px)' }}
                className="pointer-events-none absolute top-24 -left-[3px] h-9 w-[3px] rounded-l bg-[#48484A]"
              />
              <div
                aria-hidden="true"
                style={{ transform: 'translateZ(-6px)' }}
                className="pointer-events-none absolute top-36 -left-[3px] h-9 w-[3px] rounded-l bg-[#48484A]"
              />

              <div className="relative overflow-hidden rounded-[44px] border-[2px] border-white/25 bg-[#000000] p-[11px]">
                <div className="relative aspect-[900/1948] w-full overflow-hidden rounded-[34px] bg-[#F2F2F7]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2.5 left-1/2 z-20 h-[20px] w-[76px] -translate-x-1/2 rounded-full bg-[#000000]"
                  />

                  <Curtain
                    active={activeIndex}
                    className="h-full w-full"
                    render={(i) => (
                      <img
                        src={screens[i].image.src}
                        alt={screens[i].image.alt}
                        width={screens[i].image.width}
                        height={screens[i].image.height}
                        decoding="sync"
                        draggable={false}
                        className="pointer-events-none block h-full w-full object-cover"
                      />
                    )}
                  />
                </div>
              </div>
            </motion.div>

            <motion.div
              aria-hidden="true"
              style={{
                x: reducedMotion ? 0 : shadowX,
                background:
                  'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.08) 52%, transparent 74%)',
              }}
              className="pointer-events-none mt-2.5 h-6 w-[min(196px,26svh)] sm:mt-3.5 sm:h-7 sm:w-[min(244px,28svh)]"
            />
          </div>

          <p className="mt-2 text-[15px] text-[#1D1D1F]/92" aria-live="polite">
            {currentScreen.image.caption}
          </p>
        </div>
      </div>
    </div>
  );
}

const STATE_LEVEL = 58;
const ODD_THRESHOLD = 80;

/** Drag water use past the state line -> Home chart; past odd threshold -> Admin anomaly queue. */
function UsageCheck({
  use,
  setUse,
  onStateChange,
}: {
  use: number;
  setUse: (value: number) => void;
  onStateChange: (isOdd: boolean) => void;
}) {
  const lastOddRef = useRef<boolean | null>(null);
  const odd = use > ODD_THRESHOLD;
  const above = use > STATE_LEVEL;

  const handleChange = (nextVal: number) => {
    setUse(nextVal);
    const nextOdd = nextVal > ODD_THRESHOLD;
    if (lastOddRef.current === null || lastOddRef.current !== nextOdd) {
      lastOddRef.current = nextOdd;
      onStateChange(nextOdd);
    }
  };

  return (
    <div className="glass-panel max-w-[460px] rounded-[22px] p-5">
      <label htmlFor="usage" className="text-[16px] font-medium text-[#1D1D1F]">
        Drag your water use
      </label>
      <div className="relative mt-7">
        <span
          aria-hidden="true"
          className="absolute -top-4 -translate-x-1/2 text-[13px] whitespace-nowrap text-[#515154]"
          style={{ left: `${STATE_LEVEL}%` }}
        >
          Your state
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[13px] z-10 h-[18px] w-[2px] -translate-x-1/2 rounded-full bg-[#1D1D1F]/45"
          style={{ left: `${STATE_LEVEL}%` }}
        />
        <input
          id="usage"
          type="range"
          min={4}
          max={100}
          value={use}
          aria-valuetext={odd ? 'Odd reading' : above ? 'Above your state' : 'Below your state'}
          onChange={(e) => handleChange(Number(e.target.value))}
          className="usage-slider"
          style={{ '--fill': `${use}%`, '--tone': odd ? '#D9682B' : '#0F766E' } as React.CSSProperties}
        />
      </div>
      <p className="mt-2.5 text-[15px] text-[#1D1D1F]" aria-live="polite">
        {odd
          ? 'Odd reading. The app flags this one.'
          : above
            ? 'More than the figure for your state.'
            : 'Less than the figure for your state.'}{' '}
        (demo)
      </p>
    </div>
  );
}
