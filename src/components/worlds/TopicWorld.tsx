import { useEffect, useState } from 'react';
import { TOPIC_BOXES } from './boxes';
import { Patch, Plate, Stage, type WorldProps } from './Stage';

/** Fifty balls for the fifty topics. The model's pick turns violet. */
export function TopicWorld({ picked }: WorldProps & { picked: number | null }) {
  // Remember earlier picks, so the old ball can fade back while the new one lights up
  const [seen, setSeen] = useState<number[]>([]);
  useEffect(() => {
    if (picked !== null) setSeen((all) => (all.includes(picked) ? all : [...all, picked]));
  }, [picked]);
  const box = picked === null ? null : TOPIC_BOXES[picked];

  return (
    <Stage focus={box ? (box[0] + box[1]) / 2 : 0.5}>
      <Plate name="topic" />
      {seen.map((i) => (
        <Patch key={i} name={`topic-${i}`} box={TOPIC_BOXES[i]} shown={i === picked} />
      ))}
    </Stage>
  );
}
