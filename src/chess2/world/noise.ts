// Small pictures of water and clouds, computed once when the page opens. All of them repeat without a seam.

import { finish, type Steps } from './steps.ts';

/** Numbers from 0 to 1 that are the same every time. */
function lot(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const wrap = (value: number, size: number): number => ((value % size) + size) % size;

/** How far every point is from the nearest of some points strewn over cells: bubbles and lace. 0 to 1. */
function* cells(size: number, count: number, deep: boolean, random: () => number): Steps<Float32Array> {
  const layers = deep ? count : 1;
  const spots = Array.from({ length: count * count * layers }, () => [random(), random(), deep ? random() : 0] as const);
  const out = new Float32Array(size * size * (deep ? size : 1));
  const near = [-1, 0, 1];
  for (let z = 0; z < (deep ? size : 1); z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const [px, py, pz] = [(x / size) * count, (y / size) * count, deep ? (z / size) * count : 0];
        const [cx, cy, cz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
        let least = 9;
        for (const dz of deep ? near : [0]) {
          for (const dy of near) {
            for (const dx of near) {
              const spot = spots[(wrap(cz + dz, layers) * count + wrap(cy + dy, count)) * count + wrap(cx + dx, count)] as readonly [number, number, number];
              const far = (cx + dx + spot[0] - px) ** 2 + (cy + dy + spot[1] - py) ** 2 + (cz + dz + spot[2] - pz) ** 2;
              if (far < least) least = far;
            }
          }
        }
        out[(z * size + y) * size + x] = Math.min(1, Math.sqrt(least));
      }
      yield;
    }
  }
  return out;
}

export const RIPPLES = 256;
export const CLOUDS = 40;

/**
 * A patch of sea, four numbers for a point: the slope to the right and down, the height, and the lace of
 * the foam. It is made of waves that go in all directions, each a whole number of times into the patch.
 */
export function* ripplesInSteps(): Steps<Uint8Array> {
  const random = lot(7);
  const waves = Array.from({ length: 44 }, () => {
    const long = 2 + 17 * random() ** 1.6;
    // Mostly with the wind.
    const angle = (random() + random() + random() - 1.5) * 2.1 + 0.6;
    const [kx, ky] = [Math.round(long * Math.cos(angle)), Math.round(long * Math.sin(angle))];
    return { kx, ky, high: 1 / Math.max(1, Math.hypot(kx, ky)) ** 1.15, at: random() * 2 * Math.PI };
  }).filter(({ kx, ky }) => kx !== 0 || ky !== 0);
  const count = RIPPLES * RIPPLES;
  const [high, right, down] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)];
  // A wave is a product of what depends on x and on y: that saves most of the sines.
  for (const { kx, ky, high: strong, at } of waves) {
    const line = (k: number, start: number) =>
      Array.from({ length: RIPPLES }, (_, i) => {
        const angle = (2 * Math.PI * k * i) / RIPPLES + start;
        return [Math.sin(angle), Math.cos(angle)] as const;
      });
    const [across, along] = [line(kx, at), line(ky, 0)];
    for (let y = 0; y < RIPPLES; y++) {
      const [sy, cy] = along[y] as readonly [number, number];
      for (let x = 0; x < RIPPLES; x++) {
        const [sx, cx] = across[x] as readonly [number, number];
        const i = y * RIPPLES + x;
        const slope = strong * (cx * cy - sx * sy);
        high[i] = (high[i] ?? 0) + strong * (sx * cy + cx * sy);
        right[i] = (right[i] ?? 0) + kx * slope;
        down[i] = (down[i] ?? 0) + ky * slope;
      }
    }
    yield;
  }
  const [coarse, fine] = [yield* cells(RIPPLES, 9, false, random), yield* cells(RIPPLES, 21, false, random)];
  const spread = (list: Float32Array): number => Math.sqrt(list.reduce((sum, value) => sum + value * value, 0) / count);
  const [tall, steep] = [spread(high) * 6, Math.max(spread(right), spread(down)) * 6];
  const out = new Uint8Array(count * 4);
  const byte = (value: number): number => Math.min(255, Math.max(0, Math.round(value * 255)));
  for (let i = 0; i < count; i++) {
    out[i * 4] = byte(0.5 + (right[i] ?? 0) / steep);
    out[i * 4 + 1] = byte(0.5 + (down[i] ?? 0) / steep);
    out[i * 4 + 2] = byte(0.5 + (high[i] ?? 0) / tall);
    out[i * 4 + 3] = byte(0.62 * (coarse[i] ?? 0) + 0.42 * (fine[i] ?? 0));
  }
  return out;
}

export const ripples = (): Uint8Array => finish(ripplesInSteps());

/** A cube of billows, one number for a point. */
export function billows(): Uint8Array {
  const random = lot(11);
  const layers = [4, 8, 14].map((count) => finish(cells(CLOUDS, count, true, random)));
  const out = new Uint8Array(CLOUDS ** 3);
  for (let i = 0; i < out.length; i++) {
    const [big = 0, middle = 0, small = 0] = layers.map((layer) => 1 - (layer[i] ?? 0));
    out[i] = Math.min(255, Math.max(0, Math.round((big * 0.6 + middle * 0.28 + small * 0.14) * 255)));
  }
  return out;
}
