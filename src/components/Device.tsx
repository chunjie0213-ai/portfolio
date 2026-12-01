import type { ReactNode, Ref } from 'react';

/**
 * CSS 3D device parts shared by the home "Big Bang" stage and the case-page demo, drawn to the
 * proportions of a real 14-inch laptop (31.3 × 22.1 cm, 1.55 cm thick):
 * - lid: black glass bezel (thin sides, notch, deeper chin) in an aluminium shell with real edge thickness
 * - base: same width as the lid, keyboard in a black well between two speaker grilles,
 *   a large trackpad, a thumb notch on the front edge, and a solid aluminium edge.
 * Sizes come from the parent's --W / --H (the screen's size).
 */

type Key = number | 'arrows';
/** Key widths in key units, row by row (function row is full height, like the real thing). */
const KEY_ROWS: Key[][] = [
  [1.55, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.55],
  [1.55, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1.85, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75],
  [2.35, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [1, 1, 1, 1.25, 4.9, 1.25, 1, 'arrows'],
];

/** Stacked 1px slices give the lid and the base a continuous aluminium edge from any angle. */
const LID_SLICES = 6;
const BASE_SLICES = 14;

export function LaptopBase({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="bb-base">
      <div className="bb-deck">
        <span className="bb-grille bb-grille--l" />
        <div className="bb-kbd">
          {KEY_ROWS.map((row, r) => (
            <div key={r} className="bb-row">
              {row.map((k, i) =>
                k === 'arrows' ? (
                  <span key={i} className="bb-arrows">
                    <i />
                    <span>
                      <i />
                      <i />
                    </span>
                    <i />
                  </span>
                ) : (
                  <i key={i} style={{ flexGrow: k }} />
                )
              )}
            </div>
          ))}
        </div>
        <span className="bb-grille bb-grille--r" />
        <div className="bb-trackpad" />
        <span className="bb-thumb" />
      </div>
      {Array.from({ length: BASE_SLICES }, (_, i) => (
        <span
          key={i}
          className="bb-base-edge"
          style={{ transform: `translateZ(${-(i + 1)}px)`, filter: `brightness(${1 - i * 0.022})` }}
        />
      ))}
      <span className="bb-base-shadow" style={{ transform: `translateZ(${-(BASE_SLICES + 1)}px)` }} />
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
        {Array.from({ length: LID_SLICES }, (_, i) => (
          <span key={i} className="bb-edge" style={{ transform: `translateZ(${-(i + 1)}px)` }} />
        ))}
        <span className="bb-notch" />
      </div>
      <div className="bb-screen">{children}</div>
    </div>
  );
}
