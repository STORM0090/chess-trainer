// The 3D board on the screen: brings together the picture, the touches and the time. It draws only
// while something changes, so a board that nobody touches costs no battery.

import type { Square } from 'chess.js';
import type { Dests } from '../../core/chess-helpers';
import type { Ground, Snow } from '../../core/snow';
import type { BoardHint } from '../board/Board';
import { PIECES, shapeOf, type Piece } from '../piece3d/pieces.ts';
import type { Look } from '../piece3d/renderer.ts';
import type { Shape, Vec } from '../piece3d/shape.ts';
import { STILL } from '../piece3d/spin.ts';
import { watchSize } from '../watch-size.ts';
import { between, HOME, kept, pinched, project, rayAt, sameView, turned, viewOf, type Camera } from './camera.ts';
import { changed, gone, isMoving, menOf, poseOf, sameMen, settled, spotOf, type Man } from './men.ts';
import { outlineOf, sightOf, tapOn, type Outline } from './pick.ts';
import { createScene, HEIGHTS, type Figure, type Lump, type Marks, type Scene } from './scene.ts';
import { MARK } from './shaders.ts';

/** What stands on the board, and what is to be marked on it. */
export interface Position {
  fen: string;
  /** Black sits in front. */
  black: boolean;
  /** Where the pieces of the player can go. */
  dests: Dests;
  /** The other side is to move: `dests` are the squares for a move ahead, which waits for its turn. */
  early: boolean;
  lastMove: [Square, Square] | undefined;
  /** Whether the king of the side to move is in check. */
  check: boolean;
  /** A pawn that went to the last rank and waits there for what it will be. */
  waiting: { from: Square; to: Square } | undefined;
  hint: BoardHint | undefined;
  /** Where the StormTrack piece stands, and its number. */
  storm: { square: Square; number: number } | undefined;
  snow: Snow | undefined;
}

/** `unsupported`: this device draws no 3D. `failed`: a file did not come, or the graphics chip gave up. */
export type StageState = 'ready' | 'unsupported' | 'failed';

export interface StageEvents {
  tell(state: StageState): void;
  /** A piece was chosen that can move. */
  pick(): void;
  /** `ahead`: it was made before its turn. */
  move(from: Square, to: Square, ahead: boolean): void;
  /** The player has turned the board or has come nearer, and lifted the finger. */
  look(camera: Camera): void;
}

/** The snow of one square, see winter/ground.ts; loaded in winter only. */
export interface Fall {
  /** As heights, row after row. */
  heightsOf(column: number, row: number, ground: Ground, points: number): Float32Array;
  /** Around a piece whose foot is so wide. */
  lumpsOf(column: number, row: number, ground: Ground, foot: number): Lump[];
}

/** What the hidden mode plays on the board. */
export interface Act {
  /** Its own shapes, with one look for all of them. */
  shapes: Record<string, Shape>;
  look: Look;
  /** Changes what is seen at this moment: `figures` are the men, in the same order; more may be added. Tells the middle of an open square. */
  play(men: readonly Man[], figures: Figure[]): readonly [number, number] | undefined;
}

export interface Stage {
  /** Shows the position. What is new in it goes to its place. */
  show(position: Position): void;
  /** Lets snow lie where the position has it, as soon as this part has come. The first picture waits for it. */
  winter(fall: Promise<Fall | undefined> | undefined): void;
  /** The player is to move: plays the move that was made ahead, or drops it when it is not legal now. */
  playAhead(): void;
  /** There is no move ahead any more. */
  forget(): void;
  /** The camera goes back to where it was at first. */
  home(): void;
  /** Where the middle of a square is seen, or what is so high above it, in parts of the picture. */
  placeOf(square: Square, height?: number): [number, number];
  /** Where any place of the board is seen, in parts of the picture. */
  seen(at: Vec): [number, number];
  /** Lets something be played on the board, or no longer. Its shapes are there when the promise is. */
  act(act: Act | undefined): Promise<void>;
  /** What is played has changed. */
  renew(): void;
  close(): void;
}

