import { MARKET_BOXES } from './boxes';
import { Patch, Plate, Stage, type WorldProps } from './Stage';

/** Five stalls for the five screens of MYLawatan. The one you are looking at opens and lights up. */
export function MarketWorld({ step }: WorldProps & { step: number }) {
  const [left, right] = MARKET_BOXES[step] ?? MARKET_BOXES[0];
  return (
    <Stage focus={(left + right) / 2}>
      <Plate name="market" />
      {MARKET_BOXES.map((box, i) => (
        <Patch key={i} name={`market-${i}`} box={box} shown={i === step} />
      ))}
    </Stage>
  );
}
