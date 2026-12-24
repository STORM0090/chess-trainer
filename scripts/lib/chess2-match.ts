// One duel of Chess 2 between two bots, and the worker that plays a list of them.

import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { setPriority } from 'node:os';
import { seededRandom } from '../../shared/bot/policy.ts';
import { chooseOrder, effort, type Level } from '../../src/chess2/bot.ts';
import { follow, newDuel } from '../../src/chess2/game.ts';
import type { End, Side } from '../../src/chess2/rules.ts';

export interface DuelJob {
  id: number;
  bannersFrom: number;
  /** White's bot and Black's. */
  levels: [Level, Level];
  seed: number;
}

export interface DuelResult extends DuelJob {
  end: End;
  spoils: [number, number];
  orders: number;
  /** Milliseconds for one order: the sum over the game and the longest. */
  spent: number;
  longest: number;
}

export function playDuel(job: DuelJob): DuelResult {
  const random = seededRandom(job.seed);
  let duel = newDuel(job.bannersFrom);
  let spent = 0;
  let longest = 0;
  while (!duel.end) {
    const started = performance.now();
    const { order } = chooseOrder(duel, job.levels[duel.position.side], random, effort());
    const took = performance.now() - started;
    spent += took;
    longest = Math.max(longest, took);
    duel = follow(duel, order);
  }
  const [white, black] = duel.position.spoils;
  return { ...job, end: duel.end, spoils: [white, black], orders: duel.orders.length, spent, longest };
}

export const winnerLevel = ({ levels, end }: DuelResult): Level => levels[end.winner as Side];

if (!isMainThread && parentPort) {
  try {
    setPriority(10);
  } catch {
    // Only a courtesy to the other programs.
  }
  const { duels } = workerData as { duels?: DuelJob[] };
  for (const job of duels ?? []) parentPort.postMessage(playDuel(job));
}
