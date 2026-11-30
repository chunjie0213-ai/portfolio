import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useApp } from '../state/store.ts';
import { useT } from '../i18n/index.ts';
import { useLinkHandler } from '../hooks/useRouter.tsx';
import { useSlot } from '../hooks/useSlot.ts';
import { slotPointer } from '../state/pointer.ts';
import { formatMetric, getProjects, type ViewProject } from '../data/projects.ts';
import type { ProjectMediaSlide } from '../data/portfolio.config.ts';
import { useGlReady } from './Vitrine.tsx';
import { sfx } from '../audio/sound.ts';

function StageSlot({ project }: { project: ViewProject }) {
  const t = useT();
  const ref = useSlot('stage', { drag: true });
  const glReady = useGlReady(`stage:${project.slug}`);
  return (
    <div ref={ref} className="stage-slot" data-gl-ready={glReady ? 'true' : 'false'} data-testid="stage-slot">
      <div className="stage-slot__fallback">
        <img src={project.previewImage} alt={`${project.title} — ${project.slides[0]?.caption ?? ''}`} decoding="async" />
      </div>
      {glReady && (
        <p className="vitrine__caption t-mono" aria-hidden="true" style={{ justifyContent: 'flex-end' }}>
          <span>{t.case.stageHint}</span>
        </p>
      )}
    </div>
  );
}

function Slide({ slide, project }: { slide: ProjectMediaSlide; project: ViewProject }) {
  const t = useT();
  switch (slide.kind) {
    case 'image':
      return (
        <figure className="media-figure" style={{ margin: 0 }}>
          <img src={slide.src} alt={slide.caption} loading="lazy" decoding="async" />
          <figcaption className="t-mono" style={{ marginTop: 10 }}>
            {slide.caption}
          </figcaption>
        </figure>
      );
    case 'video':
      return (
        <figure className="media-figure" style={{ margin: 0 }}>
          <video
            src={slide.src}
            poster={slide.poster}
            muted
            loop
            playsInline
            controls
            preload="none"
            aria-label={slide.caption}
            {...{ 'webkit-playsinline': 'true' }}
          />
          <figcaption className="t-mono" style={{ marginTop: 10 }}>
            {slide.caption}
          </figcaption>
        </figure>
      );
    case 'yolo-hud':
      // The real raw board and the real YOLOv8s output are pixel-aligned screenshots.
      return (
        <figure className="media-figure" style={{ margin: 0 }}>
          <div className="media-pair" style={{ maxWidth: 'none' }}>
            <img src="/projects/hripcb-pcb-raw.webp" alt="Raw HRIPCB board before detection" loading="lazy" style={{ borderRadius: 6 }} />
            <img src={project.previewImage} alt={slide.caption} loading="lazy" style={{ borderRadius: 6 }} />
          </div>
          <figcaption className="t-mono" style={{ marginTop: 10 }}>
            {slide.caption}
          </figcaption>
        </figure>
      );
    case 'iphone-3d':
      return project.demoVideoPath ? (
        <figure className="media-figure" style={{ margin: 0, maxWidth: 320 }}>
          <video
            src={project.demoVideoPath}
            poster={project.previewImage}
            muted
            loop
            playsInline
            controls
            preload="none"
            aria-label={slide.caption}
            style={{ borderRadius: 18 }}
            {...{ 'webkit-playsinline': 'true' }}
          />
          <figcaption className="t-mono" style={{ marginTop: 10 }}>
            {slide.caption}
          </figcaption>
        </figure>
      ) : (
        <p className="t-mono">{t.case.noVideo}</p>
      );
    case 'mobile-pair':
      return (
        <figure className="media-figure" style={{ margin: 0 }}>
          <div className="media-pair">
            {slide.images.map((src, i) => (
              <div key={src}>
                <img src={src} alt={slide.labels[i]} loading="lazy" decoding="async" />
                <p className="t-mono" style={{ marginTop: 6 }}>
                  {slide.labels[i]}
                </p>
              </div>
            ))}
          </div>
          <figcaption className="t-mono" style={{ marginTop: 10 }}>
            {slide.caption}
          </figcaption>
        </figure>
      );
  }
}

