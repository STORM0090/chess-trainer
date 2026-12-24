// Where the pieces of the big map can go, what they can hit and use. Everything here looks at one
// state only: give it the view of a side (fog.ts), and it answers what that side can know.

import {
  BRIDGE,
  BUSH,
  CASTLE,
  CELLS,
  DAM,
  DX,
  DY,
  ICE_FLOE,
  ICE_WALL,
  ISLAND,
  LAND,
  MOUNTAIN,
  NEAR,
  ROCK,
  SEA,
  SHALLOW,
  UNKNOWN,
  distance,
  next,
  xOf,
  yOf,
} from './map.ts';
import {
  BEAVER,
  BISHOP,
  BLIZZARD,
  CATAPULT,
  CONJURER,
  DIVER,
  DRUMMER,
  EAGLE,
  FIRESHIP,
  FRIGATE,
  HEDGEHOG,
  JOKER,
  KING,
  KNIGHT,
  KRAKEN,
  LAMPLIGHTER,
  MAGNET,
  MINER,
  MORTAR,
  MOST_LAMPS,
  MOST_MINES,
  PIRATE,
  PIRATE_SHIP,
  QUEEN,
  REACH,
  RHINO,
  ROOK,
  SCOUT,
  SOLDIER,
  TURTLE,
  kindOf,
  type Home,
} from './kinds.ts';
import { inCastle, isWater, kingOf, passengersOf, pieceAt, roomOn, type Piece, type Side, type State } from './state.ts';

/** How a cell is reached: at once, along a line, or on foot around obstacles. */
export const AT_ONCE = 0;
export const LINE = 1;
export const WALK = 2;

/** `hit`: somebody stands there and is struck. */
export type Visit = (to: number, hit: boolean, heavy: boolean, way: number) => void;

const JUMPS: readonly (readonly [number, number])[] = [
  [1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2],
];
/** Places in DX and DY. */
const STRAIGHT = [0, 1, 2, 3] as const;
const SLANTING = [4, 5, 6, 7] as const;
const ALL = [0, 1, 2, 3, 4, 5, 6, 7] as const;
type Directions = readonly number[];

/** An unknown cell counts as land: long moves go into the unknown and stop where they must. */
export function canStand(home: Home, terrain: number): boolean {
  switch (terrain) {
    case LAND:
    case BUSH:
    case CASTLE:
    case DAM:
    case ICE_FLOE:
    case UNKNOWN:
      return home !== 'water';
    case BRIDGE:
      return true;
    case SEA:
    case SHALLOW:
      return home !== 'land';
    default:
      return false;
  }
}

/** May this piece strike that one, once it can reach it? Kings are never taken. */
export function canHit(piece: Piece, victim: Piece): boolean {
  if (victim.owner === piece.owner || victim.kind === KING || victim.frozen > 0 || victim.held) return false;
  // A ship rams only what swims.
  return kindOf(piece.kind).home !== 'water' || kindOf(victim.kind).home !== 'land';
}

/** Nobody else is in sight: slow pieces may march. */
export const isCalm = (state: State, piece: Piece): boolean =>
  !state.pieces.some((other) => other && other.owner !== piece.owner && other.ship === 0 && distance(other.at, piece.at) <= 3);

// One walk at a time, so the arrays are shared.
const before = new Int16Array(CELLS);
const depth = new Uint8Array(CELLS);
const queue = new Int16Array(CELLS);

/** Step by step over free cells. A bush ends the walk, and so does the shore for a diver. */
function walk(state: State, piece: Piece, steps: number, directions: Directions, visit: Visit, inside?: Side): void {
  const { home, bites, heavy } = kindOf(piece.kind);
  const { board, terrain } = state;
  depth.fill(0);
  depth[piece.at] = 1;
  queue[0] = piece.at;
  let last = 1;
  for (let first = 0; first < last; first++) {
    const cell = queue[first] as number;
    const steppedSoFar = (depth[cell] as number) - 1;
    if (steppedSoFar >= steps) break;
    const ground = terrain[cell] as number;
    if (first > 0 && (ground === BUSH || (piece.kind === DIVER && !isWater(ground)))) continue;
    const around = NEAR[cell] as readonly number[];
    for (const direction of directions) {
      const to = around[direction] as number;
      if (to < 0 || depth[to] !== 0) continue;
      const there = terrain[to] as number;
      const who = board[to] as number;
      if (who !== 0) {
        const victim = state.pieces[who];
        if (bites && victim && canHit(piece, victim) && (inside === undefined || inCastle(state, inside, to))) {
          depth[to] = 255;
          before[to] = cell;
          visit(to, true, heavy, WALK);
        }
        continue;
      }
      if (there === UNKNOWN || !canStand(home, there) || (inside !== undefined && !inCastle(state, inside, to))) continue;
      depth[to] = steppedSoFar + 2;
      before[to] = cell;
      queue[last++] = to;
      visit(to, false, false, WALK);
    }
  }
}

