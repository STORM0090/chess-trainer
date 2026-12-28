import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fmt } from '../../i18n';
import { sea } from '../../i18n/chess2-sea.ru';
import { cellOf, landOf, topOf } from '../sea/map';
import type { Happening, State } from '../sea/state';
import type { Marked } from '../sea/ui/marks';
import { drawSmallMap } from '../sea/ui/small-map';
import { openBoard, type Board3d, type BoardState } from './board';
import { cameraFor, type Eye } from './camera';
import './Chess2Board3d.css';

const words = sea.deep;

interface SeaBoardProps {
  /** The battle as the player sees it. */
  view: State;
  marks: readonly Marked[];
  /** What has just happened before the player's eyes; it belongs to `view`. */
  happened: readonly Happening[];
  /** Look at this cell, if it is not in the picture. Another `n` asks once more. */
  attention: { cell: number; n: number } | undefined;
  onTap: (cell: number) => void;
  /** One more button for the row under the map. */
  children?: ComponentChildren;
}

/** The map in 3D: one finger moves it, two bring it closer, turn it and tilt it, a touch chooses. Nothing lies over it. */
export function SeaBoard3d({ view, marks, happened, attention, onTap, children }: SeaBoardProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement>(null);
  const board = useRef<Board3d>(undefined);
  const look = useRef<{ eye: Eye; aspect: number }>(undefined);
  const latest = useRef({ view, onTap });
  latest.current = { view, onTap };
  // It stays the same for the whole battle.
  const map = landOf(view.map);
  const camera = useMemo(() => cameraFor(map), [map]);
  const [state, setState] = useState<BoardState | 'loading'>('loading');
  const [speed, setSpeed] = useState<number>();
  const [above, setAbove] = useState(false);
  /** Every try gets a canvas of its own: one that has failed stays as it is. */
  const [tries, setTries] = useState(0);

  const drawSmall = (now: State) => {
    if (small.current && look.current) drawSmallMap(small.current, now, camera.outlineOf(look.current.eye, look.current.aspect));
  };

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const opened = openBoard(element, map, {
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
  }, [tries, map]);

  useEffect(() => {
    board.current?.put({ view, marks }, happened);
    drawSmall(view);
  }, [view, marks, tries]);

  useEffect(() => {
    if (attention) board.current?.show(attention.cell);
  }, [attention]);

  const ready = state === 'ready';
  return (
    <div class="deep-board">
      <div class="deep-stage">
        <canvas key={tries} ref={canvas} class="deep-canvas" role="img" aria-label={sea.board} data-state={state} />
        {state === 'loading' && (
          <p class="deep-wait" role="status">
            {words.loading}
          </p>
        )}
        {(state === 'unsupported' || state === 'failed') && (
          <div class="deep-wait deep-none" role="alert">
            <h2>{words.none}</h2>
            <p>{words[state]}</p>
            <button
              type="button"
              class="button button-primary"
              onClick={() => {
                setState('loading');
                setTries(tries + 1);
              }}
            >
              {words.again}
            </button>
          </div>
        )}
        {ready && <span class="deep-speed">{speed === undefined ? words.rest : fmt(words.speed, { n: speed })}</span>}
      </div>
      <div class="deep-bar">
        <canvas
          class="deep-small"
          ref={small}
          width={map.width * 8}
          height={map.height * 8}
          role="img"
          aria-label={words.small}
          // A click and not a press: otherwise a finger near its edge also pushes the button beside it.
          onClick={(event) => {
            const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
            const column = Math.floor(((event.clientX - left) / width) * map.width);
            const row = Math.floor(((event.clientY - top) / height) * map.height);
            if (column >= 0 && row >= 0 && column < map.width && row < map.height) board.current?.goTo(cellOf(column, topOf(map) + row));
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
        {children}
      </div>
    </div>
  );
}
