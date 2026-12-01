import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../state/store.ts';
import { detectTier, type TierInputs } from '../state/quality.ts';

const Experience = lazy(() => import('../three/Experience.tsx'));

function probeWebgl(): { webgl2: boolean; renderer: string | null } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return { webgl2: false, renderer: null };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { webgl2: true, renderer };
  } catch {
    return { webgl2: false, renderer: null };
  }
}

function readTierInputs(): TierInputs {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const params = new URLSearchParams(window.location.search);
  let prior = false;
  try {
    prior = window.sessionStorage.getItem('cj-ctx-lost') === '2';
  } catch {
    prior = false;
  }
  const { webgl2, renderer } = probeWebgl();
  const app = useApp.getState();
  return {
    webgl2,
    renderer,
    touch: window.matchMedia('(hover: none), (pointer: coarse)').matches,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    saveData: Boolean(nav.connection?.saveData),
    quickView: app.quickView,
    priorContextLoss: prior,
    forceWebgl: params.get('forceWebgl') === '1',
    userOverride: app.quality,
  };
}

/** If the 3D chunk fails to load or throws, the DOM site simply carries on. */
class Boundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ExperienceHost() {
  const tier = useApp((s) => s.tier);
  const quickView = useApp((s) => s.quickView);
  const quality = useApp((s) => s.quality);
  const webgl = useApp((s) => s.webgl);
  const losses = useApp((s) => s.contextLosses);
  const [idle, setIdle] = useState(false);

  // Decide the tier (re-run when the user changes quality or quick view).
  useEffect(() => {
    const tier = detectTier(readTierInputs());
    useApp.getState().setTier(tier);
    // No 3D render will happen, so there is no render-in to wait for: show the page finished.
    if (tier === 'static' || useApp.getState().quickView) useApp.getState().setBootDone();
  }, [quickView, quality]);

  // Mount the 3D layer only after the DOM page has painted.
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => setIdle(true), { timeout: 1200 });
    else window.setTimeout(() => setIdle(true), 200);
  }, []);

  // Context loss: the first one recovers in place on restore; a second → static for the session.
  useEffect(() => {
    if (webgl === 'lost' && losses >= 2) {
      try {
        window.sessionStorage.setItem('cj-ctx-lost', '2');
      } catch {
        // ignore
      }
      useApp.getState().setTier('static');
    }
  }, [webgl, losses]);

  const enabled = idle && tier !== 'static' && !quickView;

  useEffect(() => {
    document.documentElement.dataset.webgl = enabled ? webgl : 'off';
    document.documentElement.dataset.tier = enabled ? tier : 'static';
  }, [enabled, webgl, tier]);

  useEffect(() => {
    if (!enabled) {
      useApp.getState().setWebgl('off');
      useApp.getState().clearReady();
    } else if (useApp.getState().webgl === 'off') {
      useApp.getState().setWebgl('loading');
    }
  }, [enabled]);

  if (!enabled) return null;
  return (
    <Boundary onError={() => useApp.getState().setTier('static')}>
      <Suspense fallback={null}>
        <Experience />
      </Suspense>
    </Boundary>
  );
}
