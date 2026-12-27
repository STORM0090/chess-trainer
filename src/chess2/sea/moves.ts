// Where the pieces of the big map can go, what they can hit and use. Everything here looks at one
// state only: give it the view of a side (fog.ts), and it answers what that side can know.

import {
  BEYOND,
  BRIDGE,
  BUSH,
  CASTLE,
  CELLS,
  ISLAND,
  LAND,
  NEAR,
  ROCK,
  SEA,
  SHALLOW,
  UNKNOWN,
  distance,
  landOf,
  next,
  xOf,
  yOf,
} from './map.ts';
import {
  BASTION,
  BISHOP,
  FRIGATE,
  FROST,
  KING,
  KNIGHT,
  KRAKEN,
  MOCKINGBIRD,
  PAWN,
  PETREL,
  PIRATE,
  PIRATE_SHIP,
  QUEEN,
  REACH,
  ROOK,
  SIREN,
  THUNDERER,
  baseOf,
  kindOf,
  type Home,
} from './kinds.ts';
import { inCastle, isWater, kingOf, passengersOf, pieceAt, roomOn, type Owner, type Piece, type Side, type State } from './state.ts';

/** How a cell is reached: at once, along a line, or around obstacles. */
const AT_ONCE = 0;
const LINE = 1;
const WALK = 2;

/** `hit`: somebody stands there and is struck. */
export type Visit = (to: number, hit: boolean, way: number) => void;

const JUMPS: readonly (readonly [number, number])[] = [
  [1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2],
];
/** Places in DX and DY of the map. */
const STRAIGHT = [0, 1, 2, 3] as const;
const SLANTING = [4, 5, 6, 7] as const;
const ALL = [0, 1, 2, 3, 4, 5, 6, 7] as const;
type Directions = readonly number[];

/** For a pawn of this side: straight ahead, to both sides, and slantwise ahead. */
const AHEAD = { 0: 0, 1: 2 } as const;
const BESIDE = [1, 3] as const;
const STRIKES = { 0: [4, 7], 1: [5, 6] } as const;

/** An unknown cell counts as land: long moves go into the unknown. */
export function canStand(home: Home, terrain: number): boolean {
  switch (terrain) {
    case LAND:
    case BUSH:
    case CASTLE:
    case UNKNOWN:
      return home === 'land';
    case BRIDGE:
      return true;
    case SEA:
    case SHALLOW:
      return home === 'water';
    default:
      return false;
  }
}

/** May this piece strike that one, once it can reach it? Kings are never taken. */
export function canHit(piece: Piece, victim: Piece): boolean {
  if (victim.owner === piece.owner || victim.kind === KING || victim.frozen > 0 || victim.held) return false;
  // A ship rams only what swims.
  return kindOf(piece.kind).home !== 'water' || kindOf(victim.kind).home === 'water';
}

// One walk at a time, so the arrays are shared.
const before = new Int16Array(CELLS);
const depth = new Uint8Array(CELLS);
const queue = new Int16Array(CELLS);

/** Step by step over free cells. A bush ends the walk. `inside`: only within the castle of this side. */
function walk(state: State, piece: Piece, steps: number, visit: Visit, inside?: Side): void {
  const { home, bites } = kindOf(piece.kind);
  const { board, terrain } = state;
  depth.fill(0);
  depth[piece.at] = 1;
  queue[0] = piece.at;
  let last = 1;
  for (let first = 0; first < last; first++) {
    const cell = queue[first] as number;
    const steppedSoFar = (depth[cell] as number) - 1;
    if (steppedSoFar >= steps) break;
    if (first > 0 && terrain[cell] === BUSH) continue;
    for (const to of NEAR[cell] as readonly number[]) {
      if (to < 0 || depth[to] !== 0 || (inside !== undefined && !inCastle(state, inside, to))) continue;
      const there = terrain[to] as number;
      const who = board[to] as number;
      if (who !== 0) {
        const victim = state.pieces[who];
        if (bites && victim && canHit(piece, victim)) {
          depth[to] = 255;
          before[to] = cell;
          visit(to, true, WALK);
        }
        continue;
      }
      if (there === UNKNOWN || !canStand(home, there)) continue;
      depth[to] = steppedSoFar + 2;
      before[to] = cell;
      queue[last++] = to;
      visit(to, false, WALK);
    }
  }
}

