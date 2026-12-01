import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play } from 'lucide-react';
import type { ViewProject } from '../data/projects.ts';
import { useApp, selectReducedMotion } from '../state/store.ts';
import { useT } from '../i18n/index.ts';
import { sfx } from '../audio/sound.ts';
import { DeviceLid, LaptopBase } from './Device.tsx';

/**
 * Case page: the project runs on a device you can pick up. It tilts with the pointer; click the
 * screen to step in (camera flies face-on), then play / pause the real demo, scrub it, or flip
 * through the project's real screenshots. Esc or "Step back" returns. Every screen is real media
 * from portfolio.config.ts.
 */

interface Screen {
  kind: 'video' | 'image';
  src: string;
  poster?: string;
  caption: string;
}

/** Every real screen of a project, once each, demo video first. */
export function screensOf(p: ViewProject, label: string): Screen[] {
  const out: Screen[] = [];
  const add = (s: Screen) => {
    if (!out.some((o) => o.src === s.src)) out.push(s);
  };
  if (p.demoVideoPath) add({ kind: 'video', src: p.demoVideoPath, poster: p.previewImage, caption: p.title });
  for (const s of p.slides) {
    if (s.kind === 'video') add({ kind: 'video', src: s.src, poster: s.poster, caption: s.caption });
    if (s.kind === 'image') add({ kind: 'image', src: s.src, caption: s.caption });
    if (s.kind === 'mobile-pair') s.images.forEach((src, i) => add({ kind: 'image', src, caption: s.labels[i] }));
    if (s.kind === 'yolo-hud') add({ kind: 'image', src: p.previewImage, caption: s.caption });
  }
  add({ kind: 'image', src: p.previewImage, caption: `${label} · ${p.title}` });
  if (p.secondaryImage) add({ kind: 'image', src: p.secondaryImage, caption: `${label} · ${p.title}` });
  return out;
}

