import { useEffect, useRef, useState } from 'preact/hooks';
import { fmt } from '../../i18n';
import { sea } from '../../i18n/chess2-sea.ru';
import { HEIGHT, WIDTH } from '../sea/map';
import type { State } from '../sea/state';
import { drawSmallMap } from '../sea/ui/scene';
import type { SeaBoardProps } from '../sea/ui/SeaBoard';
import { openBoard, type Board3d, type BoardState } from './board';
import { outlineOf, type Eye } from './camera';
import './Chess2Board3d.css';

const words = sea.deep;

/** The map in 3D: one finger moves it, two bring it closer, turn it and tilt it, a touch chooses. Nothing lies over it. */
export function SeaBoard3d({ view, marks, happened, attention, onTap, turnOver }: SeaBoardProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement>(null);
  const board = useRef<Board3d>(undefined);
  const look = useRef<{ eye: Eye; aspect: number }>(undefined);
  const latest = useRef({ view, onTap });
  latest.current = { view, onTap };
  const [state, setState] = useState<BoardState | 'loading'>('loading');
  const [speed, setSpeed] = useState<number>();
  const [above, setAbove] = useState(false);

  const drawSmall = (now: State) => {
    if (small.current && look.current) drawSmallMap(small.current, now, outlineOf(look.current.eye, look.current.aspect));
  };

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const opened = openBoard(element, {
      tell: setState,
      speed: setSpeed,
      looked: (eye, aspect) => {
        look.current = { eye, aspect };
        // The tests find the cells by it, and so can anybody who looks at the page.
        element.dataset.camera = JSON.stringify(eye);
        setAbove(eye.pitch > 1.45);
        drawSmall(latest.current.view);
      },
      tap: (cell) => latest.current.onTap(cell),
    });
    board.current = opened;
    return () => {
      opened.close();
      board.current = undefined;
    };
  }, []);

  useEffect(() => {
    board.current?.put({ view, marks }, happened);
    drawSmall(view);
  }, [view, marks]);

  useEffect(() => {
    if (attention) board.current?.show(attention.cell);
  }, [attention]);

  const ready = state === 'ready';
  return (
    <div class="deep-board">
      <div class="deep-stage">
        <canvas ref={canvas} class="deep-canvas" role="img" aria-label={sea.board} data-state={state} />
        {!ready && (
          <p class="deep-wait" role="status">
            {state === 'loading' ? words.loading : words[state]}
          </p>
        )}
        {ready && <span class="deep-speed">{speed === undefined ? words.rest : fmt(words.speed, { n: speed })}</span>}
      </div>
      <div class="deep-bar">
        <canvas
          class="deep-small"
          ref={small}
          width={WIDTH * 8}
          height={HEIGHT * 8}
          role="img"
          aria-label={sea.controls.map}
          // A click and not a press: otherwise a finger near its edge also pushes the button beside it.
          onClick={(event) => {
            const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
            const column = Math.floor(((event.clientX - left) / width) * WIDTH);
            const row = Math.floor(((event.clientY - top) / height) * HEIGHT);
            if (column >= 0 && row >= 0 && column < WIDTH && row < HEIGHT) board.current?.goTo(row * WIDTH + column);
          }}
        />
        <button type="button" class="deep-button" disabled={!ready} onClick={() => board.current?.whole()}>
          {words.whole}
        </button>
        <button type="button" class="deep-button" disabled={!ready} aria-pressed={above} onClick={() => board.current?.above()}>
          {words.above}
        </button>
        <button type="button" class="deep-button" disabled={!ready} onClick={() => board.current?.home()}>
          {words.home}
        </button>
        <button type="button" class="deep-button" onClick={turnOver}>
          {words.flat}
        </button>
      </div>
    </div>
  );
}