function jump(state: State, piece: Piece, to: number, visit: Visit): void {
  if (to < 0) return;
  const who = state.board[to] as number;
  if (who !== 0) {
    const victim = state.pieces[who];
    if (victim && canHit(piece, victim)) visit(to, true, false, AT_ONCE);
    return;
  }
  const ground = state.terrain[to] as number;
  if (ground !== UNKNOWN && canStand('land', ground)) visit(to, false, false, AT_ONCE);
}

const knight = (state: State, piece: Piece, visit: Visit): void =>
  JUMPS.forEach(([dx, dy]) => jump(state, piece, next(piece.at, dx, dy), visit));

function eagle(state: State, piece: Piece, visit: Visit): void {
  for (const direction of STRAIGHT) {
    const dx = DX[direction] as number;
    const dy = DY[direction] as number;
    jump(state, piece, next(piece.at, 2 * dx, 2 * dy), visit);
    jump(state, piece, next(piece.at, 3 * dx, 3 * dy), visit);
  }
}

/** What a long move meets on a cell without anybody: goes on, ends there, or cannot enter. */
const ON = 0;
const ENDS = 1;
const SHUT = 2;
function lineOver(terrain: number, tramples: boolean): number {
  if (!canStand('land', terrain)) return SHUT;
  return terrain === BUSH && !tramples ? ENDS : ON;
}

function slide(state: State, piece: Piece, directions: Directions, most: number, heavy: boolean, visit: Visit): void {
  for (const direction of directions) {
    let cell = piece.at;
    for (let step = 0; step < most; step++) {
      cell = (NEAR[cell] as readonly number[])[direction] as number;
      if (cell < 0) break;
      const who = state.board[cell] as number;
      if (who !== 0) {
        const victim = state.pieces[who];
        if (victim && canHit(piece, victim)) visit(cell, true, heavy, LINE);
        break;
      }
      const over = lineOver(state.terrain[cell] as number, false);
      if (over === SHUT) break;
      visit(cell, false, false, LINE);
      if (over === ENDS) break;
    }
  }
}

/** The rhino runs until something stops it. */
function run(state: State, piece: Piece, visit: Visit): void {
  for (const direction of STRAIGHT) {
    let last = piece.at;
    for (let step = 0; step < REACH; step++) {
      const cell = (NEAR[last] as readonly number[])[direction] as number;
      if (cell < 0) break;
      const who = state.board[cell] as number;
      if (who !== 0) {
        const victim = state.pieces[who];
        if (victim && canHit(piece, victim)) {
          visit(cell, true, true, LINE);
          last = piece.at;
        }
        break;
      }
      if (lineOver(state.terrain[cell] as number, true) === SHUT) break;
      last = cell;
    }
    if (last !== piece.at) visit(last, false, false, LINE);
  }
}

/** The enemies whose moves a joker has now: not farther than two cells. */
export const jokerModels = (state: State, joker: Piece): Piece[] =>
  state.pieces.filter(
    (other): other is Piece =>
      other !== undefined &&
      other.owner !== joker.owner &&
      other.ship === 0 &&
      [KNIGHT, BISHOP, ROOK, QUEEN, EAGLE, RHINO, CONJURER].includes(other.kind) &&
      distance(other.at, joker.at) <= 2,
  );

function copied(state: State, joker: Piece, visit: Visit): void {
  for (const kind of new Set(jokerModels(state, joker).map((model) => model.kind))) moveAs(state, joker, kind, visit);
}

