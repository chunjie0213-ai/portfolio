import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import type { Project } from './data';
import { LiveScreen } from './Screens';
import bands from './bands.json';
import pressed from './keys.json';

type Point = [number, number];
interface Shape { keys: Point[][]; screen?: Point[] }
export const SHAPES = bands as unknown as Record<string, Shape>;
export const cut = (p: Point[]) => `polygon(${p.map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(',')})`;
type Place = [x: number, y: number, w: number, h: number, sw: number, sh: number, sx: number, sy: number];
const PRESSED = pressed as unknown as Record<string, { half?: Place; full: Place }[]>;

/** The photographs of one key going down: touched, then pressed to the end, each with its own shadow */
export function Dips({ name, i }: { name: string; i: number }) {
  const key = PRESSED[name][i];
  const lay = ([x, y, w, h, sw, sh, sx, sy]: Place): CSSProperties => ({
    left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`,
    backgroundImage: `url(/desk/band/${name}-keys.webp)`, backgroundSize: `${sw}% ${sh}%`, backgroundPosition: `${sx}% ${sy}%`,
  });
  return <>{key.half && <b className="dip half" style={lay(key.half)} />}<b className="dip full" style={lay(key.full)} /></>;
}

/** What waits behind the button */
const GO: Record<string, string> = {
  mylawatan: 'See MYLawatan', mysumber: 'See the app', 'ecosec-constructguard': 'See the dashboard', 'hripcb-lab': 'Find the faults', 'tarumt-chatbot': 'Try the chatbot',
};

const W = 1000, H = 625;
/** Lays a flat W by H picture on the four corners of the photographed screen */
function lay(q: Point[], w: number, h: number) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.map(([x, y]) => [x * w, y * h]);
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + k * x3) / H, (y3 - y0 + k * y3) / H, 0, k / H, 0, 0, 1, 0, x0, y0, 0, 1].map((n) => +n.toFixed(8)).join(',')})`;
}

interface Props { project: Project; play: boolean; phone: boolean; onOpen: (slug: string, e: MouseEvent) => void }

/** One project on a desk of its own colour. The keys that spell its name drop onto the desk once, when it comes into view. */
export function Band({ project: p, play, phone, onOpen }: Props) {
  const root = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState<'wait' | 'near' | 'drop' | 'done'>(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'wait'));
  const [fit, setFit] = useState('');
  const name = phone ? `${p.slug}-port` : p.slug;
  const shape = SHAPES[name];

  useLayoutEffect(() => {
    const el = root.current!.querySelector('.shot')!;
    const ro = new ResizeObserver(() => setFit(lay(shape.screen!, el.clientWidth, el.clientHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [shape]);

  useEffect(() => {
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStep((s) => (s === 'wait' ? 'near' : s)); near.disconnect(); } }, { rootMargin: '45% 0px' });
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStep((s) => (s === 'done' ? s : 'drop')); seen.disconnect(); } }, { rootMargin: '0px 0px -38% 0px' });
    near.observe(root.current!);
    seen.observe(root.current!);
    return () => { near.disconnect(); seen.disconnect(); };
  }, []);
  useEffect(() => {
    if (step !== 'drop') return;
    const done = () => setStep('done');
    if (!play) { done(); return; }
    film.current?.play().catch(done);
    // Never leave the name off the desk if the film stalls
    const t = setTimeout(done, 3500);
    return () => clearTimeout(t);
  }, [step, play]);

  const left = Math.min(...shape.keys.flat().map(([x]) => x)), low = Math.max(...shape.keys.flat().map(([, y]) => y));
  return (
    <article ref={root} className="band" data-step={step} style={{ '--ground': p.ground, '--ink': p.ink, '--left': `${(left * 100 + (left < .2 ? 1.1 : .3)).toFixed(2)}%`, '--low': low, '--foot': Math.max(...shape.screen!.map(([, y]) => y)) } as CSSProperties}>
      <a className="shot" data-row={p.slug} href={`#/${p.slug}`} tabIndex={-1} aria-hidden="true" onClick={(e) => onOpen(p.slug, e)}>
        <img src={`/desk/band/${name}.webp`} srcSet={phone ? undefined : `/desk/band/${name}.webp 1440w, /desk/band/${name}-2x.webp 2880w`} sizes="100vw" alt="" width={phone ? 960 : 2880} height={phone ? 1920 : 1440} loading="lazy" decoding="async" />
        {step !== 'done' && (
          <video tabIndex={-1} ref={film} className="drop" src={step === 'wait' ? undefined : `/desk/band/${name}.mp4`} poster={step === 'wait' ? undefined : `/desk/band/${name}-0.webp`} width={phone ? 720 : 1600} height={phone ? 1440 : 800} muted playsInline preload="auto" onEnded={() => setStep('done')} onError={() => setStep('done')} />
        )}
        {step === 'done' && <i className="all" style={{ backgroundImage: `url(/desk/band/${name}-down.webp)` }} />}
        <span className="glass" style={{ width: W, height: H, transform: fit }}><LiveScreen slug={p.slug} play={play && step === 'done'} /></span>
        {step === 'done' && shape.keys.map((k, i) => <Fragment key={i}><i className="cap" style={{ clipPath: cut(k) }} /><Dips name={name} i={i} /></Fragment>)}
      </a>
      <div className="tell">
        <h2 className="sr">{p.title}</h2>
        <p className="line">{p.line}</p>
        <p>{p.myPart}</p>
        <p className="with">{p.stack.join(', ')}</p>
        <a className="fill" href={`#/${p.slug}`} onClick={(e) => onOpen(p.slug, e)}>{GO[p.slug]}</a>
      </div>
    </article>
  );
}
