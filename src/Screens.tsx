import { useEffect, useRef, useState } from 'react';
import { BOARD_FAULTS } from './data';

/** What runs on the five small screens. Everything shown is the real project. */
export function LiveScreen({ slug, play }: { slug: string; play: boolean }) {
  if (slug === 'mylawatan' || slug === 'ecosec-constructguard') return <Clip src={`/demos/${slug}.mp4`} play={play} />;
  if (slug === 'mysumber')
    return (
      <span className="live phones-live" data-play={play || undefined}>
        {['home', 'water-usage', 'admin-home'].map((s) => <img key={s} src={`/shots/mysumber-${s}.webp`} alt="" width={900} height={1948} loading="lazy" />)}
      </span>
    );
  if (slug === 'hripcb-lab')
    return (
      <span className="live scan" data-play={play || undefined}>
        <img src="/shots/hripcb-pcb-raw.webp" alt="" width={1440} height={900} loading="lazy" />
        {BOARD_FAULTS.map((f) => <i key={f.cx} style={{ left: `${f.cx - f.w / 2}%`, top: `${f.cy - f.h / 2}%`, width: `${f.w}%`, height: `${f.h}%`, animationDelay: `${(f.cx / 100) * 2.4}s` }} />)}
      </span>
    );
  return <Chat play={play} />;
}

function Clip({ src, play }: { src: string; play: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const v = ref.current!;
    if (!play) { v.pause(); return; }
    // Only while the screen can be seen
    let active = true;
    const io = new IntersectionObserver(([e]) => {
      if (!active) return;
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => { active = false; io.disconnect(); v.pause(); };
  }, [play]);
  return <video tabIndex={-1} ref={ref} className="live clip" data-on={on || undefined} src={src} width={1280} height={800} muted loop playsInline preload="none" aria-hidden="true" onPlaying={() => setOn(true)} />;
}

const ASK = 'how to book discussion room';
const REPLY = 'The following rooms MUST be booked in advance: Discussion Room, Discussion Room with PC, Individual Study Room, and Presentation Room.';
function Chat({ play }: { play: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!play) return;
    const t = setInterval(() => setN((v) => (v + 1) % 120), 70);
    return () => clearInterval(t);
  }, [play]);
  const typed = Math.min(ASK.length, n);
  const sent = n > ASK.length + 5;
  if (!play && n === 0) return null;
  return (
    <span className="live chat-live" data-play={play || undefined}>
      {sent && <b>{ASK}</b>}
      {n > ASK.length + 14 && <em>{REPLY}</em>}
      <u>{sent ? '' : ASK.slice(0, typed)}<s /></u>
    </span>
  );
}
