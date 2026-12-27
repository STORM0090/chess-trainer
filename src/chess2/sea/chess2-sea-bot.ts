// The worker in which the bot of the big map thinks. It keeps the battle in step with the orders it
// is sent, takes the view of its own side from it (fog.ts) and gives back the orders of a whole turn.

import { seededRandom } from '../../../shared/bot/policy.ts';
import { playTurn, type Skill, type Temper } from './bot.ts';
import { play, type Order } from './play.ts';
import { ordersOf, startOf, type BattleStart } from './record.ts';
import type { State } from './state.ts';

export interface SeaQuestion {
  id: number;
  start: BattleStart;
  orders: string;
  /** Who thinks. */
  who: Skill | Temper;
}
export interface SeaAnswer {
  id: number;
  orders: Order[];
}

/** The battle after the last turn, so a long one is not played through again every time. */
let kept: { key: string; orders: string; state: State } | undefined;

self.onmessage = ({ data }: MessageEvent<SeaQuestion>) => {
  const { id, start, orders, who } = data;
  const key = JSON.stringify(start);
  const goesOn = kept?.key === key && orders.startsWith(kept.orders) ? kept : undefined;
  const state = ordersOf(goesOn ? orders.slice(goesOn.orders.length) : orders).reduce(play, goesOn?.state ?? startOf(start));
  // The same battle and the same place in it give the same numbers, also after a restart of the app.
  const count = orders.split(' ').length;
  const turn = playTurn(state, who, seededRandom(start.seed + count * 7919));
  kept = { key, orders, state };
  self.postMessage({ id, orders: turn.orders } satisfies SeaAnswer);
};
