import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp, selectReducedMotion, type QualityOverride } from '../state/store.ts';
import { useT } from '../i18n/index.ts';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

/** Hidden easter egg: type "debug" (or the Konami code) to open the engine panel. */
export function useEngineEasterEgg() {
  const setEngineOpen = useApp((s) => s.setEngineOpen);
  const setWireframeProps = useApp((s) => s.setWireframeProps);
  useEffect(() => {
    let typed = '';
    let seq: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      typed = (typed + e.key.toLowerCase()).slice(-5);
      seq = [...seq, e.key].slice(-KONAMI.length);
      if (typed === 'debug' || seq.join(',') === KONAMI.join(',')) {
        setEngineOpen(true);
        setWireframeProps(true);
        typed = '';
        seq = [];
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setEngineOpen, setWireframeProps]);
}

export function EnginePanel() {
  const t = useT();
  const open = useApp((s) => s.engineOpen);
  const perf = useApp((s) => s.perf);
  const tier = useApp((s) => s.tier);
  const quality = useApp((s) => s.quality);
  const reduced = useApp(selectReducedMotion);
  const seamWidth = useApp((s) => s.seamWidth);
  const wireframe = useApp((s) => s.wireframeProps);
  const webgl = useApp((s) => s.webgl);
  const app = useApp.getState();
  if (!open) return null;

  const q = (value: QualityOverride, label: string) => (
    <button type="button" aria-pressed={quality === value} onClick={() => app.setQuality(value)}>
      {label}
    </button>
  );

  return (
    <section className="engine" aria-label={t.engine.title} data-testid="engine-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ color: 'var(--accent)' }}>{t.engine.title}</strong>
        <button
          type="button"
          className="btn-ghost"
          style={{ minHeight: 32, padding: '0 6px' }}
          onClick={() => {
            app.setEngineOpen(false);
            app.setWireframeProps(false);
          }}
          aria-label={t.engine.close}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <dl>
        <dt className="muted">{t.engine.tier}</dt>
        <dd>{tier}</dd>
        <dt className="muted">WebGL</dt>
        <dd>{webgl}</dd>
        {perf ? (
          <>
            <dt className="muted">{t.engine.fps}</dt>
            <dd>{perf.fps}</dd>
            <dt className="muted">{t.engine.calls}</dt>
            <dd>{perf.calls}</dd>
            <dt className="muted">{t.engine.textures}</dt>
            <dd>{perf.textures}</dd>
            <dt className="muted">{t.engine.dpr}</dt>
            <dd>{perf.dpr}</dd>
            <dt className="muted">{t.engine.renderer}</dt>
            <dd title={perf.renderer}>{perf.renderer}</dd>
          </>
        ) : (
          <>
            <dt className="muted">{t.engine.fps}</dt>
            <dd>{tier === 'static' ? t.engine.off : '—'}</dd>
          </>
        )}
      </dl>
      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="muted">{t.engine.quality}</span>
          <div className="seg">
            {q('auto', t.engine.auto)}
            {q('high', t.engine.high)}
            {q('low', t.engine.low)}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="muted">{t.engine.motion}</span>
          <div className="seg">
            <button type="button" aria-pressed={!reduced} onClick={() => app.setReducedMotion(false)}>
              {t.engine.on}
            </button>
            <button type="button" aria-pressed={reduced} onClick={() => app.setReducedMotion(true)}>
              {t.engine.offShort}
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="muted">{t.engine.wireframe}</span>
          <div className="seg">
            <button type="button" aria-pressed={wireframe} onClick={() => app.setWireframeProps(!wireframe)}>
              {wireframe ? t.engine.on : t.engine.offShort}
            </button>
          </div>
        </div>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="muted">
            {t.engine.seam} · {Math.round(seamWidth * 100)}%
          </span>
          <input
            className="seam-range"
            type="range"
            min={5}
            max={100}
            value={Math.round(seamWidth * 100)}
            onChange={(e) => app.setSeamWidth(Number(e.target.value) / 100)}
          />
        </label>
      </div>
    </section>
  );
}
