// Turns and places in space for the board that is turned over. A turn is a quaternion x, y, z, w; a
// matrix has its columns one after the other, as WebGL wants them.

import type { Vec } from '../../ui/piece3d/shape.ts';

export type Spin = [x: number, y: number, z: number, w: number];

export const STRAIGHT: Readonly<Spin> = [0, 0, 0, 1];

export const cross = (a: Readonly<Vec>, b: Readonly<Vec>): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: Readonly<Vec>, b: Readonly<Vec>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const within = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
/** From 0 to 1, slowly at both ends. */
export const ease = (share: number): number => {
  const t = within(share);
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, share: number): number => a + (b - a) * share;

/** A turn by an angle around an axis of length 1. */
export function spinOf(axis: Readonly<Vec>, angle: number): Spin {
  const s = Math.sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
}

/** First `b`, then `a`. */
export const after = (a: Readonly<Spin>, b: Readonly<Spin>): Spin => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

export function unit(spin: Readonly<Spin>): Spin {
  const long = Math.hypot(...spin) || 1;
  return [spin[0] / long, spin[1] / long, spin[2] / long, spin[3] / long];
}

export function turned([x, y, z, w]: Readonly<Spin>, v: Readonly<Vec>): Vec {
  const [a, b, c] = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]];
  return [v[0] + 2 * (y * c - z * b), v[1] + 2 * (z * a - x * c), v[2] + 2 * (x * b - y * a)];
}

/** Between two turns on the short way. */
export function between(a: Readonly<Spin>, b: Readonly<Spin>, share: number): Spin {
  const near = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  return unit([0, 1, 2, 3].map((k) => mix(a[k] ?? 0, near * (b[k] ?? 0), share)) as Spin);
}

/** Something that is turned and then put somewhere. */
export function placed(spin: Readonly<Spin>, at: Readonly<Vec>): number[] {
  const columns = [turned(spin, [1, 0, 0]), turned(spin, [0, 1, 0]), turned(spin, [0, 0, 1])];
  return [...columns.flatMap((column) => [...column, 0]), ...at, 1];
}

/** First `b`, then `a`. */
export function times(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += (a[k * 4 + row] ?? 0) * (b[column * 4 + k] ?? 0);
      out[column * 4 + row] = sum;
    }
  }
  return out;
}

/** Where a matrix takes a place. */
export const taken = (m: readonly number[], [x, y, z]: Readonly<Vec>): Vec =>
  [0, 1, 2].map((row) => (m[row] ?? 0) * x + (m[4 + row] ?? 0) * y + (m[8 + row] ?? 0) * z + (m[12 + row] ?? 0)) as Vec;

/** A place as it is seen from inside: the way back through a matrix that only turns and moves. */
export function inside(m: readonly number[], at: Readonly<Vec>): Vec {
  const off: Vec = [at[0] - (m[12] ?? 0), at[1] - (m[13] ?? 0), at[2] - (m[14] ?? 0)];
  return directionInside(m, off);
}
/** The same for a direction. */
export const directionInside = (m: readonly number[], way: Readonly<Vec>): Vec =>
  [0, 1, 2].map((column) => (m[column * 4] ?? 0) * way[0] + (m[column * 4 + 1] ?? 0) * way[1] + (m[column * 4 + 2] ?? 0) * way[2]) as Vec;

/** Numbers from 0 to 1 that are the same every time (mulberry32). */
export function lot(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
