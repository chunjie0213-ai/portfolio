import { useEffect, useMemo, useRef } from 'react';
import { ArrowRight, ArrowUpRight, Copy } from 'lucide-react';
import { useApp } from '../state/store.ts';
import { useT } from '../i18n/index.ts';
import { useLinkHandler } from '../hooks/useRouter.tsx';
import { getProjects, getStackMap, type StackGroup } from '../data/projects.ts';
import { PROFILE_CONFIG } from '../data/portfolio.config.ts';
import { Vitrine } from './Vitrine.tsx';
import { copyEmail, contactAction } from './actions.ts';
import { sfx } from '../audio/sound.ts';
import type { Section } from '../state/avatarMachine.ts';

function useSectionObserver() {
  const dispatch = useApp((s) => s.dispatch);
  const setStation = useApp((s) => s.setStation);
  useEffect(() => {
    const map: Record<string, Section> = { top: 'lobby', work: 'work', stack: 'stack', contact: 'contact' };
    const els = Object.keys(map)
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const section = map[e.target.id];
          dispatch({ type: 'SECTION', section });
          setStation({ kind: 'avatar' });
        }
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dispatch, setStation]);
}

function LocalTime() {
  const text = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: PROFILE_CONFIG.timezone,
      }).format(new Date());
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
  const dispatch = useApp((s) => s.dispatch);
  const setStation = useApp((s) => s.setStation);
  const onLink = useLinkHandler();
  const projects = getProjects(lang);
  const featured = projects.filter((p) => p.tier === 1);
  const archive = projects.filter((p) => p.tier === 2);
  const stack = getStackMap();
  const touch = useMemo(() => window.matchMedia('(hover: none), (pointer: coarse)').matches, []);
  const leaveTimer = useRef(0);
  useSectionObserver();

  const groups = useMemo(() => {
    const out = new Map<StackGroup, typeof stack>();
    for (const s of stack) out.set(s.group, [...(out.get(s.group) ?? []), s]);
    return [...out.entries()];
  }, [stack]);
  const titleOf = (slug: string) => projects.find((p) => p.slug === slug)?.title ?? slug;

  const hoverProject = (slug: string | null) => {
    window.clearTimeout(leaveTimer.current);
    if (slug) {
      setStation({ kind: 'project', slug });
      dispatch({ type: 'HOVER_PROJECT', active: true });
      sfx('tick');
    } else {
      // Small delay so moving between rows does not bounce the camera home.
      leaveTimer.current = window.setTimeout(() => {
        setStation({ kind: 'avatar' });
        dispatch({ type: 'HOVER_PROJECT', active: false });
      }, 160);
    }
  };

  const nameParts = PROFILE_CONFIG.name.split(' ');

  const row = (p: (typeof projects)[number]) => (
    <a
      key={p.slug}
      href={`/work/${p.slug}`}
      className="work-row"
      onClick={(e) => {
        sfx('thump');
        onLink(e);
      }}
      onMouseEnter={() => hoverProject(p.slug)}
      onMouseLeave={() => hoverProject(null)}
      onFocus={() => hoverProject(p.slug)}
      onBlur={() => hoverProject(null)}
      data-testid={`work-row-${p.slug}`}
    >
      <span className="t-mono" style={{ paddingTop: '0.55rem' }}>
        {String(p.index + 1).padStart(2, '0')}
      </span>
      <span className="work-row__title">{p.title}</span>
      <span className="work-row__meta">
        <span className="t-body" style={{ fontSize: '0.98rem', flexBasis: '100%' }}>
          {p.shortLine}
        </span>
        <span className="t-mono">{p.role}</span>
        <span className="t-mono">{p.primaryStack.slice(0, 3).join(' · ')}</span>
      </span>
      <ArrowRight className="work-row__arrow" size={22} aria-hidden="true" />
    </a>
  );

  return (
    <div className="shell home">
      <div>
        <section id="top" className="hero" aria-labelledby="hero-title">
          <p className="t-mono" style={{ marginBottom: 18 }}>
            {t.hero.eyebrow}
          </p>
          <h1 id="hero-title" className="t-display hero__name">
            {nameParts.map((part, i) => (
              <span key={part}>
                {part}
                {i < nameParts.length - 1 ? ' ' : ''}
              </span>
            ))}
          </h1>
          <p className="t-lead" style={{ marginTop: 28, maxWidth: '34ch', fontWeight: 560 }}>
            {t.profile.headline}
          </p>
          <p className="t-body" style={{ marginTop: 12, maxWidth: '58ch' }}>
            {t.profile.heroSummary}
          </p>
          <p className="t-mono hero__status" style={{ marginTop: 22, color: 'var(--ink)' }}>
            {t.hero.status} · {t.profile.internshipWindow}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
            <a href="/#work" onClick={onLink} className="btn-primary" onMouseEnter={() => sfx('tick')}>
              {t.hero.viewWork}
              <ArrowRight size={18} aria-hidden="true" />
            </a>
            <button type="button" className="btn-secondary" onClick={() => void copyEmail()} data-testid="hero-copy-email">
              <Copy size={16} aria-hidden="true" />
              {t.hero.copyEmail}
            </button>
          </div>
          <p className="t-mono" style={{ marginTop: 26 }}>
            {touch ? t.hero.seamHintTouch : t.hero.seamHint}
          </p>
        </section>

        <section id="work" className="section" aria-labelledby="work-title">
          <div className="section__label t-mono">
            <span>01</span>
            <span>{t.work.eyebrow}</span>
          </div>
          <h2 id="work-title" className="t-h2" style={{ maxWidth: '22ch' }}>
            {t.work.heading}
          </h2>
          <div className="work-group">
            <p className="t-mono" style={{ marginBottom: 8 }}>
              {t.work.featured}
            </p>
            {featured.map(row)}
          </div>
          <div className="work-group">
            <p className="t-mono" style={{ marginBottom: 8 }}>
              {t.work.archive}
            </p>
            {archive.map(row)}
          </div>
          <a href="/projects" onClick={onLink} className="btn-ghost" style={{ marginTop: 20, paddingInline: 0 }}>
            {t.work.viewAll} <ArrowRight size={16} aria-hidden="true" />
          </a>
        </section>

        <section id="stack" className="section" aria-labelledby="stack-title">
          <div className="section__label t-mono">
            <span>02</span>
            <span>{t.stack.eyebrow}</span>
          </div>
          <h2 id="stack-title" className="t-h2" style={{ maxWidth: '20ch', marginBottom: 28 }}>
            {t.stack.heading}
          </h2>
          {groups.map(([group, items]) => (
            <div key={group} className="stack-group">
              <h3 className="t-mono" style={{ margin: 0, paddingTop: 6 }}>
                {t.stack.groups[group]}
              </h3>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {items.map((item) => (
                  <li key={item.name} className="stack-item">
                    <span style={{ fontWeight: 560, minWidth: '9.5rem' }}>{item.name}</span>
                    <span className="sr-only">{t.stack.usedIn}</span>
                    {item.slugs.map((slug) => (
                      <a key={slug} href={`/work/${slug}`} onClick={onLink} className="chip">
                        {titleOf(slug)}
                      </a>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section id="contact" className="section" aria-labelledby="contact-title">
          <div className="section__label t-mono">
            <span>03</span>
            <span>{t.contact.eyebrow}</span>
          </div>
          <h2 id="contact-title" className="t-h2" style={{ marginBottom: 20 }}>
            {t.contact.heading}
          </h2>
          <p className="t-body" style={{ maxWidth: '52ch', marginBottom: 28 }}>
            {t.profile.footerCta}
          </p>
          <a href={`mailto:${PROFILE_CONFIG.email}`} className="contact-email" onClick={contactAction}>
            {PROFILE_CONFIG.email.split('@')[0]}@<wbr />
            {PROFILE_CONFIG.email.split('@')[1]}
          </a>
          <div style={{ marginTop: 18 }}>
            <button type="button" className="btn-secondary" onClick={() => void copyEmail()} data-testid="contact-copy-email">
              <Copy size={16} aria-hidden="true" />
              {t.hero.copyEmail}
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
        </section>
      </div>

      <aside className="home__aside" aria-label={t.a11y.vitrine}>
        <Vitrine />
      </aside>
    </div>
  );
}
