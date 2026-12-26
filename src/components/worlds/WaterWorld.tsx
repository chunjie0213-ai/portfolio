import { useEffect } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { WATER_SURFACE } from './boxes';
import { Plate, Stage, type WorldProps } from './Stage';

/** Where the surface sits, as a share of the picture's height from its bottom edge */
const surfaceFor = (level: number) => 0.09 + ((level - 4) / 96) * 0.36;

/** The gauge stands nearer than the horizon, so it meets the water this much lower */
const GAUGE_FOOT = 0.094;

/** The page is the tank: the water rises and falls with the reading, and warms when it looks odd */
export function WaterWorld({ level, odd, active, still }: WorldProps & { level: number; odd: boolean }) {
  const target = surfaceFor(level);
  const surface = useSpring(target, { stiffness: 46, damping: 17, mass: 1.3 });

  useEffect(() => {
    if (still) surface.jump(target);
    else surface.set(target);
  }, [target, still, surface]);

  // The water picture is 4/3 as tall as the stage, so it still fills the page when it rises
  const y = useTransform(surface, (s) => `${((WATER_SURFACE - s) * 100 * 3) / 4}%`);

  // The steel gauge stands still in front of the water and is cut off where it goes under
  const dry = useTransform(surface, (s) => `inset(0 0 ${(s - GAUGE_FOOT) * 100}% 0)`);

  return (
    <Stage focus={0.3}>
      <Plate name="water-plate" />
      <motion.div className="set-water" style={{ y }}>
        <div className={active && !still ? 'set-swell' : ''}>
          <img src="/sets/water-0.webp" alt="" width={2560} height={1920} loading="lazy" decoding="async" draggable={false} />
          <img
            src="/sets/water-1.webp"
            alt=""
            width={2560}
            height={1920}
            loading="lazy"
            decoding="async"
            draggable={false}
            style={{ opacity: odd ? 1 : 0 }}
          />
        </div>
      </motion.div>
      <motion.img
        src="/sets/water-gauge.webp"
        alt=""
        width={2560}
        height={1440}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="set-plate"
        style={{ clipPath: dry }}
      />
    </Stage>
  );
}