export function DeviceDemo({ project: p }: { project: ViewProject }) {
  const t = useT();
  const reduced = useApp(selectReducedMotion);
  const phone = p.formFactor === 'iphone-3d';
  const screens = useMemo(() => screensOf(p, t.device.screen), [p, t.device.screen]);
  const [cur, setCur] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [tall, setTall] = useState<Record<string, boolean>>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useRef(false);
  const screen = screens[cur];

  // Fit the device into the stage, and work out how much to scale when stepping in.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => {
      const sw = stage.clientWidth;
      const sh = stage.clientHeight;
      const aspect = phone ? 780 / 1688 : 1.6;
      const W = phone ? Math.min(sh * 0.72 * aspect, sw * 0.6) : Math.min(sw * 0.52, sh * 0.42 * aspect, 700);
      const H = W / aspect;
      stage.style.setProperty('--W', `${W}px`);
      stage.style.setProperty('--H', `${H}px`);
      const zs = phone ? Math.min((sh * 0.8) / H, (sw * 0.9) / W) : Math.min((sw * 0.94) / (W * 1.05), (sh * 0.86) / (H * 1.08));
      stage.style.setProperty('--zs', String(zs));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [phone]);

  // Pointer tilt (not while stepped in, not with reduced motion).
  useEffect(() => {
    const stage = stageRef.current;
    const tilt = tiltRef.current;
    if (!stage || !tilt || reduced) return;
    let raf = 0;
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    const loop = () => {
      now.x += (target.x - now.x) * 0.12;
      now.y += (target.y - now.y) * 0.12;
      tilt.style.transform = `rotateY(${now.x * 16}deg) rotateX(${-now.y * 9}deg)`;
      raf = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (zoom) return;
      const r = stage.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width - 0.5;
      target.y = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    if (zoom) onLeave();
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [zoom, reduced]);

  // Video plays only while on screen and not paused by the visitor.
  const sync = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (playing && inView.current && !reduced) void v.play().catch(() => {});
    else v.pause();
  }, [playing, reduced]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const io = new IntersectionObserver(([e]) => {
      inView.current = e.isIntersecting;
      sync();
    });
    io.observe(stage);
    return () => io.disconnect();
  }, [sync]);
  useEffect(sync, [sync, cur]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoom(false);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const go = (d: number) => {
    setCur((c) => (c + d + screens.length) % screens.length);
    setProgress(0);
    sfx('tick');
  };
  const onScreen = () => {
    if (!zoom) {
      setZoom(true);
      sfx('thump');
      return;
    }
    if (screen.kind === 'video') setPlaying((v) => !v);
    else go(1);
  };

  const fitMode = (src: string) => (tall[src] && !phone ? 'contain' : 'cover');

  return (
    <section className="dv" data-testid={`device-${p.slug}`} data-zoom={zoom} aria-label={`${p.title} · ${t.case.media}`}>
      <div ref={stageRef} className={`dv-stage${phone ? ' bb--phone dv--phone' : ''}${zoom ? ' is-zoom' : ''}`}>
        <div className="dv-floor" aria-hidden="true" />
        <div ref={tiltRef} className="dv-tilt">
          <div className="dv-world">
            {!phone && <LaptopBase />}
            <DeviceLid>
              <div className="bb-media dv-media">
                {screen.kind === 'video' ? (
                  <video
                    key={screen.src}
                    ref={videoRef}
                    src={screen.src}
                    poster={screen.poster}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-label={screen.caption}
                    onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
                    {...{ 'webkit-playsinline': 'true' }}
                  />
                ) : (
                  <img
                    key={screen.src}
                    src={screen.src}
                    alt={screen.caption}
                    draggable={false}
                    style={{ objectFit: fitMode(screen.src) }}
                    onLoad={(e) => {
                      const im = e.currentTarget;
                      if (im.naturalHeight > im.naturalWidth) setTall((m) => ({ ...m, [screen.src]: true }));
                    }}
                  />
                )}
              </div>
              <button type="button" className="dv-hit" onClick={onScreen} aria-label={zoom ? (screen.kind === 'video' ? (playing ? t.device.pause : t.device.play) : t.device.screens) : t.device.use} />
            </DeviceLid>
          </div>
        </div>
        <p className="dv-hint t-mono" aria-hidden="true">
          {zoom ? t.device.hintIn : t.device.hint}
        </p>
      </div>

      <div className="dv-bar">
        <button type="button" className="dv-btn" onClick={() => (zoom ? setZoom(false) : (setZoom(true), sfx('thump')))} aria-pressed={zoom}>
          {zoom ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
          {zoom ? t.device.back : t.device.use}
        </button>
        {screen.kind === 'video' && (
          <>
            <button type="button" className="dv-btn dv-btn--icon" onClick={() => setPlaying((v) => !v)} aria-label={playing ? t.device.pause : t.device.play}>
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            </button>
            <input
              className="dv-scrub"
              type="range"
              min={0}
              max={1000}
              value={Math.round(progress * 1000)}
              aria-label={t.device.progress}
              onChange={(e) => {
                const v = videoRef.current;
                if (v && v.duration) v.currentTime = (Number(e.target.value) / 1000) * v.duration;
              }}
            />
          </>
        )}
        <div className="dv-thumbs" role="group" aria-label={t.device.screens}>
          <button type="button" className="dv-btn dv-btn--icon" onClick={() => go(-1)} aria-label={t.device.prev}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          {screens.map((s, i) => (
            <button
              key={s.src}
              type="button"
              className="dv-thumb"
              aria-pressed={i === cur}
              aria-label={s.caption}
              onClick={() => {
                setCur(i);
                setProgress(0);
                sfx('tick');
              }}
            >
              <img src={s.kind === 'video' ? s.poster : s.src} alt="" loading="lazy" decoding="async" />
              {s.kind === 'video' && <Play size={12} aria-hidden="true" className="dv-thumb__play" />}
            </button>
          ))}
          <button type="button" className="dv-btn dv-btn--icon" onClick={() => go(1)} aria-label={t.device.next}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="dv-caption t-mono" aria-live="polite">
        <span className="t-num">{String(cur + 1).padStart(2, '0')}</span> / <span className="t-num">{String(screens.length).padStart(2, '0')}</span> · {screen.caption}
      </p>
    </section>
  );
}
