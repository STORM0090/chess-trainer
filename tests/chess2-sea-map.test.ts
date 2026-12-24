import { describe, expect, it } from 'vitest';
import {
  BRIDGE,
  CELLS,
  HEIGHT,
  ISLAND,
  NEAR,
  SEA,
  SHALLOW,
  WIDTH,
  cellNamed,
  cellOf,
  kingCell,
  nameOf,
  seaMap,
  xOf,
  yOf,
} from '../src/chess2/sea/map.ts';
import { canStand } from '../src/chess2/sea/moves.ts';

/** All cells that can be reached from one of them, step by step. */
function flood(from: number, open: (cell: number) => boolean): Set<number> {
  const found = new Set([from]);
  for (const cell of found) for (const beside of NEAR[cell] as readonly number[]) if (beside >= 0 && open(beside)) found.add(beside);
  return found;
}

describe.each([false, true])('the big sea map, mirrored: %s', (mirrored) => {
  const { terrain, castles, chests, docks, mills } = seaMap(mirrored);
  const land = (cell: number) => canStand('land', terrain[cell] as number);
  const water = (cell: number) => canStand('water', terrain[cell] as number);

  it('has the same ways for both sides', () => {
    for (let cell = 0; cell < CELLS; cell++) {
      expect(terrain[cell]).toBe(terrain[cellOf(xOf(cell), HEIGHT - 1 - yOf(cell))]);
    }
  });

  it('has three cells of open water all around, also behind both castles', () => {
    for (let cell = 0; cell < CELLS; cell++) {
      const edge = Math.min(xOf(cell), yOf(cell), WIDTH - 1 - xOf(cell), HEIGHT - 1 - yOf(cell));
      if (edge < 3) expect([SEA, SHALLOW, ISLAND]).toContain(terrain[cell]);
    }
    // A ship goes from one shore around the map to the back of the other one.
    const sailed = flood(cellOf(0, HEIGHT - 1), water);
    expect(sailed.has(cellOf(10, 1))).toBe(true);
    expect(sailed.has(cellOf(10, HEIGHT - 2))).toBe(true);
  });

  it('has three ways over land of different width, with straits between them', () => {
    const middle = Array.from({ length: WIDTH }, (_, x) => cellOf(x, 12));
    const widths: number[] = [];
    let width = 0;
    for (const cell of [...middle, -1]) {
      // Rocks and bushes stand in the ways too: a way is what is not water.
      const dry = cell >= 0 && ![SEA, SHALLOW, ISLAND].includes(terrain[cell] as number);
      if (dry) width++;
      else {
        if (width > 0) widths.push(width);
        width = 0;
      }
    }
    expect([...widths].sort()).toEqual([1, 2, 3]);
    // Each of them alone leads from one castle to the other.
    const ways = middle.filter(land);
    for (const way of ways) {
      const alone = flood(kingCell(seaMap(mirrored), 0), (cell) => land(cell) && (yOf(cell) !== 12 || cell === way));
      expect(alone.has(kingCell(seaMap(mirrored), 1))).toBe(true);
    }
  });

  it('lets ships pass under the bridges into the straits', () => {
    const bridges = Array.from({ length: CELLS }, (_, cell) => cell).filter((cell) => terrain[cell] === BRIDGE);
    expect(bridges.length).toBeGreaterThan(0);
    for (const bridge of bridges) expect([land(bridge), water(bridge)]).toEqual([true, true]);
  });

  it('keeps the islands with the chests for ships', () => {
    const walked = flood(castles[0][4] as number, land);
    expect(chests).toHaveLength(4);
    for (const chest of chests) {
      expect(terrain[chest]).toBe(ISLAND);
      expect(walked.has(chest)).toBe(false);
      expect((NEAR[chest] as readonly number[]).every((beside) => beside >= 0 && water(beside))).toBe(true);
    }
  });

  it('has docks at the water and mills on the land for both sides', () => {
    for (const side of [0, 1] as const) {
      expect(docks[side]).toHaveLength(2);
      for (const dock of docks[side]) expect((NEAR[dock] as readonly number[]).some((beside) => beside >= 0 && water(beside))).toBe(true);
    }
    expect(mills).toHaveLength(4);
    for (const mill of mills) expect(land(mill)).toBe(true);
  });
});

it('names cells and finds them by name', () => {
  for (let cell = 0; cell < CELLS; cell++) expect(cellNamed(nameOf(cell))).toBe(cell);
  expect([nameOf(0), nameOf(CELLS - 1), nameOf(cellOf(0, HEIGHT - 1))]).toEqual(['a25', 't1', 'a1']);
});
