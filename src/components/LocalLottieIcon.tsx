import { useEffect, useRef } from 'react';
import lottie, { type AnimationItem } from 'lottie-web/build/player/lottie_light';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

interface LocalLottieIconProps {
  animationData: unknown;
  isActive: boolean;
  label: string;
  className?: string;
}

/**
 * Lightweight local Lottie SVG wrapper (`lottie-web` SVG player):
 * - Zero network fetches (all JSONs bundled statically via Vite)
 * - Plays smoothly when active/focused; rests on poster frame when inactive or reducedMotion
 */
export function LocalLottieIcon({
  animationData,
  isActive,
  label,
  className = 'h-10 w-10',
}: LocalLottieIconProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const anim = lottie.loadAnimation({
      container: el,
      renderer: 'svg',
      loop: true,
      autoplay: !reducedMotion && isActive,
      animationData: structuredClone(animationData),
    });

    animRef.current = anim;

    if (reducedMotion || !isActive) {
      anim.goToAndStop(18, true);
    }

    return () => {
      anim.destroy();
      animRef.current = null;
    };
  }, [animationData, reducedMotion]);

  useEffect(() => {
    const anim = animRef.current;
    if (!anim) return;
    if (reducedMotion || !isActive) {
      anim.goToAndStop(18, true);
    } else {
      anim.play();
    }
  }, [isActive, reducedMotion]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={label}
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
