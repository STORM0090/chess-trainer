// The snow on a piece. It lies on whatever looks up in the outline of the picture, so it fits every
// set of pieces; steep sides keep their own edge, and the piece can still be told by its shape.

import { heightAt, smooth } from './field';
import { mix, type Rgb } from './ground';
import { later } from './jobs';

/** Snow, and the line around it, without which it would melt into a white piece on a white square. */
export interface CapTints {
  snow: Rgb;
  line: Rgb;
  /**
   * The side of the blocks that the pieces are made of, as a part of the square, or 0. On every step
   * of such a piece lies a block of snow.
   */
  block: number;
}

interface Shape {
  size: number;
  /** How solid the picture is at every pixel, from 0 to 1, without the glow that some pieces have. */
  solid: Float32Array;
  /** The heights at which the outline begins under open air, for every column of the picture. */
  tops: number[][];
}

async function shapeOf(url: string, size: number): Promise<Shape> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No canvas');
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  const solid = new Float32Array(size * size);
  for (let i = 0; i < solid.length; i++) solid[i] = smooth(0.55, 0.95, (data[i * 4 + 3] ?? 0) / 255);
  return { size, solid, tops: topsOf(size, solid) };
}

function topsOf(size: number, solid: Float32Array): number[][] {
  const gap = Math.max(2, Math.round(size * 0.03));
  return Array.from({ length: size }, (_, x) => {
    const tops: number[] = [];
    let open = gap;
    for (let y = 0; y < size; y++) {
      const here = solid[y * size + x] ?? 0;
      if (here < 0.5) open++;
      else {
        // Between two pixels, by how full they are: steps of whole pixels would show in the snow.
        if (open >= gap) tops.push(y + 1 - here - (solid[(y - 1) * size + x] ?? 0));
        open = 0;
      }
    }
    return tops;
  });
}

/**
 * The snow that a piece stands in when it never moved: a low bank before its foot. For every pixel:
 * how far it is inside the bank, and how much of the bank is seen there.
 */
function bankOf({ size, solid }: Shape): { inside: Float32Array; seen: Float32Array } {
  let foot = size - 1;
  while (foot > 0 && !solid.subarray(foot * size, (foot + 1) * size).some((here) => here > 0.5)) foot--;
  let [left, right] = [size, 0];
  for (let y = Math.max(0, foot - Math.round(size * 0.1)); y <= foot; y++) {
    for (let x = 0; x < size; x++) {
      if ((solid[y * size + x] ?? 0) > 0.5) [left, right] = [Math.min(left, x), Math.max(right, x)];
    }
  }
  const middle = (left + right) / 2;
  const half = (right - left) / 2 + size * 0.03;
  const bottom = foot + size * 0.035;
  const [inside, seen] = [new Float32Array(size * size), new Float32Array(size * size)];
  for (let x = 0; x < size; x++) {
    const side = Math.abs(x - middle) / half;
    if (side >= 1) continue;
    const top = bottom - size * (0.09 + 0.05 * heightAt((x / size) * 150 + 200, foot)) * Math.sqrt(1 - side ** 4);
    for (let y = Math.max(0, Math.floor(top - size * 0.007)); y <= Math.min(size - 1, bottom); y++) {
      const at = y * size + x;
      const deep = smooth(top - size * 0.007, top + size * 0.014, y);
      inside[at] = deep;
      seen[at] = deep * (1 - smooth(bottom - size * 0.02, bottom, y));
    }
  }
  return { inside, seen };
}

