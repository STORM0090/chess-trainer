// The secret under the own king, in a game against the bot. Who holds the king until he sways and then
// swipes to the side makes him fall; the square under him opens and a lever comes up. Both are needed: a
// swipe alone turns the 3D board, and a long touch alone may be a player who thinks.
//
// All this is there only while the king has no legal move, as at the start of a game. A king who can
// move is never touched here: he may be held for as long as the player likes, and then moved.
//
// The game goes on all the while. When nobody touches the lever, the hatch closes and the king stands up.

import type { Square } from 'chess.js';
import './chess2-lever.css';
import type { Stage } from '../../ui/board3d/stage.ts';
import { moveFeedback, pickFeedback } from '../../ui/feedback';
import { loadPart } from '../../ui/load-part';
import { cross } from './cross.ts';
import { deepBody } from './deep.ts';
import { flatBody } from './flat.ts';
import { createGrip, type Grip } from './grip.ts';
import { leverSound } from './sounds.ts';
import { isKingStuck } from './stuck.ts';
import { closing, CLOSES_MS, LANDS_MS, LOOSE_MS, opening, OPENS_MS, PATIENCE_MS, STANDS, TREMBLES_MS, unrest, type Pose } from './times.ts';

export interface Point {
  x: number;
  y: number;
}

/** How one of the two boards shows it. All places are places on the page. */
export interface Body {
  king(): { foot: Point; head: Point; size: number };
  /** All that has to be loaded is there. */
  ready: Promise<void>;
  /** A layer over the board: it takes the fingers while the hatch is open. */
  over: HTMLElement;
  /** The middle of the ball when the lever stands there, and its joint. */
  knob(lever: number): Point;
  joint(): Point;
  /** Whether there is a square of the board on that side, where he can fall. */
  room(side: 1 | -1): boolean;
  show(pose: Pose): void;
  /** Everything is as it was. */
  free(): void;
}

export interface Host {
  /** The box around the board. */
  box: HTMLElement;
  king(): Square;
  /** The position on the board. */
  fen(): string;
  /** A move ahead can be made now: the king may be held for that. */
  ahead(): boolean;
  /** Black sits in front. */
  black(): boolean;
  /** The 3D board, when it is the one that is seen. */
  stage(): Stage | null | undefined;
}

/** A finger that goes farther than this moves a piece or the board, and does not hold the king. */
const STILL_PX = 9;
/** The king falls when the finger has gone so far to the side, in squares. */
const SWIPE = 0.62;
/** Both boards forget the finger that they know: it is ours now. */
function takeFinger(box: HTMLElement, pointerId: number): void {
  window.dispatchEvent(new Event('touchcancel'));
  box.querySelector('.board3d canvas')?.dispatchEvent(new PointerEvent('pointercancel', { pointerId }));
}

/** How far a point is from the line between two others. */
function farFrom(p: Point, a: Point, b: Point): number {
  const [x, y] = [b.x - a.x, b.y - a.y];
  const share = Math.min(1, Math.max(0, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)));
  return Math.hypot(p.x - a.x - x * share, p.y - a.y - y * share);
}

type State =
  | { name: 'rest' }
  | { name: 'held'; id: number; from: Point; at: number; now: Point; loose: boolean; felt: boolean }
  | { name: 'opens'; at: number; from: Pose; landed: boolean; creaked: boolean }
  /** `waited`: so long nobody has touched the lever; `at` is the last picture. */
  | { name: 'open'; at: number; waited: number }
  | { name: 'closes'; at: number; from: Pose }
  | { name: 'crosses'; at: number };

/** One picture counts for no more than this while the lever waits for a finger. */
const SLOWEST_MS = 100;
/** Without a square beside him he only leans. */
const LEANS = 0.12;

