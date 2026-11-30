/**
 * Procedural UI sound (Web Audio API, no samples).
 *
 * Muted by default: no AudioContext exists until `enable()` runs inside a user gesture
 * (the sound toggle click). That avoids autoplay warnings and the iOS audio lock.
 * Graph: voices → master gain → compressor (limiter) → destination.
 */

export type Patch = 'tick' | 'thump' | 'swell' | 'chime';

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  noise: AudioBuffer;
  lastPlayed: Record<Patch, number>;
  liveTicks: number;
  swell: { stop: () => void } | null;
}

let engine: Engine | null = null;
let enabled = false;
let onStateChange: ((running: boolean) => void) | null = null;

const THROTTLE: Record<Patch, number> = { tick: 0.06, thump: 0.09, swell: 0.4, chime: 0.3 };

type AudioCtor = typeof AudioContext;

function audioCtor(): AudioCtor | null {
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function build(): Engine | null {
  const Ctor = audioCtor();
  if (!Ctor) return null;
  const ctx = new Ctor({ latencyHint: 'interactive' });

  const master = ctx.createGain();
  master.gain.value = 0;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -18;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.12;
  master.connect(limiter).connect(ctx.destination);

  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // iOS unlock: a one-sample silent buffer started inside the gesture.
  const silent = ctx.createBufferSource();
  silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  silent.connect(ctx.destination);
  silent.start(0);

  ctx.onstatechange = () => onStateChange?.(ctx.state === 'running');

  return { ctx, master, noise, lastPlayed: { tick: 0, thump: 0, swell: 0, chime: 0 }, liveTicks: 0, swell: null };
}

function cleanup(...nodes: AudioNode[]) {
  return () => nodes.forEach((n) => n.disconnect());
}

/** Must be called synchronously inside a click / keydown handler. */
export function enable(stateListener?: (running: boolean) => void): boolean {
  if (stateListener) onStateChange = stateListener;
  if (!engine) engine = build();
  if (!engine) return false;
  enabled = true;
  void engine.ctx.resume();
  engine.master.gain.setTargetAtTime(0.5, engine.ctx.currentTime, 0.03);
  onStateChange?.(engine.ctx.state === 'running');
  return true;
}

export function disable(): void {
  enabled = false;
  if (!engine) return;
  engine.swell?.stop();
  engine.master.gain.setTargetAtTime(0, engine.ctx.currentTime, 0.03);
  const ctx = engine.ctx;
  window.setTimeout(() => {
    if (!enabled) void ctx.suspend();
  }, 200);
}

/** Resume after the tab returns or iOS interrupts the context. Call from a gesture. */
export function resumeIfEnabled(): void {
  if (enabled && engine && engine.ctx.state !== 'running') void engine.ctx.resume();
}

export function suspendForHidden(hidden: boolean): void {
  if (!engine || !enabled) return;
  if (hidden) void engine.ctx.suspend();
  else void engine.ctx.resume();
}

export function play(patch: Patch): void {
  if (!enabled || !engine || engine.ctx.state !== 'running') return;
  const e = engine;
  const t = e.ctx.currentTime;
  if (t - e.lastPlayed[patch] < THROTTLE[patch]) return;
  e.lastPlayed[patch] = t;

  switch (patch) {
    case 'tick': {
      if (e.liveTicks >= 6) return;
      const osc = e.ctx.createOscillator();
      const g = e.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 2400;
      osc.detune.value = (Math.random() * 2 - 1) * 30;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
      osc.connect(g).connect(e.master);
      e.liveTicks++;
      osc.onended = () => {
        e.liveTicks--;
        cleanup(osc, g)();
      };
      osc.start(t);
      osc.stop(t + 0.035);
      break;
    }
    case 'thump': {
      const osc = e.ctx.createOscillator();
      const g = e.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.08);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g).connect(e.master);

      const n = e.ctx.createBufferSource();
      n.buffer = e.noise;
      const lp = e.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      const ng = e.ctx.createGain();
      ng.gain.setValueAtTime(0.05, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);
      n.connect(lp).connect(ng).connect(e.master);

      osc.onended = cleanup(osc, g);
      n.onended = cleanup(n, lp, ng);
      osc.start(t);
      osc.stop(t + 0.18);
      n.start(t);
      n.stop(t + 0.02);
      break;
    }
    case 'swell': {
      e.swell?.stop();
      const a = e.ctx.createOscillator();
      const b = e.ctx.createOscillator();
      a.type = b.type = 'sawtooth';
      a.frequency.value = b.frequency.value = 82.4;
      a.detune.value = -7;
      b.detune.value = 7;
      const lp = e.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(200, t);
      lp.frequency.exponentialRampToValueAtTime(1200, t + 1.1);
      const g = e.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.45);
      g.gain.linearRampToValueAtTime(0.0001, t + 1.1);
      a.connect(lp);
      b.connect(lp);
      lp.connect(g).connect(e.master);
      a.start(t);
      b.start(t);
      a.stop(t + 1.15);
      b.stop(t + 1.15);
      const done = cleanup(a, b, lp, g);
      a.onended = () => {
        done();
        if (e.swell === handle) e.swell = null;
      };
      const handle = {
        stop: () => {
          const now = e.ctx.currentTime;
          g.gain.cancelScheduledValues(now);
          g.gain.setTargetAtTime(0.0001, now, 0.04);
          a.stop(now + 0.2);
          b.stop(now + 0.2);
        },
      };
      e.swell = handle;
      break;
    }
    case 'chime': {
      for (const [freq, delay] of [
        [880, 0],
        [1318.5, 0.06],
      ] as const) {
        const osc = e.ctx.createOscillator();
        const g = e.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t + delay);
        g.gain.exponentialRampToValueAtTime(0.05, t + delay + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.6);
        osc.connect(g).connect(e.master);
        osc.onended = cleanup(osc, g);
        osc.start(t + delay);
        osc.stop(t + delay + 0.65);
      }
      break;
    }
  }
}
