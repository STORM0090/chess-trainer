// The snow on a piece. It lies on whatever looks up in the outline of the picture, so it fits every
// set of pieces; steep sides keep their own edge, and the piece can still be told by its shape.

import { heightAt, smooth } from './field';
import { mix, type Rgb } from './ground';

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

/** How solid the picture is at every pixel, from 0 to 1, without the glow that some pieces have. */
interface Shape {
  size: number;
  solid: Float32Array;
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
  return { size, solid: Float32Array.from({ length: size * size }, (_, i) => smooth(0.55, 0.95, (data[i * 4 + 3] ?? 0) / 255)) };
}

/** The heights at which the outline begins under open air, for every column of the picture. */
function topsOf({ size, solid }: Shape): number[][] {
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
 * The snow that a piece stands in when it never moved: a low bank before its foot. For a place of
 * the picture: how far it is inside the bank, and how much of the bank is seen there.
 */
function bankOf({ size, solid }: Shape): (x: number, y: number) => [number, number] {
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
  return (x, y) => {
    const side = Math.abs(x - middle) / half;
    if (side >= 1 || y > bottom) return [0, 0];
    const top = bottom - size * (0.09 + 0.05 * heightAt((x / size) * 150 + 200, foot)) * Math.sqrt(1 - side ** 4);
    const inside = smooth(top - size * 0.007, top + size * 0.014, y);
    return [inside, inside * (1 - smooth(bottom - size * 0.02, bottom, y))];
  };
}

function drawCap(shape: Shape, amount: number, tints: CapTints, ground: Rgb | undefined): HTMLCanvasElement {
  const { size } = shape;
  const bank = ground && bankOf(shape);
  const tops = topsOf(shape);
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
  const line = Math.max(1, size * 0.011);
  const far = Math.ceil(line);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let around = 0;
      let middle = 0;
      for (let dy = -far; dy <= far; dy++) {
        for (let dx = -far; dx <= far; dx++) {
          if (x + dx < 0 || x + dx >= size) continue;
          const one = cover[(y + dy) * size + x + dx] ?? 0;
          around = Math.max(around, one * Math.min(1, Math.max(0, line + 0.5 - Math.hypot(dx, dy))));
          if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) middle += one / 9;
        }
      }
      const [inside, sunk] = bank?.(x, y) ?? [0, 0];
      const alpha = Math.max(around, middle, sunk);
      if (alpha <= 0) continue;
      const pixel = (y * size + x) * 4;
      const shaded = 0.16 * (deep[y * size + x] ?? 0) ** 2;
      for (let k = 0; k < 3; k++) {
        const cap = mix(tints.line[k] ?? 0, mix(tints.snow[k] ?? 0, tints.line[k] ?? 0, shaded), middle);
        // The edge of the bank is a little darker, where the foot goes into the snow.
        const edge = mix(tints.line[k] ?? 0, ground?.[k] ?? 0, 0.45 + 0.55 * inside ** 2);
        picture.data[pixel + k] = mix(cap, edge, sunk);
      }
      picture.data[pixel + 3] = 255 * alpha;
    }
  }
  context.putImageData(picture, 0, 0);
  return canvas;
}

const shapes = new Map<string, Promise<Shape>>();
/** Addresses of finished pictures. They stay for as long as the page lives: a few for every piece. */
const caps = new Map<string, string>();
const making = new Set<string>();
/** Called whenever a picture is finished. */
export const capReady = new Set<() => void>();

/**
 * The address of a picture with the snow for this piece, and with the snow that it stands in when
 * that has a colour. When there is none yet, it is made, and `capReady` tells; a piece whose
 * picture cannot be loaded stays without snow.
 */
export function capNow(url: string, size: number, amount: number, tints: CapTints, ground?: Rgb): string | undefined {
  const key = [url, size, amount, tints.snow, tints.line, tints.block, ground].join('|');
  if (caps.has(key) || making.has(key)) return caps.get(key);
  making.add(key);
  const shapeKey = `${size}|${url}`;
  const shape = shapes.get(shapeKey) ?? shapeOf(url, size);
  shapes.set(shapeKey, shape);
  shape.then(
    (drawn) =>
      drawCap(drawn, amount, tints, ground).toBlob((blob) => {
        making.delete(key);
        if (!blob) return;
        caps.set(key, URL.createObjectURL(blob));
        for (const tell of capReady) tell();
      }),
    () => {
      // It may be there the next time.
      making.delete(key);
      shapes.delete(shapeKey);
    },
  );
  return undefined;
}
