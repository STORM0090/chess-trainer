// The worker in which the bot thinks, so that the screen never stands still. It gets the list of
// orders and works the position out itself.

import { seededRandom } from '../../shared/bot/policy.ts';
import { chooseOrder, effort, type Level } from './bot.ts';
import { replay } from './game.ts';
import type { Order } from './rules.ts';

export interface BotQuestion {
  id: number;
  banners: number;
  orders: Order[];
  level: Level;
  seed: number;
}

export interface BotAnswer {
  id: number;
  order: Order;
}

/** The longest time for one order. */
const LIMIT_MS = 1000;

self.onmessage = ({ data }: MessageEvent<BotQuestion>) => {
  const spent = effort(LIMIT_MS);
  const duel = replay(data.banners, data.orders);
  // The same game and the same place in it give the same numbers, also after a restart of the app.
  const random = seededRandom(data.seed + data.orders.length * 7919);
  const answer: BotAnswer = { id: data.id, order: chooseOrder(duel, data.level, random, spent).order };
  self.postMessage(answer);
};
