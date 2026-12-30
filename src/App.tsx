import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { AWARDS, PROFILE, PROJECTS, SKILLS, SMALL, titleOf } from './data';
import { Band, Dips, SHAPES, cut } from './Band';
import { Hero, Skills } from './Phone';
import { feelPresses, setSound, soundOn } from './press';
import { Board, type Key } from './Board';
import { useReveal } from './reveal';
import { ProjectDialog, type Origin } from './ProjectDialog';

type Mode = 'land' | 'port';
const PHONE = '(max-width: 700px)';
const ALL_SKILLS = SKILLS.flatMap((g) => g.skills);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The camera rises once per visit, and only where the film covers the whole screen. Some browsers block storage. Then the film simply plays again. */
const seen = (set?: boolean) => {
  try { if (set) sessionStorage.setItem('seen', '1'); return !!sessionStorage.getItem('seen'); } catch { return false; }
};
const wantsOpening = () => {
  const u = Math.min(innerWidth / 17.4, innerHeight / 10.6);
  return !still() && !slugFromHash() && !location.hash && !matchMedia(PHONE).matches && innerWidth / u < 23 && !seen();
};
const slugFromHash = () => {
  const slug = location.hash.replace(/^#\/?/, '');
  return [...PROJECTS, ...SMALL].some((p) => p.slug === slug) ? slug : null;
};
/** Where on the screen a project can be seen now: its key, or its picture further down */
const originOf = (slug: string): Origin | null => {
  for (const el of document.querySelectorAll(`[data-id="${slug}"], [data-row="${slug}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.bottom > 60 && r.top < innerHeight - 60) return { x: r.x, y: r.y, w: r.width, h: r.height };
  }
  return null;
};

export function App() {
  const [mode, setMode] = useState<Mode>(() => (matchMedia(PHONE).matches ? 'port' : 'land'));
  const [open, setOpen] = useState<{ slug: string; from: Origin | null } | null>(null);
  const [kept, setKept] = useState<string | null>(null);
  const [point, setPoint] = useState<Key | null>(null);
  const [live, setLive] = useState(() => !still());
  const [opening, setOpening] = useState<'play' | 'fade' | null>(() => (wantsOpening() ? 'play' : null));
  const [copied, setCopied] = useState<'yes' | 'select' | null>(null);
  const page = useRef<HTMLElement>(null);
  const skill = ALL_SKILLS.find((s) => s.name === (point?.kind === 'skill' ? point.label : kept)) ?? null;
  const pointed = point && ['screen', 'small'].includes(point.kind) ? [...PROJECTS, ...SMALL].find((p) => p.slug === point.id) : undefined;
  const [sound, setSoundState] = useState(soundOn);
  useEffect(feelPresses, []);
  // The photographs of the pressed keys further down load shortly before they are needed
  const few = useRef<HTMLUListElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '100% 0px' });
    io.observe(few.current!);
    return () => io.disconnect();
  }, []);
  // Somebody can ask for less motion while the page is open
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)');
    const less = () => { if (q.matches) setLive(false); };
    q.addEventListener('change', less);
    return () => q.removeEventListener('change', less);
  }, []);
  useReveal(page, mode);

  useEffect(() => {
    if (opening === null) return;
    seen(true);
    if (opening === 'fade') { const t = setTimeout(() => setOpening(null), 260); return () => clearTimeout(t); }
    // Never in the way: any input ends it, and so does a slow connection
    const end = () => setOpening('fade');
    const t = setTimeout(end, 3400);
    const all = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    all.forEach((n) => addEventListener(n, end, { passive: true }));
    return () => { clearTimeout(t); all.forEach((n) => removeEventListener(n, end)); };
  }, [opening]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(PROFILE.email); setCopied('yes'); }
    catch {
      // Not allowed to copy: select the address, so the visitor can
      const mail = document.querySelector('.mail');
      if (mail) getSelection()?.selectAllChildren(mail);
      setCopied('select');
    }
    setTimeout(() => setCopied(null), 2200);
  };

  /** One line under the keyboard says what the key under the pointer does */
  const line = () => {
    if (pointed) return <><b>{pointed.title}</b>{pointed.line}</>;
    if (point?.kind === 'enter') return <><b>Email me</b>{PROFILE.email}</>;
    if (point?.kind === 'link') return <><b>{point.label}</b>Opens in a new tab.</>;
    if (point?.kind === 'space') return <><b>Internship</b>June to October 2027.</>;
    if (skill) return <><b>{skill.name}</b>{skill.projects.map(titleOf).join(', ')}</>;
    return 'Click a screen to open a project. Point at a skill to see which projects used it.';
  };

  useEffect(() => {
    const q = matchMedia(PHONE);
    const turn = () => setMode(q.matches ? 'port' : 'land');
    const route = () => setOpen((o) => { const slug = slugFromHash(); return slug ? (o?.slug === slug ? o : { slug, from: null }) : null; });
    q.addEventListener('change', turn);
    addEventListener('popstate', route);
    route();
    // The page is drawn after the browser looked for #about, so go there now
    if (!slugFromHash()) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    return () => { q.removeEventListener('change', turn); removeEventListener('popstate', route); };
  }, []);

  const show = (slug: string, e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    opener.current = e.currentTarget as HTMLElement;
    const from = originOf(slug);
    history.pushState({ inside: true }, '', `#/${slug}`);
    setOpen({ slug, from });
  };
  // Closing a page gives the focus back to the link that opened it
  const opener = useRef<HTMLElement | null>(null);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (open) { last.current = open.slug; return; }
    if (!last.current) return;
    const slug = last.current;
    last.current = null;
    const el = opener.current?.isConnected && opener.current.tabIndex >= 0
      ? opener.current : (() => {
        // The same project can be opened from several places: take the one on the screen
        const all = [...document.querySelectorAll<HTMLElement>(`main a[href="#/${slug}"]:not([tabindex="-1"])`)];
        return all.find((a) => { const r = a.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }) ?? all[0];
      })();
    el?.focus({ preventScroll: true });
  }, [open]);
  const close = useCallback(() => {
    if (history.state?.inside) history.back();
    else { history.replaceState(null, '', location.pathname); setOpen(null); }
  }, []);
  const swap = (slug: string) => {
    history.replaceState(history.state, '', `#/${slug}`);
    setOpen({ slug, from: null });
  };

  return (
    <>
      <a className="skip" href="#contact">Skip to contact</a>
      <header className="bar">
        <nav aria-label="Main">
          <a href="#projects">Projects</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        {mode === 'port' && (
          <button type="button" className="text bar-sound" aria-pressed={sound} onClick={() => { setSound(!sound); setSoundState(!sound); }}>
            {sound ? 'Sound on' : 'Sound off'}
          </button>
        )}
      </header>

      <main ref={page}>
        {mode === 'port' ? <Hero live={live} onLive={() => setLive((v) => !v)} /> : <section className="desk" data-opening={opening === 'play' || undefined}>
          <div className="intro">
            <h1><span className="sr">{PROFILE.name}. </span>{PROFILE.intro}</h1>
          </div>
          <Board skill={skill} say={kept} point={point} fallback={line()}
            live={live && opening === null && !open} blocked={!!open} ready={opening !== 'play'} onOpen={show} onPoint={setPoint} onLive={setLive}
            onSkill={(name) => setKept((k) => (k === name ? null : name))} />
          {opening && (
            <video tabIndex={-1} className="rise" data-fade={opening === 'fade' || undefined} src="/open/rise.mp4" poster="/open/rise.webp" width={1920} height={1280}
              muted autoPlay playsInline preload="auto" aria-hidden="true"
              onEnded={() => setOpening('fade')} onError={() => setOpening('fade')} />
          )}
          <button type="button" className="hold" data-pause aria-pressed={!live} onClick={() => setLive((v) => !v)}>{live ? 'Pause screens' : 'Play screens'}</button>
          <button type="button" className="hold sound" aria-pressed={sound} onClick={() => { setSound(!sound); setSoundState(!sound); }}>{sound ? 'Sound on' : 'Sound off'}</button>
        </section>}

          <section className="work" id="projects" aria-label="Projects">
            {PROJECTS.map((p) => <Band key={p.slug + mode} project={p} phone={mode === 'port'} play={live && !open} onOpen={show} />)}
            <ul className="few" ref={few}>
              {SMALL.map((p, i) => (
                <li key={p.slug}>
                  {near && <Dips name="small" i={i} />}
                  <a href={`#/${p.slug}`} data-row={p.slug} onClick={(e) => show(p.slug, e)}><b>{p.title}</b><span>{p.line}</span></a>
                </li>
              ))}
            </ul>
          </section>

        {mode === 'port' && <Skills />}

        <section className="me" id="about">
          <div className="enter" aria-hidden="true">
            <a className="cap" href={`mailto:${PROFILE.email}`} tabIndex={-1} style={{ clipPath: cut(SHAPES.end.keys[0]) }} />
            {near && <Dips name="end" i={0} />}
          </div>
          <div>
            <h2 className="sr">About</h2>
            <p>{PROFILE.study}</p>
            {AWARDS.map((a) => <p key={a.title}><b>{a.title}.</b> {a.note}</p>)}
            <div id="contact">
              <p>{PROFILE.ask}</p>
              <p className="reach">
                <a className="mail" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
                <button type="button" className="fill gold" onClick={copy}><span aria-live="polite">{copied === 'yes' ? 'Copied' : copied ? 'Selected' : 'Copy'}</span></button>
              </p>
              <p className="links">
                <a href={PROFILE.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
                <a href={PROFILE.github} target="_blank" rel="noreferrer">GitHub</a>
              </p>
            </div>
          </div>
          <p className="note">{PROFILE.note}</p>
        </section>
      </main>

      {open && <ProjectDialog key="page" slug={open.slug} from={open.from} origin={() => originOf(open.slug)} onClose={close} onSwap={swap} />}
    </>
  );
}
