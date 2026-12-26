import { BOARD_BOXES } from './boxes';
import { Patch, Plate, Stage, type WorldProps } from './Stage';

/** One light on the board for every fault found */
export function BoardWorld({ found }: WorldProps & { found: number }) {
  return (
    <Stage focus={0.5}>
      <Plate name="board" />
      {BOARD_BOXES.map((box, i) => (
        <Patch key={i} name={`board-${i}`} box={box} shown={i < found} />
      ))}
    </Stage>
  );
}
