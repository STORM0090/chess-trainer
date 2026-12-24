import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { FLEET_ARMY, READY, READY_NAMES, isArmy, randomArmy, type Army } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { FOR_HIRE, KING, PIRATE, PIRATE_SHIP } from '../src/chess2/sea/kinds.ts';
import { battleOf, entryOf, newRecord, ordersOf, readRecord, startOf, withOrders, type SeaEntry } from '../src/chess2/sea/record.ts';
import { orderText } from '../src/chess2/sea/play.ts';
import { centred, cellUnder, hold, isInSight, smallest, zoom } from '../src/chess2/sea/ui/camera.ts';
import { HEIGHT, WIDTH, cellNamed } from '../src/chess2/sea/map.ts';
import { sea } from '../src/i18n/chess2-sea.ru.ts';

const choices = { skill: 2, beast: false, army: [...FLEET_ARMY] } as const;
const fresh = () => newRecord({ ...choices, army: [...choices.army] }, 1_800_000_000_000, seededRandom(4));

/** A record after some turns of both sides. */
function played(turns: number) {
  let record = fresh();
  let state = startOf(record);
  for (let turn = 0; turn < turns && !state.end; turn++) {
    const next = playTurn(state, 1, seededRandom(turn));
    record = withOrders(record, next.orders, 1000);
    state = next.state;
  }
  return { record, state };
}

describe('the record of a battle on the big map', () => {
  it('brings back the same battle from the list of orders', () => {
    const { record, state } = played(12);
    const read = readRecord(JSON.parse(JSON.stringify(record)));
    expect(read?.record).toEqual(record);
    expect(read?.state).toEqual(state);
    expect(ordersOf(record.orders).map(orderText).join(' ')).toBe(record.orders);
    expect(record.spent).toBe(12_000);
  });

  it('keeps that a battle was given up', () => {
    expect(battleOf({ ...fresh(), resigned: true }).end).toEqual({ kind: 'resign', winner: 1, round: 1 });
  });

  it('refuses what cannot be read instead of failing', () => {
    const good = fresh();
    expect(readRecord(good)).toBeDefined();
    for (const bad of [undefined, null, 'text', {}, { ...good, version: 1 }, { ...good, skill: 4 }, { ...good, army: [KING] }, { ...good, army: [99] }, { ...good, orders: 'go:a1-a2' }, { ...good, orders: 'e2e4' }]) {
      expect(readRecord(bad)).toBeUndefined();
    }
  });

  it('writes a line of the journal only for a battle that has ended', () => {
    const { record } = played(2);
    expect(() => entryOf(record, battleOf(record), 1)).toThrow('goes on');
    const given = { ...record, resigned: true };
    expect(entryOf(given, battleOf(given), 5)).toMatchObject({ id: record.id, at: 5, won: false, end: 'resign', round: 2, spent: 2000 } satisfies Partial<SeaEntry>);
  });
});

describe('the camera', () => {
  const room = { width: 360, height: 540 };
  it('never leaves the map', () => {
    for (const camera of [{ x: -5, y: -5, size: 44 }, { x: 90, y: 90, size: 44 }, { x: 3, y: 3, size: 500 }]) {
      const { x, y, size } = hold(camera, room);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + room.width / size).toBeLessThanOrEqual(WIDTH);
      expect(y + room.height / size).toBeLessThanOrEqual(HEIGHT);
    }
  });

  it('shows the whole map when it is far away, in the middle', () => {
    const far = zoom({ x: 5, y: 5, size: 44 }, room, 0.001, 0, 0);
    expect(far.size).toBe(smallest(room));
    expect(far.x * 2 + WIDTH).toBeCloseTo(room.width / far.size);
  });

  it('keeps the spot under the fingers', () => {
    const before = { x: 6, y: 9, size: 44 };
    const after = zoom(before, room, 1.4, 180, 270);
    expect(after.x + 180 / after.size).toBeCloseTo(before.x + 180 / before.size);
    expect(after.y + 270 / after.size).toBeCloseTo(before.y + 270 / before.size);
  });

  it('finds the cell that was touched', () => {
    const cell = cellNamed('k12');
    const camera = centred({ x: 0, y: 0, size: 44 }, room, cell);
    expect(cellUnder(camera, room.width / 2, room.height / 2)).toBe(cell);
    expect(isInSight(camera, room, cell)).toBe(true);
    expect(isInSight(camera, room, cellNamed('a25'))).toBe(false);
    expect(cellUnder({ x: -1, y: 0, size: 44 }, 10, 10)).toBe(-1);
  });
});

describe('the armies', () => {
  it('ready and random ones keep to the rules', () => {
    for (const name of READY_NAMES) expect(isArmy(READY[name] as Army)).toBe(true);
    expect(isArmy(FLEET_ARMY)).toBe(true);
    for (let seed = 1; seed < 60; seed++) expect(isArmy(randomArmy(seededRandom(seed)))).toBe(true);
  });
});

it('has a name and a help text for every piece that can be met', () => {
  for (const kind of [KING, ...FOR_HIRE, PIRATE, PIRATE_SHIP]) {
    expect(sea.pieces[kind], `name of ${kind}`).toBeTruthy();
    expect(sea.help[kind], `help of ${kind}`).toBeTruthy();
  }
  expect(viewFor(startOf(fresh()), 0).pieces.filter((piece) => piece?.owner === 1)).toEqual([]);
});
