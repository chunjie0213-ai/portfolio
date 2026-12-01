import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { RouterProvider, useLinkHandler, useRouter } from './hooks/useRouter.tsx';
import { useApp, selectReducedMotion, selectSide } from './state/store.ts';
import { routeSection } from './state/routes.ts';
import { useHtmlLang, useT } from './i18n/index.ts';
import { getProjects } from './data/projects.ts';
import { TopBar } from './components/TopBar.tsx';
import { Home } from './components/Home.tsx';
import { CaseStudy } from './components/CaseStudy.tsx';
import { AboutPage, NotFound, ProjectsPage } from './components/Pages.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { EnginePanel, useEngineEasterEgg } from './components/EnginePanel.tsx';
import { ExperienceHost } from './components/ExperienceHost.tsx';
import { onVisibility, prefetchSynth, resumeAudioOnGesture, toggleSound } from './audio/sound.ts';

const shouldEnableAnalytics =
  typeof window !== 'undefined' && !['localhost', '127.0.0.1', ''].includes(window.location.hostname);

/** Global side effects: FSM clock, activity, shortcuts, document title, reduced-motion class. */
function useGlobalEffects() {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const reduced = useApp(selectReducedMotion);
  const { route } = useRouter();

  // Boot order: the figure is first rendered (3D seam sweep), then waves hello.
  // Without WebGL (static tier, quick view, slow device) the wave starts after a short wait.
  const bootDone = useApp((s) => s.bootDone);
  useEffect(() => {
    if (bootDone) {
      useApp.getState().dispatch({ type: 'BOOT' });
      return;
    }
    const fallback = window.setTimeout(() => {
      const s = useApp.getState();
      if (!s.ready.avatar) s.setBootDone();
    }, 2600);
    return () => window.clearTimeout(fallback);
  }, [bootDone]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) useApp.getState().tick();
    }, 1000);
    const activity = () => useApp.getState().dispatch({ type: 'ACTIVITY' });
    const gesture = () => resumeAudioOnGesture();
    window.addEventListener('pointermove', activity, { passive: true });
    window.addEventListener('keydown', activity);
    window.addEventListener('scroll', activity, { passive: true });
    window.addEventListener('pointerdown', gesture);
    const onVis = () => onVisibility(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    const idle = window.setTimeout(prefetchSynth, 4000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(idle);
      window.removeEventListener('pointermove', activity);
      window.removeEventListener('keydown', activity);
      window.removeEventListener('scroll', activity);
      window.removeEventListener('pointerdown', gesture);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const app = useApp.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        app.setPaletteOpen(!app.paletteOpen);
        return;
      }
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'm') {
        void toggleSound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reduced);
  }, [reduced]);

  // Magnetic primary buttons: a small pull toward the cursor, springing back on leave.
  useEffect(() => {
    if (reduced || window.matchMedia('(hover: none)').matches) return;
    let active: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.btn-primary') ?? null;
      if (active && active !== el) {
        active.style.setProperty('--mx', '0px');
        active.style.setProperty('--my', '0px');
        active.style.transition = '';
      }
      active = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      el.style.setProperty('--mx', `${(dx * 6).toFixed(1)}px`);
      el.style.setProperty('--my', `${(dy * 4).toFixed(1)}px`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);

  // The world's colour side lives on <html data-side> (CSS tokens switch from it).
  const side = useApp(selectSide);
  useEffect(() => {
    document.documentElement.dataset.side = side;
  }, [side]);
  useEffect(() => {
    useApp.getState().setSeamFlip(false);
    if (route.kind !== 'home') useApp.getState().setSceneSide('toy');
  }, [route]);

  // Route → avatar section + document title + meta description.
  useEffect(() => {
    const app = useApp.getState();
    app.dispatch({ type: 'SECTION', section: routeSection(route) });
    if (route.kind !== 'case') app.setStation({ kind: 'avatar' });
    let title = t.meta.title;
    if (route.kind === 'projects') title = t.meta.projectsTitle;
    if (route.kind === 'about') title = t.meta.aboutTitle;
    if (route.kind === 'notfound') title = t.meta.notFoundTitle;
    if (route.kind === 'case') {
      const p = getProjects(lang).find((x) => x.slug === route.slug);
      if (p) title = `${p.title} — Tan Chun Jie`;
    }
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description);
  }, [route, t, lang]);
}

/** Route change: an ink sheet wipes across with the accent seam on its edge. */
function RouteWipe() {
  const { pathname } = useRouter();
  const reduced = useApp(selectReducedMotion);
  const [n, setN] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setN((x) => x + 1);
  }, [pathname]);
  if (n === 0 || reduced) return null;
  return <div className="wipe" key={n} aria-hidden="true" />;
}

function Toast() {
  const toast = useApp((s) => s.toast);
  return (
    <div aria-live="polite" role="status">
      {toast && (
        <div className="toast" key={toast.id}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

function QuickBanner() {
  const t = useT();
  const quickView = useApp((s) => s.quickView);
  const setQuickView = useApp((s) => s.setQuickView);
  if (!quickView) return null;
  return (
    <div className="shell">
      <div className="quick-banner" data-testid="quick-banner">
        <span>
          <strong>{t.quick.heading}</strong> <span className="muted">· {t.quick.body}</span>
        </span>
        <button type="button" className="btn-secondary" style={{ minHeight: 40 }} onClick={() => setQuickView(false)}>
          {t.quick.exit}
        </button>
      </div>
    </div>
  );
}

function Footer() {
  const t = useT();
  const onLink = useLinkHandler();
  return (
    <footer className="footer">
      <div className="shell" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
        <span className="t-mono">© 2026 Tan Chun Jie · {t.footer.built}</span>
        <a href="/#top" onClick={onLink} className="t-mono">
          {t.footer.top} ↑
        </a>
      </div>
    </footer>
  );
}

function Shell() {
  const t = useT();
  const { route } = useRouter();
  useHtmlLang();
  useGlobalEffects();
  useEngineEasterEgg();

  return (
    <>
      <a href="#main" className="skip-link">
        {t.a11y.skip}
      </a>
      <TopBar />
      <QuickBanner />
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
        {route.kind === 'home' && <Home />}
        {route.kind === 'projects' && <ProjectsPage />}
        {route.kind === 'about' && <AboutPage />}
        {route.kind === 'case' && <CaseStudy key={route.slug} slug={route.slug} />}
        {route.kind === 'notfound' && <NotFound />}
      </main>
      <Footer />
      <RouteWipe />
      <CommandPalette />
      <EnginePanel />
      <Toast />
      <ExperienceHost />
      {shouldEnableAnalytics && <Analytics />}
    </>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <Shell />
    </RouterProvider>
  );
}
