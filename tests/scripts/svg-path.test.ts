import { describe, expect, it } from 'vitest';
import { readPath, roundPath } from '../../scripts/lib/svg-path.ts';

/** Where the pen stops after every command of a path made of relative lines. */
function stops(path: string): [number, number][] {
  let [x, y] = [0, 0];
  return readPath(path).map(({ letter, numbers }) => {
    const [dx = 0, dy = 0] = numbers;
    [x, y] = letter === 'M' ? [dx, dy] : [x + dx, y + dy];
    return [x, y];
  });
}

describe('paths of SVG drawings', () => {
  it('reads commands with little or nothing between the numbers', () => {
    expect(readPath(' M1-2.5 L.5.25,3e1 -4z')).toEqual([
      { letter: 'M', numbers: [1, -2.5] },
      { letter: 'L', numbers: [0.5, 0.25] },
      { letter: 'L', numbers: [30, -4] },
      { letter: 'z', numbers: [] },
    ]);
  });

  it('takes more points after a move for lines', () => {
    expect(readPath('m1 1 2 2M3 3 4 4').map((command) => command.letter)).toEqual(['m', 'l', 'M', 'L']);
  });

  it('reads the flags of an arc when they are glued to the next number', () => {
    // The set "merida" is written like this; read as "011.25" the outline of its pieces is lost.
    expect(readPath('a2 2 0 011.25-1')).toEqual([{ letter: 'a', numbers: [2, 2, 0, 0, 1, 1.25, -1] }]);
    expect(readPath('a2 2 0 10.5.5')).toEqual([{ letter: 'a', numbers: [2, 2, 0, 1, 0, 0.5, 0.5] }]);
  });

  it('refuses what is not a path', () => {
    expect(() => readPath('M1')).toThrow('No number');
    expect(() => readPath('M1 1 X2 2')).toThrow('Unknown command');
  });

  it('writes absolute and relative commands with fewer digits', () => {
    // More points after a move are lines, so the letter L is not needed.
    expect(roundPath('M1.234 5.678L9.876 5.432z', 1)).toBe('M1.2 5.7 9.9 5.4z');
    expect(roundPath('M10 10h.26v-.24c.1.1.2.2.34.36', 1)).toBe('M10 10h.3v-.2c.1.1.2.2.3.3');
  });

  it('rounds the points where they stand, so errors do not add up', () => {
    const path = `M0 0${'l.24 .13'.repeat(50)}`;
    const rounded = stops(roundPath(path, 1));
    stops(path).forEach(([x, y], i) => {
      expect(Math.abs((rounded[i]?.[0] ?? NaN) - x)).toBeLessThan(0.0501);
      expect(Math.abs((rounded[i]?.[1] ?? NaN) - y)).toBeLessThan(0.0501);
    });
    // Number by number the end would be a whole unit away.
    expect(stops(path).at(-1)?.[0]).toBeCloseTo(12, 5);
  });

  it('goes on from the beginning of a figure after it is closed', () => {
    expect(roundPath('M1.04 1.04l2 0 0 2zl1 1', 1)).toBe('M1 1l2 0 0 2zl1 1');
  });
});
