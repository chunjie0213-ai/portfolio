import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import type { ViewProject } from '../data/projects.ts';
import { useApp, selectReducedMotion } from '../state/store.ts';
import { useT } from '../i18n/index.ts';
import { useLinkHandler } from '../hooks/useRouter.tsx';
import { sfx } from '../audio/sound.ts';

/**
 * "Big Bang" project stage (CSS 3D, no WebGL). Scroll-scrubbed sequence:
 *   demo (real video on a floating screen) → dive → bang (screen shatters, layers spring apart,
 *   other real screens fly out) → flow (a packet runs through the real 5-step architecture flow)
 *   → principles (the project's real engineering points, then its stated trade-off)
 *   → assemble (everything snaps back) → done (a complete laptop with keyboard, or a phone).
 * Every image, video and sentence comes from portfolio.config.ts. Nothing is generated.
 */

type Phase = 'demo' | 'dive' | 'bang' | 'flow' | 'principle' | 'assemble' | 'done';

/** Other REAL screens of the project (never generated), for the flying satellites. */
export function extraShots(p: ViewProject): string[] {
  const out: string[] = [];
  const add = (src?: string) => {
    if (src && src !== p.previewImage && !out.includes(src)) out.push(src);
  };
  add(p.secondaryImage);
  for (const s of p.slides) {
    if (s.kind === 'image') add(s.src);
    if (s.kind === 'mobile-pair') s.images.forEach(add);
  }
  return out.slice(0, 3);
}

/** Scroll timeline in "units"; 1 unit ≈ UNIT screens of scrolling. */
const UNIT = 0.75;
export function timeline(cards: number) {
  let u = 0;
  const seg = (len: number): [number, number] => {
    const r: [number, number] = [u, u + len];
    u += len;
    return r;
  };
  const demo = seg(0.5);
  const dive = seg(0.6);
  const bang = seg(0.45);
  const flow = seg(1.6);
  const principles = seg(Math.max(1, cards) * 0.5);
  const implode = seg(0.55);
  const mac = seg(0.9);
  return { U: u, demo, dive, bang, flow, principles, implode, mac };
}

export function phaseAt(tl: ReturnType<typeof timeline>, s: number): Phase {
  if (s < tl.dive[0]) return 'demo';
  if (s < tl.bang[0]) return 'dive';
  if (s < tl.flow[0]) return 'bang';
  if (s < tl.principles[0]) return 'flow';
  if (s < tl.implode[0]) return 'principle';
  if (s < tl.mac[0]) return 'assemble';
  return 'done';
}

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
interface Spring {
  x: number;
  v: number;
  k: number;
  c: number;
}
const spring = (k: number, c: number): Spring => ({ x: 0, v: 0, k, c });
const step = (s: Spring, target: number, dt: number) => {
  s.v += (s.k * (target - s.x) - s.c * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
};

/** Small deterministic RNG so every visit shatters the same way. */
function rng(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 100000) / 100000;
  };
}

const KEY_ROWS: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6],
  [1.6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.9],
  [2.4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.4],
  [1, 1, 1, 1.3, 5.6, 1.3, 1, 3],
];

interface Props {
  project: ViewProject;
  mode: 'home' | 'case';
  /** Where "Skip" goes (home: the next scene). */
  skipTo?: string;
}

