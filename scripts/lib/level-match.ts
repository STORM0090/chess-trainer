// One battle on a level of the campaign between a stand-in for the player and the bot of the level, and the worker
// that plays a list of them.

import { setPriority } from 'node:os';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { seededRandom } from '../../shared/bot/policy.ts';
import { CLASSIC } from '../../src/chess2/sea/army.ts';
import { playTurn, type Skill, type Temper } from '../../src/chess2/sea/bot.ts';
import { shown } from '../../src/chess2/sea/fog.ts';
import { levelOf, type Level } from '../../src/chess2/sea/levels/index.ts';
import { distance, kingCell } from '../../src/chess2/sea/map.ts';
import { newBattle, play } from '../../src/chess2/sea/play.ts';
import type { End } from '../../src/chess2/sea/state.ts';

export interface LevelJob {
  seed: number;
  level: number;
  /** Who plays for the player. */
  stand: Skill | Temper;
  easy: boolean;
  /** Another share of whims for the easier bot than the level has. */
  whims?: number;
  /** Whether the trump of the level is there. */
  trump: boolean;
}

export interface LevelResult {
  end: End;
  /** Orders of the player, and those of the bot that the player has noticed. */
  orders: number;
  noticed: number;
  /** The first round in which somebody went ashore near the castle of the bot, 0 for never. */
  landed: number;
  /** Times the kraken came up and struck, points of the player it dragged down, the round in which it was beaten for good. */
  surfaced: number;
  struck: number;
  prey: number;
  beaten: number;
  medal: boolean;
  /** Milliseconds for a turn: all together, how many, and the longest. */
  spent: number;
  turns: number;
  longest: number;
}

export function playLevel({ seed, level: number, stand, easy, whims, trump }: LevelJob): LevelResult {
  const level = levelOf(number) as Level;
  const foe = easy ? { ...level.easier, ...(whims === undefined ? {} : { whims }) } : level.bot;
  const random = seededRandom(seed * 7919 + 13);
  let state = newBattle({ seed, armies: [CLASSIC, level.foe], raids: false, beast: trump, field: level });
  const result = { orders: 0, noticed: 0, landed: 0, surfaced: 0, struck: 0, prey: 0, beaten: 0, spent: 0, turns: 0, longest: 0 };
  while (!state.end) {
    const { side } = state;
    const started = performance.now();
    const { orders } = playTurn(state, side === 0 ? stand : foe, random);
    const took = performance.now() - started;
    result.spent += took;
    result.turns++;
    result.longest = Math.max(result.longest, took);
    for (const one of orders) {
      const after = play(state, one);
      if (side === 0) result.orders++;
      else if (shown(state, after, 0).length > 0) result.noticed++;
      if (side === 0 && one.do === 'land' && result.landed === 0 && distance(one.to, kingCell(state.map, 1)) <= 4) result.landed = state.round;
      for (const { what } of after.happened) {
        if (what === 'surface') result.surfaced++;
        if (what === 'strike') {
          result.struck++;
          result.prey += after.spoils[1] - state.spoils[1];
        }
      }
      if (state.beast && !after.beast) result.beaten = state.round;
      state = after;
    }
  }
  return { ...result, end: state.end, medal: trump && state.end.winner === 0 && level.medal(state) };
}

if (!isMainThread && parentPort) {
  try {
    setPriority(10);
  } catch {
    // Only a courtesy to the other programs.
  }
  const { levels } = workerData as { levels?: LevelJob[] };
  for (const job of levels ?? []) parentPort.postMessage(playLevel(job));
}