function moveAs(state: State, piece: Piece, kind: number, visit: Visit): void {
  switch (kind) {
    case KNIGHT:
      return knight(state, piece, visit);
    case EAGLE:
      return eagle(state, piece, visit);
    case BISHOP:
      return slide(state, piece, SLANTING, REACH, false, visit);
    case ROOK:
      return slide(state, piece, STRAIGHT, REACH, true, visit);
    case QUEEN:
      return slide(state, piece, ALL, REACH, true, visit);
    case CONJURER:
      return slide(state, piece, SLANTING, 2, false, visit);
    case RHINO:
      return run(state, piece, visit);
    case KING:
      return walk(state, piece, 1, ALL, visit, piece.owner as Side);
    case SOLDIER: {
      walk(state, piece, isCalm(state, piece) ? 3 : 1, STRAIGHT, (to, hit, heavy, way) => hit || visit(to, false, heavy, way));
      for (const direction of SLANTING) {
        const to = (NEAR[piece.at] as readonly number[])[direction] as number;
        const victim = to < 0 ? undefined : pieceAt(state, to);
        if (victim && canHit(piece, victim)) visit(to, true, false, AT_ONCE);
      }
      return;
    }
    case HEDGEHOG:
      return walk(state, piece, isCalm(state, piece) ? 3 : 1, STRAIGHT, visit);
    case JOKER: {
      // The same cell may be reached in two ways: the heavier blow counts, and then the shorter way.
      const best = new Map<number, readonly [boolean, boolean, number]>();
      const keep: Visit = (to, hit, heavy, way) => {
        const old = best.get(to);
        if (!old || (heavy && !old[1])) best.set(to, [hit, heavy, way]);
      };
      // The walk comes last: the way of a walk is read from what it leaves behind.
      copied(state, piece, keep);
      walk(state, piece, isCalm(state, piece) ? 3 : 1, ALL, keep);
      best.forEach(([hit, heavy, way], to) => visit(to, hit, heavy, way));
      return;
    }
    case SCOUT:
    case DIVER:
      return walk(state, piece, 3, ALL, visit);
    case TURTLE:
      return walk(state, piece, 2, ALL, visit);
    case FRIGATE:
      return walk(state, piece, 6, ALL, visit);
    case FIRESHIP:
      return walk(state, piece, 5, ALL, visit);
    case PIRATE_SHIP:
      return walk(state, piece, 4, ALL, visit);
    case PIRATE:
      return walk(state, piece, 1, ALL, visit);
    case KRAKEN:
      return;
    default:
      return walk(state, piece, isCalm(state, piece) ? 3 : 1, ALL, visit);
  }
}

/** Every cell this piece can go to or strike now. It must be on the board and not in the ice. */
export const reach = (state: State, piece: Piece, visit: Visit): void => moveAs(state, piece, piece.kind, visit);

/** Own ships and turtles next to a piece that have a place for it. */
export function carriersFor(state: State, piece: Piece): Piece[] {
  const { home, heavy } = kindOf(piece.kind);
  if (home === 'water' || piece.kind === KING || piece.kind === TURTLE) return [];
  return (NEAR[piece.at] as readonly number[]).flatMap((cell) => {
    const ship = cell < 0 ? undefined : pieceAt(state, cell);
    const takes = ship && ship.owner === piece.owner && kindOf(ship.kind).room > 0 && ship.frozen === 0;
    return takes && roomOn(state, ship) >= (heavy ? 2 : 1) ? [ship] : [];
  });
}

export interface Way {
  /** Every cell on the way, the last one too. */
  path: number[];
  heavy: boolean;
}

/** How a piece gets to a cell it can reach; undefined when it cannot. */
export function wayTo(state: State, piece: Piece, to: number): Way | undefined {
  let found: Way | undefined;
  reach(state, piece, (cell, hit, heavy, way) => {
    if (cell !== to || (found && !heavy)) return;
    const path: number[] = [];
    if (way === WALK) {
      for (let at = to; at !== piece.at; at = before[at] as number) path.unshift(at);
    } else if (way === LINE) {
      const dx = Math.sign(xOf(to) - xOf(piece.at));
      const dy = Math.sign(yOf(to) - yOf(piece.at));
      for (let at = next(piece.at, dx, dy); at !== to; at = next(at, dx, dy)) path.push(at);
      path.push(to);
    } else path.push(to);
    found = { path, heavy: hit && heavy };
  });
  return found;
}

/** Could this piece strike the cell, if somebody worth it stood there? Kings and hanging pieces ask this. */
export function attacks(state: State, piece: Piece, cell: number): boolean {
  if (piece.frozen > 0 || piece.ship !== 0) return false;
  return attacksAs(state, piece, piece.kind, cell);
}

