import { describe, expect, it } from 'vitest';
import { PIECES } from '../src/ui/piece3d/pieces';
import { HEIGHT } from '../src/ui/piece3d/storm/base';
import { drawDigits, FAR, MARGIN, STEP } from '../src/ui/piece3d/storm/digits';
import { stormOf } from '../src/ui/piece3d/storm/drums';

describe('digits', () => {
  /** How far the edge of a line is from a point, in heights of a digit. */
  const read = (picture: ReturnType<typeof drawDigits>, x: number, y: number): number => {
    const [column, row] = [Math.floor((x / picture.wide) * picture.width), Math.floor((y / picture.high) * picture.height)];
    return (((picture.data[row * picture.width + column] ?? 0) - 128) / 127) * FAR;
  };

  it('know how far the next line is', () => {
    const one = drawDigits('1', 0.07, 160);
    // The stem of the one stands at .35.
    expect(read(one, MARGIN + 0.35, MARGIN + 0.4)).toBeCloseTo(-0.07, 1);
    expect(read(one, MARGIN + 0.55, MARGIN + 0.4)).toBeCloseTo(0.13, 1);
    expect(read(one, 0.02, 0.02)).toBeCloseTo(FAR, 2);
  });

  it('are ten different ones', () => {
    const pictures = [...'0123456789'].map((digit) => drawDigits(digit, 0.06, 96).data.join());
    expect(new Set(pictures).size).toBe(10);
    // A longer number is wider and has the same height.
    const [short, long] = [drawDigits('7', 0.06, 96), drawDigits('777', 0.06, 96)];
    expect(long.wide - short.wide).toBeCloseTo(2 * STEP);
    expect(long.height).toBe(short.height);
  });
});

describe('the counter of StormTrack', () => {
  it.each(PIECES)('%s stands on it', async (piece) => {
    const { shape, look } = await stormOf(piece, 147);
    expect(shape.triangles.every((index) => index < shape.vertices.length)).toBe(true);
    const bad = shape.vertices.filter(({ at, up, light }) => !(Math.abs(Math.hypot(...up) - 1) < 1e-3 && Number.isFinite(at[0] + at[1] + at[2] + light)));
    expect(bad).toEqual([]);
    const low = shape.vertices.reduce((least, { at }) => Math.min(least, at[1]), 9);
    const high = shape.vertices.reduce((most, { at }) => Math.max(most, at[1]), 0);
    // It stands on the table, and the piece stands on the base.
    expect(low).toBeGreaterThan(-0.01);
    expect(low).toBeLessThan(0.001);
    expect(high).toBeGreaterThan(HEIGHT + 0.8);
    // Every number and picture the shader asks for is there, and nothing else.
    const asked = [...look.code.matchAll(/uniform \w+ (\w+)/g)].map(([, name]) => name).sort();
    expect(asked.length).toBeGreaterThan(3);
    expect([...Object.keys(look.values), ...Object.keys(look.pictures)].sort()).toEqual(asked);
  });

  it.each([[0, [0, 0, 0, 0]], [147, [0, 1, 4, 7]], [9999, [9, 9, 9, 9]], [12345, [9, 9, 9, 9]]])('%i on the drums', async (number, digits) => {
    const { look } = await stormOf('p', number);
    // The drums stand a little askew, like those of a real counter.
    expect(look.values.shown?.map((shown) => Math.abs(Math.round(shown)))).toEqual(digits);
  });
});
