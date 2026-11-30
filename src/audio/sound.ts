/**
 * Thin DOM-side facade: the synth module is only downloaded on the first toggle,
 * so muted visitors never load or construct any audio code.
 */
import { useApp } from '../state/store.ts';
import type { Patch } from './synth.ts';

type SynthModule = typeof import('./synth.ts');
let synth: SynthModule | null = null;

/** Called inside the toggle's click handler. */
export async function toggleSound(): Promise<void> {
  const { sound, setSound, setAudioRunning } = useApp.getState();
  if (sound) {
    synth?.disable();
    setSound(false);
    setAudioRunning(false);
    return;
  }
  setSound(true);
  if (!synth) synth = await import('./synth.ts');
  // The dynamic import resolves within the same user activation window in modern browsers;
  // if a browser still blocks, the context stays suspended and the next gesture resumes it.
  synth.enable((running) => useApp.getState().setAudioRunning(running));
}

export function sfx(patch: Patch): void {
  if (!synth || !useApp.getState().sound) return;
  synth.play(patch);
}

export function resumeAudioOnGesture(): void {
  synth?.resumeIfEnabled();
}

export function onVisibility(hidden: boolean): void {
  synth?.suspendForHidden(hidden);
}

/** Preload the synth chunk (no AudioContext) once the page is idle, so the first toggle is instant. */
export function prefetchSynth(): void {
  if (synth) return;
  void import('./synth.ts').then((m) => {
    synth = m;
  });
}
