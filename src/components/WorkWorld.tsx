import { useEffect, useState } from 'react';
import type { FeaturedProject } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { BoardWorld } from './worlds/BoardWorld';
import { MarketWorld } from './worlds/MarketWorld';
import { SiteWorld } from './worlds/SiteWorld';
import { TopicWorld } from './worlds/TopicWorld';
import { WaterWorld } from './worlds/WaterWorld';

/** The topic the model picks for the first question in the desktop screenshot */
const SCREENSHOT_TOPIC = 41;

/** How many beats each set plays once when its page opens, then it rests */
const BEATS: Record<FeaturedProject['scene'], number> = {
  postcards: 4,
  phone: 1,
  monitor: 1,
  board: 5,
  chat: 1,
};

/**
 * The project's set opens its work page and tells its story once:
 * the stalls light up in turn and end on the vendor's, the water rises, dusk falls, the faults
 * are found, the model picks its topic.
 */
export function WorkWorld({ project }: { project: FeaturedProject }) {
  const { reducedMotion } = useMotionPreference();
  const beats = BEATS[project.scene];
  const [beat, setBeat] = useState(reducedMotion ? beats : 0);

  useEffect(() => {
    if (reducedMotion) setBeat(beats);
    if (reducedMotion || beat >= beats) return;
    const id = window.setTimeout(() => setBeat((n) => n + 1), beat === 0 ? 1100 : 900);
    return () => window.clearTimeout(id);
  }, [beat, beats, reducedMotion]);

  const shared = { active: true, still: reducedMotion };
  switch (project.scene) {
    case 'postcards':
      return <MarketWorld {...shared} step={beat} />;
    case 'phone':
      return <WaterWorld {...shared} level={beat ? 58 : 12} odd={false} />;
    case 'monitor':
      return <SiteWorld {...shared} offDuty={beat > 0} />;
    case 'board':
      return <BoardWorld {...shared} found={beat} />;
    case 'chat':
      return <TopicWorld {...shared} picked={beat ? SCREENSHOT_TOPIC : null} />;
  }
}