function attacksAs(state: State, piece: Piece, kind: number, cell: number): boolean {
  const dx = xOf(cell) - xOf(piece.at);
  const dy = yOf(cell) - yOf(piece.at);
  const far = Math.max(Math.abs(dx), Math.abs(dy));
  if (far === 0) return false;
  switch (kind) {
    case KING:
      return far === 1 && inCastle(state, piece.owner as Side, cell);
    case SOLDIER:
      return far === 1 && dx !== 0 && dy !== 0;
    case HEDGEHOG:
      return far === 1 && (dx === 0 || dy === 0);
    case KNIGHT:
      return far === 2 && Math.abs(dx * dy) === 2;
    case EAGLE:
      return (dx === 0 || dy === 0) && (far === 2 || far === 3);
    case BISHOP:
      return far <= REACH && Math.abs(dx) === Math.abs(dy) && isOpen(state, piece.at, cell, false);
    case ROOK:
      return far <= REACH && (dx === 0 || dy === 0) && isOpen(state, piece.at, cell, false);
    case QUEEN:
      return far <= REACH && (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) && isOpen(state, piece.at, cell, false);
    case RHINO:
      return far <= REACH && (dx === 0 || dy === 0) && isOpen(state, piece.at, cell, true);
    case CONJURER:
      return far <= 2 && Math.abs(dx) === Math.abs(dy) && isOpen(state, piece.at, cell, false);
    case JOKER:
      return far === 1 || jokerModels(state, piece).some((model) => attacksAs(state, piece, model.kind, cell));
    case DIVER:
    case FRIGATE:
    case PIRATE_SHIP: {
      if (kind === DIVER && far === 1) return true;
      if (far > (kind === FRIGATE ? 6 : kind === DIVER ? 3 : 4)) return false;
      const ground = state.terrain[cell] as number;
      if (!isWater(ground) && !(ground === BRIDGE && kind !== DIVER)) return false;
      let found = false;
      reach(state, piece, (to) => {
        found ||= to === cell;
      });
      return found;
    }
    default:
      return far === 1 && kindOf(kind).bites;
  }
}

/** Nothing stands or grows between two cells on a line. */
function isOpen(state: State, from: number, to: number, tramples: boolean): boolean {
  const dx = Math.sign(xOf(to) - xOf(from));
  const dy = Math.sign(yOf(to) - yOf(from));
  for (let cell = next(from, dx, dy); cell !== to; cell = next(cell, dx, dy)) {
    if (state.board[cell] !== 0 || lineOver(state.terrain[cell] as number, tramples) !== ON) return false;
  }
  return true;
}

/** Who strikes the king of this side now; nobody when the king is not in this view. The pirates leave kings alone. */
export function kingFoes(state: State, side: Side): Piece[] {
  const king = kingOf(state, side);
  if (!king) return [];
  const { at } = king;
  return state.pieces.filter(
    (piece): piece is Piece => piece !== undefined && piece.owner === (side === 0 ? 1 : 0) && attacks(state, piece, at),
  );
}

/** A shell that falls next, whoever has shot it, threatens a king like a piece does. */
export const isShellOver = (state: State, cell: number): boolean =>
  state.shells.some(({ at, left }) => at === cell && left === 1);

export function isInCheck(state: State, side: Side): boolean {
  const king = kingOf(state, side);
  return king !== undefined && (isShellOver(state, king.at) || kingFoes(state, side).length > 0);
}

/** `n` is what else an ability must know: the cell of the piece a catapult throws. */
export type Use = (to: number, n: number) => void;

/** How far a mortar shoots, in cells. */
export const SHOT = { least: 3, most: 8 };
/** The shell crosses four cells between two turns of its owner. */
export const flightOf = (cells: number): number => (cells <= 4 ? 1 : 2);
export const THROW = { least: 3, most: 6 };
export const FREEZE_REACH = 3;

const isLightOnLand = (state: State, piece: Piece): boolean => {
  const { heavy, home } = kindOf(piece.kind);
  return !heavy && home !== 'water' && piece.kind !== KING && piece.frozen === 0 && !isWater(state.terrain[piece.at] as number);
};

