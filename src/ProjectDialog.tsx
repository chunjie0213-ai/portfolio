import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import { PROFILE, PROJECTS, SMALL, type Project, type Shot } from './data';
import { BoardTest } from './BoardTest';
import { ChatTest } from './ChatTest';
import { Film } from './Film';
import { useReveal } from './reveal';

export interface Origin { x: number; y: number; w: number; h: number }

interface Props {
  slug: string;
  from: Origin | null;
  origin: () => Origin | null;
  onClose: () => void;
  onSwap: (slug: string) => void;
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const shape = (o: Origin) => `inset(${Math.max(0, o.y)}px ${Math.max(0, innerWidth - o.x - o.w)}px ${Math.max(0, innerHeight - o.y - o.h)}px ${Math.max(0, o.x)}px round 12px)`;
const FULL = 'inset(0px 0px 0px 0px round 0px)';

function Picture({ shot, eager, className }: { shot: Shot; eager?: boolean; className?: string }) {
  const tall = shot.height > shot.width ? 'tall' : '';
  const cls = [tall, className].filter(Boolean).join(' ') || undefined;
  return (
    <figure className={cls}>
      <img src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      <figcaption>{shot.caption}</figcaption>
    </figure>
  );
}

function Meta({ project }: { project: Project }) {
  return (
    <dl className="page-meta">
      <div><dt>Who</dt><dd>{project.team}</dd></div>
      <div><dt>When</dt><dd>{project.year}</dd></div>
      <div><dt>Built with</dt><dd>{project.stack.join(', ')}</dd></div>
    </dl>
  );
}

function LinkButton({ url, label }: { url: string; label: string }) {
  return (
    <p className="page-link">
      <a className="fill" href={url} target="_blank" rel="noreferrer">
        {label}
      </a>
    </p>
  );
}

function ProjectBody({ project }: { project: Project }) {
  switch (project.slug) {
    case 'mylawatan':
      return (
        <>
          <section className="hero-split hero-travel">
            <header className="hero-copy">
              <h1 id="page-title" tabIndex={-1}>{project.title}</h1>
              <p className="page-line">{project.line}</p>
              <p className="mine">{project.myPart}</p>
              <Meta project={project} />
              <LinkButton url={project.link.url} label={project.link.label} />
            </header>
            <div className="hero-media">
              <Picture shot={project.images[0]} eager className="postcard-hero" />
            </div>
          </section>
          {project.video && (
            <section className="band-wide">
              <Film {...project.video} />
            </section>
          )}
          <p className="fact">{project.facts[0]}</p>
          <section className="postcard-pair">
            <Picture shot={project.images[1]} />
            <Picture shot={project.images[2]} className="postcard-drop" />
          </section>
          <ul className="facts">
            {project.facts.slice(1).map((f) => <li key={f}>{f}</li>)}
          </ul>
          <section className="band-wide">
            <Picture shot={project.images[3]} />
          </section>
        </>
      );

    case 'mysumber':
      return (
        <>
          <section className="hero-split hero-phones">
            <header className="hero-copy">
              <h1 id="page-title" tabIndex={-1}>{project.title}</h1>
              <p className="page-line">{project.line}</p>
              <p className="mine">{project.myPart}</p>
              <Meta project={project} />
              <LinkButton url={project.link.url} label={project.link.label} />
            </header>
            <div className="phones">
              {project.images.map((s, i) => (
                <Picture key={s.src} shot={s} eager={i < 3} className={i === 1 ? 'phone-mid' : undefined} />
              ))}
            </div>
          </section>
          <ol className="facts meter-facts">
            {project.facts.map((f) => (
              <li key={f}>
                <span>{f}</span>
              </li>
            ))}
          </ol>
        </>
      );

    case 'ecosec-constructguard':
      return (
        <>
          <header className="cg-head">
            <div>
              <h1 id="page-title" tabIndex={-1}>{project.title}</h1>
              <p className="page-line">{project.line}</p>
            </div>
            <div className="cg-head-side">
              <Meta project={project} />
              <LinkButton url={project.link.url} label={project.link.label} />
            </div>
          </header>
          <section className="cg-stage">
            <div className="cg-monitor">
              {project.video && <Film {...project.video} />}
            </div>
            <div className="cg-notes">
              <p className="mine">{project.myPart}</p>
              <p className="fact cg-fact">{project.facts[0]}</p>
            </div>
          </section>
          <section className="cg-audit">
            <Picture shot={project.images[0]} />
            <ol className="facts cg-rules">
              {project.facts.slice(1).map((f) => (
                <li key={f}>
                  <span>{f}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      );

    case 'hripcb-lab':
      return (
        <>
          <header className="pcb-head">
            <div>
              <h1 id="page-title" tabIndex={-1}>{project.title}</h1>
              <p className="page-line">{project.line}</p>
            </div>
            <div className="pcb-head-side">
              <p className="mine">{project.myPart}</p>
              <div className="pcb-meta-row">
                <Meta project={project} />
                <LinkButton url={project.link.url} label={project.link.label} />
              </div>
            </div>
          </header>
          <BoardTest />
          <ul className="facts pcb-facts">
            {project.facts.map((f) => <li key={f}>{f}</li>)}
          </ul>
          <section className="lab-pair">
            {project.images.map((s) => <Picture key={s.src} shot={s} />)}
          </section>
        </>
      );

    case 'tarumt-chatbot':
      return (
        <>
          <section className="hero-split hero-chat">
            <header className="hero-copy">
              <h1 id="page-title" tabIndex={-1}>{project.title}</h1>
              <p className="page-line">{project.line}</p>
              <p className="mine">{project.myPart}</p>
              <Meta project={project} />
              <LinkButton url={project.link.url} label={project.link.label} />
            </header>
            <div className="hero-media">
              <ChatTest />
            </div>
          </section>
          <section className="chat-evidence">
            <Picture shot={project.images[0]} />
            <ul className="facts">
              {project.facts.map((f) => <li key={f}>{f}</li>)}
            </ul>
          </section>
        </>
      );

    default:
      return (
        <>
          <section className="hero-split">
            <header className="hero-copy">
              <h1 id="page-title" tabIndex={-1}>{project.title}</h1>
              <p className="page-line">{project.line}</p>
              <p className="mine">{project.myPart}</p>
              <Meta project={project} />
              <LinkButton url={project.link.url} label={project.link.label} />
            </header>
            {project.images[0] && (
              <div className="hero-media">
                <Picture shot={project.images[0]} eager />
              </div>
            )}
          </section>
          {project.images.slice(1).map((s) => <Picture key={s.src} shot={s} />)}
          {project.facts.length > 0 && (
            <ul className="facts">
              {project.facts.map((f) => <li key={f}>{f}</li>)}
            </ul>
          )}
        </>
      );
  }
}

export function ProjectDialog({ slug, from, origin, onClose, onSwap }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const turning = useRef(false);
  const arriving = useRef<1 | -1 | 0>(0);
  // The page on the screen now. A key can arrive before the listener below knows about the new page
  const here = useRef(slug);
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  useLayoutEffect(() => {
    box.current?.scrollTo(0, 0);
    // Keep focus inside the dialog; only stay on the tab strip if navigating via tabs
    if (box.current?.open) {
      const fromTabs = document.activeElement?.closest('.key-strip');
      const target = fromTabs ? box.current.querySelector<HTMLElement>('[aria-current]') : box.current.querySelector<HTMLElement>('#page-title');
      target?.focus({ preventScroll: true });
    }
  }, [slug]);
  // Only when the new page is really here may the next turn start
  useLayoutEffect(() => {
    here.current = slug;
    const step = arriving.current;
    arriving.current = 0;
    turning.current = false;
    if (step) box.current?.querySelector('.sheet')?.animate(
      { opacity: [0, 1], transform: [`translateX(${56 * step}px)`, 'none'] },
      { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  }, [slug]);
  useReveal(box, slug);
  const project = PROJECTS.find((p) => p.slug === slug);
  const small = SMALL.find((p) => p.slug === slug);

  useLayoutEffect(() => {
    const el = box.current!;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>('#page-title')?.focus({ preventScroll: true });
    if (calm() || !from) {
      el.animate({ opacity: [0, 1] }, { duration: 220 });
      return;
    }
    // The key itself becomes the page
    el.animate({ opacity: [0, 1] }, { duration: 140 });
    el.animate({ clipPath: [shape(from), shape(from), FULL], offset: [0, 0.12, 1] }, { duration: 480, easing: 'cubic-bezier(.6,0,.1,1)' });
    el.querySelector('.sheet')?.animate({ opacity: [0, 0, 1], transform: ['translateY(28px)', 'translateY(28px)', 'none'], offset: [0, 0.6, 1] }, { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }, []);

  useEffect(() => {
    document.title = `${project?.title ?? small?.title}, Tan Chun Jie`;
    return () => { document.title = 'Tan Chun Jie, software engineering student'; };
  }, [slug, project, small]);

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    const el = box.current!;
    const o = origin();
    // Back and Forward during the closing may already have taken this page away
    const done = () => { if (gone.current) return; el.close(); onClose(); };
    if (calm() || !o) { el.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished.then(done); return; }
    el.animate({ clipPath: [FULL, shape(o)] }, { duration: 380, easing: 'cubic-bezier(.6,0,.1,1)', fill: 'forwards' }).finished
      .then(() => el.animate({ opacity: [1, 0] }, { duration: 160, fill: 'forwards' }).finished).then(done);
  };

  const list = project ? PROJECTS : SMALL;
  const curIndex = list.findIndex((p) => p.slug === slug);
  const nextIndex = (curIndex + 1) % list.length;
  const next = list[nextIndex];
  const nextGround = project ? PROJECTS[nextIndex].ground : '#0a2a6e';
  const nextInk = project ? PROJECTS[nextIndex].ink : '#ffffff';

  /** The page slides out, the colour changes, the next one slides in */
  const jumpTo = (to: string, forcedStep?: 1 | -1) => {
    if (to === here.current || leaving.current || turning.current) return;
    const targetIdx = list.findIndex((p) => p.slug === to);
    const step: 1 | -1 = forcedStep ?? (targetIdx >= list.findIndex((p) => p.slug === here.current) ? 1 : -1);
    if (calm()) { onSwap(to); return; }
    const el = box.current?.querySelector('.sheet');
    if (!el) { onSwap(to); return; }
    turning.current = true;
    el.animate({ opacity: [1, 0], transform: ['none', `translateX(${-48 * step}px)`] }, { duration: 150, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
      // The visitor went back, or another page came, while this one was sliding out
      if (gone.current || leaving.current || !el.isConnected) return;
      arriving.current = step;
      onSwap(to);
    }, () => { turning.current = false; });
  };

  const turn = (step: 1 | -1) => {
    const at = list.findIndex((p) => p.slug === here.current);
    const to = list[(at + step + list.length) % list.length].slug;
    jumpTo(to, step);
  };

  const toTarget = (to: string, step?: 1 | -1) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    jumpTo(to, step);
  };

  // On the window: after a click on a picture nothing in the page has the focus
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || (e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') turn(1);
      if (e.key === 'ArrowLeft') turn(-1);
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });

  return (
    <dialog
      ref={box}
      className="page"
      data-slug={slug}
      aria-labelledby="page-title"
      style={{ '--ground': project?.ground ?? '#103e99', '--ink': project?.ink ?? '#ffffff' } as CSSProperties}
      onCancel={(e) => { if (e.target === box.current) { e.preventDefault(); leave(); } }}
    >
      <div className="page-bar">
        <nav className="key-strip" aria-label={project ? 'Projects' : 'More projects'}>
          {list.map((item, i) => {
            const swatch = project ? PROJECTS[i].ground : '#f1f2f5';
            const active = item.slug === slug;
            return (
              <a
                key={item.slug}
                href={`#/${item.slug}`}
                className="key-tab"
                aria-current={active ? 'page' : undefined}
                aria-label={item.title}
                onClick={toTarget(item.slug)}
              >
                <span className="key-tab-face">
                  {project && <span className="key-dot" style={{ '--sw': swatch } as CSSProperties} aria-hidden="true" />}
                  <span className="key-num" aria-hidden="true">{i + 1}</span>
                  <span className="key-name">{item.title}</span>
                </span>
              </a>
            );
          })}
        </nav>
        <button type="button" className="shut" onClick={leave}>
          Close
        </button>
      </div>

      <article className="sheet" key={slug} data-slug={slug}>
        {project && <ProjectBody project={project} />}

        {small && (
          <section className="hero-split hero-small">
            <header className="hero-copy">
              <h1 id="page-title" tabIndex={-1}>{small.title}</h1>
              <p className="page-line">{small.line}</p>
              <p className="mine">Built with {small.stack}.</p>
              <LinkButton url={small.url} label="See the code" />
            </header>
            <div className="hero-media">
              <Picture shot={small.image} eager />
            </div>
          </section>
        )}

        <footer className="page-foot">
          <p className="page-note">{PROFILE.note}</p>
          <a
            className="next"
            href={`#/${next.slug}`}
            onClick={toTarget(next.slug, 1)}
            style={{ '--next-ground': nextGround, '--next-ink': nextInk } as CSSProperties}
          >
            <span className="next-face">
              <span className="next-top">
                <span className="next-label">Next</span>
              </span>
              <strong className="next-title">{next.title}</strong>
              <span className="next-line">{next.line}</span>
            </span>
          </a>
        </footer>
      </article>
    </dialog>
  );
}
