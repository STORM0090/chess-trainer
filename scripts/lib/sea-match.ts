// One battle on the big map between two bots, and the worker that plays a list of them.

import { setPriority } from 'node:os';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { seededRandom } from '../../shared/bot/policy.ts';
import { playTurn, type Skill } from '../../src/chess2/sea/bot.ts';
import { kindOf } from '../../src/chess2/sea/kinds.ts';
import { isWater, rivalOf, type End, type Side } from '../../src/chess2/sea/state.ts';
import { newBattle, play } from '../../src/chess2/sea/play.ts';
import { yOf } from '../../src/chess2/sea/map.ts';

export interface SeaJob {
  id: number;
  seed: number;
  skills: [Skill, Skill];
  armies: [number[], number[]];
  raids: boolean;
  beast: boolean;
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

export function playSea(job: SeaJob): SeaResult {
  const random = seededRandom(job.seed * 7919 + 13);
  let state = newBattle(job);
  const crossed: [number, number] = [0, 0];
  const landed: [number, number] = [0, 0];
  const met: [number, number] = [0, 0];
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
    // Once more, order by order: every one of them has its own events.
    for (const one of turn.orders) {
      state = play(state, one);
      for (const { what } of state.happened) count[`! ${what}`] = (count[`! ${what}`] ?? 0) + 1;
    }
    for (const player of [0, 1] as const) {
      if (crossed[player] === 0 && state.pieces.some((piece) => piece?.owner === player && piece.ship === 0 && !isWater(state.terrain[piece.at] as number) && isOver(player, piece.at))) {
        crossed[player] = state.round;
      }
      if (met[player] === 0 && state.memory[player].some(({ id }) => state.pieces[id]?.owner === rivalOf(player))) met[player] = state.round;
    }
  }
  return { ...job, end: state.end, spoils: state.spoils, coins: state.coins, crossed, landed, met, count, orders, spent, turns, longest };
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
