// The snow on the squares. A square is drawn when its snow changes and then left alone.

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

/** Radius of the place that a piece clears, in squares: its foot fits in, and the edges stay white. */
const PRINT = 0.405;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The height of the snow at a place of a square, from 0 to about 1.1. `x` and `y` are measured from
 * the middle of the square, `amount` is how much snow lies there; around it all of it stays.
 */
function snowHeight(column: number, row: number, x: number, y: number, amount: number): number {
  const [fieldX, fieldY] = [(column + x) * 64, (row + y) * 64];
  const wave = heightAt(fieldX * 0.8, fieldY * 0.8);
  let height = 1;
  if (amount < 1) {
    // Between a circle and a square, and the edge wanders: trodden, not cut out.
    const round = Math.pow(Math.abs(x) ** 2.5 + Math.abs(y) ** 2.5, 0.4);
    const reach = round + 0.11 * heightAt(fieldX * 0.9 + 90, fieldY * 0.9 + 30) + 0.05 * heightAt(fieldX * 3.1, fieldY * 3.1);
    height = smooth(PRINT - 0.09, PRINT + 0.07, reach);
    if (amount > 0) {
      // Snow comes back in patches that grow together.
      const patch = 0.5 + 0.75 * heightAt(fieldX * 2.3 + 40, fieldY * 2.3 + 170);
      const fresh = (0.4 + 0.58 * amount) * smooth(1.02 - amount, 1.3 - amount, patch);
      height = 1 - (1 - height) * (1 - fresh);
    }
  }
  return height * (1 + 0.16 * wave);
}

/** The snow of one square of the 3D board: `points`² heights, row after row. */
export function heightsOf(column: number, row: number, amount: number, points: number): Float32Array {
  const at = (index: number): number => (index + 0.5) / points - 0.5;
  return Float32Array.from({ length: points * points }, (_, i) => snowHeight(column, row, at(i % points), at(Math.floor(i / points)), amount));
}

/** Draws the snow of one square. `size` is the side of a square in pixels of the canvas. */
export function drawSnow(context: CanvasRenderingContext2D, size: number, column: number, row: number, amount: number, tints: Tints): void {
  // One pixel more on every side: the light needs the slope there too.
  const wide = size + 2;
  const heights = new Float32Array(wide * wide);
  for (let y = 0; y < wide; y++) {
    for (let x = 0; x < wide; x++) {
      heights[y * wide + x] = snowHeight(column, row, (x - 0.5) / size - 0.5, (y - 0.5) / size - 0.5, amount);
    }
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
      const dim = Math.min(1, Math.max(0, -slope * 0.8) + 0.2 * (1 - smooth(0.4, 1, height)));
      const lit = Math.min(1, Math.max(0, slope * 0.6));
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
 * A board on which all the snow lies: every game begins with it, and squares come back to it. When
 * there is none yet, it is drawn, and `whiteReady` tells.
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