/** A king is 1.9 high in its own units; on the board its foot fills four fifths of a square. */
const SCALE = 0.72;
/** The widest place of a foot, in the units of the piece. */
const FEET: Record<Piece, number> = { p: 0.42, n: 0.45, b: 0.5, r: 0.47, q: 0.55, k: 0.55 };
/** The horses look to the side, where they are known best, and a little ahead. */
const TURNS: Record<Piece, number> = { p: 0, n: 0.5, b: 0, r: 0, q: 0, k: 0 };
/** The window of the counter looks at the player. */
const STORM_TURN = STILL.yaw;
/** How a move, the way home of the camera and the lifting of a piece take their time, in milliseconds. */
const MOVE_MS = 260;
const HOME_MS = 380;
const LIFT_MS = 110;
const ROLL_MS = 900;
const LIFT = 0.13;
/** A finger that goes farther than this turns the board and is no tap. */
const TAP_PX = 9;
/** More points than this cost more than anybody sees. */
const DENSEST = 2.5;
/** The chip may come back after the app was in the background; longer than this the player does not wait. */
const LOST_MS = 2500;
/** The counter and the snow may come later; the board waits for them no longer than this. */
const DECORATION_MS = 3000;

interface Finger {
  x: number;
  y: number;
}

const ease = (share: number): number => share * share * (3 - 2 * share);

