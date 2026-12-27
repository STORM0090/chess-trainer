// What is kept of a battle on the big map or on a level of the campaign: the lot, the armies and the list of
// orders. The position is always worked out again. Pure code; storing is in store.ts.

import { seededRandom } from '../../../shared/bot/policy.ts';
import { isArmy, randomArmy, variationsOf, type Army } from './army.ts';
import { SKILLS, type Skill, type Temper } from './bot.ts';
import { levelOf, type Level } from './levels/index.ts';
import { giveUp, newBattle, orderText, parseOrder, play, type Order } from './play.ts';
import type { EndKind, State } from './state.ts';

/** It grows with every change of the rules: an older battle would go another way. */
const VERSION = 7;
/** Variations a player may take into a battle of the campaign. */
export const FREE_VARIATIONS = 1;

interface Kept {
  version: 7;
  id: string;
  startedAt: number;
  seed: number;
  army: Army;
  /** "go:j6-j9 end ..." of both sides. */
  orders: string;
  resigned: boolean;
  /** Milliseconds the player has spent at the board. */
  spent: number;
}
/** A battle on the big map. */
export interface SeaRecord extends Kept {
  skill: Skill;
  /** The kraken is on the side of the bot. */
  beast: boolean;
}
/** A battle of the campaign. */
export interface LevelRecord extends Kept {
  level: number;
  /** That of the level when the battle began. */
  edition: number;
  /** The bot errs more. */
  easy: boolean;
}
export type AnyRecord = SeaRecord | LevelRecord;

interface Ended {
  id: string;
  /** When the battle ended. */
  at: number;
  won: boolean;
  end: EndKind;
  round: number;
  /** The player's and the bot's. */
  spoils: [number, number];
  /** The officers of both sides; in battles of the older rules, which have no `rules`, the whole armies. */
  army: Army;
  foe: Army;
  rules?: number;
  spent: number;
}
export interface SeaEntry extends Ended {
  skill: Skill;
  beast: boolean;
}
export interface LevelEntry extends Ended {
  level: number;
  easy: boolean;
  /** The special task of the level was done, and the battle was won. */
  medal: boolean;
}
export type AnyEntry = SeaEntry | LevelEntry;
export const isOfLevel = <Any extends AnyRecord | AnyEntry>(one: Any): one is Extract<Any, { level: number }> => 'level' in one;

export interface SeaChoices {
  skill: Skill;
  beast: boolean;
  army: Army;
}

/** The army of the bot comes from the lot of the battle, so it is not written down anywhere. */
export const foeArmy = (seed: number): number[] => randomArmy(seededRandom(seed * 31 + 5));

function newKept(army: Army, at: number, chance: () => number): Kept {
  const seed = Math.floor(chance() * 2 ** 30);
  return { version: VERSION, id: `${at.toString(36)}-${seed.toString(36)}`, startedAt: at, seed, army: [...army], orders: '', resigned: false, spent: 0 };
}
export const newRecord = ({ skill, beast, army }: SeaChoices, at: number, chance: () => number): SeaRecord => ({ ...newKept(army, at, chance), skill, beast });
export const newLevelRecord = ({ number, edition }: Level, army: Army, easy: boolean, at: number, chance: () => number): LevelRecord => ({
  ...newKept(army, at, chance),
  level: number,
  edition,
  easy,
});

/** What decides how a battle begins. */
export type BattleStart = Pick<Kept, 'seed' | 'army'> & ({ beast: boolean } | { level: number });
export const beginningOf = (record: AnyRecord): BattleStart => {
  const { seed, army } = record;
  return isOfLevel(record) ? { seed, army, level: record.level } : { seed, army, beast: record.beast };
};

/** The level of a record. Throws when there is none of that number. */
function levelAt(number: number): Level {
  const level = levelOf(number);
  if (!level) throw new Error(`No level ${number}`);
  return level;
}

export function startOf(start: BattleStart): State {
  const { seed, army } = start;
  if (!('level' in start)) return newBattle({ seed, armies: [army, foeArmy(seed)], raids: true, beast: start.beast });
  const level = levelAt(start.level);
  return newBattle({ seed, armies: [army, level.foe], raids: false, beast: true, field: level });
}

/** Against whom a battle goes. */
export function botOf(record: AnyRecord): Skill | Temper {
  if (!isOfLevel(record)) return record.skill;
  const { bot, easier } = levelAt(record.level);
  return record.easy ? easier : bot;
}

export const ordersOf = (orders: string): Order[] =>
  orders
    .split(' ')
    .filter(Boolean)
    .map((text) => {
      const order = parseOrder(text);
      if (!order) throw new Error(`Not an order: ${text}`);
      return order;
    });

export const withOrders = <Any extends AnyRecord>(record: Any, orders: readonly Order[], spent = 0): Any => ({
  ...record,
  orders: [record.orders, ...orders.map(orderText)].filter(Boolean).join(' '),
  spent: record.spent + spent,
});

/** The battle of a record. Throws when an order in it is not possible. */
export function battleOf(record: BattleStart & Pick<Kept, 'orders' | 'resigned'>): State {
  const state = ordersOf(record.orders).reduce(play, startOf(record));
  return record.resigned ? giveUp(state, 0) : state;
}

/** The battle of a record from the storage, when it is one of these rules; undefined when it cannot be read. */
function read<Any extends AnyRecord>(found: unknown, isGood: (record: Any) => boolean): { record: Any; state: State } | undefined {
  try {
    const record = found as Any;
    if (record.version !== VERSION || !isArmy(record.army) || !isGood(record)) return undefined;
    return { record: { ...record, spent: record.spent || 0 }, state: battleOf(record) };
  } catch {
    return undefined;
  }
}
export const readRecord = (found: unknown) => read<SeaRecord>(found, (record) => !isOfLevel(record) && SKILLS.includes(record.skill));
export const readLevelRecord = (found: unknown) =>
  read<LevelRecord>(found, ({ level, edition, army, easy }) => levelOf(level)?.edition === edition && typeof easy === 'boolean' && variationsOf(army).length <= FREE_VARIATIONS);

function endedOf(record: AnyRecord, foe: Army, { end, spoils }: State, at: number): Ended {
  if (!end) throw new Error('The battle goes on');
  return {
    id: record.id,
    at,
    won: end.winner === 0,
    end: end.kind,
    round: end.round,
    spoils: [spoils[0], spoils[1]],
    army: record.army,
    foe,
    rules: VERSION,
    spent: record.spent,
  };
}

export const entryOf = (record: SeaRecord, state: State, at: number): SeaEntry => ({
  ...endedOf(record, foeArmy(record.seed), state, at),
  skill: record.skill,
  beast: record.beast,
});

export function levelEntryOf(record: LevelRecord, state: State, at: number): LevelEntry {
  const { number, foe, medal } = levelAt(record.level);
  const ended = endedOf(record, foe, state, at);
  return { ...ended, level: number, easy: record.easy, medal: ended.won && medal(state) };
}
