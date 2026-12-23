// A piece that a finger can turn: brings together the picture, the touches and the time.
// Draws only while something changes, so a piece that stands still costs no battery.

import { shapeOf, type Piece } from './pieces.ts';
import { createRenderer, type Colour, type Look, type Renderer } from './renderer.ts';
import type { Shape } from './shape.ts';
import { follow, glide, greeting, isStill, release, STILL, type Spin, type Touch } from './spin.ts';
import type { Storm } from './storm/looks.ts';

/** What the piece looks like when it counts, and its number. */
export interface Counter {
  storm: Storm;
  number: number;
}

export interface Viewer {
  show(piece: Piece, colour: Colour, counter?: Counter): void;
  close(): void;
}

/** The plain piece at once, the looks of StormTrack from a file of their own. */
async function dressed(piece: Piece, counter?: Counter): Promise<{ shape: Shape; look?: Look }> {
  if (!counter) return { shape: await shapeOf(piece) };
  const { stormOf } = await import('./storm/looks.ts');
  return stormOf(piece, counter.storm, counter.number);
}

/** What a key adds to the speed. */
const KEYS: Record<string, [yaw: number, pitch: number]> = {
  ArrowLeft: [-2.5, 0],
  ArrowRight: [2.5, 0],
  ArrowUp: [0, -1.5],
  ArrowDown: [0, 1.5],
};

/** `unsupported`: this device draws no pieces at all. `failed`: this one did not come, or the chip refuses its look. */
export type ViewerState = 'ready' | 'unsupported' | 'failed';

export function openViewer(canvas: HTMLCanvasElement, tell: (state: ViewerState) => void): Viewer {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const closing = new AbortController();
  let renderer: Renderer | undefined;
  let shown: Awaited<ReturnType<typeof dressed>> | undefined;
  let wanted: string | undefined;
  let colour: Colour = 'white';
  /** The colour chosen last. A piece that is still loading comes in this one. */
  let nextColour: Colour = 'white';
  let spin: Spin = calm ? STILL : greeting();
  let finger: number | undefined;
  let touches: Touch[] = [];
  let frame = 0;
  let before = 0;

  const tick = (now: number): void => {
    if (before > 0 && finger === undefined) spin = glide(spin, Math.min(0.05, (now - before) / 1000));
    renderer?.draw(spin, colour);
    const more = finger === undefined && !isStill(spin);
    before = more ? now : 0;
    frame = more ? requestAnimationFrame(tick) : 0;
  };
  const wake = (): void => {
    if (frame === 0 && shown) frame = requestAnimationFrame(tick);
  };

  const start = (): void => {
    try {
      renderer = createRenderer(canvas);
    } catch (error) {
      console.error(error);
    }
    if (shown) renderer?.show(shown.shape, shown.look);
  };

  const listen = <Name extends keyof HTMLElementEventMap>(name: Name, react: (event: HTMLElementEventMap[Name]) => void): void =>
    canvas.addEventListener(name, react as EventListener, { signal: closing.signal });
  listen('pointerdown', (event) => {
    if (finger !== undefined || event.button !== 0) return;
    finger = event.pointerId;
    canvas.setPointerCapture(finger);
    touches = [{ x: event.clientX, y: event.clientY, at: event.timeStamp }];
    spin = { ...STILL, yaw: spin.yaw, pitch: spin.pitch };
  });
  listen('pointermove', (event) => {
    const last = touches[touches.length - 1];
    if (event.pointerId !== finger || !last) return;
    spin = follow(spin, event.clientX - last.x, event.clientY - last.y, canvas.clientWidth);
    touches = [...touches.slice(-15), { x: event.clientX, y: event.clientY, at: event.timeStamp }];
    wake();
  });
  const lift = (event: PointerEvent, goOn: boolean): void => {
    if (event.pointerId !== finger) return;
    finger = undefined;
    if (goOn) spin = release(spin, touches, event.timeStamp, canvas.clientWidth);
    wake();
  };
  listen('pointerup', (event) => lift(event, !calm));
  listen('pointercancel', (event) => lift(event, false));
  listen('keydown', (event) => {
    const push = KEYS[event.key];
    if (!push) return;
    event.preventDefault();
    spin = { ...spin, yawSpeed: spin.yawSpeed + push[0], pitchSpeed: spin.pitchSpeed + push[1], glide: STILL.glide };
    wake();
  });
  // The system may take the graphics chip away, for example while the app is in the background.
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault(), { signal: closing.signal });
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      start();
      wake();
    },
    { signal: closing.signal },
  );
  const sizes = new ResizeObserver(() => {
    const dense = Math.min(3, window.devicePixelRatio);
    const [width, height] = [Math.round(canvas.clientWidth * dense), Math.round(canvas.clientHeight * dense)];
    if (width === 0 || (width === canvas.width && height === canvas.height)) return;
    // A new size empties the picture: it is drawn again at once, before anyone sees that.
    canvas.width = width;
    canvas.height = height;
    renderer?.draw(spin, colour);
  });

  start();
  if (renderer) sizes.observe(canvas);
  else tell('unsupported');

  return {
    show(piece, chosen, counter) {
      const name = [piece, counter?.storm, counter?.number].join();
      nextColour = chosen;
      if (!renderer || name === wanted) {
        colour = nextColour;
        wake();
        return;
      }
      wanted = name;
      dressed(piece, counter)
        .then((made) => {
          if (closing.signal.aborted || wanted !== name) return;
          renderer?.show(made.shape, made.look);
          colour = nextColour;
          shown = made;
          wake();
          tell('ready');
        })
        .catch((error: unknown) => {
          console.error(error);
          if (closing.signal.aborted || wanted !== name) return;
          // The next choice tries again.
          wanted = undefined;
          tell('failed');
        });
    },
    close() {
      closing.abort();
      sizes.disconnect();
      cancelAnimationFrame(frame);
      renderer?.free();
    },
  };
}
