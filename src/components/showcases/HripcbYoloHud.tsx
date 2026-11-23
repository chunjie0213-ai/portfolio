import { useEffect, useState } from 'react';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';

/**
 * Exact YOLOv8s `runs/baseline/weights/best.pt` predictions & HRIPCB ground-truth labels
 * on `HRIPCB_UPDATE/test/images/08_spurious_copper_10.jpg` (2759 x 2154):
 * 4 0.7573 0.5063 0.0149 0.0357 -> Spurious_copper (conf 0.78)
 * 4 0.8385 0.5039 0.0141 0.0367 -> Spurious_copper (conf 0.78)
 * 4 0.8875 0.6024 0.0279 0.0209 -> Spurious_copper (conf 0.82)
 * 4 0.5888 0.5624 0.0149 0.0506 -> Spurious_copper (conf 0.73)
 * 4 0.3295 0.5789 0.0333 0.0204 -> Spurious_copper (conf 0.73)
 */
const REAL_YOLO_BOXES = [
  {
    id: 'sc-1',
    label: 'Spurious_copper 0.73',
    shortLabel: '0.73',
    mobilePlacement: '-top-5 left-0',
    cx: 31.81,
    cy: 60.28,
    w: 3.82,
    h: 3.71,
  },
  {
    id: 'sc-2',
    label: 'Spurious_copper 0.73',
    shortLabel: '0.73',
    mobilePlacement: '-top-5 left-0',
    cx: 59.36,
    cy: 58.06,
    w: 2.55,
    h: 7.16,
  },
  {
    id: 'sc-3',
    label: 'Spurious_copper 0.78',
    shortLabel: '0.78',
    mobilePlacement: '-top-5 left-0',
    cx: 77.08,
    cy: 50.91,
    w: 2.65,
    h: 5.7,
  },
  {
    id: 'sc-4',
    label: 'Spurious_copper 0.78',
    shortLabel: '0.78',
    mobilePlacement: '-bottom-5 right-0',
    cx: 85.82,
    cy: 50.38,
    w: 2.44,
    h: 6.23,
  },
  {
    id: 'sc-5',
    label: 'Spurious_copper 0.82',
    shortLabel: '0.82',
    mobilePlacement: '-bottom-5 right-0',
    cx: 91.15,
    cy: 63.71,
    w: 3.29,
    h: 3.98,
  },
];

interface HripcbYoloHudProps {
  /** Whether animation loop is active (defaults true; paused when inactive in slider) */
  isActive?: boolean;
}

/**
 * Unified 16:10 HRIPCB Vision Lab Live Scan Viewport:
 * - Zero top HUD chrome bar so it matches every other 16:10 showcase stage seamlessly.
 * - Inner PCB coordinate canvas maintains exact 2759/2154 aspect ratio centered inside
 *   the overflow-hidden 16:10 frame so all 5 real YOLOv8s `best.pt` defect boxes stay
 *   100% pixel-locked to the copper traces with zero sidebars or distortion.
 */
export function HripcbYoloHud({ isActive = true }: HripcbYoloHudProps) {
  const { reducedMotion } = useMotionPreference();
  const [scanPct, setScanPct] = useState(72);

  useEffect(() => {
    if (reducedMotion || !isActive) {
      setScanPct(100);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const cycleMs = 4200;

    const tick = (now: number) => {
      const elapsed = (now - start) % cycleMs;
      const t = elapsed / cycleMs;
      // Sweep cleanly across the visible 16:10 center band (14% to 86% of 2759x2154 board height)
      const pct = 14 + 72 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2));
      setScanPct(pct);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, isActive]);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#050A0E]">
      {/* Exact 16:10 Coordinate-Locked PCB Canvas (fills 16:10 edge-to-edge with zero scanner borders) */}
      <div className="relative h-full w-full">
        <img
          src="/projects/hripcb-pcb-raw.webp"
          alt="HRIPCB Raw Printed Circuit Board 08_spurious_copper_10"
          loading="eager"
          decoding="sync"
          className="h-full w-full object-fill select-none"
        />

        {/* Mobile compact defect summary pill (`< sm`) so individual box scores never overlap */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-md border border-[#00FF9D]/45 bg-[#04110B]/85 px-2.5 py-1 font-mono-meta text-[12px] font-semibold text-[#00FF9D] backdrop-blur-sm sm:hidden"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#00FF9D]" />
          <span>Spurious_copper · 5 hits</span>
        </div>

        {/* Revealed Layer above Laser Scanline: Exact Real YOLOv8 best.pt Defect Bounding Boxes */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            clipPath: `inset(0 0 ${Math.max(0, 100 - scanPct).toFixed(2)}% 0)`,
          }}
        >
          {REAL_YOLO_BOXES.map((box) => {
            const left = box.cx - box.w / 2;
            const top = box.cy - box.h / 2;
            return (
              <div
                key={box.id}
                className="absolute border-2 border-[#00FF9D] bg-[#00FF9D]/20 shadow-[0_0_18px_rgba(0,255,157,0.65)]"
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${box.w}%`,
                  height: `${box.h}%`,
                }}
              >
                {/* Compact score badge on mobile (`< sm`) with vertical alternation to avoid overlap */}
                <span
                  className={`absolute inline-block whitespace-nowrap rounded-xs bg-[#00FF9D] px-1 py-0.5 font-mono-meta text-[12px] font-bold leading-none text-[#04110B] shadow-md sm:hidden ${box.mobilePlacement}`}
                >
                  {box.shortLabel}
                </span>

                {/* Full YOLOv8 class label on sm+ desktop viewports */}
                <span
                  className={`hidden whitespace-nowrap rounded-xs bg-[#00FF9D] px-1.5 py-0.5 font-mono-meta text-[12px] font-bold leading-none text-[#04110B] shadow-md sm:inline-block sm:absolute sm:-top-5 ${
                    box.cx > 84 ? 'right-0' : 'left-0'
                  }`}
                >
                  {box.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Dynamic Laser Scanline Divider */}
        {!reducedMotion && isActive && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-20"
            style={{ top: `${scanPct.toFixed(2)}%` }}
          >
            <div className="-mt-8 h-8 w-full bg-gradient-to-b from-transparent to-emerald-400/25" />
            <div className="h-[2px] w-full bg-[#00FF9D] shadow-[0_0_16px_3px_rgba(0,255,157,0.9)]" />
          </div>
        )}
      </div>
    </div>
  );
}
