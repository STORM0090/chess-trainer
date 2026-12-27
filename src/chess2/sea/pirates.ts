// The pirates: nobody's friends. They come seldom, on a ship of their own, and everybody hears of it two
// rounds before.

import { CELLS, NEAR, cellOf, distance, topOf, yOf } from './map.ts';
import { KING, PIRATE, PIRATE_SHIP, kindOf } from './kinds.ts';
import { canHit, canStand, reach } from './moves.ts';
import { goAlong } from './play.ts';
import { addPiece, isWater, lot, pieceAt, rivalOf, type Piece, type Side, type State } from './state.ts';

/** The first ship appears at the end of one of these rounds, and the next one not sooner than so many rounds after it. */
const FIRST_RAID = { from: 12, to: 18 };
const BETWEEN_RAIDS = 20;
/** Rounds before that in which everybody hears their drums. */
export const RAID_NEWS = 2;
const CREW = 2;
/** Rounds a pirate stays on land. */
const STAYS = 8;

/** Decides when, where and against whom the pirates come next. */
export function nextRaid(state: State): void {
  const { raid, map } = state;
  const right = lot(state) < 0.5;
  const first: Side = lot(state) < 0.5 ? 0 : 1;
  const later = Math.floor(lot(state) * (FIRST_RAID.to - FIRST_RAID.from + 1));
  state.raid = {
    number: (raid?.number ?? 0) + 1,
    round: raid ? raid.round + BETWEEN_RAIDS : FIRST_RAID.from + later,
    // The lot decides about the first visit, then they take turns.
    target: raid ? rivalOf(raid.target) : first,
    at: cellOf(right ? map.width - 1 : 0, topOf(map) + ((map.height - 1) >> 1)),
    crew: CREW,
    out: false,
  };
}

const shipOf = (state: State): Piece | undefined => state.pieces.find((piece) => piece?.kind === PIRATE_SHIP);

/**
 * Between two rounds. `rest` of the ship is its crew on board; `rest` of a pirate on land is how many
 * rounds he still stays.
 */
export function actPirates(state: State): void {
  const { raid, round } = state;
  if (!raid) return;
  for (const pirate of state.pieces.filter((piece) => piece?.kind === PIRATE)) if (pirate) plunder(state, pirate);
  const ship = shipOf(state);
  if (ship) sail(state, ship, raid.target);
  else if (raid.out) nextRaid(state);
  else if (round >= raid.round) {
    const at = [raid.at, ...(NEAR[raid.at] as readonly number[])].find((cell) => cell >= 0 && state.board[cell] === 0);
    if (at === undefined) return;
    const landed = addPiece(state, 2, PIRATE_SHIP, at);
    raid.out = true;
    landed.rest = raid.crew;
    state.happened.push({ what: 'raid', at, owner: raid.target, n: raid.number });
  }
}

/** Steps over water to every cell from which the shore of this side can be climbed. */
function toShore(state: State, target: Side): Int16Array {
  const steps = new Int16Array(CELLS).fill(-1);
  const queue: number[] = [];
  const [top, high] = [topOf(state.map), state.map.height];
  const half = (cell: number) => (target === 0 ? yOf(cell) - top >= high * 0.6 : yOf(cell) - top < high * 0.4);
  for (let cell = 0; cell < CELLS; cell++) {
    if (!isWater(state.terrain[cell] as number) || !half(cell)) continue;
    if ((NEAR[cell] as readonly number[]).some((to) => to >= 0 && isLandingPlace(state, to))) {
      steps[cell] = 0;
      queue.push(cell);
    }
  }
  for (const cell of queue) {
    for (const to of NEAR[cell] as readonly number[]) {
      if (to < 0 || steps[to] !== -1 || !canStand('water', state.terrain[to] as number)) continue;
      steps[to] = (steps[cell] as number) + 1;
      queue.push(to);
    }
  }
  return steps;
}

const isLandingPlace = (state: State, cell: number): boolean =>
  state.board[cell] === 0 && canStand('land', state.terrain[cell] as number) && !canStand('water', state.terrain[cell] as number);

function sail(state: State, ship: Piece, target: Side): void {
  if (ship.frozen > 0) {
    ship.frozen--;
    return;
  }
  // The crew is on land: the ship waits one round and is gone.
  if (ship.rest === 0) {
    state.board[ship.at] = 0;
    state.pieces[ship.id] = undefined;
    nextRaid(state);
    return;
  }
  const steps = toShore(state, target);
  let best = ship.at;
  let prey: number | undefined;
  let nearest = Infinity;
  reach(state, ship, (to, hit) => {
    if (hit) {
      const victim = pieceAt(state, to) as Piece;
      const far = distance(ship.at, to);
      // They are after one side, and only what is close.
      if (victim.owner === target && far <= 3 && far < nearest) {
        nearest = far;
        prey = to;
      }
      return;
    }
    const here = steps[to] as number;
    if (here >= 0 && (steps[best] === -1 || here < (steps[best] as number))) best = to;
  });
  const goal = prey ?? best;
  if (goal !== ship.at) goAlong(state, ship, straightWay(state, ship, goal));
  if (prey === undefined && steps[ship.at] === 0) climb(state, ship);
}

/** The cells of the way the ship takes, found the way `reach` found them. */
function straightWay(state: State, ship: Piece, goal: number): number[] {
  const back = new Map<number, number>([[ship.at, ship.at]]);
  const queue = [ship.at];
  for (const cell of queue) {
    if (cell === goal) break;
    for (const to of NEAR[cell] as readonly number[]) {
      if (to < 0 || back.has(to)) continue;
      if (to !== goal && (state.board[to] !== 0 || !canStand('water', state.terrain[to] as number))) continue;
      back.set(to, cell);
      queue.push(to);
    }
  }
  const path: number[] = [];
  for (let at = goal; at !== ship.at; at = back.get(at) as number) path.unshift(at);
  return path;
}

/** The whole crew goes ashore at once, as far as there is room. */
function climb(state: State, ship: Piece): void {
  for (const cell of NEAR[ship.at] as readonly number[]) {
    if (ship.rest === 0) return;
    if (cell < 0 || !isLandingPlace(state, cell)) continue;
    const pirate = addPiece(state, 2, PIRATE, cell);
    pirate.rest = STAYS;
    ship.rest--;
    state.happened.push({ what: 'land', at: cell, from: ship.at, id: pirate.id, kind: PIRATE, owner: 2 });
  }
}

/** One step to the nearest piece of anybody, or a blow. */
function plunder(state: State, pirate: Piece): void {
  if (pirate.frozen > 0) {
    pirate.frozen--;
    return;
  }
  if (--pirate.rest <= 0) {
    state.board[pirate.at] = 0;
    state.pieces[pirate.id] = undefined;
    return;
  }
  const target = state.pieces
    .filter((piece): piece is Piece => piece !== undefined && piece.ship === 0 && canHit(pirate, piece) && kindOf(piece.kind).home === 'land')
    .sort((a, b) => distance(a.at, pirate.at) - distance(b.at, pirate.at) || a.id - b.id)[0];
  if (!target || target.kind === KING) return;
  let best = pirate.at;
  let prey = false;
  reach(state, pirate, (to, hit) => {
    if (prey) return;
    if (hit) {
      prey = to === target.at;
      if (prey) best = to;
    } else if (distance(to, target.at) < distance(best, target.at)) best = to;
  });
  if (best !== pirate.at) goAlong(state, pirate, [best]);
}