function jump(state: State, piece: Piece, to: number, visit: Visit): void {
  if (to < 0) return;
  const who = state.board[to] as number;
  if (who !== 0) {
    const victim = state.pieces[who];
    if (victim && canHit(piece, victim)) visit(to, true, AT_ONCE);
    return;
  }
  const ground = state.terrain[to] as number;
  if (ground !== UNKNOWN && canStand('land', ground)) visit(to, false, AT_ONCE);
}

const leap = (state: State, piece: Piece, times: number, visit: Visit): void =>
  JUMPS.forEach(([dx, dy]) => jump(state, piece, next(piece.at, times * dx, times * dy), visit));

/** The leap of a petrel: the letter of a knight, twice as large. */
export const isFarLeap = (from: number, to: number): boolean =>
  Math.abs((xOf(to) - xOf(from)) * (yOf(to) - yOf(from))) === 8 && distance(from, to) === 4;

/** What a long move meets on a cell without anybody: goes on, ends there, or cannot enter. */
const ON = 0;
const ENDS = 1;
const SHUT = 2;
/**
 * Where nobody of this side has been, the land is taken from the map: it is the same in every battle and shows
 * through the fog, so no long way leads beyond a mountain there.
 */
const groundOf = (state: State, cell: number): number => {
  const seen = state.terrain[cell] as number;
  return seen === UNKNOWN ? (landOf(state.map).terrain[cell] as number) : seen;
};

/** May a long way go on over this cell, does it end on it, or before it? */
function lineOver(state: State, cell: number): number {
  const terrain = groundOf(state, cell);
  if (!canStand('land', terrain)) return SHUT;
  return terrain === BUSH ? ENDS : ON;
}

function slide(state: State, piece: Piece, directions: Directions, visit: Visit): void {
  for (const direction of directions) {
    let cell = piece.at;
    for (let step = 0; step < REACH; step++) {
      cell = (NEAR[cell] as readonly number[])[direction] as number;
      if (cell < 0) break;
      const who = state.board[cell] as number;
      if (who !== 0) {
        const victim = state.pieces[who];
        if (victim && canHit(piece, victim)) visit(cell, true, LINE);
        break;
      }
      const over = lineOver(state, cell);
      if (over === SHUT) break;
      visit(cell, false, LINE);
      if (over === ENDS) break;
    }
  }
}

/** Is the way of a pawn closed for good, by the land itself and not by somebody who stands there? */
export const isBarrier = (terrain: Uint8Array, cell: number): boolean => {
  if (cell < 0) return true;
  const ground = terrain[cell] as number;
  return ground !== UNKNOWN && !canStand('land', ground);
};

/**
 * Where a pawn of this side goes from a cell with one step, as far as the land is asked: straight ahead, and
 * where a mountain or water closes the way, to both sides along it until the way ahead is open again.
 */
export function marchFrom(terrain: Uint8Array, cell: number, side: Side): number[] {
  const around = NEAR[cell] as readonly number[];
  const ahead = around[AHEAD[side]] as number;
  return isBarrier(terrain, ahead) ? BESIDE.map((direction) => around[direction] as number).filter((to) => !isBarrier(terrain, to)) : [ahead];
}

/** The row from which a pawn may go two cells: the one it stood on at the start. */
const isAtStart = ({ map }: State, { at, owner }: Piece): boolean => yOf(at) === map.pawns[owner as Side];

/** One step towards the castle of the enemy, two from the start, and a blow slantwise ahead. */
function pawn(state: State, piece: Piece, visit: Visit): void {
  const side = piece.owner as Side;
  const around = NEAR[piece.at] as readonly number[];
  const free = marchFrom(state.terrain, piece.at, side).filter((cell) => state.board[cell] === 0);
  for (const to of free) visit(to, false, AT_ONCE);
  const ahead = around[AHEAD[side]] as number;
  if (isAtStart(state, piece) && free.includes(ahead) && state.terrain[ahead] !== BUSH) {
    const second = (NEAR[ahead] as readonly number[])[AHEAD[side]] as number;
    // A pawn sees one cell only: what lies behind it is taken from the map.
    if (canStand('land', groundOf(state, second)) && state.board[second] === 0) visit(second, false, LINE);
  }
  for (const direction of STRIKES[side]) {
    const to = around[direction] as number;
    const victim = to < 0 ? undefined : pieceAt(state, to);
    if (victim && canHit(piece, victim)) visit(to, true, AT_ONCE);
  }
}