/** What the ability of this piece can be used on. Nothing for pieces without one. */
export function uses(state: State, piece: Piece, use: Use): void {
  const { at, owner, kind } = piece;
  const around = NEAR[at] as readonly number[];
  if (piece.rest > 0) return;
  switch (kind) {
    case MORTAR:
      if (state.shells.some((shell) => shell.owner === owner)) return;
      for (let cell = 0; cell < CELLS; cell++) {
        const far = distance(cell, at);
        if (far >= SHOT.least && far <= SHOT.most) use(cell, 0);
      }
      return;
    case BLIZZARD:
      for (let cell = 0; cell < CELLS; cell++) {
        if (cell === at || distance(cell, at) > FREEZE_REACH) continue;
        const who = pieceAt(state, cell);
        const ground = state.terrain[cell] as number;
        if (who ? who.owner !== owner && who.kind !== KING && who.kind !== KRAKEN && who.frozen === 0 && !who.held : [LAND, BUSH, SHALLOW].includes(ground)) {
          use(cell, 0);
        }
      }
      return;
    case MAGNET:
      for (const direction of ALL) {
        let cell = at;
        for (let step = 1; step <= REACH; step++) {
          cell = (NEAR[cell] as readonly number[])[direction] as number;
          if (cell < 0) break;
          const who = pieceAt(state, cell);
          if (who) {
            const free = who.owner === owner ? !who.done : !who.held;
            if (step > 1 && free && isLightOnLand(state, who)) use(cell, 0);
            break;
          }
          if (lineOver(state.terrain[cell] as number, false) !== ON) break;
        }
      }
      return;
    case CONJURER:
      for (const other of state.pieces) {
        if (!other || other === piece || other.owner !== owner || other.ship !== 0 || other.done || other.frozen > 0) continue;
        if (other.kind === KING || kindOf(other.kind).home === 'water') continue;
        if (canStand('land', state.terrain[other.at] as number)) use(other.at, 0);
      }
      return;
    case DRUMMER:
      for (const direction of STRAIGHT) {
        const to = around[direction] as number;
        if (to >= 0 && marchers(state, piece).some((soldier) => marchEnd(state, soldier, direction) !== soldier.at)) use(to, 0);
      }
      return;
    case BEAVER:
      for (const cell of around) {
        if (cell < 0) continue;
        const ground = state.terrain[cell];
        if (ground === BUSH || (ground === SHALLOW && state.board[cell] === 0)) use(cell, 0);
      }
      return;
    case CATAPULT:
      for (const from of around) {
        const load = from < 0 ? undefined : pieceAt(state, from);
        if (!load || load.owner !== owner || load.done || !isLightOnLand(state, load)) continue;
        for (const direction of ALL) {
          for (let step = THROW.least; step <= THROW.most; step++) {
            const cell = next(at, step * (DX[direction] as number), step * (DY[direction] as number));
            if (cell < 0) break;
            const ground = state.terrain[cell] as number;
            const who = pieceAt(state, cell);
            if (ground !== UNKNOWN && canStand('land', ground) && (!who || canHit(load, who))) use(cell, from);
          }
        }
      }
      return;
    case MINER:
      if (state.mines.filter((mine) => mine.owner === owner).length >= MOST_MINES) return;
      for (const cell of around) if (isBuildable(state, cell)) use(cell, 0);
      return;
    case LAMPLIGHTER:
      if (state.lamps.filter((lamp) => lamp.owner === owner).length >= MOST_LAMPS) return;
      for (const cell of around) if (isBuildable(state, cell)) use(cell, 0);
      return;
    case FIRESHIP:
      use(at, 0);
      return;
  }
}

const isBuildable = (state: State, cell: number): boolean =>
  cell >= 0 &&
  state.board[cell] === 0 &&
  [LAND, BRIDGE, DAM].includes(state.terrain[cell] as number) &&
  ![...state.mines, ...state.lamps, ...state.mills].some(({ at }) => at === cell);

/** The soldiers who hear the drum. */
export const marchers = (state: State, drummer: Piece): Piece[] =>
  (NEAR[drummer.at] as readonly number[]).flatMap((cell) => {
    const who = cell < 0 ? undefined : pieceAt(state, cell);
    return who && who.owner === drummer.owner && who.kind === SOLDIER && !who.done && who.frozen === 0 ? [who] : [];
  });

/** Where a soldier gets to with two steps this way, when the others stand as they stand now. */
export function marchEnd(state: State, soldier: Piece, direction: number): number {
  let at = soldier.at;
  for (let step = 0; step < 2; step++) {
    const to = (NEAR[at] as readonly number[])[direction] as number;
    if (to < 0 || state.board[to] !== 0) break;
    const ground = state.terrain[to] as number;
    if (ground === UNKNOWN || !canStand('land', ground)) break;
    at = to;
    if (ground === BUSH) break;
  }
  return at;
}

/** Where the passengers of a ship can go ashore. An island is reached this way and no other. */
export function landings(state: State, ship: Piece, land: (to: number, passenger: Piece) => void): void {
  if (kindOf(ship.kind).room === 0 || ship.frozen > 0) return;
  for (const passenger of passengersOf(state, ship)) {
    if (passenger.done) continue;
    for (const cell of NEAR[ship.at] as readonly number[]) {
      if (cell < 0 || state.board[cell] !== 0) continue;
      const ground = state.terrain[cell] as number;
      if (ground === ISLAND || ground === ROCK || (ground !== UNKNOWN && canStand('land', ground))) land(cell, passenger);
    }
  }
}

/** Mountains and walls of ice: neither feet nor long blows get over them. */
export const isShut = (terrain: number): boolean => terrain === MOUNTAIN || terrain === ICE_WALL;
