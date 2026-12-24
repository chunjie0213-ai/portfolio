import { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';
import { BOARD_FAULTS, type FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_FOLLOW, SPRING_TACTILE } from '../../lib/motion';
import { SceneStage } from '../SceneStage';

const BOARD_IMAGE_SRC = '/projects/hripcb-pcb-raw.webp';
const BOARD_W = 1440;
const BOARD_H = 900;
const BOARD_ASPECT = BOARD_W / BOARD_H; // 1.6

interface CoverBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface BoardInspectorProps {
  mode: 'cover' | 'contain-band';
  autoSweepActive?: boolean;
  initialScan?: number;
  className?: string;
}

/**
 * Signature HRIPCB optical board inspector.
 * - On arrival, sweeps automatically across the whole board in ~2.5s, snapping in all 5 faults,
 *   then rests with all five visible.
 * - On desktop mouse move (no pressing required!), the optical beam and copper-lighting band
 *   follow the pointer smoothly via MotionValue + spring (zero per-frame React setState).
 * - On phones/touch, sweeps on arrival and can be tapped to replay the sweep; keyboard ARIA slider preserved.
 */
export function BoardInspector({
  mode,
  autoSweepActive = true,
  initialScan = 0,
  className = '',
}: BoardInspectorProps) {
  const { reducedMotion } = useMotionPreference();

  const rawScan = useMotionValue<number>(reducedMotion ? 100 : initialScan);
  const smoothScan = useSpring(rawScan, SPRING_FOLLOW);

  // Derived compositor-only MotionValues (zero React re-renders!)
  const inspectedClip = useTransform(
    smoothScan,
    (v) => `inset(0 ${Math.max(0, 100 - v).toFixed(2)}% 0 0)`
  );
  const copperLightMask = useTransform(smoothScan, (v) => {
    const c = Math.max(0, Math.min(100, v));
    return `linear-gradient(90deg, transparent ${Math.max(0, c - 13).toFixed(1)}%, rgba(0,0,0,0.95) ${c.toFixed(1)}%, transparent ${Math.min(100, c + 13).toFixed(1)}%)`;
  });
  const beamLeft = useTransform(smoothScan, (v) => `${Math.max(0, Math.min(100, v)).toFixed(2)}%`);

  const [coverBox, setCoverBox] = useState<CoverBox | null>(null);
  const [revealedFlags, setRevealedFlags] = useState<boolean[]>(() =>
    BOARD_FAULTS.map((f) => (reducedMotion ? true : f.cx <= initialScan))
  );
  const [pulseCount, setPulseCount] = useState<number[]>(() => BOARD_FAULTS.map(() => 0));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const sweepAnimRef = useRef<{ stop: () => void } | null>(null);
  const hasSweptRef = useRef(false);
  const prevFlagsRef = useRef<boolean[]>(
    BOARD_FAULTS.map((f) => (reducedMotion ? true : f.cx <= initialScan))
  );
  const pointerTouchRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const runFullSweep = useCallback(() => {
    if (reducedMotion) {
      rawScan.jump(100);
      return;
    }
    sweepAnimRef.current?.stop();
    rawScan.jump(0);
    smoothScan.jump(0);
    // Reset flags cleanly at sweep start
    prevFlagsRef.current = BOARD_FAULTS.map(() => false);
    setRevealedFlags(BOARD_FAULTS.map(() => false));

    sweepAnimRef.current = animate(rawScan, 100, {
      duration: 2.5,
      ease: EASE_OUT,
    });
  }, [rawScan, smoothScan, reducedMotion]);

  // Run automatic 2.5s sweep once when scene arrives in view
  useEffect(() => {
    if (reducedMotion) {
      sweepAnimRef.current?.stop();
      rawScan.jump(100);
      smoothScan.jump(100);
      setRevealedFlags(BOARD_FAULTS.map(() => true));
      return;
    }

    if (autoSweepActive && !hasSweptRef.current) {
      hasSweptRef.current = true;
      const timer = window.setTimeout(() => {
        runFullSweep();
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [autoSweepActive, reducedMotion, runFullSweep, rawScan, smoothScan]);

  useEffect(() => {
    return () => {
      sweepAnimRef.current?.stop();
    };
  }, []);

  // Measure rendered image geometry in 'cover' mode so fault boxes stay pixel-accurate
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mode !== 'cover') {
      setCoverBox(null);
      return;
    }

    const compute = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (!cw || !ch) return;

      const containerAspect = cw / ch;
      if (containerAspect > BOARD_ASPECT) {
        const renderedW = cw;
        const renderedH = cw / BOARD_ASPECT;
        setCoverBox({
          left: 0,
          top: (ch - renderedH) / 2,
          width: renderedW,
          height: renderedH,
        });
      } else {
        const renderedH = ch;
        const renderedW = ch * BOARD_ASPECT;
        setCoverBox({
          left: (cw - renderedW) / 2,
          top: 0,
          width: renderedW,
          height: renderedH,
        });
      }
    };

    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  // Subscribe to smoothScan only to update discrete fault lock-ins (at most 5 state flips) + ARIA value
  useEffect(() => {
    const unsub = smoothScan.on('change', (val) => {
      const prev = prevFlagsRef.current;
      let changed = false;
      const newlyHit: number[] = [];
      const next = BOARD_FAULTS.map((f, idx) => {
        const isVis = val >= f.cx;
        if (isVis !== prev[idx]) {
          changed = true;
          if (isVis && !prev[idx]) newlyHit.push(idx);
        }
        return isVis;
      });

      if (sliderRef.current) {
        const rounded = Math.round(val);
        sliderRef.current.setAttribute('aria-valuenow', String(rounded));
      }

      if (changed) {
        prevFlagsRef.current = next;
        setRevealedFlags(next);
        if (newlyHit.length > 0 && !reducedMotion) {
          setPulseCount((counts) =>
            counts.map((c, idx) => (newlyHit.includes(idx) ? c + 1 : c))
          );
        }
      }
    });
    return () => unsub();
  }, [smoothScan, reducedMotion]);

  const clientXToPct = useCallback(
    (clientX: number) => {
      const el = containerRef.current;
      if (!el) return 100;
      const rect = el.getBoundingClientRect();
      const imgLeft = mode === 'cover' && coverBox ? rect.left + coverBox.left : rect.left;
      const imgWidth = mode === 'cover' && coverBox ? coverBox.width : rect.width;
      if (imgWidth <= 0) return 100;
      return Math.max(0, Math.min(100, ((clientX - imgLeft) / imgWidth) * 100));
    },
    [mode, coverBox]
  );

  // Direct mouse following without pressing! (No dragging required)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;

    if (e.pointerType === 'mouse') {
      sweepAnimRef.current?.stop();
      rawScan.set(clientXToPct(e.clientX));
      return;
    }

    // Optional bonus touch drag if user intentionally drags horizontally
    const st = pointerTouchRef.current;
    if (st) {
      const dx = Math.abs(e.clientX - st.x);
      const dy = Math.abs(e.clientY - st.y);
      if (dx > 8 && dx > dy) {
        st.moved = true;
        sweepAnimRef.current?.stop();
        rawScan.set(clientXToPct(e.clientX));
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      sweepAnimRef.current?.stop();
      rawScan.set(clientXToPct(e.clientX));
      return;
    }
    pointerTouchRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' && pointerTouchRef.current) {
      // On phones/touch, tapping the board re-runs the smooth 2.5s inspection sweep!
      if (!pointerTouchRef.current.moved) {
        runFullSweep();
      }
      pointerTouchRef.current = null;
    }
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const stepSize = e.shiftKey ? 15 : 5;
    sweepAnimRef.current?.stop();
    const cur = rawScan.get();
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      rawScan.set(Math.min(100, cur + stepSize));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      rawScan.set(Math.max(0, cur - stepSize));
    } else if (e.key === 'Home') {
      e.preventDefault();
      rawScan.set(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      rawScan.set(100);
    }
  };

  const overlayStyle: React.CSSProperties =
    mode === 'cover' && coverBox
      ? {
          position: 'absolute',
          left: coverBox.left,
          top: coverBox.top,
          width: coverBox.width,
          height: coverBox.height,
        }
      : {
          position: 'absolute',
          inset: 0,
        };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerTouchRef.current = null;
      }}
      style={{ touchAction: 'pan-y' }}
      className={`relative select-none overflow-hidden bg-[#04230F] cursor-ew-resize ${className}`}
    >
      <div style={overlayStyle}>
        {/* Untouched raw PCB (right side of beam) */}
        <img
          src={BOARD_IMAGE_SRC}
          alt="Raw green circuit board photograph before fault inspection"
          width={BOARD_W}
          height={BOARD_H}
          draggable={false}
          className="pointer-events-none block h-full w-full object-fill"
        />

        {/* Inspected optical pass (left side of beam) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: inspectedClip }}
        >
          <img
            src={BOARD_IMAGE_SRC}
            alt=""
            width={BOARD_W}
            height={BOARD_H}
            draggable={false}
            style={{ filter: 'contrast(1.13) saturate(1.12) brightness(1.06)' }}
            className="block h-full w-full object-fill"
          />
        </motion.div>

        {/* Soft copper & solder illumination fading smoothly around the optical beam (no hard seam) */}
        {!reducedMotion && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 will-change-transform"
            style={{
              WebkitMaskImage: copperLightMask,
              maskImage: copperLightMask,
              transform: 'translateZ(0)',
            }}
          >
            <img
              src={BOARD_IMAGE_SRC}
              alt=""
              width={BOARD_W}
              height={BOARD_H}
              draggable={false}
              style={{ filter: 'brightness(1.38) contrast(1.24) saturate(1.2)' }}
              className="block h-full w-full object-fill opacity-80"
            />
          </motion.div>
        )}

        {/* Five real YOLOv8s fault boxes from BOARD_FAULTS */}
        <div className="pointer-events-none absolute inset-0">
          {BOARD_FAULTS.map((fault, i) => {
            const revealed = revealedFlags[i];
            const placeBelow = i === 3 || i === 4;

            return (
              <div
                key={`${fault.cx}-${fault.cy}`}
                style={{
                  left: `${fault.cx - fault.w / 2}%`,
                  top: `${fault.cy - fault.h / 2}%`,
                  width: `${fault.w}%`,
                  height: `${fault.h}%`,
                }}
                className="absolute"
              >
                <motion.div
                  initial={false}
                  animate={
                    revealed
                      ? { opacity: 1, scale: 1 }
                      : { opacity: 0, scale: reducedMotion ? 1 : 1.32 }
                  }
                  transition={reducedMotion ? { duration: 0.12 } : SPRING_TACTILE}
                  className="relative h-full w-full border-2 border-[#19F59B] bg-[#19F59B]/18 shadow-[0_0_0_1px_rgba(4,35,15,0.85)]"
                >
                  <span className="absolute -top-[3px] -left-[3px] h-2 w-2 border-t-2 border-l-2 border-[#E9FFF0]" />
                  <span className="absolute -top-[3px] -right-[3px] h-2 w-2 border-t-2 border-r-2 border-[#E9FFF0]" />
                  <span className="absolute -bottom-[3px] -left-[3px] h-2 w-2 border-b-2 border-l-2 border-[#E9FFF0]" />
                  <span className="absolute -bottom-[3px] -right-[3px] h-2 w-2 border-b-2 border-r-2 border-[#E9FFF0]" />

                  {pulseCount[i] > 0 && !reducedMotion && (
                    <span
                      key={pulseCount[i]}
                      className="fault-ping pointer-events-none absolute -inset-1.5 border border-[#19F59B]"
                    />
                  )}

                  <span
                    className={`tabular-nums absolute left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#19F59B] px-1.5 py-0.5 text-[11px] leading-none font-bold text-[#04230F] shadow-[0_4px_12px_rgba(4,35,15,0.6)] sm:text-[12px] ${
                      placeBelow ? 'top-[calc(100%+6px)]' : 'bottom-[calc(100%+6px)]'
                    }`}
                  >
                    {fault.score.toFixed(2)}
                  </span>
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* Vertical Optical Divider Beam + Lit Edge + Focusable ARIA Slider Handle */}
        <motion.div
          style={{ left: beamLeft }}
          className="absolute inset-y-0 z-20 -translate-x-1/2"
        >
          {/* Soft optical light skirt around the laser beam that illuminates nearby copper traces */}
          {!reducedMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 w-[110px] -translate-x-1/2"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(25,245,155,0.06) 34%, rgba(233,255,240,0.22) 50%, rgba(25,245,155,0.06) 66%, transparent 100%)',
                mixBlendMode: 'screen',
              }}
            />
          )}

          {/* Crisp 2px optical beam */}
          <div className="pointer-events-none relative mx-auto h-full w-[2px] bg-[#19F59B] shadow-[0_0_0_1px_rgba(4,35,15,0.55)]" />

          {/* Focusable ARIA slider handle below fault band so it never covers boxes or scores */}
          <div
            ref={sliderRef}
            data-divider-handle="true"
            role="slider"
            tabIndex={0}
            aria-label="Move circuit board inspection divider"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={reducedMotion ? 100 : initialScan}
            aria-valuetext={`${revealedFlags.filter(Boolean).length} of ${BOARD_FAULTS.length} faults revealed`}
            onKeyDown={handleSliderKeyDown}
            className="press-tactile absolute top-[79%] left-1/2 flex h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-[#19F59B] bg-[#04230F]/94 text-[#E9FFF0] shadow-[0_12px_28px_rgba(0,0,0,0.55)] transition-transform duration-150 ease-out hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E9FFF0]"
          >
            <MoveHorizontal className="h-5 w-5 text-[#19F59B]" aria-hidden="true" />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export function BoardScene({ project, index }: { project: FeaturedProject; index: number }) {
  return (
    <SceneStage project={project} index={index}>
      {({ hasArrived, viewTransitionName, copyColumn }) => (
        <div className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip bg-[#04230F]">
          {/* Desktop (>=1024px): full-bleed raw board fills the entire scene */}
          <div
            className="hidden lg:block lg:absolute lg:inset-0"
            style={{ viewTransitionName }}
          >
            <BoardInspector mode="cover" autoSweepActive={hasArrived} className="h-full w-full" />
          </div>

          {/* Top scrim on desktop so headline/line/link sit cleanly above the fault band */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:h-[44%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(4,35,15,0.94) 0%, rgba(4,35,15,0.78) 58%, rgba(4,35,15,0) 100%)',
            }}
          />

          {/* Editorial Title + Line + Look closer aligned with other scenes */}
          <div className="pointer-events-none relative z-20 mx-auto w-full max-w-[1456px] px-5 pt-24 pb-6 sm:px-8 lg:px-12 lg:pt-24">
            <div className="pointer-events-auto max-w-[680px]">{copyColumn}</div>
          </div>

          {/* Mobile & Tablet (<1024px): full-width 16:10 board so all 5 faults remain unclipped */}
          <div className="relative z-10 my-auto w-full px-0 pb-12 lg:hidden">
            <BoardInspector
              mode="contain-band"
              autoSweepActive={hasArrived}
              className="aspect-[16/10] w-full"
            />
          </div>
        </div>
      )}
    </SceneStage>
  );
}
