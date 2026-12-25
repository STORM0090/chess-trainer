// What happened in an order, as a play in time: who goes where and when, what falls, what glows. Only
// numbers, no graphics, so the screen knows how long it has to wait and the tests can look at it.

import { FRIGATE, FROST, KNIGHT, MOCKINGBIRD, PAWN, PIRATE_SHIP, QUEEN, ROOK, SIREN, THUNDERER, baseOf, kindOf } from '../sea/kinds.ts';
import { BRIDGE, CELLS, DX, DY, WIDTH, distance, next, xOf, yOf } from '../sea/map.ts';
import { isFarLeap, modelsOf } from '../sea/moves.ts';
import { isWater, pieceAt, type Happening, type Owner, type Piece, type State } from '../sea/state.ts';

export type Way = 'hop' | 'leap' | 'soar' | 'sail' | 'board' | 'land' | 'pull';

interface Timed {
  /** Milliseconds from the beginning of the play. */
  at: number;
  long: number;
}
export interface Move extends Timed {
  act: 'move';
  way: Way;
  id: number;
  kind: number;
  owner: Owner;
  /** The cells it passes, the first and the last among them. */
  path: number[];
  /** Whom it strikes without coming to that cell, and what share of the way it is then. */
  lunge?: { cell: number; share: number };
  /** It comes out of the fog, or goes into it. */
  dim: { from: boolean; to: boolean };
}
/** Somebody is gone. */
export interface Loss extends Timed {
  act: 'loss';
  how: 'fall' | 'founder' | 'drag';
  piece: Piece;
  /** Where the blow came from. */
  by: number | undefined;
}
/** Somebody is there who was not. */
export interface Arrival extends Timed {
  act: 'arrival';
  how: 'light' | 'dock' | 'mist' | 'rise' | 'crown';
  id: number;
  cell: number;
  /** Who stood there until now. */
  was?: number;
}
/** What is seen at a place, without anybody going anywhere. */
export interface Sight extends Timed {
  act: 'sight';
  what: 'shot' | 'shell' | 'blast' | 'echo' | 'shield' | 'frost' | 'song' | 'chest' | 'slam' | 'dive' | 'dawn' | 'refused';
  cell: number;
  from?: number;
  id?: number;
  owner?: Owner;
}
export type Act = Move | Loss | Arrival | Sight;

export interface Play {
  acts: Act[];
  /** After so many milliseconds the next order may come. */
  long: number;
  /** When the loudest thing happens. */
  bang: number;
}

/** What is struck on the way is struck here, as a share of the time. */
export const CONTACT = 0.8;

/** The way over the water from one cell to another, around the land and those who swim there; straight on when there is none. */
export function waterWay(terrain: Uint8Array, taken: (cell: number) => boolean, from: number, to: number): number[] {
  const back = new Int16Array(CELLS).fill(-1);
  back[from] = from;
  const queue = [from];
  for (const cell of queue) {
    if (cell === to) break;
    for (let i = 0; i < DX.length; i++) {
      const near = next(cell, DX[i] as number, DY[i] as number);
      if (near < 0 || back[near] !== -1) continue;
      if (near !== to && (taken(near) || !(isWater(terrain[near] as number) || terrain[near] === BRIDGE))) continue;
      back[near] = cell;
      queue.push(near);
    }
  }
  if (back[to] === -1) return [from, to];
  const path = [to];
  while (path[0] !== from) path.unshift(back[path[0] as number] as number);
  return path;
}

const farOf = (path: readonly number[]): number => path.slice(1).reduce((sum, cell, i) => sum + Math.hypot(xOf(cell) - xOf(path[i] as number), yOf(cell) - yOf(path[i] as number)), 0);

/** Two cells one way and one the other. */
const isLeap = (from: number, to: number): boolean => Math.abs(xOf(from) - xOf(to)) * Math.abs(yOf(from) - yOf(to)) === 2;

export const isShip = (kind: number): boolean => kind === FRIGATE || kind === PIRATE_SHIP;

/**
 * The play of one order. `before` and `after` are the battle as the player sees it; `terrain` is the
 * true map, which is always the same and tells ships their way.
 */