export function BigBang({ project: p, mode, skipTo }: Props) {
  const t = useT();
  const reduced = useApp(selectReducedMotion);
  const quick = useApp((s) => s.quickView);
  const onLink = useLinkHandler();
  const phone = p.formFactor === 'iphone-3d';
  const cards = p.points.length + 1;
  const tl = useMemo(() => timeline(cards), [cards]);
  const shots = useMemo(() => extraShots(p), [p]);
  const num = String(p.index + 1).padStart(2, '0');

  const [compact] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 900 : false));
  const COLS = phone ? (compact ? 4 : 5) : compact ? 8 : 12;
  const ROWS = phone ? (compact ? 8 : 10) : compact ? 5 : 7;
  const tiles = useMemo(() => {
    const r = rng(p.slug);
    const rnd = (a: number, b: number) => a + r() * (b - a);
    const out = [];
    for (let row = 0; row < ROWS; row++)
      for (let col = 0; col < COLS; col++) {
        const cx = (col + 0.5) / COLS - 0.5;
        const cy = (row + 0.5) / ROWS - 0.5;
        const len = Math.hypot(cx, cy) || 0.01;
        out.push({
          col,
          row,
          dx: (cx / len) * rnd(0.7, 1.9) + rnd(-0.25, 0.25),
          dy: (cy / len) * rnd(0.7, 1.9) + rnd(-0.25, 0.25),
          dz: rnd(0.2, 0.9),
          rx: rnd(-260, 260),
          ry: rnd(-260, 260),
          rz: rnd(-180, 180),
          ph: rnd(0, 6.28),
        });
      }
    return out;
  }, [p.slug, COLS, ROWS]);

  const [phase, setPhase] = useState<Phase>('demo');
  const [level, setLevel] = useState(-1);
  const [card, setCard] = useState(0);

  const trackRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const bezelRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  const packetRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slabRefs = useRef<(HTMLDivElement | null)[]>([]);
  const satRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ringRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hudRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (quick) return;
    const track = trackRef.current;
    const root = rootRef.current;
    const world = worldRef.current;
    if (!track || !root || !world) return;

    // ---- sizing: fit the device into a box that leaves room for the text columns ----
    const size = { W: 0, H: 0 };
    const satAspect = shots.map(() => 1.6);
    shots.forEach((src, i) => {
      const img = new Image();
      img.onload = () => (satAspect[i] = img.naturalWidth / img.naturalHeight);
      img.src = src;
    });
    const layout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const narrow = vw < 900;
      const aspect = phone ? 780 / 1688 : 1.6;
      const boxW = narrow ? vw * 0.74 : vw * 0.44;
      const boxH = narrow ? vh * (phone ? 0.36 : 0.3) : vh * (phone ? 0.56 : 0.46);
      const W = Math.min(boxW, boxH * aspect, phone ? 300 : 680);
      size.W = W;
      size.H = W / aspect;
      root.style.setProperty('--W', `${W}px`);
      root.style.setProperty('--H', `${size.H}px`);
      const tw = W / COLS;
      const th = size.H / ROWS;
      tiles.forEach((m, i) => {
        const el = tileRefs.current[i];
        if (!el) return;
        el.style.width = `${tw + 0.6}px`;
        el.style.height = `${th + 0.6}px`;
        el.style.left = `${m.col * tw}px`;
        el.style.top = `${m.row * th}px`;
        el.style.backgroundPosition = `${-m.col * tw}px ${-m.row * th}px`;
      });
    };
    layout();
    window.addEventListener('resize', layout);

    // ---- run only while the track is near the viewport ----
    let active = false;
    const io = new IntersectionObserver(
      ([e]) => {
        active = e.isIntersecting;
        const v = videoRef.current;
        if (v) {
          if (active && !reduced) void v.play().catch(() => {});
          else v.pause();
        }
        if (active && !raf) raf = requestAnimationFrame(frame);
      },
      { rootMargin: '60% 0px' }
    );
    io.observe(track);

    const S = { tilt: spring(70, 13), spread: spring(150, 11), shatter: spring(95, 9), sats: spring(120, 11), packet: spring(60, 12), mac: spring(90, 14) };
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    let raf = 0;
    let last = performance.now();
    let shake = 0;
    let banged = false;
    let tick = 0;
    let lastPhase: Phase | '' = '';
    let lastLevel = -2;
    let lastCard = -1;
    const satHidden = shots.map(() => false);

    const boxesOf = () =>
      [hudRef.current, sideRef.current]
        .filter((el): el is HTMLDivElement => !!el && el.offsetParent !== null)
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0)
        .map((r) => ({ l: r.left - 10, r: r.right + 10, t: r.top - 10, b: r.bottom + 10 }));
    const hits = (a: DOMRect, boxes: { l: number; r: number; t: number; b: number }[]) =>
      boxes.some((x) => a.right > x.l && a.left < x.r && a.bottom > x.t && a.top < x.b);

    function frame(now: number) {
      raf = 0;
      if (!active) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;
      const r = track!.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const prog = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      const s = prog * tl.U;
      const { W, H } = size;
      const narrow = window.innerWidth < 900;

      // targets
      const tiltT = sm(tl.dive[0], tl.dive[1], s);
      const eT = sm(tl.bang[0], tl.bang[0] + 0.25, s) * (1 - sm(tl.implode[0], tl.implode[1] - 0.1, s));
      const satT = sm(tl.bang[0] + 0.1, tl.bang[1], s) * (1 - sm(tl.implode[0], tl.implode[0] + 0.35, s));
      const pkT = sm(tl.flow[0] + 0.1, tl.flow[1] - 0.1, s);
      const mT = sm(tl.mac[0], tl.mac[0] + 0.6, s);

      const tilt = reduced ? tiltT : step(S.tilt, tiltT, dt);
      const spread = reduced ? eT : step(S.spread, eT, dt);
      const shatter = reduced ? 0 : step(S.shatter, eT, dt);
      const satk = reduced ? satT : step(S.sats, satT, dt);
      const pk = reduced ? pkT : step(S.packet, pkT, dt);
      const m = reduced ? mT : step(S.mac, mT, dt);

      // bang FX
      if (!banged && eT > 0.5) {
        banged = true;
        if (!reduced) {
          shake = 1;
          flashRef.current?.animate([{ opacity: 0.8 }, { opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
          ringRefs.current.forEach((rg, i) => {
            if (!rg) return;
            const end = W * (1.5 + i * 0.6);
            rg.animate(
              [
                { width: '10px', height: '10px', margin: '-5px', opacity: 1 },
                { width: `${end}px`, height: `${end}px`, margin: `${-end / 2}px`, opacity: 0 },
              ],
              { duration: 900 + i * 300, delay: i * 120, easing: 'cubic-bezier(.22,1,.36,1)' }
            );
          });
          sfx('thump');
        }
      }
      if (banged && eT < 0.1) banged = false;
      shake = Math.max(0, shake - dt * 3.2);

      // camera: face-on → isometric dive → laptop three-quarter view
      pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 5);
      pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 5);
      const orbit = reduced ? 0 : Math.max(spread, m * 0.5);
      const sx = (Math.random() - 0.5) * 22 * shake;
      const sy = (Math.random() - 0.5) * 22 * shake;
      const isoX = 56;
      const isoZ = -36;
      const macX = phone ? 62 : 64;
      const macZ = phone ? -18 : -26;
      const rx = (isoX * tilt) * (1 - m) + macX * m - pointer.sy * 12 * orbit;
      const rz = (isoZ * tilt) * (1 - m) + macZ * m + pointer.sx * 20 * orbit;
      // keep the exploded stack and the finished device inside the frame (a phone is tall, a laptop is wide)
      const lift = spread * H * (phone ? (narrow ? 0.12 : 0.4) : narrow ? 0 : 0.6); // the deep layer stack would run off the bottom
      const drop = narrow && phone ? H * 0.14 * (1 - m) : 0; // clear of the buttons on a phone screen
      const ty = tilt * H * (narrow ? -0.2 : phone ? -0.08 : 0.1) * (1 - m) - lift + drop + m * H * (phone ? 0.4 : narrow ? 0.32 : 0.02);
      const tx = narrow && !phone ? -m * W * 0.1 : 0;
      const sc = 1 - tilt * 0.12 * (1 - m) - spread * (phone ? 0.22 : narrow ? 0 : 0.16) - m * (phone ? 0.16 : narrow ? 0.22 : 0.24);
      world!.style.transform = `translate(${sx + tx}px, ${sy + ty}px) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${sc})`;

      // the device
      const lid = lidRef.current;
      if (lid) lid.style.transform = `rotateX(${-(phone ? 82 : 100) * m}deg)`;
      if (bezelRef.current) bezelRef.current.style.opacity = String(Math.min(1, m * 1.6));
      if (baseRef.current) {
        baseRef.current.style.opacity = String(Math.min(1, m * 1.4));
        baseRef.current.style.transform = `translateZ(${-(1 - m) * H * 0.7}px)`;
      }
      if (mediaRef.current) mediaRef.current.style.opacity = String(1 - sm(0.02, 0.2, Math.max(shatter, reduced ? spread : 0)));

      // architecture layers spread below the screen
      const gap = Math.min(H, 420) * (narrow ? 0.3 : 0.36);
      slabRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.transform = `translateZ(${-(i + 1) * gap * spread}px) rotateZ(${spread * (i % 2 ? 1.6 : -1.6)}deg)`;
        el.style.opacity = String(Math.min(1, spread * 3));
      });

      // screen shards
      tick++;
      const boxes = tick % 3 === 0 ? boxesOf() : null;
      const time = now / 1000;
      tileRefs.current.forEach((el, i) => {
        if (!el) return;
        const mt = tiles[i];
        const k = shatter;
        const drift = Math.sin(time * 0.9 + mt.ph) * 10 * Math.min(1, k);
        el.style.transform = `translate3d(${mt.dx * W * 0.62 * k}px, ${mt.dy * H * 0.75 * k + drift}px, ${mt.dz * H * 0.9 * k + 2}px) rotateX(${mt.rx * k}deg) rotateY(${mt.ry * k}deg) rotateZ(${mt.rz * k}deg)`;
        if (k < 0.02) el.style.opacity = '0';
        else if (boxes) el.style.opacity = hits(el.getBoundingClientRect(), boxes) ? '0' : '1';
      });

      // other real screens fly out and float
      const spots = narrow
        ? [[-0.55, -0.85, 0.5, -8], [0.6, -0.65, 0.35, 7], [0.15, 0.6, 0.15, -4]]
        : [[-1.05, -0.62, 0.55, -8], [1.08, -0.42, 0.35, 7], [-0.2, 1.05, 0.15, -4]];
      satRefs.current.forEach((el, i) => {
        if (!el) return;
        const [x, y, z, rot] = spots[i];
        const a = satAspect[i];
        const sw = a >= 1 ? W * 0.5 : H * 0.42 * a;
        const sh = sw / a;
        el.style.width = `${sw}px`;
        el.style.height = `${sh}px`;
        el.style.marginLeft = `${-sw / 2}px`;
        el.style.marginTop = `${-sh / 2}px`;
        const bob = Math.sin(time * 0.8 + i * 2) * 8 * satk;
        el.style.transform = `translate3d(${x * W * 0.62 * satk}px, ${y * H * 0.9 * satk + bob}px, ${z * H * satk + 4}px) rotateZ(${rot * satk}deg) scale(${0.35 + 0.65 * satk})`;
        // never paint a screenshot over the text (re-tested every third frame, remembered in between)
        if (boxes) satHidden[i] = hits(el.getBoundingClientRect(), boxes);
        const vis = Math.min(1, satk * 2.5);
        el.style.opacity = String(satHidden[i] ? 0 : vis);
      });

      // data packet descends through the five layers
      const lv = pk * 5;
      const pz = -lv * gap * spread + 30 * (1 - Math.abs(Math.sin(lv * Math.PI)));
      if (packetRef.current) {
        packetRef.current.style.transform = `translateZ(${pz}px)`;
        packetRef.current.style.opacity = String(spread > 0.6 && pk > 0.01 && pk < 0.995 ? 1 : 0);
      }
      const ph = phaseAt(tl, s);
      const lvl = ph === 'flow' && spread > 0.6 ? Math.min(4, Math.floor(Math.min(4.999, Math.max(0, lv)))) : -1;
      slabRefs.current.forEach((el, i) => el?.classList.toggle('is-hot', lvl === i));
      const cardIdx = ph === 'principle' ? Math.min(cards - 1, Math.floor((s - tl.principles[0]) / 0.5)) : -1;

      if (ph !== lastPhase) {
        lastPhase = ph;
        setPhase(ph);
        root!.dataset.phase = ph;
      }
      if (lvl !== lastLevel) {
        lastLevel = lvl;
        setLevel(lvl);
        if (lvl >= 0) sfx('tick');
      }
      if (cardIdx !== lastCard) {
        lastCard = cardIdx;
        if (cardIdx >= 0) setCard(cardIdx);
      }
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', layout);
      window.removeEventListener('pointermove', onPointer);
    };
  }, [quick, reduced, tl, tiles, shots, phone, COLS, ROWS, cards]);

  const openLink =
    mode === 'home' ? (
      <a
        href={`/work/${p.slug}`}
        onClick={(e) => {
          sfx('thump');
          onLink(e);
        }}
        className="btn-primary bb-open"
        data-testid={`work-row-${p.slug}`}
      >
        {t.work.open}
        <span className="sr-only">: {p.title}</span> <ArrowRight className="arrow" size={18} aria-hidden="true" />
      </a>
    ) : null;

  // Quick view: everything as text, no 3D.
  if (quick) {
    return (
      <div className="bb-quick" data-testid={`bigbang-${p.slug}`}>
        <p className="bb-num">{num}</p>
        <h3 className="bb-title">{p.title}</h3>
        <p className="t-mono" style={{ color: 'var(--ink)' }}>
          {p.role}
        </p>
        <p className="t-body">{p.shortLine}</p>
        <ol className="bb-flow-list">
          {p.flow.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ol>
        {openLink}
      </div>
    );
  }

  const phaseLabel =
    phase === 'principle'
      ? card < cards - 1
        ? `${t.bigbang.strength} ${card + 1} ${t.bigbang.of} ${cards - 1}`
        : t.bigbang.tradeoff
      : t.bigbang.phases[phase];
  const showLegend = phase === 'flow' || phase === 'principle';
  const point = phase === 'principle' && card < cards - 1 ? p.points[card] : null;
  const media = p.demoVideoPath;

  return (
    <div
      ref={trackRef}
      className={`bb ${mode === 'case' ? 'bb--bleed' : ''}`}
      style={{ height: `${(tl.U * UNIT + 1) * 100}svh` }}
      data-testid={`bigbang-${p.slug}`}
    >
      <div ref={rootRef} className={`bb-pin${phone ? ' bb--phone' : ''}`} data-phase="demo">
        {/* Text: always real DOM, above the 3D layer */}
        <div ref={hudRef} className="bb-hud">
          <p className="bb-num" aria-hidden="true">
            {num}
          </p>
          <h3 className="bb-title">{p.title}</h3>
          <p className="t-mono bb-role">{p.role}</p>
          <p className="bb-phase" aria-live="off">
            <i aria-hidden="true" /> {phaseLabel}
          </p>
          <div className="bb-actions">
            {openLink}
            {skipTo && (
              <a href={skipTo} onClick={onLink} className="btn-ghost bb-skip">
                {t.bigbang.skip} <ArrowDown size={15} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <div ref={sideRef} className={`bb-side${showLegend ? ' is-on' : ''}`} aria-hidden="true">
          {phase === 'principle' ? (
            <div className="bb-card" key={card}>
              {point ? (
                <>
                  <p className="t-mono">
                    {t.bigbang.strength} {card + 1} / {cards - 1}
                  </p>
                  <p className="bb-card__title">{point.title}</p>
                  <p className="bb-card__body">{point.detail}</p>
                </>
              ) : (
                <>
                  <p className="t-mono">{t.bigbang.tradeoff}</p>
                  <p className="bb-card__body bb-card__quote">{p.tradeoffs}</p>
                </>
              )}
            </div>
          ) : (
            <div className="bb-legend">
              <p className="t-mono">{t.case.flow}</p>
              {p.flow.map((n, i) => (
                <div key={n} className={level === i ? 'is-hot' : ''}>
                  <span className="t-num">0{i + 1}</span> {n}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Screen readers get the whole story at once (the 3D is decorative). */}
        <div className="sr-only">
          <p>{p.shortLine}</p>
          <ol>
            {p.flow.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ol>
          <ul>
            {p.points.map((pt) => (
              <li key={pt.title}>
                {pt.title}: {pt.detail}
              </li>
            ))}
          </ul>
          <p>{p.tradeoffs}</p>
        </div>

        {/* 3D scene */}
        <div className="bb-viewport" aria-hidden="true">
          <div ref={worldRef} className="bb-world">
            {[1, 2, 3, 4, 5].map((n, i) => (
              <div
                key={n}
                ref={(el) => {
                  slabRefs.current[i] = el;
                }}
                className="bb-layer bb-slab"
              >
                <b>0{n}</b>
                <span>{p.flow[i]}</span>
              </div>
            ))}
            {shots.map((src, i) => (
              <div
                key={src}
                ref={(el) => {
                  satRefs.current[i] = el;
                }}
                className="bb-sat"
                style={{ backgroundImage: `url(${src})` }}
              />
            ))}

            {!phone && (
              <div ref={baseRef} className="bb-base">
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
                <div className="bb-lip" />
              </div>
            )}

            <div ref={lidRef} className="bb-lid">
              <div ref={bezelRef} className="bb-bezel" />
              <div className="bb-screen">
                <div ref={mediaRef} className="bb-media">
                {media ? (
                  <video
                    ref={videoRef}
                    src={media}
                    poster={p.previewImage}
                    muted
                    loop
                    playsInline
                    preload="none"
                    {...{ 'webkit-playsinline': 'true' }}
                  />
                ) : (
                  <img src={p.previewImage} alt="" draggable={false} />
                )}
                </div>
                {tiles.map((m, i) => (
                  <div
                    key={`${m.col}-${m.row}`}
                    ref={(el) => {
                      tileRefs.current[i] = el;
                    }}
                    className="bb-tile"
                    style={{ backgroundImage: `url(${p.previewImage})` }}
                  />
                ))}
              </div>
            </div>

            <div ref={packetRef} className="bb-packet" />
            {[0, 1].map((i) => (
              <div
                key={i}
                ref={(el) => {
                  ringRefs.current[i] = el;
                }}
                className="bb-ring"
              />
            ))}
          </div>
        </div>
        <div ref={flashRef} className="bb-flash" aria-hidden="true" />
      </div>
    </div>
  );
}
