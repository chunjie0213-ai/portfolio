import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Copy } from 'lucide-react';
import { useApp, type Side } from '../state/store.ts';
import { useT } from '../i18n/index.ts';
import { useLinkHandler } from '../hooks/useRouter.tsx';
import { getProjects, getStackMap, type StackGroup } from '../data/projects.ts';
import { PROFILE_CONFIG } from '../data/portfolio.config.ts';
import { registerStop, type WorldStop } from '../state/world.ts';
import { slotPointer } from '../state/pointer.ts';
import { copyEmail, contactAction } from './actions.ts';
import { useGlReady } from './Vitrine.tsx';
import { KineticName } from './KineticName.tsx';
import { BigBang } from './BigBang.tsx';
import { sfx } from '../audio/sound.ts';
import type { Section } from '../state/avatarMachine.ts';

const cutSrc = (pose: string) => `/avatar/cut/${pose}.webp`;

/** The whole viewport is the 3D slot on the home page. */
function useWorldSlot() {
  const setSlot = useApp((s) => s.setSlot);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setSlot(el, 'world');
    const onMove = (e: PointerEvent) => {
      slotPointer.x = e.clientX / window.innerWidth;
      slotPointer.y = e.clientY / window.innerHeight;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (useApp.getState().slot === el) setSlot(null, null);
    };
  }, [setSlot]);
  return ref;
}

/** A full-screen scene: registers its camera stop, colour side and avatar section. */
function Scene({
  id,
  stop,
  side,
  section,
  className = '',
  label,
  children,
}: {
  id?: string;
  stop: WorldStop;
  side: Side;
  section: Section;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return registerStop(el, stop);
  }, [stop]);
  return (
    <section ref={ref} id={id} className={`scene ${className}`} data-side={side} data-section={section} aria-label={label}>
      {children}
    </section>
  );
}

/** The work intro: a camera stop of its own, so the flight never parks under its text. */
function IntroScene({ stop, children }: { stop: WorldStop; children: ReactNode }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return registerStop(el, stop);
  }, [stop]);
  return (
    <section ref={ref} id="work" className="intro" data-side="engine" data-section="work" data-key="p-mylawatan" aria-labelledby="work-title" aria-label={t.work.eyebrow}>
      {children}
    </section>
  );
}

/** Watches which scene holds the middle of the screen: sets the side, the avatar section, the rail. */
function useSceneWatcher(onActive: (key: string) => void) {
  const dispatch = useApp((s) => s.dispatch);
  const setSceneSide = useApp((s) => s.setSceneSide);
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-side][data-section]')];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          setSceneSide(el.dataset.side as Side);
          dispatch({ type: 'SECTION', section: el.dataset.section as Section });
          onActive(el.dataset.key ?? el.id);
        }
      },
      { rootMargin: '-49% 0px -49% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      setSceneSide('toy');
    };
  }, [dispatch, setSceneSide, onActive]);
}

/** Invisible hit area over the figure: hover opens the seam, click pokes, drag spins. */
function FigureHit() {
  const t = useT();
  const dispatch = useApp((s) => s.dispatch);
  const label = useRef<HTMLDivElement>(null);
  const moveLabel = (x: number, y: number) => {
    if (label.current) label.current.style.transform = `translate(${x + 18}px, ${y + 14}px)`;
  };
  return (
    <>
    <div ref={label} className="figure-cursor" aria-hidden="true">
      {t.hero.cursor}
    </div>
    <div
      className="figure-hit"
      data-testid="figure-hit"
      aria-hidden="true"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return;
        slotPointer.inside = true;
        moveLabel(e.clientX, e.clientY);
        label.current?.classList.add('is-on');
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') moveLabel(e.clientX, e.clientY);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return;
        slotPointer.inside = false;
        label.current?.classList.remove('is-on');
      }}
      onPointerDown={(e) => {
        const el = e.currentTarget;
        const startX = e.clientX;
        let moved = false;
        el.setPointerCapture?.(e.pointerId);
        if (e.pointerType !== 'mouse') {
          slotPointer.pressed = true;
          slotPointer.inside = true;
        }
        const move = (ev: PointerEvent) => {
          const dx = (ev.clientX - startX) / window.innerWidth;
          if (Math.abs(dx) > 0.01) moved = true;
          slotPointer.drag = dx * 1.6; // unclamped: the 3D figure can be turned all the way round
        };
        const up = () => {
          slotPointer.drag = 0;
          if (slotPointer.pressed) {
            slotPointer.pressed = false;
            slotPointer.inside = false;
          }
          if (!moved) {
            slotPointer.pokes++;
            dispatch({ type: 'AVATAR_CLICK' });
            sfx('thump');
          }
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      }}
    />
    </>
  );
}

