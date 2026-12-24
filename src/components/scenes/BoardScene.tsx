import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';
import { BOARD_FAULTS, type FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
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
  /** 'cover' fills full scene on desktop; 'contain-band' locks exact 16:10 so all 5 faults remain visible on portrait screens and work page */
  mode: 'cover' | 'contain-band';
  initialScan?: number;
  className?: string;
}

/**
 * Signature optical inspection divider over the real HRIPCB raw board photo.
 * Computes exact rendered image coordinates so every bounding box in BOARD_FAULTS
 * snaps cleanly onto its real copper defect with its exact YOLOv8s confidence score.
 */
export function BoardInspector({
  mode,
  initialScan = 68,
  className = '',
}: BoardInspectorProps) {
  const { reducedMotion } = useMotionPreference();
  const [scanPct, setScanPct] = useState<number>(() => (reducedMotion ? 100 : initialScan));
  const [isDragging, setIsDragging] = useState(false);
  const [coverBox, setCoverBox] = useState<CoverBox | null>(null);
  const [pulseCount, setPulseCount] = useState<number[]>(() => BOARD_FAULTS.map(() => 0));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const prevRevealedRef = useRef<boolean[]>(
    BOARD_FAULTS.map((f) => (reducedMotion ? true : f.cx <= initialScan))
  );
  const dragStateRef = useRef<{ startX: number; startY: number; locked: 'none' | 'x' | 'y'; pointerId: number } | null>(null);

  useEffect(() => {
    if (reducedMotion) {
      setScanPct(100);
    }
  }, [reducedMotion]);

  // Measure rendered image geometry when in 'cover' mode so fault percentages stay sub-pixel accurate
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

  // Trigger a crisp one-shot optical ring pulse whenever the scan beam crosses a fault
  useEffect(() => {
    if (reducedMotion) return;
    const prev = prevRevealedRef.current;
    const newlyRevealed: number[] = [];
    BOARD_FAULTS.forEach((fault, i) => {
      const nowVisible = scanPct >= fault.cx;
      if (nowVisible && !prev[i]) {
        newlyRevealed.push(i);
      }
      prev[i] = nowVisible;
    });

    if (newlyRevealed.length > 0) {
      setPulseCount((counts) =>
        counts.map((c, idx) => (newlyRevealed.includes(idx) ? c + 1 : c))
      );
    }
  }, [scanPct, reducedMotion]);

  // Convert a pointer clientX into image-space percentage [0..100]
  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const imgLeft = mode === 'cover' && coverBox ? rect.left + coverBox.left : rect.left;
      const imgWidth = mode === 'cover' && coverBox ? coverBox.width : rect.width;
      if (imgWidth <= 0) return;

      const pct = ((clientX - imgLeft) / imgWidth) * 100;
      setScanPct(Math.max(0, Math.min(100, pct)));
    },
    [mode, coverBox]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      locked: 'none',
      pointerId: e.pointerId,
    };
    // Direct click on the handle immediately locks horizontal drag
    const target = e.target as HTMLElement;
    if (target.closest('[data-divider-handle="true"]')) {
      dragStateRef.current.locked = 'x';
      setIsDragging(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      updateFromClientX(e.clientX);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    if (st.locked === 'none') {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      if (Math.abs(dx) >= Math.abs(dy)) {
        st.locked = 'x';
        setIsDragging(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } else {
        st.locked = 'y';
        return;
      }
    }

    if (st.locked === 'x') {
      updateFromClientX(e.clientX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;

    // A quick tap/click anywhere on the board moves the divider smoothly there
    if (st.locked === 'none' && Math.hypot(e.clientX - st.startX, e.clientY - st.startY) < 6) {
      updateFromClientX(e.clientX);
    }
    dragStateRef.current = null;
    setIsDragging(false);
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const stepSize = e.shiftKey ? 15 : 5;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setScanPct((p) => Math.min(100, p + stepSize));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setScanPct((p) => Math.max(0, p - stepSize));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setScanPct(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setScanPct(100);
    }
  };

  // Overlay layer box matching exact image pixels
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
      onPointerCancel={handlePointerUp}
      style={{ touchAction: 'pan-y' }}
      className={`relative select-none overflow-hidden bg-[#04230F] ${
        isDragging ? 'cursor-ew-resize' : 'cursor-pointer'
      } ${className}`}
    >
      {/* Coordinate-locked PCB image + optical reveal layers */}
      <div style={overlayStyle}>
        {/* Untouched raw PCB (right side of divider) */}
        <img
          src={BOARD_IMAGE_SRC}
          alt="Raw green circuit board photograph before fault inspection"
          width={BOARD_W}
          height={BOARD_H}
          draggable={false}
          className="pointer-events-none block h-full w-full object-fill"
        />

        {/* Inspected optical pass (left side of divider) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            clipPath: `inset(0 ${(100 - scanPct).toFixed(2)}% 0 0)`,
          }}
        >
          <img
            src={BOARD_IMAGE_SRC}
            alt=""
            width={BOARD_W}
            height={BOARD_H}
            draggable={false}
            style={{ filter: 'contrast(1.14) saturate(1.12) brightness(1.06)' }}
            className="block h-full w-full object-fill"
          />
          {/* Subtle optical scan wash on inspected region */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(25,245,155,0.03) 0%, rgba(25,245,155,0.07) 88%, rgba(25,245,155,0.16) 100%)',
            }}
          />
        </div>

        {/* Five real YOLOv8s fault boxes from BOARD_FAULTS */}
        <div className="pointer-events-none absolute inset-0">
          {BOARD_FAULTS.map((fault, i) => {
            const revealed = scanPct >= fault.cx;
            // Alternate score chip placement on tightly-spaced faults so labels never overlap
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
                  transition={
                    reducedMotion
                      ? { duration: 0.12 }
                      : { type: 'spring', stiffness: 520, damping: 28, mass: 0.7 }
                  }
                  className="relative h-full w-full border-2 border-[#19F59B] bg-[#19F59B]/18 shadow-[0_0_0_1px_rgba(4,35,15,0.85)]"
                >
                  {/* Precision corner ticks */}
                  <span className="absolute -top-[3px] -left-[3px] h-2 w-2 border-t-2 border-l-2 border-[#E9FFF0]" />
                  <span className="absolute -top-[3px] -right-[3px] h-2 w-2 border-t-2 border-r-2 border-[#E9FFF0]" />
                  <span className="absolute -bottom-[3px] -left-[3px] h-2 w-2 border-b-2 border-l-2 border-[#E9FFF0]" />
                  <span className="absolute -bottom-[3px] -right-[3px] h-2 w-2 border-b-2 border-r-2 border-[#E9FFF0]" />

                  {/* One-shot optical ring pulse when beam crosses fault */}
                  {pulseCount[i] > 0 && !reducedMotion && (
                    <span
                      key={pulseCount[i]}
                      className="fault-ping pointer-events-none absolute -inset-1.5 border border-[#19F59B]"
                    />
                  )}

                  {/* Confidence score tag (12.5:1 contrast: #04230F on #19F59B) */}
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

        {/* Vertical Optical Divider Beam + Focusable ARIA Slider Handle (unclipped!) */}
        <div
          style={{ left: `${scanPct}%` }}
          className="absolute inset-y-0 z-20 -translate-x-1/2"
        >
          {/* Crisp 2px optical beam */}
          <div className="pointer-events-none mx-auto h-full w-[2px] bg-[#19F59B] shadow-[0_0_0_1px_rgba(4,35,15,0.55)]" />

          {/* Tactile circular optical lens handle positioned below the fault band so it never covers boxes or scores */}
          <div
            data-divider-handle="true"
            role="slider"
            tabIndex={0}
            aria-label="Move circuit board inspection divider"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(scanPct)}
            aria-valuetext={`${BOARD_FAULTS.filter((f) => scanPct >= f.cx).length} of ${BOARD_FAULTS.length} faults revealed`}
            onKeyDown={handleSliderKeyDown}
            className="absolute top-[79%] left-1/2 flex h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-[#19F59B] bg-[#04230F]/94 text-[#E9FFF0] shadow-[0_12px_28px_rgba(0,0,0,0.55)] transition-transform duration-150 ease-out hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E9FFF0]"
          >
            <MoveHorizontal className="h-5 w-5 text-[#19F59B]" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function BoardScene({ project, index }: { project: FeaturedProject; index: number }) {
  return (
    <SceneStage project={project} index={index}>
      {({ viewTransitionName, lookCloserLink, titleElement }) => (
        <div className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip bg-[#04230F]">
          {/* Desktop (>=1024px): full-bleed raw board fills the entire scene */}
          <div
            className="hidden lg:block lg:absolute lg:inset-0"
            style={{ viewTransitionName }}
          >
            <BoardInspector mode="cover" className="h-full w-full" />
          </div>

          {/* Top scrim on desktop so headline/line/link sit cleanly above the fault band with >12:1 contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:h-[44%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(4,35,15,0.94) 0%, rgba(4,35,15,0.78) 58%, rgba(4,35,15,0) 100%)',
            }}
          />

          {/* Editorial Title + Line + Look closer */}
          <div className="pointer-events-none relative z-20 mx-auto w-full max-w-[1456px] px-5 pt-24 pb-6 sm:px-8 lg:px-12 lg:pt-24">
            <div className="pointer-events-auto flex max-w-[680px] flex-col gap-4">
              {titleElement}
              <p
                className="max-w-[38ch] text-[18px] leading-[1.45] sm:text-[21px]"
                style={{ color: project.color.ink }}
              >
                {project.line}
              </p>
              <div className="pt-1">{lookCloserLink}</div>
            </div>
          </div>

          {/* Mobile & Tablet (<1024px): full-width exact 16:10 board so all 5 faults stay 100% visible and unclipped */}
          <div className="relative z-10 my-auto w-full px-0 pb-12 lg:hidden">
            <BoardInspector mode="contain-band" className="aspect-[16/10] w-full" />
          </div>
        </div>
      )}
    </SceneStage>
  );
}
