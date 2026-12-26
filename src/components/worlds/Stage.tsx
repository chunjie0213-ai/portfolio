import { useState, type ReactNode } from 'react';

/**
 * One photographic set per project, rendered with the same lens and sunlight.
 * The picture is always as wide as the page and stands on its bottom edge; above it the wall
 * colour simply continues, so nothing is ever stretched. Files live in public/sets.
 */
export interface WorldProps {
  /** On screen right now */
  active: boolean;
  /** Reduced motion: jump to the final state */
  still: boolean;
  className?: string;
}

/** Left edge, right edge, bottom, top, as shares of the full 16:9 picture */
export type Box = readonly [number, number, number, number];

export function Stage({
  focus = 0.5,
  wall,
  className = '',
  children,
}: {
  /** Phones show about half of the set; this share of its width is kept in the middle */
  focus?: number;
  /** Another colour for the wall above the picture, faded in while `shown` */
  wall?: { color: string; shown: boolean };
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
    >
      {wall && (
        <div
          className="set-wall"
          style={{ backgroundColor: wall.color, opacity: wall.shown ? 1 : 0 }}
        />
      )}
      <div className="set-stage" style={{ '--focus': focus } as React.CSSProperties}>
        {children}
      </div>
    </div>
  );
}

export function Plate({ name, shown = true }: { name: string; shown?: boolean }) {
  return (
    <img
      src={`/sets/${name}.webp`}
      alt=""
      width={2560}
      height={1440}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="set-plate"
      style={{ opacity: shown ? 1 : 0 }}
    />
  );
}

/** A small piece of the set in another state, laid exactly over the same spot */
export function Patch({ name, box, shown }: { name: string; box: Box; shown: boolean }) {
  // Fetched when first needed, then kept
  const [needed, setNeeded] = useState(shown);
  if (shown && !needed) setNeeded(true);
  if (!needed) return null;
  const [left, right, bottom, top] = box;
  return (
    <img
      src={`/sets/${name}.webp`}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className="set-patch"
      style={{
        left: `${left * 100}%`,
        width: `${(right - left) * 100}%`,
        bottom: `${bottom * 100}%`,
        height: `${(top - bottom) * 100}%`,
        opacity: shown ? 1 : 0,
      }}
    />
  );
}