const COPIED: readonly number[] = [KNIGHT, ROOK, QUEEN, BASTION, THUNDERER, PETREL, SIREN, FROST];

/** The pieces next to a mockingbird, of any side, whose moves and abilities it has now. */
export const modelsOf = (state: State, bird: Piece): Piece[] =>
  (NEAR[bird.at] as readonly number[]).flatMap((cell) => {
    const other = cell < 0 ? undefined : pieceAt(state, cell);
    return other && COPIED.includes(other.kind) ? [other] : [];
  });

/** The kinds a piece acts as: its own one, and for a mockingbird those of its neighbours too. */
const kindsOf = (state: State, piece: Piece): number[] =>
  piece.kind === MOCKINGBIRD ? [...new Set([MOCKINGBIRD, ...modelsOf(state, piece).map(({ kind }) => kind)])] : [piece.kind];

/** Can it do now what a variation of this kind does? */
export const canDo = (state: State, piece: Piece, ability: number): boolean =>
  piece.rest === 0 && (piece.kind === ability || (piece.kind === MOCKINGBIRD && modelsOf(state, piece).some(({ kind }) => kind === ability)));

/** Its shield is up: the next blow does not take it. Whoever has moved is without it until its next turn. */
export const isShielded = (state: State, piece: Piece): boolean => !piece.done && canDo(state, piece, BASTION);

function moveAs(state: State, piece: Piece, kind: number, visit: Visit): void {
  switch (baseOf(kind)) {
    case KNIGHT:
      leap(state, piece, 1, visit);
      if (kind === PETREL && piece.rest === 0) leap(state, piece, 2, visit);
      return;
    case BISHOP:
      return slide(state, piece, SLANTING, visit);
    case ROOK:
      return slide(state, piece, STRAIGHT, visit);
    case QUEEN:
      return slide(state, piece, ALL, visit);
    case PAWN:
      return pawn(state, piece, visit);
    case KING:
      return walk(state, piece, 1, visit, piece.owner as Side);
    case FRIGATE:
      return walk(state, piece, 6, visit);
    case PIRATE_SHIP:
      return walk(state, piece, 4, visit);
    case PIRATE:
      return walk(state, piece, 1, visit);
  }
}

/** Every cell this piece can go to or strike now. It must be on the board and not in the ice. */
export function reach(state: State, piece: Piece, visit: Visit): void {
  const kinds = kindsOf(state, piece);
  if (kinds.length === 1) return moveAs(state, piece, piece.kind, visit);
  // Next to a queen a mockingbird reaches its own cells twice.
  const met = new Set<number>();
  for (const kind of kinds) {
    moveAs(state, piece, kind, (to, hit, way) => {
      if (met.has(to)) return;
      met.add(to);
      visit(to, hit, way);
    });
  }
}

/** Own ships next to a piece that have a place for it. Pawns do not go on board: their way is on foot. */
export function carriersFor(state: State, piece: Piece): Piece[] {
  if (kindOf(piece.kind).home === 'water' || piece.kind === KING || piece.kind === PAWN) return [];
  return (NEAR[piece.at] as readonly number[]).flatMap((cell) => {
    const ship = cell < 0 ? undefined : pieceAt(state, cell);
    return ship && ship.owner === piece.owner && ship.frozen === 0 && roomOn(state, ship) > 0 ? [ship] : [];
  });
}

/** Every cell on the way to one a piece can reach, the last one too; undefined when it cannot. */
export function wayTo(state: State, piece: Piece, to: number): number[] | undefined {
  let found: number[] | undefined;
  reach(state, piece, (cell, _, way) => {
    if (cell !== to || found) return;
    const path: number[] = [];
    if (way === WALK) {
      for (let at = to; at !== piece.at; at = before[at] as number) path.unshift(at);
    } else if (way === LINE) {
      const dx = Math.sign(xOf(to) - xOf(piece.at));
      const dy = Math.sign(yOf(to) - yOf(piece.at));
      for (let at = next(piece.at, dx, dy); at !== to; at = next(at, dx, dy)) path.push(at);
      path.push(to);
    } else path.push(to);
    found = path;
  });
  return found;
}