export function openStage(canvas: HTMLCanvasElement, first: Camera, events: StageEvents): Stage {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const closing = new AbortController();
  const { signal } = closing;
  let scene: Scene | undefined;
  /** What the scene needs again when the chip has lost everything. */
  const shapes = new Map<Figure['shape'], { shape: Shape; look?: Look }>();
  const outlines = new Map<Figure['shape'], Outline>();
  /** How a piece is drawn: the one of StormTrack without its counter until that is made. */
  const shapeFor = ({ storm, kind }: Man): Figure['shape'] => (storm && kind === dressed && scene?.has('storm') ? 'storm' : kind);
  /** The kind of the piece that is ready on its counter, and the one that was asked for last. */
  let dressed: Piece | undefined;
  let dressing: Piece | undefined;
  /** The number on the counter, and the drums on their way to it. */
  let counted: number | undefined;
  let rolling: { from: number[]; to: number[]; at: number } | undefined;
  let drumsFor: ((number: number) => number[]) | undefined;
  /** How wide the foot of a piece is, in squares. */
  const footOf = (man: Man): number => (FEET[man.kind] + (shapeFor(man) === 'storm' ? 0.055 : 0)) * SCALE;
  let ready = false;

  let position: Position | undefined;
  let men: Man[] = [];
  /** The square of the king in check. */
  let threatened: Square | undefined;
  /** When the pieces set off, when a piece was chosen, and when the camera started home. */
  let setOff = 0;
  let chosen: { square: Square; at: number } | undefined;
  /** The square from which a chosen piece sets off: it is in the air already. */
  let raised: Square | undefined;
  /** The move made ahead. */
  let ahead: { from: Square; to: Square } | undefined;
  let going: { from: Camera; at: number } | undefined;
  let camera = kept(first);
  let acting: Act | undefined;
  let fall: Fall | undefined;
  let coming: Promise<Fall | undefined> | undefined;
  /** The snow that lies on every square now, and the foot around which it lies, by the place on the screen. */
  let fallen: string[] = [];
  let frame = 0;
  let stale = true;

  const aspect = (): number => (canvas.height > 0 ? canvas.width / canvas.height : 1);
  const indexOf = (square: Square, black: boolean): number => {
    const [x, z] = spotOf(square, black);
    return x + 3.5 + (z + 3.5) * 8;
  };

  /** Puts the snow of the position on the squares where it has changed. */
  const cover = (): void => {
    const ground = position?.snow?.ground;
    scene?.snowy(ground !== undefined && fall !== undefined);
    if (!ground || !fall || !scene || !position) return;
    for (const [square, own] of Object.entries(ground) as [Square, Ground][]) {
      const index = indexOf(square, position.black);
      const man = men.find((one) => one.square === square && !one.taken);
      const foot = man ? footOf(man) : 0;
      // A piece that takes another one in its print has a foot of its own.
      if (fallen[index] === `${own} ${foot}`) continue;
      fallen[index] = `${own} ${foot}`;
      const [column, row] = [index % 8, Math.floor(index / 8)];
      scene.fall(column, row, fall.heightsOf(column, row, own, HEIGHTS), fall.lumpsOf(column, row, own, foot));
    }
  };

  const marksOf = ({ black, dests, lastMove, hint, storm }: Position, feet: { man: Man; x: number; z: number }[]): Marks => {
    const marks: Marks = { squares: new Float32Array(128), walking: new Float32Array(6), arrow: new Float32Array(4) };
    const add = (square: Square, mark: number): void => {
      const at = indexOf(square, black) * 2;
      marks.squares[at] = (marks.squares[at] ?? 0) + mark;
    };
    let walking = 0;
    for (const { man, x, z } of feet) {
      const wide = footOf(man);
      if (man.from === man.square && !man.taken) marks.squares[indexOf(man.square, black) * 2 + 1] = wide;
      else if (!man.taken && walking < 2) marks.walking.set([x, z, wide], 3 * walking++);
    }
    for (const square of lastMove ?? []) add(square, MARK.last);
    if (storm) add(storm.square, MARK.storm);
    if (threatened) add(threatened, MARK.check);
    if (ahead) for (const square of [ahead.from, ahead.to]) add(square, MARK.ahead);
    if (chosen) {
      add(chosen.square, MARK.chosen);
      const taken = new Set(men.map(({ square }) => square));
      for (const square of dests.get(chosen.square) ?? []) add(square, taken.has(square) ? MARK.prize : MARK.target);
    }
    if (hint?.kind === 'piece') add(hint.square, MARK.hint);
    if (hint?.kind === 'move') {
      // Pieces may stand on the arrow, so both ends are marked too.
      for (const square of [hint.from, hint.to]) add(square, MARK.hint);
      marks.arrow.set([...spotOf(hint.from, black), ...spotOf(hint.to, black)]);
    }
    return marks;
  };

  /** Hands the pieces over as they stand at this moment; tells whether some are still on their way. */
  const arrange = (now: number): boolean => {
    if (!position || !scene) return false;
    const share = calm.matches ? 1 : (now - setOff) / MOVE_MS;
    const up = chosen ? (calm.matches ? 1 : Math.min(1, (now - chosen.at) / LIFT_MS)) : 0;
    if (share >= 1 && isMoving(men)) men = settled(men);
    const { black, snow } = position;
    const feet: { man: Man; x: number; z: number }[] = [];
    const figures = men.map((man): Figure => {
      const { x, y, z, size } = poseOf(man, share, black);
      feet.push({ man, x, z });
      const own = chosen?.square === man.square && !man.taken;
      const air = own ? ease(up) : man.from === raised && man.from !== man.square ? 1 - ease(Math.min(1, share)) : 0;
      const mine = man.white !== black;
      const shape = shapeFor(man);
      return {
        shape,
        white: man.white,
        x,
        y: y + LIFT * air,
        z,
        size: size * SCALE,
        turn: (shape === 'storm' ? STORM_TURN : TURNS[man.kind]) + (mine ? 0 : Math.PI),
        snow: fall && snow && !man.taken && man.from === man.square ? (snow.pieces[man.square] ?? 0) : 0,
        glow: man.square === threatened && !man.taken && !own ? -1 : air,
      };
    });
    // The snow gives way when the foot comes down, not before.
    if (share > 0.65) cover();
    const marks = marksOf(position, feet);
    marks.hole = acting?.play(men, figures);
    // Whoever stood there does not darken the ground any more.
    if (marks.hole) marks.squares[(marks.hole[0] + 3.5 + (marks.hole[1] + 3.5) * 8) * 2 + 1] = 0;
    scene.stand(figures);
    scene.mark(marks);
    return share < 1 || (chosen !== undefined && up < 1);
  };

  /** Whether the graphics chip has made all that a picture needs. When it refuses something, the 3D board gives up. */
  const able = (): boolean => {
    try {
      return scene?.ready() ?? false;
    } catch (error) {
      give('failed', error);
      return false;
    }
  };

  const tick = (now: number): void => {
    frame = 0;
    if (!scene || !ready || !position) return;
    // The picture before stays until the chip has what is new: snow that begins, or all of it after a loss.
    if (!able()) return wake();
    let more = false;
    if (going) {
      const share = calm.matches ? 1 : Math.min(1, (now - going.at) / HOME_MS);
      camera = between(going.from, HOME, ease(share));
      more = share < 1;
      if (!more) going = undefined;
    }
    if (rolling) {
      const { from, to, at } = rolling;
      const share = calm.matches ? 1 : Math.min(1, Math.max(0, (now - at) / ROLL_MS));
      scene.retell('storm', { shown: to.map((digit, i) => (from[i] ?? 0) + (digit - (from[i] ?? 0)) * ease(share)) });
      if (share === 1) rolling = undefined;
      else more = true;
    }
    if (stale) stale = arrange(now);
    scene.draw(viewOf(camera, aspect()));
    if (more || stale) wake();
    // Nothing moves any more. The browser tests wait for that, and learn from the camera where a square is.
    else canvas.dataset.rest = JSON.stringify(camera);
  };
  const wake = (): void => {
    if (frame !== 0 || signal.aborted) return;
    delete canvas.dataset.rest;
    frame = requestAnimationFrame(tick);
  };
  /** Something on the board has changed, not only the camera. */
  const renew = (): void => {
    stale = true;
    wake();
  };

  const resize = (): void => {
    const dense = Math.min(DENSEST, window.devicePixelRatio);
    const [width, height] = [Math.round(canvas.clientWidth * dense), Math.round(canvas.clientHeight * dense)];
    if (width === 0 || height === 0 || (width === canvas.width && height === canvas.height)) return;
    canvas.width = width;
    canvas.height = height;
    // A new size empties the picture: it is drawn again at once, before anyone sees that.
    if (ready && able()) scene?.draw(viewOf(camera, aspect()));
  };

  /* Fingers */

  const fingers = new Map<number, Finger>();
  /** The place where one finger came down; gone as soon as it is no tap any more. */
  let down: Finger | undefined;
  let looked = false;
  const inPicture = ({ x, y }: Finger): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [(x - box.left) / box.width, (y - box.top) / box.height];
  };
  const tap = (finger: Finger): void => {
    if (!position || !ready) return;
    const { black, dests, early } = position;
    const standing = men
      .filter(({ taken }) => !taken)
      .flatMap((man) => {
        const { square, white } = man;
        const outline = outlines.get(shapeFor(man));
        const [x, z] = spotOf(square, black);
        return outline ? [{ square, own: white !== black, x, y: square === chosen?.square ? LIFT : 0, z, outline }] : [];
      });
    const meant = tapOn(sightOf(rayAt(viewOf(camera, aspect()), ...inPicture(finger)), standing, black), chosen?.square, dests);
    // Wherever the board is tapped, that takes the move ahead back.
    if (meant === 'nothing' && !ahead) return;
    ahead = undefined;
    chosen = undefined;
    if (typeof meant === 'object') {
      if ('choose' in meant) {
        chosen = { square: meant.choose, at: performance.now() };
        // The usual board does not tick for a move ahead either.
        if (!early) events.pick();
      } else if (early) ahead = meant;
      else {
        raised = meant.from;
        events.move(meant.from, meant.to, false);
      }
    }
    renew();
  };
  const listen = <Name extends keyof HTMLElementEventMap>(name: Name, react: (event: HTMLElementEventMap[Name]) => void, passive = true): void =>
    canvas.addEventListener(name, react as EventListener, { signal, passive });
  listen('pointerdown', (event) => {
    if (event.button !== 0 || fingers.size === 2) return;
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    down = fingers.size === 1 ? { x: event.clientX, y: event.clientY } : undefined;
  });
  listen('pointermove', (event) => {
    const before = fingers.get(event.pointerId);
    if (!before) return;
    const now = { x: event.clientX, y: event.clientY };
    if (down && Math.hypot(now.x - down.x, now.y - down.y) < TAP_PX) return;
    const start = down ?? before;
    down = undefined;
    // Whoever turns the board stops its way home; a tap does not.
    going = undefined;
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
    fingers.set(event.pointerId, now);
    if (other) {
      const [far, near] = [before, now].map((finger) => Math.max(20, Math.hypot(finger.x - other.x, finger.y - other.y))) as [number, number];
      const [from, to] = [before, now].map((finger) => inPicture({ x: (finger.x + other.x) / 2, y: (finger.y + other.y) / 2 })) as [
        [number, number],
        [number, number],
      ];
      camera = pinched(camera, aspect(), near / far, from, to);
    } else camera = turned(camera, (now.x - start.x) / canvas.clientWidth, (now.y - start.y) / canvas.clientWidth);
    looked = true;
    wake();
  });
  const release = (event: PointerEvent, counts: boolean): void => {
    if (!fingers.delete(event.pointerId)) return;
    if (counts && down) tap(down);
    down = undefined;
    if (fingers.size > 0 || !looked) return;
    looked = false;
    events.look(camera);
  };
  listen('pointerup', (event) => release(event, true));
  listen('pointercancel', (event) => release(event, false));
  let turning: ReturnType<typeof setTimeout> | undefined;
  listen(
    'wheel',
    (event) => {
      const place = inPicture({ x: event.clientX, y: event.clientY });
      const next = pinched(camera, aspect(), Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0016)), place, place);
      // At the end of the zoom the wheel moves the page again.
      if (sameView(next, camera)) return;
      event.preventDefault();
      camera = next;
      going = undefined;
      wake();
      clearTimeout(turning);
      turning = setTimeout(() => events.look(camera), 300);
    },
    false,
  );

  /* The graphics chip */

  const build = (): void => {
    scene = createScene(canvas);
    if (!scene) return;
    fallen = [];
    if (fall) scene.winter();
    for (const [name, { shape, look }] of shapes) add(name, shape, look).then(renew, console.error);
    if (position) scene.side(position.black);
    stale = true;
  };
  const give = (state: StageState, error?: unknown): void => {
    if (signal.aborted) return;
    if (error !== undefined) console.error(error);
    events.tell(state);
  };
  let waiting: ReturnType<typeof setTimeout> | undefined;
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      // In the background nothing comes back before the player does.
      const wait = (): void => {
        waiting = setTimeout(() => (document.hidden ? wait() : give('failed', 'The 3D board was lost')), LOST_MS);
      };
      clearTimeout(waiting);
      wait();
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      clearTimeout(waiting);
      try {
        build();
        wake();
      } catch (error) {
        give('failed', error);
      }
    },
    { signal },
  );

  const add = async (name: Figure['shape'], shape: Shape, look?: Look): Promise<void> => {
    // Known before it is made: when the chip loses everything meanwhile, it is made anew with the rest.
    shapes.set(name, look ? { shape, look } : { shape });
    outlines.set(name, outlineOf(shape, SCALE));
    try {
      await scene?.shape(name, shape, look);
    } catch (error) {
      shapes.delete(name);
      throw error;
    }
  };
  /** Lets the page breathe between two shapes: each of them takes a moment to make. */
  const pause = (): Promise<void> => new Promise((done) => setTimeout(done, 0));
  /** The piece on its counter, made as soon as it stands on the board, and again when a pawn has become another piece. */
  const dress = async (): Promise<void> => {
    const storm = position?.storm;
    const kind = storm && men.find(({ square, taken }) => square === storm.square && !taken)?.kind;
    if (!storm || !kind || kind === dressing) return;
    dressing = kind;
    try {
      const { stormOf, shownOf } = await import('../piece3d/storm/drums.ts');
      const { shape, look } = await stormOf(kind, storm.number, 'board', TURNS[kind] - STORM_TURN);
      if (signal.aborted || dressing !== kind) return;
      await add('storm', shape, look);
      if (dressing !== kind) return;
      dressed = kind;
      drumsFor = shownOf;
      counted = storm.number;
      rolling = undefined;
      roll();
    } catch (error) {
      // Without its counter it is still a good piece.
      console.error(error);
    }
  };
  /** The drums turn on to the number of now: each of them goes forward only. */
  const roll = (): void => {
    const number = position?.storm?.number;
    if (number === undefined || counted === undefined || !drumsFor || number === counted) return;
    const from = drumsFor(counted);
    const to = drumsFor(number).map((digit, i) => (Math.round(digit) < Math.round(from[i] ?? 0) ? digit + 10 : digit));
    counted = number;
    rolling = { from, to, at: performance.now() };
  };
  const load = async (): Promise<void> => {
    build();
    if (!scene) return give('unsupported');
    for (const piece of PIECES) {
      const shape = await shapeOf(piece, 'board');
      if (signal.aborted) return;
      await add(piece, shape);
      await pause();
    }
    await Promise.race([Promise.all([dress().then(renew), coming]), new Promise((done) => setTimeout(done, DECORATION_MS))]);
    while (!signal.aborted && !able()) await pause();
    if (signal.aborted) return;
    ready = true;
    resize();
    // The first picture is there before the board is shown.
    tick(performance.now());
    give('ready');
  };
  watchSize(canvas, resize, signal);
  // Android may have thrown the picture away while the app was in the background.
  document.addEventListener('visibilitychange', () => document.hidden || wake(), { signal });
  load().catch((error: unknown) => give('failed', error));

  return {
    show(next) {
      const turnedRound = position !== undefined && position.black !== next.black;
      const stands = menOf(next.fen, next.storm?.square);
      const wanted = next.waiting ? gone(stands, next.waiting.from, next.waiting.to) : stands;
      if (turnedRound) fallen = [];
      if (!position || turnedRound) {
        scene?.side(next.black);
        men = wanted;
      } else if (!sameMen(men, wanted)) {
        men = changed(men, wanted, next.lastMove);
        setOff = performance.now();
      }
      position = next;
      const white = next.fen.split(' ')[1] === 'w';
      threatened = next.check ? wanted.find((man) => man.kind === 'k' && man.white === white)?.square : undefined;
      if (chosen && !next.dests.has(chosen.square)) chosen = undefined;
      roll();
      if (ready) dress().then(renew);
      renew();
    },
    winter(next) {
      coming = next;
      const take = (found: Fall | undefined): void => {
        if (signal.aborted || coming !== next) return;
        fall = found;
        fallen = [];
        if (found) scene?.winter();
        renew();
      };
      if (next) next.then(take);
      else take(undefined);
    },
    playAhead() {
      if (!ahead) return;
      const { from, to } = ahead;
      ahead = undefined;
      renew();
      if (!position?.dests.get(from)?.includes(to)) return;
      raised = undefined;
      events.move(from, to, true);
    },
    forget() {
      if (!ahead) return;
      ahead = undefined;
      renew();
    },
    home() {
      // What was turned before is not worth remembering any more.
      clearTimeout(turning);
      looked = false;
      going = { from: camera, at: performance.now() };
      events.look(HOME);
      wake();
    },
    placeOf(square, height = 0) {
      const [x, z] = spotOf(square, position?.black ?? false);
      return project(viewOf(camera, aspect()), [x, height, z]);
    },
    seen: (at) => project(viewOf(camera, aspect()), at),
    async act(next) {
      acting = next;
      renew();
      if (next) await Promise.all(Object.entries(next.shapes).map(([name, shape]) => add(name, shape, next.look)));
    },
    renew,
    close() {
      closing.abort();
      clearTimeout(waiting);
      clearTimeout(turning);
      cancelAnimationFrame(frame);
      scene?.free();
    },
  };
}
