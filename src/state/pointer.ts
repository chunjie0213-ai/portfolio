/**
 * Mutable pointer state for the active 3D slot, written by DOM listeners and read by the
 * 3D layer every frame. Plain object on purpose: pointer moves must never re-render React.
 */
export const slotPointer = {
  /** 0..1 across the slot, origin top-left. */
  x: 0.5,
  y: 0.5,
  inside: false,
  pressed: false,
  /** Stage drag rotation offset in radians (springs back to 0 when released). */
  drag: 0,
  /** Seam position set by the About page slider (0.5..1), or null when not in manual mode. */
  manualLine: null as number | null,
  /** Incremented on every click/tap on the figure (squash & stretch impulse). */
  pokes: 0,
  /** Index of the flow node hovered in the DOM list (mirrored in the 3D rail). */
  flowFocus: -1,
};
