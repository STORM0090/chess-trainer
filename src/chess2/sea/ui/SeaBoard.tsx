import { useEffect, useRef } from 'preact/hooks';
import { sea } from '../../../i18n/chess2-sea.ru';
import { watchSize } from '../../../ui/watch-size';
import { HEIGHT, WIDTH, kingCell } from '../map';
import type { Happening, State } from '../state';
import { FIRST_SIZE, cellUnder, centred, hold, isInSight, zoom } from './camera';
import type { Marked } from './marks';
import { Stage, drawSmallMap, outlineOf } from './scene';

/** A finger that has moved farther than this pushes the map and touches nothing. */
const SLIP = 9;
/** Pixels between the last column and the small map, when the map was pushed as far as it goes. */
const GAP = 4;

export interface SeaBoardProps {
  /** The battle as the player sees it. */
  view: State;
  marks: readonly Marked[];
  /** What has just happened before the player's eyes; it belongs to `view`. */
  happened: readonly Happening[];
  /** Look at this cell, if it is not on the screen. Another `n` asks once more. */
  attention: { cell: number; n: number } | undefined;
  onTap: (cell: number) => void;
  /** To the other board: from the flat one to the one in 3D, and back. */
  turnOver: () => void;
}

interface Finger {
  x: number;
  y: number;
}

/** The map: one finger moves it, two bring it closer, a touch chooses. */
export function SeaBoard({ view, marks, happened, attention, onTap, turnOver }: SeaBoardProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage>(undefined);
  const latest = useRef({ view, onTap });
  latest.current = { view, onTap };

  useEffect(() => {
    const [element, area] = [canvas.current, box.current];
    if (!element || !area) return;
    const shown = new Stage(element, (camera) => {
      // The tests find the cells by these, and so can anybody who looks at the page.
      area.dataset.camera = [camera.x, camera.y, camera.size].map((value) => value.toFixed(3)).join(' ');
      if (small.current) drawSmallMap(small.current, latest.current.view, outlineOf(camera, shown.room));
    });
    stage.current = shown;
    const stop = new AbortController();
    const { signal } = stop;
    let first = true;
    const fit = () => {
      const { width, height, right } = area.getBoundingClientRect();
      if (width === 0 || height === 0) return;
      const over = [small.current, controls.current].map((one) => (one ? right - one.getBoundingClientRect().left + GAP : 0));
      shown.resize({ width, height, covered: Math.max(...over) }, window.devicePixelRatio);
      const home = kingCell(latest.current.view.map, 0);
      shown.look(first ? centred({ x: 0, y: 0, size: FIRST_SIZE }, shown.room, home) : hold(shown.camera, shown.room));
      first = false;
    };
    fit();
    watchSize(area, fit, signal);

    const fingers = new Map<number, Finger>();
    let pressed: Finger | undefined;
    const place = ({ clientX, clientY }: { clientX: number; clientY: number }): Finger => {
      const { left, top } = area.getBoundingClientRect();
      return { x: clientX - left, y: clientY - top };
    };
    const on = <Name extends 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel'>(name: Name, act: (event: PointerEvent) => void) =>
      element.addEventListener(name, act, { signal });
    on('pointerdown', (event) => {
      if (event.button !== 0) return;
      element.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, place(event));
      pressed = fingers.size === 1 ? place(event) : undefined;
      shown.touch();
    });
    on('pointermove', (event) => {
      const before = fingers.get(event.pointerId);
      if (!before) return;
      const now = place(event);
      if (pressed && Math.hypot(now.x - pressed.x, now.y - pressed.y) < SLIP) return;
      const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
      const { camera, room } = shown;
      if (pressed) {
        // From here on the map goes with the finger, without a jump over the first pixels.
        pressed = undefined;
        fingers.set(event.pointerId, now);
        return;
      }
      fingers.set(event.pointerId, now);
      if (fingers.size === 1) {
        shown.look(hold({ ...camera, x: camera.x - (now.x - before.x) / camera.size, y: camera.y - (now.y - before.y) / camera.size }, room));
      } else if (other) {
        const [was, is] = [Math.hypot(before.x - other.x, before.y - other.y), Math.hypot(now.x - other.x, now.y - other.y)];
        const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
        const slid = { ...camera, x: camera.x - (now.x - before.x) / 2 / camera.size, y: camera.y - (now.y - before.y) / 2 / camera.size };
        shown.look(zoom(slid, room, is / Math.max(1, was), middle.x, middle.y));
      }
    });
    on('pointerup', (event) => {
      fingers.delete(event.pointerId);
      if (!pressed) return;
      const cell = cellUnder(shown.camera, pressed.x, pressed.y);
      pressed = undefined;
      if (cell >= 0) latest.current.onTap(cell);
    });
    on('pointercancel', (event) => {
      fingers.delete(event.pointerId);
      pressed = undefined;
    });
    element.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        const { x, y } = place(event);
        shown.look(zoom(shown.camera, shown.room, Math.exp(-event.deltaY / 500), x, y));
      },
      { signal, passive: false },
    );

    let near = true;
    const show = () => shown.show(near && !document.hidden);
    const sight = new IntersectionObserver((entries) => {
      near = entries.at(-1)?.isIntersecting ?? false;
      show();
    });
    sight.observe(area);
    document.addEventListener('visibilitychange', show, { signal });
    show();
    return () => {
      stop.abort();
      sight.disconnect();
      shown.free();
      stage.current = undefined;
    };
  }, []);

  useEffect(() => {
    const shown = stage.current;
    if (!shown) return;
    shown.put({ view, marks }, happened);
    if (small.current) drawSmallMap(small.current, view, outlineOf(shown.camera, shown.room));
  }, [view, marks]);

  useEffect(() => {
    const shown = stage.current;
    if (shown && attention && !isInSight(shown.camera, shown.room, attention.cell)) shown.look(centred(shown.camera, shown.room, attention.cell));
  }, [attention]);

  const closer = (times: number) => {
    const shown = stage.current;
    if (shown) shown.look(zoom(shown.camera, shown.room, times, shown.room.width / 2, shown.room.height / 2));
  };
  const lookAt = (cell: number) => {
    const shown = stage.current;
    if (shown) shown.look(centred(shown.camera, shown.room, cell));
  };

  return (
    <div class="sea-board" ref={box}>
      <canvas class="sea-canvas" ref={canvas} role="img" aria-label={sea.board} />
      <canvas
        class="sea-small"
        ref={small}
        width={WIDTH * 8}
        height={HEIGHT * 8}
        role="img"
        aria-label={sea.controls.map}
        onPointerDown={(event) => {
          const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
          const column = Math.floor(((event.clientX - left) / width) * WIDTH);
          const row = Math.floor(((event.clientY - top) / height) * HEIGHT);
          if (column >= 0 && row >= 0 && column < WIDTH && row < HEIGHT) lookAt(row * WIDTH + column);
        }}
      />
      <div class="sea-controls" ref={controls}>
        <button type="button" class="sea-round" aria-label={sea.controls.closer} onClick={() => closer(1.35)}>
          +
        </button>
        <button type="button" class="sea-round" aria-label={sea.controls.farther} onClick={() => closer(1 / 1.35)}>
          −
        </button>
        <button type="button" class="sea-round" aria-label={sea.controls.home} onClick={() => lookAt(kingCell(view.map, 0))}>
          ♔
        </button>
        <button type="button" class="sea-round sea-round-3d" aria-label={sea.controls.deep} onClick={turnOver}>
          3D
        </button>
      </div>
    </div>
  );
}