function LocalTime() {
  const text = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: PROFILE_CONFIG.timezone }).format(new Date());
    } catch {
      return '';
    }
  }, []);
  return (
    <span className="t-num">
      {text} {PROFILE_CONFIG.gmtLabel}
    </span>
  );
}

export function Home() {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const pose = useApp((s) => s.pose);
  const onLink = useLinkHandler();
  const glReady = useGlReady('avatar');
  const projects = getProjects(lang);
  // Home shows the five most important projects in full; the rest open from the list below.
  const featured = projects.slice(0, 5);
  const rest = projects.slice(5);
  const stack = getStackMap();
  const worldRef = useWorldSlot();
  const touch = useMemo(() => window.matchMedia('(hover: none), (pointer: coarse)').matches, []);
  const [active, setActive] = useState('top');
  useSceneWatcher(setActive);

  const groups = useMemo(() => {
    const out = new Map<StackGroup, typeof stack>();
    for (const s of stack) out.set(s.group, [...(out.get(s.group) ?? []), s]);
    return [...out.entries()];
  }, [stack]);
  const titleOf = (slug: string) => projects.find((p) => p.slug === slug)?.title ?? slug;

  // Stable stop objects (registerStop depends on identity).
  const stops = useMemo(() => {
    const m = new Map<string, WorldStop>();
    m.set('top', { kind: 'avatar' });
    m.set('intro', { kind: 'intro' });
    featured.forEach((p) => m.set(p.slug, { kind: 'project', slug: p.slug }));
    m.set('stack', { kind: 'companion' });
    m.set('contact', { kind: 'contact' });
    return m;
  }, [featured]);

  // Numbers belong to projects only (01–09); sections are named, never numbered here.
  const railItems = [
    { key: 'top', href: '/#top', label: t.nav.home, num: '' },
    ...featured.map((p) => ({ key: `p-${p.slug}`, href: `/#p-${p.slug}`, label: p.title, num: String(p.index + 1).padStart(2, '0') })),
    { key: 'more', href: '/#more', label: t.work.more, num: '' },
    { key: 'stack', href: '/#stack', label: t.nav.stack, num: '' },
    { key: 'contact', href: '/#contact', label: t.nav.contact, num: '' },
  ];

  return (
    <div className="home2">
      <div ref={worldRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: -1 }} />


      {/* 00 — HERO (toy side) */}
      <Scene id="top" stop={stops.get('top')!} side="toy" section="lobby" className="hero" label={PROFILE_CONFIG.name}>
        <KineticName name={PROFILE_CONFIG.name} id="hero-title" />
        <div className="hero-fallback" data-gl-ready={glReady ? 'true' : 'false'}>
          <img
            key={pose}
            id="avatar-mirror"
            src={cutSrc(pose)}
            alt={t.a11y.poses[pose]}
            data-avatar-state={pose}
            width={1024}
            height={1024}
            fetchPriority="high"
            draggable={false}
          />
        </div>
        <FigureHit />
        <div className="shell scene__front scene__front--pass">
          <div className="hero__copy">
            <div className="hero__panel">
              <p className="t-mono" style={{ margin: 0 }}>
                {t.hero.eyebrow}
              </p>
              <p className="t-lead" style={{ margin: '8px 0 0', fontWeight: 700 }}>
                {t.profile.headline}
              </p>
              <p className="t-body" style={{ margin: '8px 0 0', fontSize: '0.95rem' }}>
                {t.profile.heroSummary}
              </p>
            </div>
            <div />
            <div className="hero__actions" style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
              <span className="status-pill">
                {t.hero.status} · {t.profile.internshipWindow}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <a href="/#p-mylawatan" onClick={onLink} className="btn-primary" onMouseEnter={() => sfx('tick')}>
                  {t.hero.viewWork} <ArrowRight className="arrow" size={18} aria-hidden="true" />
                </a>
                <button type="button" className="btn-secondary" onClick={() => void copyEmail()} data-testid="hero-copy-email">
                  <Copy size={16} aria-hidden="true" /> {t.hero.copyEmail}
                </button>
              </div>
              <p className="t-mono" style={{ margin: 0 }}>
                {touch ? t.hero.seamHintTouch : t.hero.seamHint}
              </p>
            </div>
          </div>
        </div>
      </Scene>

      {/* WORK — into the engine */}
      <IntroScene stop={stops.get('intro')!}>
        <div className="shell">
          <p className="t-mono">{t.work.eyebrow}</p>
          <h2 id="work-title" className="intro__title">
            <span>{t.work.introA}</span> <span className="t-serif">{t.work.introB}</span> <span>{t.work.introC}</span>
          </h2>
          <p className="t-lead" style={{ maxWidth: '40ch', marginTop: 28 }}>
            {t.work.introBody}
          </p>
        </div>
      </IntroScene>

      {featured.map((p, i) => (
        <Scene key={p.slug} id={`p-${p.slug}`} stop={stops.get(p.slug)!} side="engine" section="work" label={p.title}>
          <BigBang project={p} mode="home" skipTo={i < featured.length - 1 ? `/#p-${featured[i + 1].slug}` : '/#more'} />
        </Scene>
      ))}

      {/* The other projects: the same take-apart view lives on each project's own page. */}
      <section id="more" className="more" data-side="engine" data-section="work" data-key="more" aria-labelledby="more-title">
        <div className="shell">
          <p className="t-mono">{t.work.eyebrow}</p>
          <h2 id="more-title" className="t-h2" style={{ margin: 0 }}>
            {t.work.more}
          </h2>
          <p className="t-lead" style={{ marginTop: 14, maxWidth: '44ch' }}>
            {t.work.moreBody}
          </p>
          <ul className="more-list">
            {rest.map((p) => (
              <li key={p.slug}>
                <a href={`/work/${p.slug}`} onClick={onLink} data-testid={`work-row-${p.slug}`} onMouseEnter={() => sfx('tick')}>
                  <span className="t-mono t-num">{String(p.index + 1).padStart(2, '0')}</span>
                  <span className="more-title">{p.title}</span>
                  <span className="more-go">
                    {t.work.open}
                    <span className="sr-only">: {p.title}</span> →
                  </span>
                  <span className="more-sub">{p.shortLine}</span>
                </a>
              </li>
            ))}
          </ul>
          <a href="/projects" onClick={onLink} className="btn-secondary" style={{ marginTop: 28 }}>
            {t.work.viewAll} <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* STACK — back on the toy side; the figure keeps you company on the right */}
      <Scene id="stack" stop={stops.get('stack')!} side="toy" section="stack" className="stack-scene" label={t.nav.stack}>
        <div className="shell scene__front stack-inner">
          <p className="t-mono">{t.stack.eyebrow}</p>
          <h2 className="t-h2" style={{ margin: 0, maxWidth: '16ch' }}>
            {t.stack.headingA} <span className="t-serif">{t.stack.headingB}</span>
          </h2>
          <p className="t-mono" style={{ margin: '16px 0 36px' }}>
            {t.stack.legend}
          </p>
          {groups.map(([group, items]) => (
            <div key={group} className="stack-row">
              <h3 className="t-mono" style={{ margin: 0, paddingTop: 8, color: 'var(--ink)' }}>
                {t.stack.groups[group]}
              </h3>
              <div className="stack-row__tools">
                {items.map((item) => (
                  <span key={item.name} className="tool">
                    {item.name}
                    <sup>{item.slugs.length}</sup>
                    <span style={{ display: 'flex', flexWrap: 'wrap', gap: 4, margin: '2px 0 6px' }}>
                      <span className="sr-only">{t.stack.usedIn}</span>
                      {item.slugs.map((slug) => (
                        <a key={slug} href={`/work/${slug}`} onClick={onLink} className="tag" style={{ fontWeight: 400 }}>
                          {titleOf(slug)}
                        </a>
                      ))}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <a href="/projects" onClick={onLink} className="btn-secondary" style={{ marginTop: 32 }}>
            {t.work.viewAll} <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </Scene>

      {/* CONTACT — signal orange */}
      <Scene id="contact" stop={stops.get('contact')!} side="signal" section="contact" className="contact-scene" label={t.nav.contact}>
        <div className="shell scene__front">
          <p className="t-mono">{t.contact.eyebrow}</p>
          <h2 className="t-h2" style={{ margin: 0 }}>
            {t.contact.heading}
          </h2>
          <p className="t-lead" style={{ maxWidth: '34ch', marginTop: 18 }}>
            {t.profile.footerCta}
          </p>
        </div>
        <div className="shell scene__front">
          <a href={`mailto:${PROFILE_CONFIG.email}`} className="contact-email" onClick={contactAction}>
            {PROFILE_CONFIG.email.split('@')[0]}@<wbr />
            {PROFILE_CONFIG.email.split('@')[1]}
          </a>
          <div style={{ marginTop: 22 }}>
            <button type="button" className="btn-primary" onClick={() => void copyEmail()} data-testid="contact-copy-email">
              <Copy size={16} aria-hidden="true" /> {t.hero.copyEmail}
            </button>
          </div>
          <dl className="contact-grid">
            <div>
              <dt className="t-mono">{t.contact.phone}</dt>
              <dd style={{ margin: 0 }}>
                <a href={PROFILE_CONFIG.phoneHref} onClick={contactAction}>
                  {PROFILE_CONFIG.phoneDisplay}
                </a>
              </dd>
            </div>
            <div>
              <dt className="t-mono">{t.contact.github}</dt>
              <dd style={{ margin: 0 }}>
                <a href={PROFILE_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer" onClick={contactAction}>
                  {PROFILE_CONFIG.githubHandle} <ArrowUpRight size={14} style={{ display: 'inline' }} aria-hidden="true" />
                </a>
              </dd>
            </div>
            <div>
              <dt className="t-mono">{t.contact.linkedin}</dt>
              <dd style={{ margin: 0 }}>
                <a href={PROFILE_CONFIG.linkedinUrl} target="_blank" rel="noopener noreferrer" onClick={contactAction}>
                  tanchunjie-profile <ArrowUpRight size={14} style={{ display: 'inline' }} aria-hidden="true" />
                </a>
              </dd>
            </div>
            <div>
              <dt className="t-mono">{t.contact.location}</dt>
              <dd style={{ margin: 0 }}>
                {t.profile.location} · <LocalTime />
              </dd>
            </div>
          </dl>
        </div>
      </Scene>

      {/* Scene index (fixed on the right; last in tab order so content comes first). */}
      <nav className="rail" aria-label={t.nav.scenes}>
        {railItems.map((r) => (
          <a key={r.key} href={r.href} onClick={onLink} aria-current={active === r.key ? 'true' : undefined}>
            <span>
              {r.num ? `${r.num} · ${r.label}` : r.label}
            </span>
          </a>
        ))}
      </nav>
    </div>
  );
}
