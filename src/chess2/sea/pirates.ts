// The pirates: nobody's friends. They come on a ship of their own, everybody hears of it two rounds
// before, and whoever they are after can pay them off or send them to the other shore.

import { CELLS, HEIGHT, NEAR, cellOf, distance } from './map.ts';
import { KING, PIRATE, PIRATE_SHIP, kindOf } from './kinds.ts';
import { canHit, canStand, reach } from './moves.ts';
import { goAlong } from './play.ts';
import { addPiece, isWater, lot, pieceAt, rivalOf, type Piece, type Side, type State } from './state.ts';

/** The round at the end of which the first ship appears, and how long until the next one. */
const FIRST_RAID = 8;
const BETWEEN_RAIDS = 10;
/** Rounds before that in which everybody hears their drums. */
export const RAID_NEWS = 2;

/** Decides when, where and against whom the pirates come next. */
export function nextRaid(state: State): void {
  const number = (state.raid?.number ?? 0) + 1;
  const right = lot(state) < 0.5;
  const first: Side = lot(state) < 0.5 ? 0 : 1;
  state.raid = {
    number,
    // Never without the news before it, however long the last visit was.
    round: Math.max(FIRST_RAID + (number - 1) * BETWEEN_RAIDS, state.round + RAID_NEWS + 1),
    // The lot decides about the first visit, then they take turns.
    target: state.raid ? rivalOf(state.raid.target) : first,
    at: cellOf(right ? 19 : 0, (HEIGHT - 1) / 2),
    crew: number >= 3 ? 3 : 2,
    out: false,
  };
}

const shipOf = (state: State): Piece | undefined => state.pieces.find((piece) => piece?.kind === PIRATE_SHIP);

/** They can still be talked to: heard of, or at sea with somebody on board. */
export function isRaidOpen(state: State): boolean {
  const { raid, round } = state;
  if (!raid) return false;
  const ship = shipOf(state);
  return ship ? ship.rest > 0 : !raid.out && round >= raid.round - RAID_NEWS;
}

/** Coins that send them away; more than anybody has when there is nobody to pay. */
export function ransomOf(state: State, side: Side): number {
  const { raid } = state;
  return raid && raid.target === side && isRaidOpen(state) ? raid.crew + state.paid[side] : Infinity;
}

/** For three times as much they go to the other side. */
export const bribeOf = (state: State, side: Side): number => 3 * ransomOf(state, side);

export function sendAway(state: State, side: Side): void {
  state.paid[side]++;
  const ship = shipOf(state);
  if (ship) {
    state.board[ship.at] = 0;
    state.pieces[ship.id] = undefined;
  }
  nextRaid(state);
}

export function turnAround(state: State, side: Side): void {
  state.paid[side]++;
  if (state.raid) state.raid.target = rivalOf(side);
}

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
  const half = (cell: number) => (target === 0 ? cell >= cellOf(0, 15) : cell < cellOf(0, 10));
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
  if (goal !== ship.at) goAlong(state, ship, straightWay(state, ship, goal), true, false);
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
    pirate.rest = 8;
    ship.rest--;
    state.happened.push({ what: 'land', at: cell, from: ship.at, id: pirate.id, kind: PIRATE, owner: 2 });
  }
}

/** One step to the nearest piece of anybody, or a blow. They leave after eight rounds. */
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
    .filter((piece): piece is Piece => piece !== undefined && piece.ship === 0 && canHit(pirate, piece) && kindOf(piece.kind).home !== 'water')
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
  if (best !== pirate.at) goAlong(state, pirate, [best], false, false);
}