function teamLabel(team: ViewProject['team'], lang: 'en' | 'zh', solo: string, contributors: string): string {
  if (!team) return '—';
  if (team.isSolo) return solo;
  if (team.badge) {
    if (lang === 'en') return team.badge;
    const m = /^(\d+)-Member Team$/.exec(team.badge);
    if (m) return `${m[1]} 人团队`;
    if (team.badge === 'Team Repo') return '团队仓库';
    return team.badge;
  }
  return `${team.contributors.length} ${contributors}`;
}

export function CaseStudy({ slug }: { slug: string }) {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const setStation = useApp((s) => s.setStation);
  const dispatch = useApp((s) => s.dispatch);
  const onLink = useLinkHandler();
  const projects = getProjects(lang);
  const index = projects.findIndex((p) => p.slug === slug);
  const p = projects[index];
  const next = projects[(index + 1) % projects.length];

  useEffect(() => {
    setStation({ kind: 'project', slug });
    dispatch({ type: 'SECTION', section: 'case' });
    sfx('swell');
    return () => {
      slotPointer.flowFocus = -1;
    };
  }, [slug, setStation, dispatch]);

  if (!p) return null;
  const showMetric = p.metric.tier !== 'C';
  const team = p.team;

  return (
    <article className="shell" aria-labelledby="case-title">
      <header className="case-head">
        <a href="/#work" onClick={onLink} className="btn-ghost" style={{ paddingInline: 0 }}>
          <ArrowLeft size={16} aria-hidden="true" /> {t.case.back}
        </a>
        <p className="t-mono" style={{ marginTop: 22 }}>
          <span className="t-num">{String(index + 1).padStart(2, '0')}</span> {t.case.of}{' '}
          <span className="t-num">{String(projects.length).padStart(2, '0')}</span> · {p.domain}
        </p>
        <h1 id="case-title" className="t-h1" style={{ marginTop: 10 }}>
          {p.title}
        </h1>
        <p className="t-lead" style={{ marginTop: 18, maxWidth: '46ch' }}>
          {p.shortLine}
        </p>
        <dl className="meta-grid">
          <div>
            <dt className="t-mono">{t.case.role}</dt>
            <dd style={{ margin: '4px 0 0' }}>{p.role}</dd>
          </div>
          <div>
            <dt className="t-mono">{t.case.domain}</dt>
            <dd style={{ margin: '4px 0 0' }}>{p.domain}</dd>
          </div>
          <div>
            <dt className="t-mono">{t.case.year}</dt>
            <dd style={{ margin: '4px 0 0' }} className="t-num">
              {p.year}
            </dd>
          </div>
          <div>
            <dt className="t-mono">{t.case.team}</dt>
            <dd style={{ margin: '4px 0 0' }}>{teamLabel(team, lang, t.case.solo, t.case.contributors)}</dd>
          </div>
        </dl>
        <StageSlot project={p} />
      </header>

      <div className="article">
        <section className="article-section" aria-labelledby="ov">
          <h2 id="ov" className="t-mono" style={{ margin: 0 }}>
            {t.case.overview}
          </h2>
          <div className="prose">
            <p className="t-lead" style={{ margin: 0 }}>
              {p.overview}
            </p>
            <h3 className="t-h3" style={{ marginTop: 28 }}>
              {t.case.challenge}
            </h3>
            <p className="t-body">{p.challenge}</p>
          </div>
        </section>

        {showMetric && (
          <section className="article-section" aria-labelledby="kr" data-testid="key-result">
            <h2 id="kr" className="t-mono" style={{ margin: 0 }}>
              {t.case.keyResult}
            </h2>
            <div>
              {p.metric.tier === 'A' ? (
                <p className="metric-xl accent" style={{ margin: 0 }}>
                  {formatMetric(p.metric)}
                </p>
              ) : (
                <p className="t-h2 t-num" style={{ margin: 0 }}>
                  {formatMetric(p.metric)}
                </p>
              )}
              <p className="t-body" style={{ marginTop: 12, maxWidth: '60ch' }}>
                {p.metric.label}
              </p>
            </div>
          </section>
        )}

        <section className="article-section" aria-labelledby="fl">
          <h2 id="fl" className="t-mono" style={{ margin: 0 }}>
            {t.case.flow}
          </h2>
          <ol className="flow" data-testid="flow">
            {p.flow.map((node, i) => (
              <li
                key={node}
                onMouseEnter={() => {
                  slotPointer.flowFocus = i;
                  sfx('tick');
                }}
                onMouseLeave={() => {
                  slotPointer.flowFocus = -1;
                }}
              >
                {node}
              </li>
            ))}
          </ol>
        </section>

        <section className="article-section" aria-labelledby="st">
          <h2 id="st" className="t-mono" style={{ margin: 0 }}>
            {t.case.strengths}
          </h2>
          <div className="points">
            {p.points.map((pt) => (
              <div key={pt.title}>
                <h3 className="t-h3" style={{ margin: 0 }}>
                  {pt.title}
                </h3>
                <p className="t-body" style={{ marginTop: 6 }}>
                  {pt.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="article-section" aria-labelledby="tr" data-testid="tradeoffs">
          <h2 id="tr" className="t-mono" style={{ margin: 0 }}>
            {t.case.tradeoffs}
          </h2>
          <div className="prose">
            <h3 className="t-h3" style={{ margin: 0 }}>
              {t.case.stated}
            </h3>
            <p className="t-body stated" style={{ marginTop: 10 }}>
              {p.tradeoffs}
            </p>
            <h3 className="t-h3" style={{ marginTop: 32 }}>
              {t.case.notes}
            </h3>
            <p className="t-mono" style={{ marginTop: 4 }}>
              {t.case.notesDisclaimer}
            </p>
            <ul className="notes" style={{ marginTop: 14 }} data-testid="notes">
              {p.notes.map((note, i) => (
                <li key={note}>
                  <span className="t-mono accent">{String(i + 1).padStart(2, '0')}</span>
                  <span className="t-body">{note}</span>
                </li>
              ))}
            </ul>
            <h3 className="t-h3" style={{ marginTop: 32 }}>
              {t.case.ownership}
            </h3>
            <p className="t-body" style={{ marginTop: 8 }}>
              {p.ownership}
            </p>
          </div>
        </section>

        <section className="article-section" aria-labelledby="md">
          <h2 id="md" className="t-mono" style={{ margin: 0 }}>
            {t.case.media}
          </h2>
          <div className="media-grid">
            {p.slides.map((slide, i) => (
              <Slide key={`${slide.kind}-${i}`} slide={slide} project={p} />
            ))}
          </div>
        </section>

        <section className="article-section" aria-labelledby="tm">
          <h2 id="tm" className="t-mono" style={{ margin: 0 }}>
            {t.case.team}
          </h2>
          <div>
            {team && (
              <div className="team">
                {team.contributors.map((c) => (
                  <a key={c.login} href={c.htmlUrl} target="_blank" rel="noopener noreferrer">
                    <img src={c.avatarUrl} alt="" width={28} height={28} loading="lazy" referrerPolicy="no-referrer" />
                    <span>
                      {c.login}
                      {c.role ? <span className="t-mono"> · {c.role}</span> : null}
                    </span>
                  </a>
                ))}
              </div>
            )}
            <a
              href={p.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
              style={{ marginTop: 24 }}
              data-testid="repo-link"
            >
              {t.case.repo} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>

      <a href={`/work/${next.slug}`} onClick={onLink} className="next-link">
        <span className="t-mono">{t.case.next}</span>
        <span className="t-h1" style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
          {next.title} <ArrowRight size={44} aria-hidden="true" />
        </span>
      </a>
    </article>
  );
}
