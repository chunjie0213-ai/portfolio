import { useEffect, useRef, useState } from 'react';

/**
 * The tree outside the window moves a little. Two layers on top of the photograph: the places the leaf
 * shadows ever reach, photographed without leaves, and a grey video of the light, multiplied.
 * The first frame of the video is the photograph as it is. Until everything has loaded, when paused and
 * with reduced motion this is invisible, so the plain photograph stays.
 */
export function Wind({ play }: { play: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [on, setOn] = useState(false);

  // Decoration comes last: first the photograph and the small screens
  useEffect(() => {
    if (!play || load || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setLoad(true), 1200);
    return () => clearTimeout(t);
  }, [play, load]);

  useEffect(() => {
    const v = root.current?.querySelector('video');
    if (!v) return;
    if (!play) {
      setOn(false);
      const t = setTimeout(() => { v.pause(); v.currentTime = 0; }, 450); // after the fade, back to the first frame
      return () => clearTimeout(t);
    }
    let active = true;
    let io: IntersectionObserver | undefined;
    root.current!.querySelector('img')!.decode()
      .then(() => (active ? v.play() : undefined))
      .then(() => {
        if (!active) return;
        setOn(true);
        io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); });
        io.observe(v);
      })
      .catch(() => {}); // no video, no wind
    return () => { active = false; io?.disconnect(); };
  }, [play, load]);

  if (!load) return null;
  return (
    <div className="wind" ref={root} data-on={on || undefined} aria-hidden="true">
      <img src="/desk/lit.webp" srcSet="/desk/lit.webp 3360w, /desk/lit-2x.webp 5600w" sizes="max(161vw, 200vh)" alt="" width={3360} height={2160} />
      <video src="/desk/wind.mp4" width={840} height={540} muted loop playsInline preload="auto" disablePictureInPicture />
    </div>
  );
}
