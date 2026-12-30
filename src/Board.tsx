import { useEffect, useRef, useState, type ReactNode, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';
import layout from './keys.json';
import { PROFILE, PROJECTS, titleOf } from './data';
import { LiveScreen } from './Screens';
import { click } from './press';
import { Wind } from './Wind';
import { Words, greeting, lookup, skillsFor } from './Words';

export interface Key { id: string; kind: string; label?: string; x: number; y: number; w: number; h: number }
const KEYS = layout.land as Key[];

/**
 * A photograph of the keyboard with real links and buttons lying over the keys.
 * All positions are in key units (--u in the style sheet) and match render/kb.
 */
const PHOTO = { left: -14, top: 9, eye: 0.1, lift: 1 + 0.56 / 33.44, down: { x: -8.2, y: 3.7, w: 16.4, h: 7.4 } } as const;
const u = (n: number) => `calc(var(--u) * ${n.toFixed(4)})`;

interface Props {
  skill: { name: string; projects: string[] } | null;
  onSkill: (name: string) => void;
  live: boolean;
  /** A word for the row with the name */
  say: string | null;
  point: Key | null;
  fallback: ReactNode;
  blocked: boolean;
  /** False while the opening film still covers the desk */
  ready: boolean;
  onLive: (live: boolean) => void;
  onPoint: (key: Key | null) => void;
  onOpen: (slug: string, e: MouseEvent<HTMLElement>) => void;
}

export function Board({ skill, say, live, blocked, ready, point, fallback, onLive, onSkill, onPoint, onOpen }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState('');
  const [reply, setReply] = useState(false);
  const p = PHOTO;
  const match = lookup(typed);
  const target = typed ? match.project?.slug : point && ['screen', 'title', 'small'].includes(point.kind)
    ? point.id.replace(/^t:/, '') : undefined;
  const active = target ? null : typed ? match.skill : skill;
  const preview = point?.kind === 'skill' && say && say !== point.label;
  const lit = target ? skillsFor(target) : [];
  const words = reply ? 'HI FROM KL' : typed || (!target ? (preview ? point.label : say) : null);

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => { if (reduce.matches) onLive(false); };
    stop();
    reduce.addEventListener('change', stop);
    return () => reduce.removeEventListener('change', stop);
  }, [onLive]);

  useEffect(() => {
    onPoint(null);
    if (blocked) { setTyped(''); setReply(false); }
  }, [blocked, onPoint]);

  useEffect(() => {
    if (!typed) return;
    const answer = match.hello && window.setTimeout(() => setReply(true), 460);
    const reset = window.setTimeout(() => { setTyped(''); setReply(false); }, 5500);
    return () => { if (answer) clearTimeout(answer); clearTimeout(reset); };
  }, [typed, match.hello]);

  useEffect(() => {
    if (blocked) return;
    const press = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.metaKey || e.ctrlKey ||
          document.querySelector('dialog[open]') || !(e.target instanceof HTMLElement) ||
          e.target.isContentEditable || e.target.closest('input,textarea,select,[role=textbox]')) return;
      const board = root.current!;
      if (e.key === 'Escape') {
        setTyped('');
        setReply(false);
        onPoint(null);
        if (say) onSkill(say);
        return;
      }
      if (e.target !== document.body && !e.target.closest('.desk')) return;
      const row = board.querySelector('[data-id=n0]')!.getBoundingClientRect();
      if (row.bottom <= 0 || row.top >= innerHeight) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (e.target !== document.body || !typed) return;
        e.preventDefault();
        if (e.repeat) return;
        if (e.key === 'Enter') {
          if (match.project) board.querySelector<HTMLElement>(`[data-id="${match.project.slug}"]`)?.click();
          else if (match.skill) {
            if (say !== match.skill.name) onSkill(match.skill.name);
            setTyped('');
          }
          return;
        }
      } else if (e.key === 'Backspace') {
        if (!typed) return;
        e.preventDefault();
        setReply(false);
        setTyped(t => t.slice(0, -1));
        return;
      } else if (!/^[a-z0-9.-]$/i.test(e.key) || e.repeat) return;
      if ((!typed || reply) && /^[1-5]$/.test(e.key)) {
        board.querySelectorAll<HTMLElement>('[data-kind=screen]')[Number(e.key) - 1]?.click();
        return;
      }
      // A printable key starts typing. Leave Space and Enter native on focused controls.
      if (e.target !== document.body) e.target.blur();
      click('down');
      setReply(false);
      setTyped(t => (reply || t.length >= 32 ? '' : t) + e.key.toUpperCase());
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [blocked, typed, reply, match.project, match.skill, say, onSkill, onPoint]);

  const dip = (id: string, ms: number, how = 'data-down') => {
    const el = root.current?.querySelector(`[data-id="${id}"]`);
    el?.setAttribute(how, '');
    setTimeout(() => el?.removeAttribute(how), ms);
  };
  /** Pressing a letter of the name runs through the board like a ring on water */
  const ring = (id: string) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const k = KEYS.find((q) => q.id === id)!;
    KEYS.forEach((q) => {
      if (q.id !== id) setTimeout(() => dip(q.id, 120, 'data-dip'), 40 + Math.hypot(q.x - k.x, (q.y - k.y) * 1.2) * 48);
    });
  };
  const liveRef = useRef(live);
  liveRef.current = live;
  // The name is typed once on arrival, in under a second
  useEffect(() => {
    if (!ready || !liveRef.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers = KEYS.filter((k) => k.kind === 'name').map((k) => window.setTimeout(() => { if (liveRef.current) dip(k.id, 130); }, 260 + 75 * Number(k.id.slice(1))));
    return () => timers.forEach(clearTimeout);
  }, [ready]);
  const clear = () => { setTyped(''); setReply(false); };
  const hint = () => {
    if (match.hello || reply) return greeting;
    if (match.project) return <><b>{match.project.title}</b>Press Enter to open.</>;
    if (point && !typed && ['enter', 'space', 'link'].includes(point.kind)) return fallback;
    if (active) return <><b>{active.name}</b>{active.projects.map(titleOf).join(', ')}</>;
    if (typed) return <>Try a project or skill name. Press Esc to clear.</>;
    if (point && !['name', 'blank'].includes(point.kind)) return fallback;
    // A tablet has no keys to type on
    if (matchMedia('(hover: none)').matches) return <>Tap a skill to see where I used it, or a screen to open it.</>;
    return <>Type <strong>hello</strong>, a skill or a project name. Press <strong>1 to 5</strong> to open a screen.</>;
  };

  const at = (k: Key): CSSProperties => {
    const l = (k.x - k.w / 2) * p.lift;
    const t = p.eye + (k.y + k.h / 2 - p.eye) * p.lift;
    return {
      left: u(l - p.left), top: u(p.top - t), width: u(k.w * p.lift), height: u(k.h * p.lift),
      '--dx': u(p.down.x - l), '--dy': u(t - p.down.y),
    } as CSSProperties;
  };

  return (
    <>
      <div className="photo land" ref={root} style={{ '--dw': u(p.down.w), '--dh': u(p.down.h) } as CSSProperties}>
        <img src="/desk/land.webp" srcSet="/desk/land.webp 3360w, /desk/land-2x.webp 5600w" sizes="max(161vw, 200vh)" alt="" width={3360} height={2160} fetchPriority="high" />
        {ready && <Wind play={live} />}
        <Words text={words || ''} typing={!!typed && !reply} lift={p.lift} eye={p.eye} />
        {KEYS.map((k) => {
          const slug = k.kind === 'title' ? k.id.slice(2) : k.id;
          const base = { style: at(k), className: 'k', 'data-kind': k.kind, 'data-id': k.id,
            onPointerDown: clear,
            onPointerEnter: (e: PointerEvent) => { if (e.pointerType === 'mouse') onPoint(k); },
            onPointerLeave: (e: PointerEvent) => { if (e.pointerType === 'mouse') onPoint(null); },
            onFocus: (e: FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) { clear(); onPoint(k); } },
            onBlur: () => onPoint(null) };
          const uses = active?.projects.includes(slug);
          switch (k.kind) {
            case 'screen':
            case 'small':
            case 'title':
              return (
                <a key={k.id} {...base} href={`#/${slug}`} aria-label={titleOf(slug)}
                  aria-keyshortcuts={k.kind === 'screen' ? String(PROJECTS.findIndex(project => project.slug === slug) + 1) : undefined}
                  onClick={(e) => onOpen(slug, e)}
                  data-off={k.kind === 'screen' && (target ? slug !== target : active && !uses) ? '' : undefined}
                  data-lit={(k.kind === 'small' || k.kind === 'title') && (uses || target === slug) ? '' : undefined}
                  {...(k.kind === 'title' ? { tabIndex: -1, 'aria-hidden': true } : {})}>
                  {k.kind === 'screen' && <LiveScreen slug={slug} play={live} />}
                </a>
              );
            case 'link':
              return <a key={k.id} {...base} href={k.id === 'github' ? PROFILE.github : PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label={k.label} />;
            case 'enter':
              return <a key={k.id} {...base} href={`mailto:${PROFILE.email}`} aria-label={k.label} />;
            case 'space':
              return <a key={k.id} {...base} href="#about" aria-label={k.label} />;
            case 'skill':
              return (
                <button key={k.id} {...base} type="button" aria-label={k.label} aria-pressed={say === k.label} data-lit={active?.name === k.label || lit.includes(k.label!) ? '' : undefined}
                  onClick={() => {
                    clear();
                    onSkill(k.label!);
                  }} />
              );
            default:
              return <button key={k.id} {...base} type="button" tabIndex={k.id === 'n0' ? 0 : -1}
                aria-label="Say hello" aria-hidden={k.id !== 'n0' || undefined}
                onClick={() => { ring(k.id); setTyped('HELLO'); setReply(true); }} />;
          }
        })}
      </div>
      <p className="names" aria-hidden="true">{PROJECTS.map((project, i) => (
        <a key={project.slug} href={`#/${project.slug}`} tabIndex={-1} onClick={(e) => onOpen(project.slug, e)} data-dim={(target ? target !== project.slug : active && !active.projects.includes(project.slug)) || undefined}
          data-match={(target === project.slug || active?.projects.includes(project.slug)) || undefined}>
          <b>{i + 1}</b>{project.title}
        </a>
      ))}</p>
      <div className="used" aria-live="polite" data-skill={active ? '' : undefined}>
        <span>{hint()}</span>
        {say && !typed && <button type="button" onClick={() => { onPoint(null); onSkill(say); }}>Clear</button>}
      </div>
    </>
  );
}
