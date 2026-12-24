// One battle on the big map between two bots, and the worker that plays a list of them.

import { setPriority } from 'node:os';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { seededRandom } from '../../shared/bot/policy.ts';
import { playTurn, type Skill } from '../../src/chess2/sea/bot.ts';
import { SCOUT, kindOf } from '../../src/chess2/sea/kinds.ts';
import { isWater, rivalOf, type End, type Side, type State } from '../../src/chess2/sea/state.ts';
import { isSeen } from '../../src/chess2/sea/fog.ts';
import { newBattle, play } from '../../src/chess2/sea/play.ts';
import { CELLS, UNKNOWN, yOf } from '../../src/chess2/sea/map.ts';

export interface SeaJob {
  id: number;
  seed: number;
  skills: [Skill, Skill];
  armies: [number[], number[]];
  raids: boolean;
  beast: boolean;
}

/** What the side below sees in one round, all of it shares from 0 to 1. */
export interface Glimpse {
  round: number;
  /** Cells in sight when its turn begins, and cells it has ever seen. */
  map: number;
  known: number;
  /** Pieces of the enemy in sight when its turn begins, and those seen at some moment of the turn. */
  foes: number;
  ever: number;
}

export interface SeaResult extends Omit<SeaJob, 'armies'> {
  armies: [number[], number[]];
  end: End;
  spoils: [number, number];
  coins: [number, number];
  /** The first round in which each side: had somebody beyond the straits, had landed from a ship there, saw an enemy. */
  crossed: [number, number];
  landed: [number, number];
  met: [number, number];
  glimpses: Glimpse[];
  /** Ships sunk, chests opened, new pieces, ransoms, blows of the kraken. */
  count: Record<string, number>;
  orders: number;
  /** Milliseconds for a turn: all together and the longest. */
  spent: number;
  turns: number;
  longest: number;
}

/** Beyond the straits, seen from the shore of this side. */
const isOver = (side: Side, cell: number): boolean => (side === 0 ? yOf(cell) < 11 : yOf(cell) > 13);

/** Pieces of the enemy that can be seen at all: who is on board is hidden from everybody. */
const foesOf = (state: State, side: Side): number[] =>
  state.pieces.flatMap((piece) => (piece?.owner === rivalOf(side) && piece.ship === 0 ? [piece.id] : []));

const spotted = (state: State, side: Side, ids: readonly number[]): number[] =>
  ids.filter((id) => {
    const piece = state.pieces[id];
    // Whoever was taken in this turn was seen.
    return !piece || isSeen(state, side, piece);
  });

export function playSea(job: SeaJob): SeaResult {
  const random = seededRandom(job.seed * 7919 + 13);
  let state = newBattle(job);
  const crossed: [number, number] = [0, 0];
  const landed: [number, number] = [0, 0];
  const met: [number, number] = [0, 0];
  const glimpses: Glimpse[] = [];
  const count: Record<string, number> = {};
  let orders = 0;
  let spent = 0;
  let turns = 0;
  let longest = 0;
  while (!state.end) {
    const { side } = state;
    const started = performance.now();
    const turn = playTurn(state, job.skills[side], random);
    const took = performance.now() - started;
    spent += took;
    turns++;
    longest = Math.max(longest, took);
    orders += turn.orders.length;
    for (const one of turn.orders) {
      const name = one.do === 'use' ? `use ${kindOf(0) && state.pieces.find((piece) => piece?.at === one.from)?.kind}` : one.do;
      count[name] = (count[name] ?? 0) + 1;
      if (one.do === 'land' && landed[side] === 0 && isOver(side, one.to)) landed[side] = state.round;
    }
    const foes = foesOf(state, side);
    const ever = new Set(spotted(state, side, foes));
    if (side === 0) {
      glimpses.push({
        round: state.round,
        map: state.seen[0].reduce((sum, cell) => sum + cell, 0) / CELLS,
        known: state.known[0].filter((cell) => cell !== UNKNOWN).length / CELLS,
        foes: ever.size / Math.max(1, foes.length),
        ever: 0,
      });
    }
    // A scout in the fog that is seen only because it watches somebody.
    const spies = foes.filter((id) => state.pieces[id]?.kind === SCOUT && ever.has(id) && !state.seen[side][state.pieces[id].at]);
    count['spy seen'] = (count['spy seen'] ?? 0) + spies.length;
    // Once more, order by order: every one of them has its own events.
    for (const one of turn.orders) {
      state = play(state, one);
      if (state.side === side) for (const id of spotted(state, side, foes)) ever.add(id);
      for (const { what, kind, owner } of state.happened) if (what === 'hit' && kind === SCOUT && owner !== side) count['scout hit'] = (count['scout hit'] ?? 0) + 1;
      for (const { what } of state.happened) count[`! ${what}`] = (count[`! ${what}`] ?? 0) + 1;
    }
    count['spy hit'] = (count['spy hit'] ?? 0) + spies.filter((id) => !state.pieces[id]).length;
    if (side === 0) (glimpses.at(-1) as Glimpse).ever = ever.size / Math.max(1, foes.length);
    for (const player of [0, 1] as const) {
      if (crossed[player] === 0 && state.pieces.some((piece) => piece?.owner === player && piece.ship === 0 && !isWater(state.terrain[piece.at] as number) && isOver(player, piece.at))) {
        crossed[player] = state.round;
      }
      if (met[player] === 0 && state.memory[player].some(({ id }) => state.pieces[id]?.owner === rivalOf(player))) met[player] = state.round;
    }
  }
  return { ...job, end: state.end, spoils: state.spoils, coins: state.coins, crossed, landed, met, glimpses, count, orders, spent, turns, longest };
}

if (!isMainThread && parentPort) {
  try {
    setPriority(10);
  } catch {
    // Only a courtesy to the other programs.
  }
  const { battles } = workerData as { battles?: SeaJob[] };
  for (const job of battles ?? []) parentPort.postMessage(playSea(job));
}