/** Could this piece strike the cell, if somebody worth it stood there? Kings and hanging pieces ask this. */
export const attacks = (state: State, piece: Piece, cell: number): boolean =>
  piece.frozen === 0 && piece.ship === 0 && kindsOf(state, piece).some((kind) => attacksAs(state, piece, kind, cell));

function attacksAs(state: State, piece: Piece, kind: number, cell: number): boolean {
  const dx = xOf(cell) - xOf(piece.at);
  const dy = yOf(cell) - yOf(piece.at);
  const far = Math.max(Math.abs(dx), Math.abs(dy));
  if (far === 0) return false;
  switch (baseOf(kind)) {
    case KING:
      return far === 1 && inCastle(state, piece.owner as Side, cell);
    case PAWN:
      return far === 1 && dx !== 0 && dy === (piece.owner === 0 ? -1 : 1);
    case KNIGHT:
      return (far === 2 && Math.abs(dx * dy) === 2) || (kind === PETREL && piece.rest === 0 && isFarLeap(piece.at, cell));
    case BISHOP:
      return far <= REACH && Math.abs(dx) === Math.abs(dy) && isOpen(state, piece.at, cell);
    case ROOK:
      return far <= REACH && (dx === 0 || dy === 0) && isOpen(state, piece.at, cell);
    case QUEEN:
      return far <= REACH && (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) && isOpen(state, piece.at, cell);
    case FRIGATE:
    case PIRATE_SHIP: {
      if (far > (kind === FRIGATE ? 6 : 4)) return false;
      const ground = state.terrain[cell] as number;
      if (!isWater(ground) && ground !== BRIDGE) return false;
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
function isOpen(state: State, from: number, to: number): boolean {
  const dx = Math.sign(xOf(to) - xOf(from));
  const dy = Math.sign(yOf(to) - yOf(from));
  for (let cell = next(from, dx, dy); cell !== to; cell = next(cell, dx, dy)) {
    if (state.board[cell] !== 0 || lineOver(state, cell) !== ON) return false;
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

export const isInCheck = (state: State, side: Side): boolean => kingFoes(state, side).length > 0;

/** How far a thunderer shoots, how far a siren is heard, and how far frost goes, in cells. */
export const SHOT = { least: 2, most: 6 };
export const SONG = 6;
export const COLD = 3;

/** `ability` is the variation whose ability it is: a mockingbird may have several at once. */
export type Use = (to: number, ability: number) => void;

/** May an ability of this owner work on that piece? Never on kings, the kraken, or somebody in the ice. */
const isTouchable = (owner: Owner, who: Piece): boolean =>
  who.owner !== owner && who.kind !== KING && who.kind !== KRAKEN && who.frozen === 0 && !who.held;

/** What the abilities of this piece can be used on now. Nothing for pieces without one. */
export function uses(state: State, piece: Piece, use: Use): void {
  const { at, owner } = piece;
  if (canDo(state, piece, THUNDERER)) {
    for (let cell = 0; cell < CELLS; cell++) {
      const far = distance(cell, at);
      if (far >= SHOT.least && far <= SHOT.most && state.terrain[cell] !== BEYOND) use(cell, THUNDERER);
    }
  }
  if (canDo(state, piece, FROST)) {
    for (const other of state.pieces) {
      if (other && other.ship === 0 && isTouchable(owner, other) && distance(other.at, at) <= COLD) use(other.at, FROST);
    }
  }
  if (canDo(state, piece, SIREN)) {
    for (const direction of ALL) {
      let cell = at;
      for (let step = 1; step <= SONG; step++) {
        cell = (NEAR[cell] as readonly number[])[direction] as number;
        if (cell < 0) break;
        const who = pieceAt(state, cell);
        if (who) {
          if (step > 1 && isTouchable(owner, who) && kindOf(who.kind).home === 'land') use(cell, SIREN);
          break;
        }
        if (lineOver(state, cell) !== ON) break;
      }
    }
  }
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
