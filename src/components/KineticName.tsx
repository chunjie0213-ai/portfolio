import { useEffect, useRef, useState } from 'react';
import { useApp, selectReducedMotion } from '../state/store.ts';

const FULL_W = '820';
const FULL_WD = '118';

/**
 * The name as a masthead above the figure. It reads in normal order: one line on wide
 * screens, two left-aligned lines on narrow ones, sized to fit the width exactly.
 * Each letter is a variable-font instance: the cursor carves it thinner and narrower,
 * and on boot the letters render in from hairline to full weight.
 */
export function KineticName({ name, id }: { name: string; id: string }) {
  const root = useRef<HTMLHeadingElement>(null);
  const reduced = useApp(selectReducedMotion);
  const bootDone = useApp((s) => s.bootDone);
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 720px)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const words = name.split(' ');
  const lines = narrow && words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [name];

  // Fit to width + zero layout shift: size the type so the longest line fills the width,
  // then give every letter a fixed cell at its heaviest/widest instance.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const chars = [...el.querySelectorAll<HTMLElement>('.mega-name__ch')];
    const lineEls = [...el.querySelectorAll<HTMLElement>('.mega-name__line')];
    const lock = () => {
      const saved = chars.map((c) => [c.style.getPropertyValue('--w'), c.style.getPropertyValue('--wd'), c.style.transition] as const);
      chars.forEach((c) => {
        c.style.transition = 'none';
        c.style.width = '';
        c.style.setProperty('--w', FULL_W);
        c.style.setProperty('--wd', FULL_WD);
      });
      el.style.fontSize = '100px';
      const avail = el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight);
      const widest = Math.max(...lineEls.map((l) => l.scrollWidth));
      const maxByHeight = window.innerHeight * (narrow ? 0.14 : 0.2);
      const size = Math.min((100 * avail) / Math.max(widest, 1), maxByHeight);
      el.style.fontSize = `${size.toFixed(2)}px`;
      const widths = chars.map((c) => c.getBoundingClientRect().width);
      chars.forEach((c, i) => {
        c.style.width = `${widths[i]}px`;
        c.style.setProperty('--w', saved[i][0] || FULL_W);
        c.style.setProperty('--wd', saved[i][1] || FULL_WD);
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
  }, [narrow]);

  // Render-in: hairline → heavy, staggered, once.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const chars = [...el.querySelectorAll<HTMLElement>('.mega-name__ch')];
    if (reduced) {
      chars.forEach((c) => {
        c.style.setProperty('--w', FULL_W);
        c.style.setProperty('--wd', FULL_WD);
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
      c.style.transitionDelay = `${i * 40}ms`;
      c.style.setProperty('--w', FULL_W);
      c.style.setProperty('--wd', FULL_WD);
    });
    const done = window.setTimeout(() => chars.forEach((c) => (c.style.transitionDelay = '0ms')), chars.length * 40 + 420);
    return () => window.clearTimeout(done);
  }, [bootDone, reduced, narrow]);

  // Cursor carving (fine pointers only).
  useEffect(() => {
    const el = root.current;
    if (!el || reduced || window.matchMedia('(hover: none)').matches) return;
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
        const k = Math.max(0, 1 - d / 260);
        const e = k * k * (3 - 2 * k);
        c.style.setProperty('--w', String(Math.round(820 - e * 560)));
        c.style.setProperty('--wd', String(Math.round(118 - e * 38)));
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
  }, [reduced, narrow]);

  return (
    <h1 id={id} ref={root} className="mega-name" aria-label={name}>
      {lines.map((line, li) => (
        <span key={`${li}-${line}`} className="mega-name__line" aria-hidden="true">
          {[...line].map((ch, ci) =>
            ch === ' ' ? (
              <span key={`${li}-${ci}`} className="mega-name__sp" />
            ) : (
              <span key={`${li}-${ci}`} className="mega-name__ch">
                {ch}
              </span>
            )
          )}
        </span>
      ))}
    </h1>
  );
}
