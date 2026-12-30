/** What a key press feels like: it stays down for a moment, clicks, and on a phone that allows it, taps the finger. */
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
const KEY = 'sound';
let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
export const soundOn = () => on;
export const setSound = (v: boolean) => { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* not remembered */ } if (v) click('down'); };

/** A short burst of noise is the plastic, a low tone is the board under it. No sound file. */
export function click(way: 'down' | 'up', big = false) {
  if (!on) return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * .06, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime, down = way === 'down', vary = .94 + Math.random() * .12;
    const part = (node: AudioScheduledSourceNode, gain: number, length: number, filter?: BiquadFilterNode) => {
      const g = ctx!.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(.0001, t + length);
      (filter ? node.connect(filter) : node).connect(g).connect(ctx!.destination);
      node.start(t); node.stop(t + length + .01);
    };
    const n = ctx.createBufferSource(); n.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = (down ? (big ? 1300 : 1900) : 3100) * vary;
    part(n, down ? .2 : .07, down ? .028 : .016, f);
    if (!down) return;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime((big ? 125 : 175) * vary, t); o.frequency.exponentialRampToValueAtTime(big ? 62 : 85, t + .06);
    part(o, big ? .26 : .17, big ? .085 : .055);
  } catch { /* no sound here */ }
}

const PRESS = '.k, .cap, .mail, .fill, .shut, .hold, .key-tab, .next, .few a, .slips button, .pcb-btn';
const timers = new WeakMap<Element, number>();
export function feelPresses() {
  const press = (e: PointerEvent) => {
    if (e.button) return;
    const el = (e.target as Element).closest?.(PRESS);
    if (!el) return;
    const big = el.matches('.enter .cap, .email-cap, .next, [data-kind=space], [data-kind=enter], [data-kind=screen]');
    const touch = e.pointerType === 'touch';
    const id = e.pointerId, sx = e.clientX, sy = e.clientY;
    const at = performance.now();
    const prev = timers.get(el);
    if (prev) { clearTimeout(prev); timers.delete(el); }
    el.setAttribute('data-down', '');
    if (!touch) click('down', big);
    let moved = false;
    const stop = () => {
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', cancel);
      removeEventListener('pointermove', move);
      removeEventListener('dragstart', cancel);
      removeEventListener('blur', cancel);
    };
    const cancel = (ev?: Event) => {
      if (ev instanceof PointerEvent && ev.pointerId !== id) return;
      stop();
      el.removeAttribute('data-down');
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 14) {
        moved = true;
        cancel();
      }
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      stop();
      if (moved) return;
      if (touch) {
        click('down', big);
        navigator.vibrate?.(big ? 16 : 9);
      }
      // A quick tap still goes all the way down
      const t = window.setTimeout(() => {
        timers.delete(el);
        el.removeAttribute('data-down');
        click('up');
      }, Math.max(0, 95 - (performance.now() - at)));
      timers.set(el, t);
    };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', cancel);
    if (touch) addEventListener('pointermove', move, { passive: true });
    addEventListener('dragstart', cancel);
    addEventListener('blur', cancel);
  };
  addEventListener('pointerdown', press, { passive: true });
  return () => removeEventListener('pointerdown', press);
}
