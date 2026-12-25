import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { CLASSIC, MOST_VARIATIONS, choicesFor, isArmy, lineUp, randomArmy, variationsOf, withOfficer } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { ALL_VARIATIONS, BASTION, BISHOP, FRIGATE, FROST, KING, KNIGHT, KRAKEN, PAWN, PETREL, PIRATE, PIRATE_SHIP, QUEEN, ROOK, THUNDERER, baseOf, priceOf } from '../src/chess2/sea/kinds.ts';
import { battleOf, entryOf, newRecord, ordersOf, readRecord, startOf, withOrders, type SeaEntry } from '../src/chess2/sea/record.ts';
import { orderText } from '../src/chess2/sea/play.ts';
import { centred, cellUnder, hold, isInSight, smallest, zoom, type Camera } from '../src/chess2/sea/ui/camera.ts';
import { CELLS, HEIGHT, WIDTH, cellNamed, nameOf, xOf, yOf } from '../src/chess2/sea/map.ts';
import { armyText, lineText } from '../src/chess2/sea/ui/words.ts';
import { sea } from '../src/i18n/chess2-sea.ru.ts';

const ARMY = [BASTION, PETREL, BISHOP, FROST, KNIGHT, ROOK];
const fresh = () => newRecord({ skill: 2, beast: false, army: ARMY }, 1_800_000_000_000, seededRandom(4));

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
    for (const bad of [undefined, null, 'text', {}, { ...good, version: 5 }, { ...good, skill: 4 }, { ...good, army: [KING] }, { ...good, army: [99] }, { ...good, army: [...CLASSIC].reverse().slice(1) }, { ...good, orders: 'go:a1-a2' }, { ...good, orders: 'e2e4' }]) {
      expect(readRecord(bad)).toBeUndefined();
    }
  });

  it('writes a line of the journal only for a battle that has ended', () => {
    const { record } = played(2);
    expect(() => entryOf(record, battleOf(record), 1)).toThrow('goes on');
    const given = { ...record, resigned: true };
    expect(entryOf(given, battleOf(given), 5)).toMatchObject({ id: record.id, at: 5, won: false, end: 'resign', round: 2, spent: 2000, rules: 6 } satisfies Partial<SeaEntry>);
  });
});

