// The snow on the squares. A square is drawn when its snow changes and then left alone.

import type { Ground } from '../../core/snow';
import { noise } from '../../core/sound-synthesis';
import { heightAt, smooth } from './field';
import { later } from './jobs';

export type Rgb = readonly [number, number, number];

/** The colours of the snow on this board, from winter.css. */
export interface Tints {
  light: Rgb;
  dark: Rgb;
  /** Hollows and the sides away from the light. */
  shade: Rgb;
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A lump of snow: where it lies, from the middle of the square, how wide and how high it is. */
interface Lump {
  x: number;
  y: number;
  wide: number;
  high: number;
}

/**
 * The prints are made from noise that comes again after a few squares. So that their shapes do not,
 * every square reads it turned by an angle of its own; this is its cosine and its sine.
 */
function turnOf(column: number, row: number): [cos: number, sin: number] {
  const turn = (row * 8 + column) * 0.9;
  return [Math.cos(turn), Math.sin(turn)];
}

/**
 * How far inside of the print of a piece a place is, by places from the middle of the square; outside
 * of it that is less than 0. The scale, the place and the turn of the noise were chosen so that the
 * prints differ in shape rather than in size.
 */
function outlineOf(column: number, row: number): (x: number, y: number) => number {
  const [cos, sin] = turnOf(column, row);
  const middle = heightAt(column * 166 + 96, row * 166 + 160);
  return (x, y) => 0.33 + 0.34 * (heightAt((column + cos * x - sin * y) * 166 + 96, (row + sin * x + cos * y) * 166 + 160) - middle) - Math.sqrt(x * x + y * y);
}

const allLumps = new Map<number, readonly Lump[]>();

/** What a piece has thrown out of its print: most of it lies around the hole, some in it. */
function lumpsOn(column: number, row: number): readonly Lump[] {
  const square = row * 8 + column;
  const known = allLumps.get(square);
  if (known) return known;
  const random = noise(1000 + square * 7);
  const insideOf = outlineOf(column, row);
  /** Evenly between the two. */
  const pick = (low: number, high: number) => mix(low, high, (random() + 1) / 2);
  const found: Lump[] = [];
  while (found.length < 22) {
    const wide = found.length < 4 ? pick(0.05, 0.085) : found.length < 11 ? pick(0.028, 0.045) : pick(0.011, 0.02);
    const room = 0.47 - wide;
    const [x, y] = [pick(-room, room), pick(-room, room)];
    const inside = insideOf(x, y);
    if (inside > -0.13 && inside < 0.06) found.push({ x, y, wide, high: wide * pick(9, 12) });
  }
  allLumps.set(square, found);
  return found;
}

/** The height of the snow by places of a square, from 0 to about 2 on a lump; along the edges all of it stays. */
function snowOn(column: number, row: number, ground: Ground, lumps: readonly Lump[]): (x: number, y: number) => number {
  // The waves of fresh snow go on from square to square.
  const waveAt = (x: number, y: number) => 1 + 0.16 * heightAt((column + x) * 51, (row + y) * 51);
  if (ground === 1) return waveAt;
  const [cos, sin] = turnOf(column, row);
  const insideOf = outlineOf(column, row);
  /** How much of a hollow is left. It fills slowly at first: to the eye it gets weaker with every step alike. */
  const left = ground === 'trodden' ? 1 : 1 - ground ** 1.4;
  return (x, y) => {
    const wave = waveAt(x, y);
    const u = column + cos * x - sin * y;
    const v = row + sin * x + cos * y;
    const fine = heightAt(u * 403, v * 403);
    const torn = heightAt(u * 704 + 21, v * 704);
    const inside = insideOf(x, y) + 0.09 * fine;
    const edge = Math.max(Math.abs(x), Math.abs(y));
    /** Along the edges of the square the snow stays, wherever the outline goes. */
    const rim = smooth(0.405, 0.475, edge + 0.1 * fine + 0.06 * torn);
    if (ground !== 'trodden') {
      // Nobody stands there any more: a hollow with thin snow in it, through which the wood is seen.
      const thin = 0.25 + 0.3 * heightAt(u * 237 + 40, v * 237 + 170);
      return mix(wave, thin, smooth(-0.05, 0.22, inside) * (1 - rim) * left);
    }
    // In some places a bank, in others the snow runs out thinly.
    const soft = 0.025 + 0.13 * smooth(0, 0.3, heightAt(u * 109 + 11, v * 109 + 77));
    let height = mix(smooth(0.025, -soft, inside + 0.15 * torn), 1, rim) * wave;
    // What was pushed aside lies around it, here more and there less.
    const pushed = Math.max(0, 0.4 + 1.6 * heightAt(u * 134 + 90, v * 134 + 30));
    height += 0.34 * smooth(0, -0.045, inside) * smooth(-0.17, -0.05, inside) * pushed;
    const rough = 0.7 * fine + 0.5 * torn;
    for (const lump of lumps) {
      const right = (x - lump.x) / lump.wide;
      const down = (y - lump.y) / lump.wide;
      const far = right * right + down * down;
      if (far > 3) continue;
      const out = Math.max(0, Math.sqrt(far) + rough);
      if (out < 1) height = Math.max(height, 0.75 * height + lump.high * Math.sqrt(1 - out * out));
    }
    return mix(wave, height, smooth(0.5, 0.455, edge));
  };
}

/** The snow of one square of the 3D board: `points`² heights, row after row, without its lumps. */
export function heightsOf(column: number, row: number, ground: Ground, points: number): Float32Array {
  const at = (index: number): number => (index + 0.5) / points - 0.5;
  const heightOf = snowOn(column, row, ground, []);
  const heights = new Float32Array(points * points);
  for (let y = 0; y < points; y++) {
    for (let x = 0; x < points; x++) heights[y * points + x] = heightOf(at(x), at(y));
  }
  return heights;
}

/** Around the middle of a lump: the 3D board draws the snow under it coarser than from point to point. */
const UNDER = [[0, 0], [0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]] as const;

/**
 * The lumps of one square of the 3D board, each with the height of the snow on which it lies. The
 * piece that stands there has a foot so wide: a lump in its place would come out of the wood.
 */
export function lumpsOf(column: number, row: number, ground: Ground, foot: number): (Lump & { on: number })[] {
  if (ground !== 'trodden') return [];
  const heightOf = snowOn(column, row, ground, []);
  return lumpsOn(column, row).flatMap((lump) => {
    if (Math.hypot(lump.x, lump.y) < foot + 0.25 * lump.wide) return [];
    const on = UNDER.reduce((sum, [right, down]) => sum + heightOf(lump.x + right, lump.y + down), 0) / UNDER.length;
    return [{ ...lump, on }];
  });
}

/** Draws the snow of one square. `size` is the side of a square in pixels of the canvas. */
export function drawSnow(context: CanvasRenderingContext2D, size: number, column: number, row: number, ground: Ground, tints: Tints): void {
  // One pixel more on every side: the light needs the slope there too.
  const wide = size + 2;
  const heightOf = snowOn(column, row, ground, lumpsOn(column, row));
  const heights = new Float32Array(wide * wide);
  for (let y = 0; y < wide; y++) {
    for (let x = 0; x < wide; x++) heights[y * wide + x] = heightOf((x - 0.5) / size - 0.5, (y - 0.5) / size - 0.5);
  }
  const picture = context.createImageData(size, size);
  const own = (column + row) % 2 === 0 ? tints.light : tints.dark;
  const other = own === tints.light ? tints.dark : tints.light;
  // The slope from pixel to pixel is steeper on a small canvas; the light must not depend on that.
  const steep = size / 26;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const at = (y + 1) * wide + x + 1;
      const height = heights[at] ?? 0;
      // Light comes from the top left: what rises to the bottom right is lit.
      const slope = ((heights[at + wide + 1] ?? 0) - (heights[at - wide - 1] ?? 0)) * steep;
      const cover = smooth(0.06, 0.42, height);
      // Bare wood next to a bank of snow lies in its shadow.
      const bank = heights[at - Math.min(x + 1, 2) - Math.min(y + 1, 2) * wide] ?? 0;
      const shadow = 0.42 * smooth(0.05, 0.6, bank - height) * (1 - cover);
      const alpha = cover + shadow * (1 - cover);
      if (alpha <= 0) continue;
      const near = Math.min(x + 0.5, y + 0.5, size - x - 0.5, size - y - 0.5) / size;
      const blend = 0.5 * (1 - smooth(0, 0.035, near));
      const dim = Math.min(1, 0.7 * (1 - Math.exp(-1.1 * Math.max(0, -slope))) + 0.2 * (1 - smooth(0.4, 1, height)));
      const lit = 0.75 * (1 - Math.exp(-0.7 * Math.max(0, slope)));
      const pixel = (y * size + x) * 4;
      for (let k = 0; k < 3; k++) {
        const tint = mix(own[k] ?? 0, other[k] ?? 0, blend);
        const snow = mix(mix(tint, tints.shade[k] ?? 0, dim), 255, lit);
        picture.data[pixel + k] = mix((tints.shade[k] ?? 0) * 0.3, snow, cover / alpha);
      }
      picture.data[pixel + 3] = 255 * alpha;
    }
  }
  context.putImageData(picture, column * size, row * size);
}

/** Boards on which all the snow lies, by size and colours, the latest last. */
const whites = new Map<string, { canvas: HTMLCanvasElement; ready: boolean }>();
const WHITES_KEPT = 2;
/** Called whenever such a board is finished. */
export const whiteReady = new Set<() => void>();

/**
 * A board on which all the snow lies: every game begins with it, and squares come back to it. `size`
 * is the side of its squares. When there is none yet, it is drawn, and `whiteReady` tells.
 */
export function whiteBoard(size: number, tints: Tints): HTMLCanvasElement | undefined {
  const key = [size, tints.light, tints.dark, tints.shade].join('|');
  const known = whites.get(key);
  if (known) return known.ready ? known.canvas : undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 8 * size;
  canvas.height = 8 * size;
  // It stays in the memory of the page, so it is still there when the graphics chip has lost its own.
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return undefined;
  const white = { canvas, ready: false };
  whites.set(key, white);
  for (const old of [...whites.keys()].slice(0, -WHITES_KEPT)) whites.delete(old);
  for (let square = 0; square < 64; square++) later(() => drawSnow(context, size, square % 8, Math.floor(square / 8), 1, tints));
  later(() => {
    white.ready = true;
    for (const tell of whiteReady) tell();
  });
  return undefined;
}
