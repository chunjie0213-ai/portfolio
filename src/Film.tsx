import { useEffect, useRef, useState } from 'react';

const deskPaused = () => document.querySelector('[data-pause]')?.getAttribute('aria-pressed') === 'true';

/** A short screen film. Plays while it is on screen, and can be paused. */
export function Film({ src, poster, alt, caption }: { src: string; poster: string; alt: string; caption: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const wanted = useRef(!matchMedia('(prefers-reduced-motion: reduce)').matches && !deskPaused());
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current!;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && wanted.current) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const v = ref.current!;
    wanted.current = v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <figure className="film" data-playing={playing || undefined}>
      <div className="film-frame">
        <video
          ref={ref}
          src={src}
          poster={poster}
          width={1600}
          height={1000}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={alt}
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
      </div>
      <figcaption>
        <span>{caption}</span>
        <button type="button" className="text film-toggle" onClick={toggle} aria-pressed={playing}>
          {playing ? 'Pause' : 'Play'}
        </button>
      </figcaption>
    </figure>
  );
}
