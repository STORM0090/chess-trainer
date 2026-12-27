// The outline of the king as a picture of distances: the window he opens into is drawn from it.

import { outline } from '../ui/piece3d/shape.ts';
import { CROSS, CROSS_FOOT, CROSS_HIGH, PROFILE, TALL } from './king.ts';
import { linesOf } from './letters.ts';

type Flat = [number, number];

export interface Sign {
  wide: number;
  high: number;
  /** In heights of the king, positive inside; rows from below. */
  distances: Float32Array;
  /** How wide the picture is, and how much room there is above and below him, in heights of the king. */
  size: [number, number];
}

export function kingSign(wide = 128, high = 256): Sign {
  const right = outline(PROFILE, 0.06, 0.2).map(({ at }): Flat => [at[0] / TALL, at[1] / TALL]);
  const body: Flat[] = [...right, ...right.slice().reverse().map(([x, y]): Flat => [-x, y])];
  const cross = (linesOf(CROSS, 5)[0] ?? []).map(([x, y]): Flat => [(((x - 50) / 100) * CROSS_HIGH) / TALL, (CROSS_FOOT - 0.02 + (y / 100) * CROSS_HIGH) / TALL]);
  const size: [number, number] = [0.62, 0.06];
  const far = (line: Flat[], x: number, y: number): number => {
    let [near, isIn] = [Infinity, false];
    for (let i = 0; i < line.length; i++) {
      const [ax, ay] = line[i] as Flat;
      const [bx, by] = line[(i + 1) % line.length] as Flat;
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      near = Math.min(near, (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2);
      if (ay > y !== by > y && x < (dx * (y - ay)) / dy + ax) isIn = !isIn;
    }
    return Math.sqrt(near) * (isIn ? 1 : -1);
  };
  const distances = new Float32Array(wide * high);
  for (let j = 0; j < high; j++) {
    const y = ((j + 0.5) / high) * (1 + 2 * size[1]) - size[1];
    for (let i = 0; i < wide / 2; i++) {
      const x = ((i + 0.5) / wide - 0.5) * size[0];
      const value = Math.max(far(body, x, y), far(cross, x, y));
      distances[j * wide + i] = distances[j * wide + wide - 1 - i] = value;
    }
  }
  return { wide, high, distances, size };
}