describe('the camera', () => {
  const room = { width: 360, height: 540, covered: 0 };
  // The S24 Ultra: the small map and the buttons lie over the right edge.
  const phone = { width: 384, height: 556, covered: 92 };
  const sizes = [smallest(phone), 21, 24, 32.6, 44, 59, 84];
  const isFree = ({ x, y, size }: Camera, cell: number) =>
    xOf(cell) >= x - 1e-9 &&
    yOf(cell) >= y - 1e-9 &&
    (xOf(cell) + 1 - x) * size <= phone.width - phone.covered + 1e-6 &&
    (yOf(cell) + 1 - y) * size <= phone.height + 1e-6;

  it('brings every cell out from under the small map and the buttons, from near and from far', () => {
    for (const size of sizes) {
      const hidden = Array.from({ length: CELLS }, (_, cell) => cell).filter((cell) => {
        // As far as a finger can push the map without losing the cell on the other side.
        const pushed = hold({ size, x: Math.min(xOf(cell), 90), y: yOf(cell) }, phone);
        return !isFree(pushed, cell);
      });
      expect(hidden.map(nameOf), `cells of ${size} pixels`).toEqual([]);
    }
  });

  it('goes no farther past the edge than that, and not at all on the other sides', () => {
    for (const size of sizes) {
      const { x, y } = hold({ size, x: 90, y: 90 }, phone);
      expect((WIDTH - x) * size).toBeCloseTo(phone.width - phone.covered);
      expect(y).toBe(hold({ size, x: 90, y: 90 }, { ...phone, covered: 0 }).y);
      expect(hold({ size, x: -90, y: -90 }, phone)).toEqual(hold({ size, x: -90, y: -90 }, { ...phone, covered: 0 }));
    }
  });

  it('looks past the edge only at a cell that would be hidden', () => {
    const from = { x: 0, y: 0, size: 44 };
    for (const name of ['s25', 't25', 's24', 't24', 't1', 't2', 't3']) expect(isFree(centred(from, phone, cellNamed(name)), cellNamed(name)), name).toBe(true);
    expect(centred(from, phone, cellNamed('q12')).x).toBeCloseTo(WIDTH - phone.width / 44);
    expect(centred(from, phone, cellNamed('j2'))).toEqual(centred(from, { ...phone, covered: 0 }, cellNamed('j2')));
  });

  it('stays past the edge when the map comes closer, and ends with the whole map when it goes away', () => {
    const pushed = hold({ size: 32, x: 90, y: 90 }, phone);
    const closer = zoom(pushed, phone, 1.35, phone.width - phone.covered, 300);
    expect(closer.x + (phone.width - phone.covered) / closer.size).toBeCloseTo(WIDTH);
    let away: Camera = pushed;
    for (let n = 0; n < 4; n++) away = zoom(away, phone, 1 / 1.35, phone.width / 2, phone.height / 2);
    expect(away.size).toBe(smallest(phone));
    expect(away.x).toBeCloseTo(0);
    // From where the map was not pushed nothing is different.
    const usual = { size: 44, x: 6, y: 9 };
    for (const times of [0.7, 1.35]) expect(zoom(usual, phone, times, 192, 278)).toEqual(zoom(usual, { ...phone, covered: 0 }, times, 192, 278));
  });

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

describe('the army', () => {
  it('stands like on a chess board, with a frigate by the dock', () => {
    const stands = lineUp(CLASSIC);
    const row = (y: number) => stands.filter((one) => one.y === y).sort((a, b) => a.x - b.x).map(({ kind }) => kind);
    expect(row(19)).toEqual([ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK]);
    expect(row(18)).toEqual(Array(8).fill(PAWN));
    expect(stands.filter(({ kind }) => kind === FRIGATE)).toHaveLength(1);
    expect(stands).toHaveLength(17);
    const { pieces, map } = startOf(fresh());
    for (const side of [0, 1] as const) expect(pieces.find((piece) => piece?.kind === KING && piece.owner === side)?.at).toBe(map.castles[side][4]);
  });

  it('has up to three variations, each in the place of its own officer', () => {
    expect(isArmy(CLASSIC)).toBe(true);
    expect(isArmy(ARMY)).toBe(true);
    expect(isArmy([BASTION, PETREL, FROST, FROST, KNIGHT, ROOK])).toBe(false);
    expect(isArmy([PETREL, KNIGHT, BISHOP, BISHOP, KNIGHT, ROOK])).toBe(false);
    expect(isArmy([ROOK, KNIGHT, BISHOP, BISHOP, KNIGHT, QUEEN])).toBe(false);
    expect(choicesFor(0)).toEqual([ROOK, BASTION, THUNDERER]);
    // The fourth one is not taken, but the three can be exchanged.
    expect(withOfficer(ARMY, 5, THUNDERER)).toBe(ARMY);
    expect(withOfficer(ARMY, 0, THUNDERER)).toEqual([THUNDERER, PETREL, BISHOP, FROST, KNIGHT, ROOK]);
    for (let seed = 1; seed < 60; seed++) {
      const army = randomArmy(seededRandom(seed));
      expect(isArmy(army)).toBe(true);
      expect(variationsOf(army)).toHaveLength(MOST_VARIATIONS);
    }
  });

  it('pays for a variation what its officer costs', () => {
    for (const kind of ALL_VARIATIONS) expect(priceOf(kind)).toBe(priceOf(baseOf(kind)));
  });
});

it('has a name and a help text for every piece that can be met', () => {
  for (const kind of [KING, QUEEN, ROOK, BISHOP, KNIGHT, PAWN, FRIGATE, ...ALL_VARIATIONS, PIRATE, PIRATE_SHIP, KRAKEN]) {
    expect(sea.pieces[kind], `name of ${kind}`).toBeTruthy();
    expect(sea.help[kind], `help of ${kind}`).toBeTruthy();
  }
  expect(viewFor(startOf(fresh()), 0).pieces.filter((piece) => piece?.owner === 1)).toEqual([]);
});

it('names the variations in the journal, and whole armies in battles of the older rules', () => {
  const given = { ...fresh(), resigned: true };
  const entry = entryOf(given, battleOf(given), 1_800_000_000_000);
  expect(armyText([FROST, FROST, BASTION])).toBe('бастион, стужа 2');
  expect(lineText(entry, 3)).toContain('Мои вариации: бастион, буревестник, стужа. Бот:');
  expect(lineText({ ...entry, army: CLASSIC }, 3)).toContain('Мои вариации: нет, классика.');
  const { rules: _, ...old } = entry;
  expect(lineText({ ...old, army: [2, 2, 7, 11] }, 1)).toMatch(/старые правила.*Моя армия: солдат 2, джокер, фрегат\./);
});