export function playOf(happened: readonly Happening[], before: State, after: State, terrain: Uint8Array): Play {
  const acts: Act[] = [];
  let clock = 0;
  let bang: number | undefined;
  /** Who struck last, and when it hits. */
  let blow: { from: number; at: number } | undefined;
  const seen = (cell: number): boolean => before.seen[0][cell] === 1 || after.seen[0][cell] === 1;
  const loud = (at: number): void => void (bang ??= at);
  /** A mockingbird does what somebody beside it can: a ring flies over from there. */
  const echo = (cell: number, fits: (kind: number) => boolean): void => {
    const bird = pieceAt(before, cell);
    if (bird?.kind !== MOCKINGBIRD) return;
    const model = modelsOf(before, bird).find(({ kind }) => fits(kind));
    if (!model) return;
    acts.push({ act: 'sight', what: 'echo', cell, from: model.at, at: clock, long: 620 });
    clock += 460;
  };

  happened.forEach((event, index) => {
    const { what, at, from, id, kind = 0, owner = 2 } = event;
    switch (what) {
      case 'go': {
        if (from === undefined || id === undefined) return;
        // Whom it meets is told right after it.
        const rest = happened.slice(index + 1);
        const end = rest.findIndex((one) => ['go', 'fall', 'ship', 'surface', 'strike', 'raid', 'land', 'dawn'].includes(one.what));
        const struck = rest.slice(0, end < 0 ? undefined : end).find((one) => ['hit', 'sink', 'block', 'dive'].includes(one.what) && !(one.what === 'sink' && before.pieces[one.id ?? 0]?.ship));
        if (from === at && !struck) return;
        const ship = isShip(kind);
        const goal = struck && struck.at !== at ? struck.at : at;
        const [leaps, soars] = [isLeap(from, goal), isFarLeap(from, goal)];
        if (leaps || soars) echo(from, (one) => baseOf(one) === KNIGHT);
        else if (xOf(from) === xOf(goal) || yOf(from) === yOf(goal)) echo(from, (one) => baseOf(one) === ROOK || one === QUEEN);
        const path = ship ? waterWay(terrain, (cell) => before.board[cell] !== 0 && cell !== goal, from, goal) : [from, goal];
        const isShort = goal !== at;
        // It turns back to where it came from, or stops one cell before.
        if (isShort) path.push(at);
        const way: Way = ship ? 'sail' : soars ? 'soar' : leaps ? 'leap' : 'hop';
        const there = farOf(isShort ? path.slice(0, -1) : path);
        const far = farOf(path);
        const long = ship ? 520 + 300 * far : way === 'soar' ? 1150 : 380 + 95 * far;
        const share = isShort ? there / far : 1;
        const seenThere = after.pieces[id] !== undefined;
        acts.push({
          act: 'move',
          way,
          id,
          kind,
          owner,
          path,
          at: clock,
          long,
          dim: { from: !seen(from) && before.pieces[id] === undefined, to: !seenThere },
          ...(isShort ? { lunge: { cell: goal, share } } : {}),
        });
        const contact = clock + long * (isShort ? share * 0.9 : ship ? 0.62 : CONTACT);
        blow = struck ? { from, at: contact } : undefined;
        if (struck) loud(contact);
        clock += long;
        return;
      }
      case 'block':
      case 'dive':
      case 'hit':
      case 'sink': {
        const start = blow?.at ?? clock;
        if (what === 'block') {
          acts.push({ act: 'sight', what: 'shield', cell: at, at: start, long: 620, ...(id === undefined ? {} : { id }), ...(blow ? { from: blow.from } : {}) });
          clock = Math.max(clock, start + 420);
          return;
        }
        if (what === 'dive') {
          acts.push({ act: 'sight', what: 'dive', cell: at, at: start, long: 1500 });
          clock = Math.max(clock, start + 1100);
          return;
        }
        if (id === undefined) return;
        // Of somebody who stood in the fog one learns in the moment of the blow who it was.
        const victim = before.pieces[id] ?? { id, owner, kind, at, ship: 0, frozen: 0, rest: 0, done: false, held: false };
        // Passengers go down with their ship.
        if (victim.ship !== 0) return;
        const wet = kindOf(kind).home === 'water';
        const beast = blow || what !== 'sink' ? undefined : happened.find((one) => one.what === 'strike');
        const dragged = beast !== undefined;
        const piece = { ...victim, at };
        acts.push({ act: 'loss', how: dragged ? 'drag' : wet ? 'founder' : 'fall', piece, by: beast?.at ?? blow?.from, at: start, long: dragged ? 1300 : 1900 });
        loud(start);
        clock = Math.max(clock, start + (wet || dragged ? 900 : 500));
        return;
      }
      case 'board':
      case 'land':
      case 'pull': {
        if (from === undefined || id === undefined) return;
        blow = undefined;
        if (what === 'pull') {
          const siren = at + Math.sign(xOf(at) - xOf(from)) + WIDTH * Math.sign(yOf(at) - yOf(from));
          echo(siren, (one) => one === SIREN);
          acts.push({ act: 'sight', what: 'song', cell: from, at: clock, long: 1300, from: siren });
          clock += 380;
        }
        const long = what === 'pull' ? 520 + 90 * distance(from, at) : 520;
        acts.push({ act: 'move', way: what, id, kind, owner, path: [from, at], at: clock, long, dim: { from: false, to: after.pieces[id] === undefined } });
        loud(clock + (what === 'pull' ? 0 : long * 0.9));
        // A crew of pirates jumps ashore one right after the other.
        clock += owner === 2 && what === 'land' ? 260 : long;
        return;
      }
      case 'promote': {
        if (id === undefined) return;
        blow = undefined;
        acts.push({ act: 'arrival', how: 'crown', id, cell: at, was: PAWN, at: clock, long: 1150 });
        loud(clock + 200);
        clock += 1000;
        return;
      }
      case 'shoot': {
        // Nobody learns from the shot who stands in the fog.
        const open = from !== undefined && seen(from) && pieceAt(before, from) !== undefined;
        if (open) echo(from, (one) => one === THUNDERER);
        if (open) acts.push({ act: 'sight', what: 'shot', cell: from, from: at, at: clock, long: 700, owner });
        acts.push({ act: 'sight', what: 'shell', cell: at, at: clock + (open ? 60 : 0), long: 1000, owner, ...(open ? { from } : {}) });
        loud(clock + 40);
        clock += 1060;
        return;
      }
      case 'fall': {
        const hit = clock + 260;
        acts.push({ act: 'sight', what: 'blast', cell: at, at: clock, long: 1600 });
        blow = { from: at, at: hit };
        loud(hit);
        clock = hit + 420;
        return;
      }
      case 'freeze': {
        if (from !== undefined) echo(from, (one) => one === FROST);
        acts.push({ act: 'sight', what: 'frost', cell: at, at: clock, long: 1100, ...(from === undefined ? {} : { from }), ...(id === undefined ? {} : { id }) });
        loud(clock + 380);
        clock += 950;
        return;
      }
      case 'chest': {
        acts.push({ act: 'sight', what: 'chest', cell: at, at: clock, long: 1500, owner });
        loud(clock + 250);
        clock += 750;
        return;
      }
      case 'back':
      case 'ship':
      case 'raid': {
        blow = undefined;
        const who = id ?? pieceAt(after, at)?.id;
        if (who === undefined) return;
        const long = what === 'back' ? 1000 : what === 'ship' ? 1200 : 1600;
        acts.push({ act: 'arrival', how: what === 'back' ? 'light' : what === 'ship' ? 'dock' : 'mist', id: who, cell: at, at: clock, long });
        loud(clock + 150);
        clock += long * 0.8;
        return;
      }
      case 'surface': {
        if (id === undefined) return;
        blow = undefined;
        acts.push({ act: 'arrival', how: 'rise', id, cell: at, at: clock, long: 1500 });
        loud(clock + 100);
        clock += 1300;
        return;
      }
      case 'strike': {
        acts.push({ act: 'sight', what: 'slam', cell: at, at: clock, long: 1700 });
        blow = undefined;
        loud(clock + 380);
        clock += 420;
        // All it has caught goes down at once.
        return;
      }
      case 'dawn':
        acts.push({ act: 'sight', what: 'dawn', cell: at, at: clock, long: 2400 });
        clock += 1200;
        return;
      case 'refused':
        acts.push({ act: 'sight', what: 'refused', cell: from ?? at, from: at, at: clock, long: 480 });
        return;
    }
  });
  return { acts, long: Math.round(clock), bang: Math.round(bang ?? 0) };
}
