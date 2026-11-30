import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useApp } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import { useT } from '../i18n/index.ts';
import { useLinkHandler } from '../hooks/useRouter.tsx';
import { getProjects } from '../data/projects.ts';
import { PROFILE_CONFIG, RECOGNITION_ITEMS } from '../data/portfolio.config.ts';
import { Vitrine } from './Vitrine.tsx';
import { contactAction } from './actions.ts';

export function ProjectsPage() {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const dispatch = useApp((s) => s.dispatch);
  const onLink = useLinkHandler();
  const [q, setQ] = useState('');
  const projects = getProjects(lang);

  useEffect(() => {
    dispatch({ type: 'SECTION', section: 'projects' });
  }, [dispatch]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return projects;
    return projects.filter((p) =>
      [p.title, p.domain, p.role, p.shortLine, ...p.primaryStack].some((f) => f.toLowerCase().includes(needle))
    );
  }, [q, projects]);

  return (
    <div className="shell" style={{ paddingTop: 'calc(var(--topbar) + 48px)', paddingBottom: 96 }}>
      <p className="t-mono">{t.projects.eyebrow}</p>
      <h1 className="t-h1" style={{ marginTop: 8 }}>
        {t.projects.heading}
      </h1>
      <p className="t-mono" style={{ marginTop: 12 }}>
        <span className="t-num">{rows.length}</span> {t.projects.count}
      </p>
      <label className="sr-only" htmlFor="project-filter">
        {t.projects.filter}
      </label>
      <input
        id="project-filter"
        className="input"
        style={{ marginTop: 24, maxWidth: 520 }}
        placeholder={t.projects.filter}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        autoComplete="off"
      />
      <div style={{ overflowX: 'auto', marginTop: 28 }}>
        <table className="ptable">
          <thead>
            <tr>
              <th className="t-mono" scope="col">
                #
              </th>
              <th className="t-mono" scope="col">
                {t.projects.cols.project}
              </th>
              <th className="t-mono hidden md:table-cell" scope="col">
                {t.projects.cols.role}
              </th>
              <th className="t-mono hidden lg:table-cell" scope="col">
                {t.projects.cols.stack}
              </th>
              <th className="t-mono" scope="col">
                {t.projects.cols.year}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.slug}>
                <td className="t-mono">{String(p.index + 1).padStart(2, '0')}</td>
                <td>
                  <a href={`/work/${p.slug}`} onClick={onLink} style={{ fontWeight: 620, fontSize: '1.15rem' }}>
                    {p.title}
                  </a>
                  <p className="t-body" style={{ margin: '4px 0 0', fontSize: '0.95rem' }}>
                    {p.shortLine}
                  </p>
                </td>
                <td className="hidden md:table-cell" style={{ fontSize: '0.95rem' }}>
                  {p.role}
                </td>
                <td className="hidden lg:table-cell t-mono">{p.primaryStack.join(' · ')}</td>
                <td className="t-mono t-num">{p.year}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="t-body" style={{ marginTop: 20 }}>{t.projects.none}</p>}
      </div>
    </div>
  );
}

export function AboutPage() {
  const t = useT();
  const dispatch = useApp((s) => s.dispatch);
  const setStation = useApp((s) => s.setStation);
  const [line, setLine] = useState(0.5);

  useEffect(() => {
    dispatch({ type: 'SECTION', section: 'about' });
    setStation({ kind: 'avatar' });
    return () => {
      slotPointer.manualLine = null;
    };
  }, [dispatch, setStation]);

  useEffect(() => {
    slotPointer.manualLine = line > 0.501 ? line : null;
  }, [line]);

  return (
    <div className="shell split" style={{ paddingBottom: 96 }}>
      <div style={{ paddingTop: 'calc(var(--topbar) + 48px)' }}>
        <p className="t-mono">{t.about.eyebrow}</p>
        <h1 className="t-h1" style={{ marginTop: 8, maxWidth: '12ch' }}>
          {t.about.heading}
        </h1>
        <p className="t-serif" style={{ marginTop: 18, fontSize: 'clamp(1.3rem, 2vw, 1.75rem)', lineHeight: 1.3, maxWidth: '36ch' }}>
          {t.about.lede}
        </p>
        <p className="t-lead" style={{ marginTop: 24, maxWidth: '52ch' }}>
          {t.profile.aboutBio}
        </p>
        <dl className="contact-grid" style={{ marginTop: 36 }}>
          <div>
            <dt className="t-mono">{t.contact.location}</dt>
            <dd style={{ margin: 0 }}>{t.profile.location}</dd>
          </div>
          <div>
            <dt className="t-mono">{t.contact.email}</dt>
            <dd style={{ margin: 0 }}>
              <a href={`mailto:${PROFILE_CONFIG.email}`} onClick={contactAction}>
                {PROFILE_CONFIG.email}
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
        </dl>
        <h2 className="t-h2" style={{ marginTop: 72, fontSize: 'clamp(1.5rem, 2.4vw, 2.1rem)' }}>
          {t.about.recognition}
        </h2>
        <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0 0' }}>
          {RECOGNITION_ITEMS.map((r, i) => (
            <li key={r.title} style={{ padding: '16px 0', borderTop: '1px solid var(--line)', display: 'grid', gridTemplateColumns: '7rem 1fr', gap: 12 }}>
              <span className="t-mono t-num">{r.year}</span>
              <span>
                <span style={{ fontWeight: 600 }}>{t.recognition[i]?.title ?? r.title}</span>
                <span className="t-body" style={{ display: 'block', fontSize: '0.95rem' }}>
                  {t.recognition[i]?.organization ?? r.organization}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <aside className="home-aside">
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 14 }}>
          <Vitrine wireLine={line} className="about-vitrine" />
          <label className="t-mono" htmlFor="seam" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            {t.about.seamLabel}
            <input
              id="seam"
              className="seam-range"
              type="range"
              min={50}
              max={100}
              value={Math.round(line * 100)}
              onChange={(e) => setLine(Number(e.target.value) / 100)}
              data-testid="seam-range"
            />
          </label>
        </div>
      </aside>
    </div>
  );
}

export function NotFound() {
  const t = useT();
  const dispatch = useApp((s) => s.dispatch);
  const onLink = useLinkHandler();
  useEffect(() => {
    dispatch({ type: 'SECTION', section: 'notfound' });
  }, [dispatch]);
  return (
    <div className="shell split" style={{ paddingBottom: 96 }}>
      <div style={{ paddingTop: 'calc(var(--topbar) + 80px)', minHeight: '70svh' }}>
        <p className="t-mono">404</p>
        <h1 className="t-h1" style={{ marginTop: 8, maxWidth: '14ch' }}>
          {t.notFound.heading}
        </h1>
        <p className="t-lead" style={{ marginTop: 20 }}>
          {t.notFound.body}
        </p>
        <a href="/" onClick={onLink} className="btn-primary" style={{ marginTop: 32 }}>
          <ArrowLeft size={18} aria-hidden="true" /> {t.notFound.home}
        </a>
      </div>
      <aside className="home-aside">
        <Vitrine />
      </aside>
    </div>
  );
}