function drawCap(shape: Shape, amount: number, tints: CapTints, ground: Rgb | undefined): HTMLCanvasElement {
  const { size, tops } = shape;
  const bank = ground && bankOf(shape);
  const reach = Math.max(2, Math.round(size * 0.028));
  /** How far the outline falls or rises beside this place; far more than `reach` where it ends. */
  const drop = (x: number, y: number) => Math.min(4 * reach, ...(tops[x] ?? []).map((other) => Math.abs(other - y)));
  // Snow holds where the outline is nearly level, less and less the steeper it is.
  const level = tops.map((edges, x) =>
    edges.map((edge) => 1 - smooth(0.7, 2.3, Math.max(drop(x - reach, edge), drop(x + reach, edge)) / reach)),
  );
  /** The mean of a place and what is beside it: a step too narrow for snow gets none. */
  const held = (x: number, edge: number) => {
    let sum = 0;
    for (let dx = -reach; dx <= reach; dx++) {
      const near = tops[x + dx]?.findIndex((other) => Math.abs(other - edge) <= 2.3 * Math.abs(dx) + 1) ?? -1;
      sum += near < 0 ? 0 : (level[x + dx]?.[near] ?? 0);
    }
    return smooth(0.3, 0.85, sum / (2 * reach + 1));
  };
  const block = size * tints.block;
  const cover = new Float32Array(size * size);
  const deep = new Float32Array(size * size);
  tops.forEach((edges, x) => {
    for (const edge of edges) {
      const place = block ? Math.floor(x / block) * block : x;
      const wave = heightAt((place / size) * 170 + 11, 40 + edge * 0.02);
      // Little snow lies in patches first.
      const there = amount >= 1 ? 1 : smooth(0.75 - amount, 1.15 - amount, 0.5 + wave);
      let [top, bottom] = [edge, edge + (there > 0.4 ? block : 0)];
      if (!block) {
        const thick = held(x, edge) * there * (0.35 + 0.65 * amount);
        if (thick < 0.05) continue;
        top = edge - size * thick * (0.032 + 0.022 * wave);
        bottom = edge + size * thick * (0.085 + 0.06 * heightAt((x / size) * 200 + 90, 7));
      }
      for (let y = Math.max(0, Math.floor(top)); y < Math.min(size, bottom); y++) {
        const at = y * size + x;
        cover[at] = Math.max(cover[at] ?? 0, Math.min(1, y + 1 - top, bottom - y));
        deep[at] = (y - top) / (bottom - top);
      }
    }
  });

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas');
  const picture = context.createImageData(size, size);
  // The line around the snow, and its own soft edge: every place with snow gives some of it to those beside it.
  const line = Math.max(1, size * 0.011);
  const far = Math.ceil(line);
  const beside: { dx: number; step: number; line: number; soft: number }[] = [];
  for (let dy = -far; dy <= far; dy++) {
    for (let dx = -far; dx <= far; dx++) {
      const share = Math.min(1, line + 0.5 - Math.hypot(dx, dy));
      if (share > 0) beside.push({ dx, step: dy * size + dx, line: share, soft: Math.max(Math.abs(dx), Math.abs(dy)) <= 1 ? 1 / 9 : 0 });
    }
  }
  const around = new Float32Array(size * size);
  const middle = new Float32Array(size * size);
  for (let at = 0; at < cover.length; at++) {
    const one = cover[at] ?? 0;
    if (one === 0) continue;
    const x = at % size;
    for (const { dx, step, line: share, soft } of beside) {
      if (x + dx < 0 || x + dx >= size) continue;
      const to = at + step;
      if (one * share > (around[to] ?? 0)) around[to] = one * share;
      middle[to] = (middle[to] ?? 0) + one * soft;
    }
  }
  for (let at = 0; at < cover.length; at++) {
    const own = middle[at] ?? 0;
    const sunk = bank?.seen[at] ?? 0;
    const alpha = Math.max(around[at] ?? 0, own, sunk);
    if (alpha <= 0) continue;
    const shaded = 0.16 * (deep[at] ?? 0) ** 2;
    // The edge of the bank is a little darker, where the foot goes into the snow.
    const bright = 0.45 + 0.55 * (bank?.inside[at] ?? 0) ** 2;
    for (let k = 0; k < 3; k++) {
      const cap = mix(tints.line[k] ?? 0, mix(tints.snow[k] ?? 0, tints.line[k] ?? 0, shaded), own);
      picture.data[at * 4 + k] = mix(cap, mix(tints.line[k] ?? 0, ground?.[k] ?? 0, bright), sunk);
    }
    picture.data[at * 4 + 3] = 255 * alpha;
  }
  context.putImageData(picture, 0, 0);
  return canvas;
}

/** All of these by keys that begin with the size. */
const shapes = new Map<string, Promise<Shape>>();
/** Addresses of finished pictures: a few for every piece. */
const caps = new Map<string, string>();
const making = new Set<string>();
/** The sizes that are kept, the latest first: the one in use, and that of a screen held the other way. */
const sizes: number[] = [];
const SIZES_KEPT = 2;

/** Notes that this size is in use, and forgets the pictures of a size that was left long ago. */
function use(size: number): void {
  if (sizes[0] === size) return;
  sizes.splice(0, sizes.length, ...[size, ...sizes.filter((other) => other !== size)].slice(0, SIZES_KEPT));
  const gone = (key: string) => !sizes.some((kept) => key.startsWith(`${kept}|`));
  for (const key of shapes.keys()) if (gone(key)) shapes.delete(key);
  for (const [key, address] of caps) {
    if (!gone(key)) continue;
    URL.revokeObjectURL(address);
    caps.delete(key);
  }
}

/** Called whenever a picture is finished. */
export const capReady = new Set<() => void>();

/**
 * The address of a picture with the snow for this piece, and with the snow that it stands in when
 * that has a colour. When there is none yet, it is made, and `capReady` tells; a piece whose
 * picture cannot be loaded stays without snow.
 */
export function capNow(url: string, size: number, amount: number, tints: CapTints, ground?: Rgb): string | undefined {
  use(size);
  const key = [size, url, amount, tints.snow, tints.line, tints.block, ground].join('|');
  if (caps.has(key) || making.has(key)) return caps.get(key);
  making.add(key);
  const shapeKey = `${size}|${url}`;
  const shape = shapes.get(shapeKey) ?? shapeOf(url, size);
  shapes.set(shapeKey, shape);
  shape.then(
    (drawn) =>
      later(() => {
        const done = (blob: Blob | null) => {
          making.delete(key);
          // The board may have got another size meanwhile.
          if (!blob || !sizes.includes(size)) return;
          caps.set(key, URL.createObjectURL(blob));
          for (const tell of capReady) tell();
        };
        if (sizes.includes(size)) drawCap(drawn, amount, tints, ground).toBlob(done);
        else done(null);
      }),
    () => {
      // It may be there the next time.
      making.delete(key);
      shapes.delete(shapeKey);
    },
  );
  return undefined;
}
