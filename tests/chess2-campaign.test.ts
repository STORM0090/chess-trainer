// What is open in the campaign, and how its battles are kept.

import { describe, expect, it } from 'vitest';
import { siegeText } from '../src/chess2/sea/ui/words';
import { seededRandom } from '../shared/bot/policy.ts';
import { CLASSIC, withOfficer } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { isOpen, lastArmy, mayBeEasier, mayGo, openVariations, progressOf } from '../src/chess2/sea/campaign.ts';
import { PETREL, SIREN } from '../src/chess2/sea/kinds.ts';
import { levelOf, type Level } from '../src/chess2/sea/levels/index.ts';
import { giveUp } from '../src/chess2/sea/play.ts';
import { beginningOf, botOf, entryOf, isOfLevel, levelEntryOf, newLevelRecord, newRecord, readLevelRecord, readRecord, startOf, withOrders, type LevelEntry, type LevelRecord } from '../src/chess2/sea/record.ts';
import { clone, type State } from '../src/chess2/sea/state.ts';
import { campaign } from '../src/i18n/chess2-campaign.ru.ts';
import { journalText } from '../src/chess2/sea/ui/words.ts';

const level = levelOf(1) as Level;
const fresh = (easy = false, army = CLASSIC): LevelRecord => newLevelRecord(level, army, easy, 1_800_000_000_000, seededRandom(7));
const entry = (number: number, won: boolean, more: Partial<LevelEntry> = {}): LevelEntry => ({
  id: `${number} ${won} ${Math.random()}`, at: 0, won, end: 'castle', round: 12, spoils: [5, 3], army: CLASSIC, foe: CLASSIC, rules: 7, spent: 60_000, level: number, easy: false, medal: false, ...more,
});

describe('progress in the campaign', () => {
  it('begins with one open level and no variation', () => {
    const progress = progressOf([]);
    expect([1, 2, 7].map((number) => isOpen(progress, number))).toEqual([true, false, false]);
    expect(openVariations(progress)).toEqual([]);
    expect(mayGo(progress, CLASSIC)).toBe(true);
    expect(mayGo(progress, withOfficer(CLASSIC, 1, PETREL))).toBe(false);
  });

  it('opens the next level and a variation with a victory, and a later defeat takes nothing away', () => {
    const progress = progressOf([entry(1, false), entry(1, true, { medal: true }), entry(1, false)]);
    expect([1, 2, 3].map((number) => isOpen(progress, number))).toEqual([true, true, false]);
    expect(openVariations(progress)).toEqual([PETREL]);
    expect([...progress.medals]).toEqual([1]);
    expect(mayGo(progress, withOfficer(CLASSIC, 1, PETREL))).toBe(true);
    // One for free, and only of those that were won.
    expect(mayGo(progress, withOfficer(withOfficer(CLASSIC, 1, PETREL), 4, PETREL))).toBe(false);
    expect(mayGo(progress, withOfficer(CLASSIC, 1, SIREN))).toBe(false);
  });

  it('offers the easier bot after two defeats in a row, until the level is won', () => {
    const defeats = [entry(1, false), entry(1, false)];
    expect(mayBeEasier(progressOf(defeats.slice(1)), 1)).toBe(false);
    expect(mayBeEasier(progressOf(defeats), 1)).toBe(true);
    expect(mayBeEasier(progressOf(defeats), 2)).toBe(false);
    expect(mayBeEasier(progressOf([...defeats, entry(1, false, { easy: true })]), 1)).toBe(true);
    expect(mayBeEasier(progressOf([...defeats, entry(1, true, { easy: true })]), 1)).toBe(false);
    // A victory over the easier bot counts.
    expect(isOpen(progressOf([...defeats, entry(1, true, { easy: true })]), 2)).toBe(true);
  });

  it('takes the army of the last battle again', () => {
    const army = withOfficer(CLASSIC, 4, PETREL);
    const entries = [entry(1, true), entry(1, true, { army })];
    expect(lastArmy(progressOf(entries), entries)).toEqual(army);
    expect(lastArmy(progressOf([]), [])).toEqual(CLASSIC);
  });
});

