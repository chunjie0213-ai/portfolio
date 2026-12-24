import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_CURTAIN } from '../lib/motion';

interface CurtainProps {
  /** Index of the picture to show */
  active: number;
  render: (index: number, onTop: boolean) => ReactNode;
  className?: string;
  axis?: 'x' | 'y';
}

interface Layer {
  key: number;
  index: number;
  forward: boolean;
}

const DURATION = 0.86;
const MIN_GAP = 240; // ms between two curtains, so quick changes settle on the latest choice only

/**
 * The single picture transition on this site. The new picture is drawn over the old one like a
 * silk curtain while the incoming layer settles slightly and the outgoing layer recedes, so two
 * pictures are never seen through each other and mid-flight interruptions never jump.
 */
export function Curtain({ active, render, className = '', axis = 'y' }: CurtainProps) {
  const { reducedMotion } = useMotionPreference();
  const [layers, setLayers] = useState<Layer[]>([{ key: 0, index: active, forward: true }]);
  const lastPush = useRef(0);

  useEffect(() => {
    const push = () => {
      lastPush.current = performance.now();
      setLayers((current) => {
        const top = current[current.length - 1];
        if (top.index === active) return current;
        const next = { key: top.key + 1, index: active, forward: active > top.index };
        return reducedMotion ? [next] : [...current.slice(-3), next];
      });
    };
    const wait = reducedMotion ? 0 : MIN_GAP - (performance.now() - lastPush.current);
    if (wait <= 0) {
      push();
      return;
    }
    const id = window.setTimeout(push, wait);
    return () => window.clearTimeout(id);
  }, [active, reducedMotion]);

  const closed = (forward: boolean) => {
    if (axis === 'x') return forward ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
    return forward ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)';
  };
  const transition = { duration: DURATION, ease: EASE_CURTAIN };
  const topKey = layers[layers.length - 1].key;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {layers.map((layer, i) => {
        const above = layers[i + 1];
        const drift = (amount: number, forward: boolean) => `${forward ? amount : -amount}%`;
        const isFirst = layer.key === 0;
        return (
          <motion.div
            key={layer.key}
            className="absolute inset-0 overflow-hidden will-change-[clip-path]"
            initial={isFirst || reducedMotion ? false : { clipPath: closed(layer.forward) }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            transition={transition}
            onAnimationComplete={() => {
              if (layer.key === topKey) {
                setLayers((current) => current.filter((l) => l.key >= layer.key));
              }
            }}
          >
            <motion.div
              className="absolute inset-0 will-change-transform"
              initial={
                isFirst || reducedMotion
                  ? false
                  : { [axis]: drift(14, layer.forward), scale: 1.035 }
              }
              animate={
                reducedMotion
                  ? { [axis]: '0%', scale: 1 }
                  : {
                      [axis]: above ? drift(-10, above.forward) : '0%',
                      scale: above ? 0.98 : 1,
                    }
              }
              transition={transition}
            >
              {render(layer.index, layer.key === topKey)}
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}
