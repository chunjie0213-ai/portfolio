/**
 * Quality tier detection (pure). The 3D layer reads the tier to decide what to mount.
 * `static` means no WebGL canvas at all: the DOM avatar and CSS carry the page.
 */

export type QualityTier = 'high' | 'medium' | 'low' | 'static';

export interface TierInputs {
  webgl2: boolean;
  renderer: string | null;
  touch: boolean;
  deviceMemory: number | undefined;
  hardwareConcurrency: number | undefined;
  saveData: boolean;
  quickView: boolean;
  priorContextLoss: boolean;
  forceWebgl: boolean;
  userOverride: 'auto' | 'high' | 'low';
}

const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i;

export function detectTier(i: TierInputs): QualityTier {
  if (!i.webgl2 || i.quickView || i.saveData || i.priorContextLoss) return 'static';
  if (!i.forceWebgl && i.renderer && SOFTWARE_RENDERER.test(i.renderer)) return 'static';
  if (i.userOverride === 'high') return 'high';
  if (i.userOverride === 'low') return 'low';
  if (i.forceWebgl && i.renderer && SOFTWARE_RENDERER.test(i.renderer)) return 'low';

  const mem = i.deviceMemory;
  const cores = i.hardwareConcurrency;
  if (i.touch) {
    // iOS does not expose deviceMemory: treat unknown touch devices conservatively.
    if (mem === undefined || mem <= 4 || (cores !== undefined && cores <= 4)) return 'low';
    return 'medium';
  }
  if ((cores ?? 0) >= 8 && (mem === undefined || mem >= 8)) return 'high';
  return 'medium';
}

export interface TierSettings {
  dpr: [number, number];
  stageRadius: number;
  pointerParallax: boolean;
}

export function tierSettings(tier: QualityTier, touch: boolean): TierSettings {
  switch (tier) {
    case 'high':
      return { dpr: [1, touch ? 1.5 : 2], stageRadius: 1, pointerParallax: !touch };
    case 'medium':
      return { dpr: [1, 1.5], stageRadius: 1, pointerParallax: !touch };
    case 'low':
      return { dpr: [1, 1], stageRadius: 0, pointerParallax: false };
    case 'static':
      return { dpr: [1, 1], stageRadius: 0, pointerParallax: false };
  }
}

const ORDER: QualityTier[] = ['static', 'low', 'medium', 'high'];

export function stepTier(tier: QualityTier, dir: -1 | 1): QualityTier {
  const idx = ORDER.indexOf(tier);
  const next = Math.min(ORDER.length - 1, Math.max(0, idx + dir));
  return ORDER[next];
}
