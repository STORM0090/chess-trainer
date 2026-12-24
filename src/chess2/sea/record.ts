// What is kept of a battle on the big map: the lot, the armies and the list of orders. The position
// is always worked out again. Pure code; storing is in store.ts.

import { seededRandom } from '../../../shared/bot/policy.ts';
import { isArmy, randomArmy, type Army } from './army.ts';
import { SKILLS, type Skill } from './bot.ts';
import { giveUp, newBattle, orderText, parseOrder, play, type Order } from './play.ts';
import type { EndKind, State } from './state.ts';

/** It grows with every change of the rules: an older battle would go another way. */
const VERSION = 4;

export interface SeaRecord {
  version: 4;
  id: string;
  startedAt: number;
  seed: number;
  skill: Skill;
  /** The kraken is on the side of the bot. */
  beast: boolean;
  army: number[];
  /** "go:j6-j9 end ..." of both sides. */
  orders: string;
  resigned: boolean;
  /** Milliseconds the player has spent at the board. */
  spent: number;
}

export interface SeaEntry {
  id: string;
  /** When the battle ended. */
  at: number;
  skill: Skill;
  beast: boolean;
  won: boolean;
  end: EndKind;
  round: number;
  /** The player's and the bot's. */
  spoils: [number, number];
  army: number[];
  foe: number[];
  spent: number;
}

export interface SeaChoices {
  skill: Skill;
  beast: boolean;
  army: number[];
}

/**
 * The army of the bot comes from the lot of the battle, so it is not written down anywhere. It has as
 * many points as the player's, with the kraken too: in the matches the blows on its head make up for it.
 */
export const foeArmy = (seed: number): number[] => randomArmy(seededRandom(seed * 31 + 5));

export function newRecord({ skill, beast, army }: SeaChoices, at: number, chance: () => number): SeaRecord {
  const seed = Math.floor(chance() * 2 ** 30);
  return {
    version: VERSION,
    id: `${at.toString(36)}-${seed.toString(36)}`,
    startedAt: at,
    seed,
    skill,
    beast,
    army: [...army],
    orders: '',
    resigned: false,
    spent: 0,
  };
}

export type BattleStart = Pick<SeaRecord, 'seed' | 'army' | 'beast'>;

export const startOf = ({ seed, army, beast }: BattleStart): State =>
  newBattle({ seed, armies: [army, foeArmy(seed)], raids: true, beast });

export const ordersOf = (orders: string): Order[] =>
  orders
    .split(' ')
    .filter(Boolean)
    .map((text) => {
      const order = parseOrder(text);
      if (!order) throw new Error(`Not an order: ${text}`);
      return order;
    });

export const withOrders = (record: SeaRecord, orders: readonly Order[], spent = 0): SeaRecord => ({
  ...record,
  orders: [record.orders, ...orders.map(orderText)].filter(Boolean).join(' '),
  spent: record.spent + spent,
});

/** The battle of a record. Throws when an order in it is not possible. */
export function battleOf(record: Pick<SeaRecord, 'seed' | 'army' | 'beast' | 'orders' | 'resigned'>): State {
  const state = ordersOf(record.orders).reduce(play, startOf(record));
  return record.resigned ? giveUp(state, 0) : state;
}

/** A record as it was found in the storage, with its battle; undefined when it cannot be read. */
export function readRecord(found: unknown, budget?: number): { record: SeaRecord; state: State } | undefined {
  try {
    const record = found as SeaRecord;
    if (record.version !== VERSION || !SKILLS.includes(record.skill) || !isArmy(record.army as Army, budget)) return undefined;
    return { record: { ...record, spent: record.spent || 0 }, state: battleOf(record) };
  } catch {
    return undefined;
  }
}

export function entryOf(record: SeaRecord, { end, spoils }: State, at: number): SeaEntry {
  if (!end) throw new Error('The battle goes on');
  return {
    id: record.id,
    at,
    skill: record.skill,
    beast: record.beast,
    won: end.winner === 0,
    end: end.kind,
    round: end.round,
    spoils: [spoils[0], spoils[1]],
    army: record.army,
    foe: foeArmy(record.seed),
    spent: record.spent,
  };
}
