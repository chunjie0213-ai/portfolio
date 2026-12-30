import { Fragment, useEffect, useRef, useState } from 'react';
import { PROFILE, SKILLS } from './data';
import { Dips, SHAPES, cut } from './Band';

/** The first screen of a phone: the name in loose keys, and the yellow key to write an email */
export function Hero({ live, onLive }: { live: boolean; onLive: () => void }) {
  const [done, setDone] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches || !!location.hash);
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (done) return;
    film.current?.play().catch(() => setDone(true));
    const t = setTimeout(() => setDone(true), 4000);
    return () => clearTimeout(t);
  }, [done]);
  const keys = SHAPES['hero-port'].keys;
  return (
    <section className="hero" data-ready={done || undefined}>
      <img src="/desk/band/hero-port.webp" alt="" width={960} height={1620} fetchPriority="high" />
      {!done && <video tabIndex={-1} ref={film} className="drop" src="/desk/band/hero-port.mp4" poster="/desk/band/hero-port-0.webp" width={720} height={1216} muted autoPlay playsInline preload="auto" aria-hidden="true" onEnded={() => setDone(true)} onError={() => setDone(true)} />}
      {done && keys.slice(0, -1).map((k, i) => <Fragment key={i}><i className="cap" style={{ clipPath: cut(k) }} /><Dips name="hero-port" i={i} /></Fragment>)}
      <a className="cap email-cap" href={`mailto:${PROFILE.email}`} aria-label="Email me" style={{ clipPath: cut(keys[keys.length - 1]) }} />
      <Dips name="hero-port" i={keys.length - 1} />
      <h1><span className="sr">{PROFILE.name}. </span>{PROFILE.intro}</h1>
      <p><span>Internship, Jun to Oct 2027</span><button type="button" className="text" data-pause aria-pressed={!live} onClick={onLive}>{live ? 'Pause screens' : 'Play screens'}</button></p>
    </section>
  );
}

/** The keys of the big keyboard, as a list that can be read on a small screen */
export function Skills() {
  return (
    <section className="skills" aria-labelledby="skills-title">
      <h2 id="skills-title">What I have worked with</h2>
      <dl>{SKILLS.map((g) => <div key={g.title}><dt>{g.title}</dt><dd>{g.skills.map((s) => s.name).join(', ')}</dd></div>)}</dl>
    </section>
  );
}
