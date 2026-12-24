// Smooth noise for the shape of the snow, the same every time.

import { noise } from '../../core/sound-synthesis';

const SIZE = 256;
const MASK = SIZE - 1;

/** Five layers of noise from coarse to fine; the picture repeats at its edges. */
function makeField(): Float32Array {
  const field = new Float32Array(SIZE * SIZE);
  let level = 0.5;
  for (let cell = 64; cell >= 4; cell /= 2, level /= 2) {
    const random = noise(cell);
    const count = SIZE / cell;
    const corners = Float32Array.from({ length: count * count }, random);
    for (let y = 0; y < SIZE; y++) {
      const row = Math.floor(y / cell);
      const ty = smooth(0, 1, (y % cell) / cell);
      for (let x = 0; x < SIZE; x++) {
        const column = Math.floor(x / cell);
        const tx = smooth(0, 1, (x % cell) / cell);
        const at = (c: number, r: number) => corners[(r % count) * count + (c % count)] ?? 0;
        const top = at(column, row) + (at(column + 1, row) - at(column, row)) * tx;
        const low = at(column, row + 1) + (at(column + 1, row + 1) - at(column, row + 1)) * tx;
        field[y * SIZE + x] = (field[y * SIZE + x] ?? 0) + level * (top + (low - top) * ty);
      }
    }
  }
  return field;
}

let field: Float32Array | undefined;

/** The height at a place, about -0.6 to 0.6. A square of the board is 64 wide. */
export function heightAt(x: number, y: number): number {
  field ??= makeField();
  const left = Math.floor(x);
  const top = Math.floor(y);
  const tx = x - left;
  const ty = y - top;
  const row = (top & MASK) * SIZE;
  const next = ((top + 1) & MASK) * SIZE;
  const a = field[row + (left & MASK)] ?? 0;
  const b = field[row + ((left + 1) & MASK)] ?? 0;
  const c = field[next + (left & MASK)] ?? 0;
  const d = field[next + ((left + 1) & MASK)] ?? 0;
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

/** From 0 at `from` to 1 at `to`, without corners. */
export function smooth(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
