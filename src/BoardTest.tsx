import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { BOARD_FAULTS } from './data';

/** The same test board the model saw. The visitor looks first, then compares. */
export function BoardTest() {
  const [found, setFound] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [miss, setMiss] = useState<{ x: number; y: number; n: number } | null>(null);
  const total = BOARD_FAULTS.length;
  const all = shown || found.length === total;

  /** For the keyboard: arrows move a cross over the board, Enter looks there */
  const [cross, setCross] = useState<{ x: number; y: number } | null>(null);
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 6 : 1.5;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (all || (!move && e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    const c = cross ?? { x: 50, y: 50 };
    if (move) setCross({ x: Math.min(100, Math.max(0, c.x + move[0])), y: Math.min(100, Math.max(0, c.y + move[1])) });
    else look(e.currentTarget, c.x, c.y);
  };
  const point = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    look(e.currentTarget, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  };
  const look = (board: HTMLElement, x: number, y: number) => {
    if (all) return;
    const r = board.getBoundingClientRect();
    // A finger is wider than a fault: at least 22 px around it counts
    const near = BOARD_FAULTS.findIndex(
      (f, i) => !found.includes(i) && Math.abs(x - f.cx) < Math.max(f.w * 0.9, (22 / r.width) * 100) && Math.abs(y - f.cy) < Math.max(f.h * 0.8, (22 / r.height) * 100)
    );
    if (near >= 0) { setFound([...found, near]); setMiss(null); }
    else setMiss({ x, y, n: (miss?.n ?? 0) + 1 });
  };

  return (
    <section className="try pcb-bench" aria-labelledby="board-title">
      <div className="board" role="application" tabIndex={0} aria-label="Circuit board. Arrow keys move the cross, Enter looks there." onClick={point} onKeyDown={keys}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setCross((c) => c ?? { x: 50, y: 50 }); }} onBlur={() => setCross(null)} data-done={all || undefined}>
        <img src="/shots/hripcb-pcb-raw.webp" alt="A green circuit board from above, with five copper faults" width={1440} height={900} draggable={false} />
        {BOARD_FAULTS.map((f, i) =>
          shown || found.includes(i) ? (
            <span key={f.cx} className={found.includes(i) ? 'fault yours' : 'fault'} style={{ left: `${f.cx - f.w / 2}%`, top: `${f.cy - f.h / 2}%`, width: `${f.w}%`, height: `${f.h}%` }}>
              <i>{Math.round(f.score * 100)}%</i>
            </span>
          ) : null
        )}
        {cross && !all && <span className="cross" style={{ left: `${cross.x}%`, top: `${cross.y}%` }} />}
        {miss && !all && <span key={miss.n} className="miss" style={{ left: `${miss.x}%`, top: `${miss.y}%` }} />}
      </div>
      <div className="pcb-panel">
        <h2 id="board-title">The model found five faults on this board. Can you find them?</h2>
        <ol className="pcb-slots" aria-hidden="true">
          {BOARD_FAULTS.map((f, i) => {
            const state = i < found.length ? 'yours' : shown ? 'model' : 'open';
            return <li key={f.cx} data-state={state}>{i + 1}</li>;
          })}
        </ol>
        <p className="try-foot">
          <span aria-live="polite">
            {all
              ? `You found ${found.length}. The model found five and was 73% to 82% sure.`
              : `Click or tap the copper where something looks wrong. ${found.length} of ${total} found.`}
          </span>
          {!all && <button type="button" className="fill gold pcb-btn" onClick={() => setShown(true)}>Show what the model found</button>}
          {all && <button type="button" className="fill gold pcb-btn" onClick={() => { setFound([]); setShown(false); setMiss(null); }}>Try again</button>}
        </p>
      </div>
    </section>
  );
}