/** Watches the own king. Returns the function that stops it and puts everything back. */
export function watchKing(host: Host): () => void {
  const { box } = host;
  const ending = new AbortController();
  const { signal } = ending;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let state: State = { name: 'rest' };
  let body: Body | undefined;
  let isReady = false;
  let square: Square | undefined;
  let grip: Grip | undefined;
  let finger: { id: number; from: number; way: number; start: number } | undefined;
  let pose: Pose = STANDS;
  let frame = 0;

  /** The last answer: a finger asks once for every picture. */
  let known: { fen: string; stuck: boolean } | undefined;
  const sleeps = (): boolean => {
    const fen = host.fen();
    if (known?.fen !== fen) known = { fen, stuck: isKingStuck(fen, host.black() ? 'b' : 'w') };
    return !known.stuck || host.ahead();
  };

  const rest = (): void => {
    state = { name: 'rest' };
    grip = undefined;
    finger = undefined;
    body?.free();
    body = undefined;
    pose = STANDS;
    delete box.dataset.lever;
  };
  const show = (next: Pose): void => {
    pose = next;
    body?.show(next);
  };

  /** The lever has given way. */
  const gives = (): void => {
    if (!body) return;
    moveFeedback({ sound: 'capture', capture: true }, true);
    leverSound('clunk');
    const at = body.joint();
    void cross(at, 'chess2', {
      changed: () => (state = { name: 'crosses', at: performance.now() }),
      gone: () => (location.hash = '#/chess2'),
    });
  };

  const tick = (now: number): void => {
    frame = 0;
    if (signal.aborted || !body) return;
    // A move was taken back meanwhile.
    if (host.king() !== square && state.name !== 'crosses') return rest();
    switch (state.name) {
      case 'rest':
        return;
      case 'held': {
        // The bot has moved meanwhile, and the king can go somewhere.
        if (sleeps()) return rest();
        const held = now - state.at;
        const { size } = body.king();
        const gone = (state.now.x - state.from.x) / size;
        if (held > TREMBLES_MS && !state.felt) {
          state.felt = true;
          pickFeedback();
        }
        if (held > LOOSE_MS && !state.loose) {
          state.loose = true;
          takeFinger(box, state.id);
          pickFeedback();
        }
        const side = gone > 0 ? 1 : -1;
        const hasRoom = body.room(side);
        const lean = (calm.matches ? 0 : unrest(held) * (1 - Math.min(1, Math.abs(gone) * 2))) + (state.loose ? (hasRoom ? gone * 0.55 : Math.max(-LEANS, Math.min(LEANS, gone * 0.55))) : 0);
        show({ ...STANDS, lean });
        if (state.loose && hasRoom && Math.abs(gone) > SWIPE) {
          state = { name: 'opens', at: now, from: { ...pose, side }, landed: false, creaked: false };
          box.append(body.over);
          box.dataset.lever = 'opens';
          // The page behind the lever comes while it rises.
          loadPart(() => import('../Chess2')).catch(() => undefined);
        }
        break;
      }
      case 'opens': {
        let ms = now - state.at;
        if (ms > LANDS_MS && !state.landed) {
          state.landed = true;
          moveFeedback({ sound: 'capture', capture: true }, true);
        }
        // The king lies and waits until the lever has come.
        if (ms > LANDS_MS + 100 && !isReady) {
          state.at = now - LANDS_MS - 100;
          ms = LANDS_MS + 100;
        } else if (ms > LANDS_MS + 100 && !state.creaked) {
          state.creaked = true;
          leverSound('hatch');
        }
        if (calm.matches && isReady) ms = OPENS_MS;
        show(opening(ms, state.from));
        if (ms < OPENS_MS) break;
        state = { name: 'open', at: now, waited: 0 };
        grip = createGrip(gives);
        box.dataset.lever = 'open';
        break;
      }
      case 'open':
      case 'crosses': {
        show({ ...pose, lever: grip?.step(now) ?? 0, hop: state.name === 'crosses' ? now - state.at : undefined });
        if (state.name === 'open') {
          // On a slow device a picture may take a second: the player has not seen the lever for that long.
          state.waited = finger ? 0 : state.waited + Math.min(SLOWEST_MS, now - state.at);
          state.at = now;
          if (state.waited > PATIENCE_MS && !grip?.given) close(now);
        }
        break;
      }
      case 'closes': {
        const ms = calm.matches ? CLOSES_MS : now - state.at;
        show(closing(ms, state.from));
        if (ms >= CLOSES_MS) return rest();
      }
    }
    wake();
  };
  const wake = (): void => {
    if (frame === 0 && !signal.aborted) frame = requestAnimationFrame(tick);
  };
  const close = (now = performance.now()): void => {
    if (state.name !== 'open' && state.name !== 'opens') return;
    state = { name: 'closes', at: now, from: pose };
    finger = undefined;
    box.dataset.lever = 'closes';
    leverSound('hatch');
    wake();
  };

  const begin = (event: PointerEvent): void => {
    if (sleeps()) return;
    const stage = host.stage();
    const canvas = box.querySelector<HTMLElement>('.board3d canvas');
    const made = stage && canvas ? deepBody(stage, canvas, host.king(), host.black()) : flatBody(box, host.king(), host.black());
    if (!made) return;
    const { foot, head, size } = made.king();
    const at = { x: event.clientX, y: event.clientY };
    if (farFrom(at, foot, head) > size * 0.42) return made.free();
    body = made;
    square = host.king();
    isReady = false;
    made.ready.then(
      () => (isReady = true),
      () => {
        // Without its shapes there is no lever: the king stands up again.
        if (body === made) rest();
      },
    );
    state = { name: 'held', id: event.pointerId, from: at, now: at, at: performance.now(), loose: false, felt: false };
    wake();
  };

  const listen = <Name extends keyof WindowEventMap>(name: Name, react: (event: WindowEventMap[Name]) => void, passive = true): void =>
    window.addEventListener(name, react as EventListener, { capture: true, signal, passive });

  listen('pointerdown', (event) => {
    if (!(event.target instanceof Node) || !box.contains(event.target)) return;
    if (state.name === 'held') return rest();
    if (state.name === 'rest') {
      if (event.isPrimary && event.button === 0) begin(event);
      return;
    }
    if (state.name !== 'open' || !body || !grip || finger) return;
    // The lever, with room for a finger around it; everything else sends it away.
    const at = { x: event.clientX, y: event.clientY };
    const [knob, end] = [body.knob(0), body.knob(1)];
    if (farFrom(at, body.joint(), knob) > 40) return close();
    finger = { id: event.pointerId, from: event.clientY, way: end.y - knob.y, start: performance.now() };
    grip.hold(true);
  });
  listen('pointermove', (event) => {
    if (state.name === 'held' && event.pointerId === state.id) {
      state.now = { x: event.clientX, y: event.clientY };
      if (state.loose) event.stopImmediatePropagation();
      else if (Math.hypot(state.now.x - state.from.x, state.now.y - state.from.y) > STILL_PX) rest();
    } else if (finger?.id === event.pointerId) grip?.pull((event.clientY - finger.from) / finger.way);
    else if (state.name !== 'rest') event.stopImmediatePropagation();
  });
  const release = (event: PointerEvent): void => {
    // Our own message to the 3D board.
    if (!event.isTrusted) return;
    if (state.name === 'held' && event.pointerId === state.id) return rest();
    if (finger?.id !== event.pointerId || state.name !== 'open') return;
    grip?.hold(false);
    // A tap moves it a little: it can be pulled.
    if (performance.now() - finger.start < 250 && Math.abs(event.clientY - finger.from) < STILL_PX) grip?.nudge();
    finger = undefined;
  };
  listen('pointerup', release);
  listen('pointercancel', release);
  // chessground listens to these, not to pointers.
  for (const name of ['touchmove', 'mousemove'] as const) {
    listen(name, (event) => {
      if (state.name !== 'rest' && !(state.name === 'held' && !state.loose)) event.stopImmediatePropagation();
    });
  }
  // A long touch asks for a menu on some systems.
  listen('contextmenu', (event) => state.name !== 'rest' && event.preventDefault(), false);

  return () => {
    ending.abort();
    cancelAnimationFrame(frame);
    // Once the world has changed, the page goes with it.
    rest();
  };
}
