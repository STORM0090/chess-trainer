import { describe, expect, it } from 'vitest';
import { newDuel, play } from '../src/chess2/game.ts';
import { journalText, lineText } from '../src/chess2/journal.ts';
import {
  duelOf,
  entryOf,
  newRecord,
  ordersOf,
  readRecord,
  resign,
  withOrder,
  type JournalEntry,
} from '../src/chess2/record.ts';
import { legalOrders, orderText, parseOrder, type Order } from '../src/chess2/rules.ts';
import { c2 } from '../src/i18n/chess2.ru.ts';

const order = (text: string) => parseOrder(text) as Order;
const chances = (...numbers: number[]) => () => numbers.shift() ?? 0;

describe('the record of a duel', () => {
  it('gives the player the colour that was asked for, or draws lots', () => {
    const of = (choice: 'lot' | 'white' | 'black', lot: number) =>
      newRecord({ level: 1, choice, banners: 30 }, 1, chances(0.5, lot)).player;
    expect([of('white', 0.9), of('white', 0.1)]).toEqual([0, 0]);
    expect([of('black', 0.9), of('black', 0.1)]).toEqual([1, 1]);
    expect([of('lot', 0.1), of('lot', 0.9)]).toEqual([0, 1]);
  });

  it('brings back the same position from the list of orders', () => {
    let record = newRecord({ level: 2, choice: 'white', banners: 20 }, 1, chances(0.3, 0.3));
    let duel = newDuel(20);
    for (let n = 0; n < 40; n++) {
      const orders = legalOrders(duel.position);
      const next = orders[(n * 7) % orders.length] as Order;
      record = withOrder(record, next);
      duel = play(duel, next);
      if (duel.end) break;
    }
    const read = readRecord(JSON.parse(JSON.stringify(record)));
    expect(read?.duel.position).toEqual(duel.position);
    expect(read?.duel.seen).toEqual(duel.seen);
    expect(ordersOf(record.orders).map(orderText).join(' ')).toBe(record.orders);
  });

  it('keeps that a game was given up', () => {
    const record = { ...newRecord({ level: 1, choice: 'black', banners: 30 }, 1, chances(0, 0)), orders: 'e2e4', resigned: true };
    expect(duelOf(record).end).toEqual({ kind: 'resign', winner: 0, round: 1 });
  });

  it('refuses what cannot be read instead of failing', () => {
    const good = newRecord({ level: 1, choice: 'white', banners: 30 }, 1, chances(0, 0));
    expect(readRecord(good)).toBeDefined();
    for (const bad of [
      undefined,
      null,
      'text',
      {},
      { ...good, version: 2 },
      { ...good, banners: 25 },
      { ...good, level: 4 },
      { ...good, player: 2 },
      { ...good, orders: 'e2e5' },
      { ...good, orders: 'nonsense' },
      { ...good, orders: 5 },
    ]) {
      expect(readRecord(bad), JSON.stringify(bad)).toBeUndefined();
    }
  });
});

describe('the journal', () => {
  const entry: JournalEntry = {
    id: 'a',
    at: new Date(2026, 11, 24, 18, 5).getTime(),
    level: 3,
    banners: 30,
    player: 1,
    winner: 1,
    end: 'count',
    by: 'repeat',
    round: 41,
    spoils: [9, 12],
  };

  it('takes the end of the game, the round, the winner and the colour of the player', () => {
    const record = newRecord({ level: 3, choice: 'black', banners: 20 }, 5, chances(0.1, 0.1));
    const duel = resign(play(newDuel(20), order('e2e4')), record.player);
    expect(entryOf(record, duel, 99)).toEqual({
      id: record.id,
      at: 99,
      level: 3,
      banners: 20,
      player: 1,
      winner: 0,
      end: 'resign',
      round: 1,
      spoils: [0, 0],
    });
    expect(() => entryOf(record, newDuel(20), 1)).toThrow();
    // After an order of Black the position is already in the next round; the journal has the one of the end.
    const mate = { ...newDuel(20), end: { kind: 'mate', winner: 1, round: 7 } as const };
    expect(entryOf(record, mate, 1)).toMatchObject({ end: 'mate', winner: 1, round: 7 });
  });

  it('writes a line with everything that was asked for, the own spoils first', () => {
    expect(lineText(entry, 3)).toBe(
      '3. 24.12 18:05, бот Хитрец, знамёна с 30, я играл за чёрных: победа, подсчёт (третий повтор), круг 41, добыча 12:9',
    );
    expect(lineText({ ...entry, winner: 0, by: 'rounds' }, 1)).toContain('поражение, подсчёт (после 60 круга)');
  });

  it('has a word for every end', () => {
    expect(c2.journal.ends).toEqual({
      mate: 'мат',
      bare: 'голый король',
      banner: 'знамя',
      count: 'подсчёт',
      resign: 'сдача',
    });
  });

  it('sums the games up', () => {
    const { by: _, ...rest } = entry;
    const text = journalText([entry, { ...rest, id: 'b', end: 'mate', winner: 0, round: 20 }], 'abc1234');
    expect(text.split('\n')).toHaveLength(4);
    expect(text).toContain('Дуэль Chess 2, сборка abc1234, партий: 2');
    expect(text).toContain('Побед: 1 из 2.');
    expect(text).toMatch(/мат 1, подсчёт 1/);
  });
});
