import { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Crosshair, MoveHorizontal, ScanLine } from 'lucide-react';
import { BOARD_FAULTS, type FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_FOLLOW, SPRING_TACTILE } from '../../lib/motion';
import { SceneStage } from '../SceneStage';
import { BoardWorld } from '../worlds/BoardWorld';

const BOARD_IMAGE_SRC = '/shots/hripcb-pcb-raw.webp';
const BOARD_W = 1440;
const BOARD_H = 900;
const BOARD_ASPECT = BOARD_W / BOARD_H; // 1.6

/** The sweep stops just before the edge, so its handle stays easy to grab */
const SCAN_END = 96;

interface CoverBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface MissPing {
  id: number;
  x: number;
  y: number;
}

interface BoardInspectorProps {
  mode: 'cover' | 'contain-band';
  autoSweepActive?: boolean;
  initialScan?: number;
  className?: string;
  /** Hunt mode lets the visitor try spotting the 5 real faults before running the YOLOv8 scan */
  huntMode?: boolean;
  foundFlags?: boolean[];
  onSpotFault?: (faultIndex: number) => void;
  onMissSpot?: () => void;
  revealSignal?: number;
  /** How many faults show right now, found by hand or by the scan */
  onCount?: (count: number) => void;
}

export function BoardInspector({
  mode,
  autoSweepActive = true,
  initialScan = 0,
  className = '',
  huntMode = false,
  foundFlags,
  onSpotFault,
  onMissSpot,
  revealSignal = 0,
  onCount,
}: BoardInspectorProps) {
  const { reducedMotion } = useMotionPreference();

  const rawScan = useMotionValue<number>(reducedMotion && !huntMode ? 100 : initialScan);
  const smoothScan = useSpring(rawScan, SPRING_FOLLOW);

  const inspectedClip = useTransform(
    smoothScan,
    (v) => `inset(0 ${Math.max(0, 100 - v).toFixed(2)}% 0 0)`
  );
  const beamLeft = useTransform(smoothScan, (v) => `${Math.max(0, Math.min(100, v)).toFixed(2)}%`);

  const [coverBox, setCoverBox] = useState<CoverBox | null>(null);
  const [revealedFlags, setRevealedFlags] = useState<boolean[]>(() =>
    BOARD_FAULTS.map((f) => (reducedMotion && !huntMode ? true : f.cx <= initialScan))
  );
  const [pulseCount, setPulseCount] = useState<number[]>(() => BOARD_FAULTS.map(() => 0));
  const [missPings, setMissPings] = useState<MissPing[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const sweepAnimRef = useRef<{ stop: () => void } | null>(null);
  const hasSweptRef = useRef(false);
  const prevFlagsRef = useRef<boolean[]>(
    BOARD_FAULTS.map((f) => (reducedMotion && !huntMode ? true : f.cx <= initialScan))
  );
  const pointerTouchRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const missIdRef = useRef(1);

  const runFullSweep = useCallback(() => {
    if (reducedMotion) {
      rawScan.jump(100);
      smoothScan.jump(100);
      prevFlagsRef.current = BOARD_FAULTS.map(() => true);
      setRevealedFlags(BOARD_FAULTS.map(() => true));
      return;
    }
    sweepAnimRef.current?.stop();
    rawScan.jump(0);
    smoothScan.jump(0);
    prevFlagsRef.current = BOARD_FAULTS.map(() => false);
    setRevealedFlags(BOARD_FAULTS.map(() => false));

    sweepAnimRef.current = animate(rawScan, SCAN_END, {
      duration: 2.3,
      ease: EASE_OUT,
    });
  }, [rawScan, smoothScan, reducedMotion]);

  // Enter hunt mode: park beam at 0 and clear scan boxes so visitor hunts on the raw board
  useEffect(() => {
    if (huntMode) {
      sweepAnimRef.current?.stop();
      rawScan.jump(0);
      smoothScan.jump(0);
      prevFlagsRef.current = BOARD_FAULTS.map(() => false);
      setRevealedFlags(BOARD_FAULTS.map(() => false));
      setMissPings([]);
    }
  }, [huntMode, rawScan, smoothScan]);

  // Triggered when user clicks "Show me" or 6s idle timer fires
  useEffect(() => {
    if (revealSignal > 0) {
      runFullSweep();
    }
  }, [revealSignal, runFullSweep]);

  // On WorkPage (where huntMode is false and autoSweepActive is true), sweep automatically once
  useEffect(() => {
    if (huntMode) return;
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
  }, [autoSweepActive, huntMode, reducedMotion, runFullSweep, rawScan, smoothScan]);

  useEffect(() => {
    return () => {
      sweepAnimRef.current?.stop();
    };
  }, []);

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

  useEffect(() => {
    const unsub = smoothScan.on('change', (val) => {
      if (huntMode) return;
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
        sliderRef.current.setAttribute('aria-valuenow', String(Math.round(val)));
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
  }, [smoothScan, reducedMotion, huntMode]);

  const clientToBoardPct = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const imgLeft = mode === 'cover' && coverBox ? rect.left + coverBox.left : rect.left;
      const imgTop = mode === 'cover' && coverBox ? rect.top + coverBox.top : rect.top;
      const imgWidth = mode === 'cover' && coverBox ? coverBox.width : rect.width;
      const imgHeight = mode === 'cover' && coverBox ? coverBox.height : rect.height;
      return {
        x: imgWidth > 0 ? Math.max(0, Math.min(100, ((clientX - imgLeft) / imgWidth) * 100)) : 0,
        y: imgHeight > 0 ? Math.max(0, Math.min(100, ((clientY - imgTop) / imgHeight) * 100)) : 0,
      };
    },
    [mode, coverBox]
  );

  const handleHuntClick = (clientX: number, clientY: number) => {
    const { x, y } = clientToBoardPct(clientX, clientY);
    let hitIdx = -1;
    let bestDist = Infinity;
    BOARD_FAULTS.forEach((f, idx) => {
      const dx = x - f.cx;
      const dy = (y - f.cy) * (BOARD_H / BOARD_W);
      const dist = Math.hypot(dx, dy);
      if (dist <= 5.6 && dist < bestDist) {
        bestDist = dist;
        hitIdx = idx;
      }
    });

    if (hitIdx >= 0) {
      onSpotFault?.(hitIdx);
      setPulseCount((counts) => counts.map((c, idx) => (idx === hitIdx ? c + 1 : c)));
    } else {
      onMissSpot?.();
      const id = missIdRef.current++;
      setMissPings((prev) => [...prev.slice(-3), { id, x, y }]);
      window.setTimeout(() => {
        setMissPings((prev) => prev.filter((p) => p.id !== id));
      }, 900);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || huntMode) return;

    if (e.pointerType === 'mouse') {
      if (e.buttons !== 1) return;
      sweepAnimRef.current?.stop();
      rawScan.set(clientToBoardPct(e.clientX, e.clientY).x);
      return;
    }

    const st = pointerTouchRef.current;
    if (st) {
      const dx = Math.abs(e.clientX - st.x);
      const dy = Math.abs(e.clientY - st.y);
      if (dx > 8 && dx > dy) {
        st.moved = true;
        sweepAnimRef.current?.stop();
        rawScan.set(clientToBoardPct(e.clientX, e.clientY).x);
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (huntMode) {
      handleHuntClick(e.clientX, e.clientY);
      return;
    }
    if (e.pointerType === 'mouse') {
      sweepAnimRef.current?.stop();
      rawScan.set(clientToBoardPct(e.clientX, e.clientY).x);
      return;
    }
    pointerTouchRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (huntMode) return;
    if (e.pointerType !== 'mouse' && pointerTouchRef.current) {
      if (!pointerTouchRef.current.moved) {
        runFullSweep();
      }
      pointerTouchRef.current = null;
    }
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (huntMode) return;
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

  // The wide window crops the board, so the handle sits by the visible part, not the full photo
  const handleTop =
    mode === 'cover' && coverBox && coverBox.height > 0
      ? `${(((coverBox.height + coverBox.top * 2) * 0.89 - coverBox.top) / coverBox.height) * 100}%`
      : 'min(88%, calc(100% - 34px))';

  const effectiveFlags = huntMode
    ? BOARD_FAULTS.map((_, i) => Boolean(foundFlags?.[i]))
    : revealedFlags;
  const shownCount = effectiveFlags.filter(Boolean).length;

  useEffect(() => {
    onCount?.(shownCount);
  }, [shownCount, onCount]);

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
      className={`relative select-none overflow-hidden bg-[#000000] ${
        huntMode ? 'cursor-crosshair' : 'cursor-ew-resize'
      } ${className}`}
    >
      <div style={overlayStyle}>
        <img
          src={BOARD_IMAGE_SRC}
          alt="Raw green circuit board photograph before fault inspection"
          width={BOARD_W}
          height={BOARD_H}
          draggable={false}
          className="pointer-events-none block h-full w-full object-fill"
        />

        {!huntMode && (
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
              style={{ filter: 'contrast(1.04) saturate(0.82) brightness(1.08)' }}
              className="block h-full w-full object-fill"
            />
          </motion.div>
        )}

        {/* Temporary subtle rings on missed guesses in Hunt Mode */}
        {huntMode &&
          missPings.map((ping) => (
            <span
              key={ping.id}
              aria-hidden="true"
              style={{ left: `${ping.x}%`, top: `${ping.y}%` }}
              className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FFC629]/85"
            />
          ))}

        {/* Five real YOLOv8s fault boxes from BOARD_FAULTS */}
        <div className="pointer-events-none absolute inset-0">
          {BOARD_FAULTS.map((fault, i) => {
            const revealed = effectiveFlags[i];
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
                  className="relative h-full w-full border-2 border-[#7BE3AE] bg-[#7BE3AE]/18 shadow-[0_0_0_1px_rgba(0,0,0,0.85)]"
                >
                  <span className="absolute -top-[3px] -left-[3px] h-2 w-2 border-t-2 border-l-2 border-[#F5F5F7]" />
                  <span className="absolute -top-[3px] -right-[3px] h-2 w-2 border-t-2 border-r-2 border-[#F5F5F7]" />
                  <span className="absolute -bottom-[3px] -left-[3px] h-2 w-2 border-b-2 border-l-2 border-[#F5F5F7]" />
                  <span className="absolute -bottom-[3px] -right-[3px] h-2 w-2 border-b-2 border-r-2 border-[#F5F5F7]" />

                  {pulseCount[i] > 0 && !reducedMotion && (
                    <span
                      key={pulseCount[i]}
                      className="fault-ping pointer-events-none absolute -inset-1.5 border border-[#7BE3AE]"
                    />
                  )}

                  <span
                    className={`tabular-nums absolute left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#7BE3AE] px-1.5 py-0.5 text-[11px] leading-none font-bold text-[#000000] shadow-[0_4px_12px_rgba(0,0,0,0.6)] sm:text-[12px] ${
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

        {/* Optical Divider Beam (shown after scan runs) */}
        {!huntMode && (
          <motion.div
            style={{ left: beamLeft }}
            className="absolute inset-y-0 z-20 -translate-x-1/2"
          >
            <div className="pointer-events-none relative mx-auto h-full w-[2px] bg-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.55)]" />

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
              style={{ top: handleTop }}
              className="glass-control glass-dark press-tactile absolute left-1/2 flex h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full text-white transition-transform duration-150 ease-out hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5F5F7]"
            >
              <MoveHorizontal className="h-5 w-5" aria-hidden="true" />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

/**
 * Question before answer:
 * - Starts raw with no boxes, clickable immediately so the visitor can try finding the 5 faults.
 * - "Show me" runs the YOLOv8 scan immediately.
 * - If untouched for ~6 seconds while in view (and reduced motion is off), the scan runs by itself.
 * - After scanning, "Let me try" resets back to raw for another go.
 */
export function BoardScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();

  return (
    <SceneStage project={project} index={index}>
      {({ isInView, viewTransitionName, copyColumn }) => (
        <BoardInner
          isInView={isInView}
          reducedMotion={reducedMotion}
          viewTransitionName={viewTransitionName}
          copyColumn={copyColumn}
        />
      )}
    </SceneStage>
  );
}

function BoardInner({
  isInView,
  reducedMotion,
  viewTransitionName,
  copyColumn,
}: {
  isInView: boolean;
  reducedMotion: boolean;
  viewTransitionName?: string;
  copyColumn: React.ReactNode;
}) {
  // Question before answer: starts raw (huntMode = true)
  const [huntMode, setHuntMode] = useState(true);
  const [touched, setTouched] = useState(false);
  const [foundFlags, setFoundFlags] = useState<boolean[]>(() => BOARD_FAULTS.map(() => false));
  const [huntFeedback, setHuntFeedback] = useState<string>(
    'Five faults on this board. Can you find them without the AI?'
  );
  const [revealSignal, setRevealSignal] = useState(0);
  const [found, setFound] = useState(0);

  // If nobody touches it for ~6 seconds while in view, run the scan automatically (not under reduced motion)
  useEffect(() => {
    if (reducedMotion || !isInView || !huntMode || touched) return;
    const id = window.setTimeout(() => {
      setHuntMode(false);
      setRevealSignal((n) => n + 1);
    }, 6000);
    return () => window.clearTimeout(id);
  }, [reducedMotion, isInView, huntMode, touched]);

  const startHunt = () => {
    setTouched(true);
    setHuntMode(true);
    setFoundFlags(BOARD_FAULTS.map(() => false));
    setHuntFeedback('Click where the copper looks wrong.');
  };

  const revealAll = () => {
    setTouched(true);
    setHuntMode(false);
    setRevealSignal((n) => n + 1);
  };

  const handleSpotFault = (idx: number) => {
    setTouched(true);
    setFoundFlags((prev) => {
      if (prev[idx]) return prev;
      const next = prev.map((v, i) => (i === idx ? true : v));
      const total = next.filter(Boolean).length;
      setHuntFeedback(
        total === BOARD_FAULTS.length
          ? 'All five found.'
          : `Yes. ${total} of ${BOARD_FAULTS.length} found.`
      );
      return next;
    });
  };

  const handleMiss = () => {
    setTouched(true);
    setHuntFeedback('Not there. Look for extra or broken copper.');
  };

  return (
    <div className="page-edge-left page-edge-right relative grid min-h-[100svh] w-full grid-cols-1 content-center items-center gap-8 pt-24 pb-[62vw] sm:pb-[52vw] lg:h-[100svh] lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:gap-12 lg:pt-22 lg:pb-[16vw]">
      {/* One light on the board below comes on for every fault found */}
      <BoardWorld active={isInView} still={reducedMotion} found={found} />

      <div className="flex flex-col gap-7 lg:gap-8">
        {copyColumn}

        <div className="glass-panel flex w-full max-w-[390px] flex-col gap-3 rounded-[22px] p-5">
          <p className="text-[16px] leading-snug" aria-live="polite">
            {huntMode
              ? huntFeedback
              : 'Five faults found. Drag the bar or try spotting them yourself.'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {huntMode ? (
              <button
                type="button"
                onClick={revealAll}
                className="press-tactile inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[#1D1D1F] px-4.5 py-1.5 text-[14px] font-medium text-white hover:bg-[#3A3A3C] lg:min-h-[38px]"
              >
                <ScanLine className="h-4 w-4" aria-hidden="true" />
                <span>Show me</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startHunt}
                className="press-tactile inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[#1D1D1F] px-4.5 py-1.5 text-[14px] font-medium text-white hover:bg-[#3A3A3C] lg:min-h-[38px]"
              >
                <Crosshair className="h-4 w-4" aria-hidden="true" />
                <span>Let me try</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* The whole 16:10 board, so every fault is inside the frame */}
      <div className="flex w-full justify-end">
        <div
          className="w-full max-w-[min(100%,calc(54svh*1.6))] overflow-hidden rounded-[20px] shadow-[0_16px_40px_-28px_rgba(0,0,0,0.22)]"
          style={{ viewTransitionName }}
        >
          <BoardInspector
            mode="contain-band"
            autoSweepActive={false}
            huntMode={huntMode}
            foundFlags={foundFlags}
            onSpotFault={handleSpotFault}
            onMissSpot={handleMiss}
            revealSignal={revealSignal}
            onCount={setFound}
            className="aspect-[16/10] w-full"
          />
        </div>
      </div>
    </div>
  );
}
