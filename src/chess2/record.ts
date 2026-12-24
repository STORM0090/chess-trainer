// What is kept of a duel: the game that is being played, and one line of the journal for every
// game that has ended. Pure code; storing is in store.ts.

import type { Level } from './bot.ts';
import { BANNER_ROUNDS, newDuel, play, type BannerRound, type Duel } from './game.ts';
import { orderText, parseOrder, type EndKind, type Order, type Side } from './rules.ts';

export type SideChoice = 'lot' | 'white' | 'black';

export interface GameRecord {
  version: 1;
  id: string;
  startedAt: number;
  banners: BannerRound;
  level: Level;
  /** What the player asked for, and what came out of it. */
  choice: SideChoice;
  player: Side;
  /** All chance of the game comes from this number. */
  seed: number;
  /** "e2e4 e7e5 ..." */
  orders: string;
  resigned: boolean;
}

export interface JournalEntry {
  id: string;
  /** When the game ended. */
  at: number;
  level: Level;
  banners: BannerRound;
  player: Side;
  winner: Side;
  end: EndKind;
  /** Why the spoils were counted. */
  by?: 'rounds' | 'repeat' | 'bare';
  round: number;
  spoils: [number, number];
}

export interface Choices {
  level: Level;
  choice: SideChoice;
  banners: BannerRound;
}

/** `chance` gives a number in [0, 1). */
export function newRecord({ level, choice, banners }: Choices, at: number, chance: () => number): GameRecord {
  const seed = Math.floor(chance() * 2 ** 31);
  const lot: Side = chance() < 0.5 ? 0 : 1;
  return {
    version: 1,
    id: `${at.toString(36)}-${seed.toString(36)}`,
    startedAt: at,
    banners,
    level,
    choice,
    player: choice === 'lot' ? lot : choice === 'white' ? 0 : 1,
    seed,
    orders: '',
    resigned: false,
  };
}

export const withOrder = (record: GameRecord, order: Order): GameRecord => ({
  ...record,
  orders: `${record.orders} ${orderText(order)}`.trim(),
});

/** The game of a record. Throws when an order is not legal. */
export function duelOf({ banners, orders, resigned, player }: GameRecord): Duel {
  const duel = ordersOf(orders).reduce(play, newDuel(banners));
  return resigned ? resign(duel, player) : duel;
}

export function resign(duel: Duel, player: Side): Duel {
  return { ...duel, end: { kind: 'resign', winner: player === 0 ? 1 : 0, round: duel.position.round } };
}

export const ordersOf = (orders: string): Order[] =>
  orders.split(' ').filter(Boolean).map((text) => {
    const order = parseOrder(text);
    if (order === undefined) throw new Error(`Not an order: ${text}`);
    return order;
  });

/** A record as it was found in the storage, with its game; undefined when it cannot be read. */
export function readRecord(found: unknown): { record: GameRecord; duel: Duel } | undefined {
  try {
    const record = found as GameRecord;
    if (
      record.version !== 1 ||
      !BANNER_ROUNDS.includes(record.banners) ||
      ![1, 2, 3].includes(record.level) ||
      ![0, 1].includes(record.player)
    ) {
      return undefined;
    }
    return { record, duel: duelOf(record) };
  } catch {
    return undefined;
  }
}

/** The line of the journal for a game that has ended. */
export function entryOf(record: GameRecord, { end, position }: Duel, at: number): JournalEntry {
  if (!end) throw new Error('The game goes on');
  return {
    id: record.id,
    at,
    level: record.level,
    banners: record.banners,
    player: record.player,
    winner: end.winner,
    end: end.kind,
    ...(end.by ? { by: end.by } : {}),
    round: end.round,
    spoils: [position.spoils[0], position.spoils[1]],
  };
}