describe('a battle of the campaign in the storage', () => {
  it('goes on where it was, with its level and its strength', () => {
    let record = fresh(true);
    let state = startOf(beginningOf(record));
    for (let turn = 0; turn < 6; turn++) {
      const { orders, state: next } = playTurn(state, 2, seededRandom(turn));
      record = withOrders(record, orders, 1000);
      state = next;
    }
    const read = readLevelRecord(structuredClone(record));
    expect(read?.state).toEqual(state);
    expect(read?.record).toEqual(record);
    expect(botOf(record)).toBe(level.easier);
    expect(botOf(fresh())).toBe(level.bot);
  });

  it('is not read when the level has changed since, or when it is no battle of a level', () => {
    const record = fresh();
    expect(readLevelRecord({ ...record, edition: record.edition + 1 })).toBeUndefined();
    expect(readLevelRecord({ ...record, level: 9 })).toBeUndefined();
    expect(readLevelRecord({ ...record, orders: 'go:a1-a2' })).toBeUndefined();
    const big = newRecord({ skill: 2, beast: true, army: CLASSIC }, 1_800_000_000_000, seededRandom(3));
    expect(readLevelRecord(big)).toBeUndefined();
    expect(readRecord(record)).toBeUndefined();
    expect(readRecord(big)?.record).toEqual(big);
  });

  it('gives a medal only for a victory', () => {
    const record = fresh();
    const over = (winner: 0 | 1, isDriven: boolean): State => {
      const state = clone(startOf(beginningOf(record)));
      state.end = { kind: 'castle', winner, round: 14 };
      if (isDriven) state.beast = undefined;
      return state;
    };
    expect([over(0, true), over(0, false), over(1, true)].map((state) => levelEntryOf(record, state, 1).medal)).toEqual([true, false, false]);
    const given = levelEntryOf({ ...record, resigned: true }, giveUp(startOf(beginningOf(record)), 0), 5);
    expect(given).toMatchObject({ level: 1, easy: false, won: false, end: 'resign', at: 5 });
    expect(isOfLevel(given)).toBe(true);
    const big = newRecord({ skill: 2, beast: true, army: CLASSIC }, 1, seededRandom(3));
    expect(isOfLevel(entryOf(big, giveUp(startOf(beginningOf(big)), 0), 5))).toBe(false);
  });

  it('is told in the journal with its level', () => {
    const text = journalText([entry(1, false), entry(1, true, { easy: true, medal: true })], campaign.journal.head, 'abc');
    expect(text).toContain('Поход Chess 2, сборка abc, битв: 2');
    expect(text).toMatch(/уровень 1: поражение/);
    expect(text).toMatch(/уровень 1 полегче: победа.*, медаль\./);
    expect(text).not.toMatch(/[{}]|undefined/);
  });
});

describe('the texts of the campaign', () => {
  it('has all of them for every level that can be played', () => {
    for (let number = 1; number <= 7; number++) {
      const words = campaign.levels[number];
      expect(words?.name).toBeTruthy();
      expect(words?.fresh).toBeTruthy();
      if (levelOf(number)) expect([words?.danger, words?.advice, words?.medal].every(Boolean)).toBe(true);
    }
  });
});

describe('a castle that is held', () => {
  it('is told in turns in a row, which nobody takes for pieces', () => {
    expect(siegeText(0, 1)).toBe('Вы держите замок врага уже 1 ход. Продержитесь ещё 2 хода подряд, и победа.');
    expect(siegeText(0, 2)).toBe('Вы держите замок врага уже 2 хода подряд. Продержитесь ещё 1 ход, и победа.');
    expect(siegeText(1, 1)).toBe('Враг держит ваш замок уже 1 ход. Ещё 2 хода подряд, и он победит! Выбейте его.');
    expect(siegeText(1, 2)).toBe('Враг держит ваш замок уже 2 хода подряд. Ещё 1 ход, и он победит! Выбейте его.');
  });
});
