import { describe, expect, it } from 'vitest';
import { PIECES } from '../src/ui/piece3d/pieces';
import { drawDigits, FAR, MARGIN, ROUND, STEP, STRUCK } from '../src/ui/piece3d/storm/digits';
import { stormOf, STORMS } from '../src/ui/piece3d/storm/looks';
import { FRONT, HEIGHT } from '../src/ui/piece3d/storm/base';

describe('digits', () => {
  /** How far the edge of a line is from a point, in heights of a digit. */
  const read = (picture: ReturnType<typeof drawDigits>, x: number, y: number): number => {
    const [column, row] = [Math.floor((x / picture.wide) * picture.width), Math.floor((y / picture.high) * picture.height)];
    return (((picture.data[row * picture.width + column] ?? 0) - 128) / 127) * FAR;
  };

  it('know how far the next line is', () => {
    const one = drawDigits('1', ROUND, 0.07, 160);
    // The stem of the one stands at .35.
    expect(read(one, MARGIN + 0.35, MARGIN + 0.4)).toBeCloseTo(-0.07, 1);
    expect(read(one, MARGIN + 0.55, MARGIN + 0.4)).toBeCloseTo(0.13, 1);
    expect(read(one, 0.02, 0.02)).toBeCloseTo(FAR, 2);
  });

  it.each([['round', ROUND], ['struck', STRUCK]])('are ten different ones: %s', (_, digits) => {
    const pictures = [...'0123456789'].map((digit) => drawDigits(digit, digits, 0.06).data.join());
    expect(new Set(pictures).size).toBe(10);
    // A longer number is wider and has the same height.
    const [short, long] = [drawDigits('7', digits, 0.06), drawDigits('777', digits, 0.06)];
    expect(long.wide - short.wide).toBeCloseTo(2 * STEP);
    expect(long.height).toBe(short.height);
  });
});

describe('the looks of StormTrack', () => {
  it.each(STORMS.flatMap((storm) => PIECES.map((piece) => [storm, piece] as const)))('%s on %s', async (storm, piece) => {
    const { shape, look } = await stormOf(piece, storm, 147);
    expect(shape.triangles.every((index) => index < shape.vertices.length)).toBe(true);
    const bad = shape.vertices.filter(({ at, up, light }) => !(Math.abs(Math.hypot(...up) - 1) < 1e-3 && Number.isFinite(at[0] + at[1] + at[2] + light)));
    expect(bad).toEqual([]);
    const low = shape.vertices.reduce((least, { at }) => Math.min(least, at[1]), 9);
    const high = shape.vertices.reduce((most, { at }) => Math.max(most, at[1]), 0);
    // It stands on the table, and the piece stands on the base.
    expect(low).toBeGreaterThan(-0.01);
    expect(low).toBeLessThan(0.001);
    expect(high).toBeGreaterThan(HEIGHT + 0.8);
    // Every number the shader asks for is there.
    for (const name of [...Object.keys(look.values), ...Object.keys(look.pictures)]) expect(look.code).toMatch(new RegExp(`uniform [^;]*\\b${name}\\b`));
  });

  it.each(PIECES)('the lightning goes from the base to the top and leaves the digits free: %s', async (piece) => {
    const { shape, look } = await stormOf(piece, 'bolt', 147);
    const lines = look.pictures.lines?.data as Float32Array;
    const [radius = 0] = look.values.wall ?? [];
    const top = shape.vertices.reduce((highest, { at }) => Math.max(highest, at[1]), 0);
    const ends = Array.from({ length: lines.length / 4 }, (_, i) => [...lines.subarray(i * 4, i * 4 + 4)] as [number, number, number, number]);
    expect(ends.filter(([, , , half]) => !(half > 0 && half < 0.03))).toEqual([]);
    expect(top - ends.reduce((most, [, y]) => Math.max(most, y), 0)).toBeLessThan(0.05);
    // The three digits are .32 wide and .165 high, in the middle of the wall.
    const onDigits = ends.filter(([x, y, z]) => Math.hypot(x - FRONT[0] * radius, z - FRONT[2] * radius) < 0.15 && y < HEIGHT / 2 + 0.1);
    expect(onDigits).toEqual([]);
    // A second time gives the same: a piece keeps its lightning.
    const again = await stormOf(piece, 'bolt', 147);
    expect((again.look.pictures.lines?.data as Float32Array).join()).toBe(lines.join());
  });
});
