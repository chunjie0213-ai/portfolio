/**
 * Home-page "world" registry (plain mutable module, no React state).
 *
 * Each full-screen scene registers its element and the camera stop it represents.
 * The 3D camera rig reads the scenes' positions every frame and turns the native scroll
 * position into a float stop index `f` — one continuous spline flight through the world.
 */
export type WorldStop =
  | { kind: 'avatar' }
  | { kind: 'project'; slug: string }
  | { kind: 'companion' }
  | { kind: 'intro' }
  | { kind: 'contact' };

export interface WorldEntry {
  el: HTMLElement;
  stop: WorldStop;
}

export const world = {
  entries: [] as WorldEntry[],
  /** Float index into entries, written by the camera rig each frame. */
  f: 0,
};

export function registerStop(el: HTMLElement, stop: WorldStop): () => void {
  const entry = { el, stop };
  world.entries.push(entry);
  sortEntries();
  return () => {
    world.entries = world.entries.filter((e) => e !== entry);
  };
}

function sortEntries() {
  world.entries.sort((a, b) => {
    const pos = a.el.compareDocumentPosition(b.el);
    return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });
}

/**
 * Scroll anchor of a scene: the scroll position at which the scene is "held" (its middle
 * centred in the viewport, or its top for the first scene).
 */
export function anchorY(el: HTMLElement, index: number, scrollY: number, viewH: number): number {
  const r = el.getBoundingClientRect();
  const top = r.top + scrollY;
  if (index === 0) return 0;
  // Held slightly after the scene's top reaches the top of the screen (long scenes are not
  // held at their middle, or the camera would still be travelling while you read them).
  return top + Math.min(Math.max(0, (r.height - viewH) / 2), viewH * 0.15);
}

/** Piecewise-linear map from scroll position to float stop index (pure, unit-tested). */
export function stopIndex(anchors: number[], scrollY: number): number {
  if (anchors.length === 0) return 0;
  if (scrollY <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (scrollY <= b) return b > a ? i + (scrollY - a) / (b - a) : i + 1;
  }
  return anchors.length - 1;
}
