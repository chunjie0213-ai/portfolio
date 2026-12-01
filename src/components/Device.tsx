import type { ReactNode, Ref } from 'react';

/**
 * CSS 3D device parts shared by the home "Big Bang" stage and the case-page demo:
 * a laptop base (keyboard, trackpad, front lip) and a lid (bezel with real edge thickness + screen).
 * Sizes come from the parent's --W / --H custom properties.
 */

const KEY_ROWS: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6],
  [1.6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.9],
  [2.4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.4],
  [1, 1, 1, 1.3, 5.6, 1.3, 1, 3],
];

/** Stacked slices behind the bezel give the lid / phone a visible edge when it turns. */
const EDGE_SLICES = 7;
const BASE_SLICES = 8;

export function LaptopBase({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="bb-base">
      <div className="bb-kbd">
        {KEY_ROWS.map((row, r) => (
          <div key={r} className={`bb-row${r === 0 ? ' bb-row--fn' : ''}`}>
            {row.map((w, k) => (
              <i key={k} style={{ flexGrow: w }} />
            ))}
          </div>
        ))}
      </div>
      <div className="bb-trackpad" />
      {/* stacked slices under the deck give the base a real, solid edge from any angle */}
      {Array.from({ length: BASE_SLICES }, (_, i) => (
        <span key={i} className="bb-base-edge" style={{ transform: `translateZ(${-(i + 1) * 1.6}px)` }} />
      ))}
    </div>
  );
}

export function DeviceLid({
  lidRef,
  bezelRef,
  children,
}: {
  lidRef?: Ref<HTMLDivElement>;
  bezelRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  return (
    <div ref={lidRef} className="bb-lid">
      <div ref={bezelRef} className="bb-bezel">
        {Array.from({ length: EDGE_SLICES }, (_, i) => (
          <span key={i} className="bb-edge" style={{ transform: `translateZ(${-(i + 1) * 1.2}px)` }} />
        ))}
      </div>
      <div className="bb-screen">{children}</div>
    </div>
  );
}
