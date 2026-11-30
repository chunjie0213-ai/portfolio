import { useEffect, useRef } from 'react';
import { useApp, selectReducedMotion } from '../state/store.ts';

/**
 * The giant name behind the figure. Each letter is a variable-font instance: the cursor
 * carves it thin and condensed (Mona Sans wght/wdth axes), and on boot the letters
 * "render in" from hairline to full weight in step with the figure's seam sweep.
 */
export function KineticName({ name, id }: { name: string; id: string }) {
  const root = useRef<HTMLHeadingElement>(null);
  const reduced = useApp(selectReducedMotion);
  const bootDone = useApp((s) => s.bootDone);
  const lines = name.split(' ');

  // Zero layout shift: each letter gets a fixed cell sized to its heaviest/widest instance,
  // so changing the variable axes never moves neighbours (measured after fonts load + resize).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const chars = [...el.querySelectorAll<HTMLElement>('.mega-name__ch')];
    const lock = () => {
      const saved = chars.map((c) => [c.style.getPropertyValue('--w'), c.style.getPropertyValue('--wd'), c.style.transition] as const);
      chars.forEach((c) => {
        c.style.transition = 'none';
        c.style.width = '';
        c.style.setProperty('--w', '820');
        c.style.setProperty('--wd', '118');
      });
      const widths = chars.map((c) => c.getBoundingClientRect().width);
      chars.forEach((c, i) => {
        c.style.width = `${widths[i]}px`;
        c.style.setProperty('--w', saved[i][0] || '820');
        c.style.setProperty('--wd', saved[i][1] || '118');
      });
      void el.offsetWidth;
      chars.forEach((c, i) => (c.style.transition = saved[i][2]));
    };
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, 120);
    };
    lock();
    void document.fonts?.ready.then(lock);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(timer);
    };
  }, []);

  // Render-in: hairline → heavy, staggered, once.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const chars = [...el.querySelectorAll<HTMLElement>('.mega-name__ch')];
    if (reduced) {
      chars.forEach((c) => {
        c.style.setProperty('--w', '820');
        c.style.setProperty('--wd', '118');
      });
      return;
    }
    if (!bootDone) {
      chars.forEach((c) => {
        c.style.setProperty('--w', '200');
        c.style.setProperty('--wd', '75');
      });
      return;
    }
    chars.forEach((c, i) => {
      c.style.transitionDelay = `${i * 45}ms`;
      c.style.setProperty('--w', '820');
      c.style.setProperty('--wd', '118');
    });
    const done = window.setTimeout(() => chars.forEach((c) => (c.style.transitionDelay = '0ms')), chars.length * 45 + 420);
    return () => window.clearTimeout(done);
  }, [bootDone, reduced]);

  // Cursor carving.
  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const chars = [...el.querySelectorAll<HTMLElement>('.mega-name__ch')];
    let raf = 0;
    let px = -9999;
    let py = -9999;
    const apply = () => {
      raf = 0;
      if (!useApp.getState().bootDone) return;
      for (const c of chars) {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
        const k = Math.max(0, 1 - d / 320);
        const e = k * k * (3 - 2 * k);
        c.style.setProperty('--w', String(Math.round(820 - e * 640)));
        c.style.setProperty('--wd', String(Math.round(118 - e * 43)));
      }
    };
    const onMove = (ev: PointerEvent) => {
      px = ev.clientX;
      py = ev.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      px = py = -9999;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return (
    <h1 id={id} ref={root} className="mega-name" aria-label={name}>
      {lines.map((line, li) => (
        <span key={line} className="mega-name__line" aria-hidden="true">
          {[...line].map((ch, ci) => (
            <span key={`${li}-${ci}`} className="mega-name__ch">
              {ch}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
