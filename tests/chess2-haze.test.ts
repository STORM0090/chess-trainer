// How the haze over the 3D map goes and comes: numbers only, no picture.

import { describe, expect, it } from 'vitest';
import { createHaze, FULL, SPOTS, type Haze, type Walk } from '../src/chess2/world/haze.ts';

const [WIDE, HIGH] = [12, 10];
const WHOLE = 1;
const THIN = 0.55;
const cellAt = (column: number, row: number): number => row * WIDE + column;
/** Haze everywhere but around one cell, as far as somebody there sees. */
const around = (column: number, row: number, sight: number, elsewhere: (cell: number) => number = () => WHOLE): Float32Array =>
  Float32Array.from({ length: WIDE * HIGH }, (_, cell) => (Math.max(Math.abs((cell % WIDE) - column), Math.abs(Math.floor(cell / WIDE) - row)) <= sight ? 0 : elsewhere(cell)));
/** The bytes of all spots of a cell: thick, torn, and pushed. */
const spotsOf = ({ data }: Haze, cell: number): number[][] =>
  Array.from({ length: SPOTS * SPOTS }, (_, i) => {
    const spot = (Math.floor(cell / WIDE) * SPOTS + Math.floor(i / SPOTS)) * WIDE * SPOTS + (cell % WIDE) * SPOTS + (i % SPOTS);
    return [...data.slice(spot * 4, spot * 4 + 4)];
  });
const thickOf = (haze: Haze, cell: number): number => spotsOf(haze, cell).reduce((sum, [thick = 0]) => sum + thick, 0) / SPOTS ** 2 / FULL;
const middle = (column: number, row: number): { x: number; z: number } => ({ x: column + 0.5 - WIDE / 2, z: row + 0.5 - HIGH / 2 });
/** From one column to another in one row, a cell in 100 milliseconds. */
const walk = (from: number, to: number, row: number, start: number): Walk => ({
  places: Array.from({ length: (to - from) * 4 + 1 }, (_, i) => ({ ...middle(from + i / 4, row), at: start + i * 25 })),
});
const resting = (goal: Float32Array): Haze => {
  const haze = createHaze(WIDE, HIGH);
  haze.settle(goal, 0);
  haze.jump();
  return haze;
};
const pass = (haze: Haze, from: number, to: number): void => {
  for (let now = from; now <= to; now += 16) haze.blow(now);
};

describe('the haze over the map', () => {
  it('leaves everything free that is seen, has some in the middle of every other cell, and its border is no straight line', () => {
    const goal = around(5, 5, 2);
    const haze = resting(goal);
    goal.forEach((thick, cell) => {
      if (thick === 0) expect(spotsOf(haze, cell).every(([is, torn]) => is === 0 && torn === 0)).toBe(true);
      else expect(haze.at(cell)).toBeGreaterThan(0.35);
    });
    expect(haze.at(cellAt(0, 0))).toBe(1);
    // Along the border the haze begins now nearer and now farther away.
    const first = [3, 4, 5, 6, 7].flatMap((column) => spotsOf(haze, cellAt(column, 2)).slice(-SPOTS * 2, -SPOTS).map(([thick = 0]) => thick));
    expect(new Set(first).size).toBeGreaterThan(8);
  });

  it('opens around whoever walks into it: near them first, and nowhere before they come', () => {
    const haze = resting(around(1, 5, 2));
    haze.settle(around(7, 5, 2, (cell) => (cell % WIDE < 6 ? THIN : WHOLE)), 1000, [walk(1, 7, 5, 1000)]);
    const far = cellAt(8, 5);
    pass(haze, 1000, 1200);
    expect(thickOf(haze, far)).toBeGreaterThan(0.9);
    pass(haze, 1200, 1900);
    // They stand on h6 of this small map now: around them it is torn, at the edge of their sight it has hardly begun.
    const [near, edge] = [thickOf(haze, cellAt(7, 5)), thickOf(haze, cellAt(9, 3))];
    expect(near).toBeLessThan(edge);
    expect(Math.max(...spotsOf(haze, cellAt(7, 5)).map(([, torn = 0]) => torn))).toBeGreaterThan(100);
    pass(haze, 1900, 5000);
    expect(haze.moves).toBe(false);
    expect(thickOf(haze, far)).toBe(0);
    expect(haze.at(cellAt(3, 5))).toBeCloseTo(THIN, 5);
    // At rest nothing is torn and nothing is pushed aside.
    for (let i = 0; i < haze.data.length; i += 4) expect([...haze.data.slice(i + 1, i + 4)]).toEqual([0, 128, 128]);
  });

  it('is pushed away from them, not towards them', () => {
    const haze = resting(around(1, 5, 1));
    haze.settle(around(5, 5, 3), 0, [walk(1, 5, 5, 0)]);
    pass(haze, 0, 900);
    const push = (column: number, row: number, axis: 2 | 3): number => spotsOf(haze, cellAt(column, row)).reduce((sum, spot) => sum + (spot[axis] ?? 0) - 128, 0);
    expect(push(7, 5, 2)).toBeGreaterThan(0);
    expect(push(5, 7, 3)).toBeGreaterThan(0);
    expect(push(5, 3, 3)).toBeLessThan(0);
  });

  it('comes back slowly behind those who leave, and later where somebody was taken', () => {
    const open = around(5, 5, 2);
    const back = Float32Array.from(open, (thick) => (thick === 0 ? THIN : thick));
    const haze = resting(open);
    haze.settle(back, 0, [], [{ ...middle(5, 5), at: 400 }]);
    pass(haze, 0, 600);
    expect(thickOf(haze, cellAt(5, 5))).toBe(0);
    pass(haze, 600, 1500);
    // From outside to the place where they stood.
    expect(thickOf(haze, cellAt(7, 7))).toBeGreaterThan(thickOf(haze, cellAt(5, 5)));
    pass(haze, 1500, 5000);
    expect(haze.moves).toBe(false);
    expect(haze.at(cellAt(5, 5))).toBeCloseTo(THIN, 5);
  });

  it('goes on from where it is when the next order comes early, and from the same orders comes the same haze', () => {
    const film = (): Uint8Array[] => {
      const haze = resting(around(1, 5, 2));
      const pictures: Uint8Array[] = [];
      haze.settle(around(5, 5, 2, () => THIN), 0, [walk(1, 5, 5, 0)]);
      for (let now = 0; now < 4000; now += 16) {
        if (now === 640) haze.settle(around(8, 5, 2, () => THIN), now, [walk(5, 8, 5, now)]);
        haze.blow(now);
        pictures.push(haze.data.slice());
      }
      return pictures;
    };
    const [one, two] = [film(), film()];
    expect(one).toEqual(two);
    for (let i = 1; i < one.length; i++) {
      let most = 0;
      for (let k = 0; k < WIDE * HIGH * SPOTS ** 2; k++) most = Math.max(most, Math.abs((one[i]?.[k * 4] ?? 0) - (one[i - 1]?.[k * 4] ?? 0)));
      expect(most / FULL).toBeLessThan(0.12);
    }
  });
});
