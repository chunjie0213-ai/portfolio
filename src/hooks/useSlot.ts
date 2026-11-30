import { useCallback, useEffect, useRef } from 'react';
import { useApp, type SlotKind } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';

/**
 * Registers a DOM element as the 3D layer's render slot and feeds pointer state to it.
 * Returns a callback ref. Pointer handling is plain DOM: no React state on move.
 */
export function useSlot(kind: SlotKind, opts: { drag?: boolean; onAvatarClick?: () => void } = {}) {
  const setSlot = useApp((s) => s.setSlot);
  const elRef = useRef<HTMLElement | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const { drag = false, onAvatarClick } = opts;
  const clickRef = useRef(onAvatarClick);
  clickRef.current = onAvatarClick;

  const ref = useCallback(
    (el: HTMLElement | null) => {
      cleanup.current?.();
      cleanup.current = null;
      elRef.current = el;
      if (!el) return;

      let dragStartX = 0;
      let dragging = false;
      let pressTimer = 0;
      let moved = false;

      const setPos = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        slotPointer.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        slotPointer.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      };
      const onEnter = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') slotPointer.inside = true;
        setPos(e);
      };
      const onMove = (e: PointerEvent) => {
        setPos(e);
        if (dragging) {
          const dx = (e.clientX - dragStartX) / el.clientWidth;
          if (Math.abs(dx) > 0.01) moved = true;
          slotPointer.drag = Math.max(-0.6, Math.min(0.6, dx * 1.6));
        }
      };
      const onLeave = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') slotPointer.inside = false;
      };
      const onDown = (e: PointerEvent) => {
        setPos(e);
        moved = false;
        if (drag) {
          dragging = true;
          dragStartX = e.clientX;
          el.setPointerCapture?.(e.pointerId);
        }
        // Touch: press-and-hold opens the seam.
        if (e.pointerType !== 'mouse') {
          window.clearTimeout(pressTimer);
          pressTimer = window.setTimeout(() => {
            slotPointer.pressed = true;
            slotPointer.inside = true;
          }, 260);
        }
      };
      const onUp = () => {
        window.clearTimeout(pressTimer);
        if (slotPointer.pressed) {
          slotPointer.pressed = false;
          slotPointer.inside = false;
        }
        dragging = false;
        slotPointer.drag = 0;
      };
      const onClick = () => {
        if (!moved) clickRef.current?.();
      };

      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('pointerdown', onDown);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      el.addEventListener('click', onClick);
      setSlot(el, kind);

      cleanup.current = () => {
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        el.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        el.removeEventListener('click', onClick);
        window.clearTimeout(pressTimer);
        slotPointer.inside = false;
        slotPointer.pressed = false;
        slotPointer.drag = 0;
        if (useApp.getState().slot === el) setSlot(null, null);
      };
    },
    [kind, drag, setSlot]
  );

  useEffect(() => () => cleanup.current?.(), []);
  return ref;
}
