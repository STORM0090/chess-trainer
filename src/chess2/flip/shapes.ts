// The shapes that only the board that is turned over needs: screws with a real thread, the blade under
// the king, and the two halves of the board. Lengths are in squares.

import { THICK } from '../../ui/board3d/camera.ts';
import { cut, join, lathe, loft, madeOf, type Shape, type Vec, type Vertex } from '../../ui/piece3d/shape.ts';
import { WATER } from '../world/terrain.ts';
import { BOARD } from './bodies.ts';
import { cross } from './space.ts';
import { STUFF } from './shaders.ts';
import { BLADE, HALF, PITCH } from './times.ts';

const direction = (v: Vec): Vec => {
  const long = Math.hypot(...v) || 1;
  return [v[0] / long, v[1] / long, v[2] / long];
};

/** The head lies on the board at 0, the thread is below. A turn to the left lifts it by one step of the thread. */
export function screw(): Shape {
  const dome = cut(
    lathe('M0 0L.225 0Q.25 0 .25 .025L.25 .045Q.25 .064 .234 .074C.19 .108 .11 .136 0 .14', 48, 0.03),
    [[{ out: [1, 0, 0], at: 0.036 }, { out: [-1, 0, 0], at: 0.036 }, { out: [0, -1, 0], at: -0.058 }]],
    [0.3, 0.75],
  );
  const [around, long, steps] = [20, 0.72, 84];
  // Three ridges wind around the shaft, so it looks fine and still comes out quickly.
  const step = PITCH / 3;
  const at = (i: number, k: number): Vec => {
    const [angle, y] = [(i / around) * 2 * Math.PI, -(k / steps) * long];
    const wound = (y / step + (3 * i) / around) % 1;
    const ridge = 1 - Math.abs(2 * (wound < 0 ? wound + 1 : wound) - 1);
    const thin = Math.min(1, (long + y) / 0.12 + 0.15);
    const r = (0.084 + 0.042 * ridge) * thin;
    return [r * Math.cos(angle), y, r * Math.sin(angle)];
  };
  const shaft: Shape = { vertices: [], triangles: [] };
  for (let k = 0; k <= steps; k++) {
    for (let i = 0; i < around; i++) {
      const [left, right, over, under] = [at(i - 1, k), at(i + 1, k), at(i, Math.max(0, k - 1)), at(i, Math.min(steps, k + 1))];
      const up = direction(cross([right[0] - left[0], right[1] - left[1], right[2] - left[2]], [under[0] - over[0], under[1] - over[1], under[2] - over[2]]));
      shaft.vertices.push({ at: at(i, k), up, light: 0.55 + 0.45 * Math.min(1, (Math.hypot(at(i, k)[0], at(i, k)[2]) - 0.07) / 0.055) });
      if (k === steps) continue;
      const [a, b] = [k * around + i, k * around + ((i + 1) % around)];
      shaft.triangles.push(a, b, a + around, b, b + around, a + around);
    }
  }
  return madeOf(STUFF.brass, join(dome, shaft));
}

/** The blade hangs under the foot of the king, its flat side looks at the player. */
export function blade(): Shape {
  const shape: Shape = { vertices: [], triangles: [] };
  const [wide, thick] = [0.215, 0.042];
  /** Half of the outline of a cut through the blade: the edge, the ridge, the hollow in the middle. */
  const line = (share: number, y: number): Vec[] => {
    const [w, t] = [wide * share, thick * Math.min(1, share * 1.4)];
    const half: [number, number][] = [[w, 0], [w * 0.74, t], [-w * 0.74, t], [-w, 0]];
    return [...half, [-w * 0.74, -t] as [number, number], [w * 0.74, -t] as [number, number]].map(([x, z]) => [x, y, z]);
  };
  const cuts = [line(1, 0.02), line(0.94, -BLADE + 0.42), line(0.6, -BLADE + 0.17), line(0.02, -BLADE)];
  cuts.slice(1).forEach((low, k) => {
    const high = cuts[k] as Vec[];
    for (let i = 0; i < 6; i++) {
      const [a, b, c, d] = [high[i], high[(i + 1) % 6], low[(i + 1) % 6], low[i]] as [Vec, Vec, Vec, Vec];
      let up = direction(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]));
      const middle: Vec = [(a[0] + b[0] + c[0] + d[0]) / 4, 0, (a[2] + b[2] + c[2] + d[2]) / 4];
      const isOut = up[0] * middle[0] + up[2] * middle[2] > 0;
      if (!isOut) up = [-up[0], -up[1], -up[2]];
      const first = shape.vertices.length;
      for (const at of [a, b, c, d]) shape.vertices.push({ at, up, light: 1 } satisfies Vertex);
      shape.triangles.push(...(isOut ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((n) => first + n));
    }
  });
  return madeOf(STUFF.steel, shape);
}

/** A square line with round corners. */
const square = (half: number, corner: number, y: number): Vec[] =>
  [0, 1, 2, 3].flatMap((quarter) =>
    Array.from({ length: 6 }, (_, i): Vec => {
      const angle = ((quarter + i / 5) * Math.PI) / 2;
      const [mx, mz] = [quarter === 0 || quarter === 3 ? 1 : -1, quarter < 2 ? 1 : -1];
      return [mx * (half - corner) + corner * Math.cos(angle), y, mz * (half - corner) + corner * Math.sin(angle)];
    }),
  );
const walls = (loops: Vec[][]): Shape => loft(loops.map((points) => ({ points: points.slice().reverse(), light: 1 })));

/** The upper half: the chessboard, as in the trainer, down to the seam. */
export function upperHalf(): Shape {
  const [top, rim, seam] = [square(BOARD - 0.05, 0.05, 0), square(BOARD, 0.1, -0.05), square(BOARD, 0.1, -HALF)];
  const lid: Shape = {
    vertices: [[0, 0, 0] as Vec, ...top].map((at) => ({ at, up: [0, 1, 0] as Vec, light: 1 })),
    triangles: top.flatMap((_, i) => [0, 1 + ((i + 1) % top.length), 1 + i]),
  };
  return join(lid, walls([seam, rim, top]));
}

/** The lower half, as the sea sees it: its frame, open in the middle, down to the seam. */
export function lowerHalf(): Shape {
  const top = 0.035;
  const outer = [square(BOARD, 0.12, -THICK + HALF), square(BOARD, 0.12, top - 0.05), square(BOARD - 0.05, 0.07, top)];
  const inner = [square(4.03, 1e-3, top), square(4, 1e-3, top - 0.03), square(4, 1e-3, WATER - 0.12)];
  const lid: Shape = { vertices: [], triangles: [] };
  const [far, near] = [outer[2] ?? [], inner[0] ?? []];
  for (const at of [...far, ...near]) lid.vertices.push({ at, up: [0, 1, 0], light: 1 });
  far.forEach((_, i) => {
    const [next, count] = [(i + 1) % far.length, far.length];
    lid.triangles.push(i, count + i, next, next, count + i, count + next);
  });
  return join(walls(outer), walls(inner), lid);
}

/** What throws the shadow of the board: thinner than it, or its own sides would lie in the shadow. */
export function core(): Shape {
  const [high, low] = [square(BOARD - 0.03, 0.1, -0.07), square(BOARD - 0.03, 0.1, -0.13)];
  const flat = (points: Vec[], up: Vec): Shape => ({
    vertices: [[0, points[0]?.[1] ?? 0, 0] as Vec, ...points].map((at) => ({ at, up, light: 1 })),
    triangles: points.flatMap((_, i) => (up[1] > 0 ? [0, 1 + ((i + 1) % points.length), 1 + i] : [0, 1 + i, 1 + ((i + 1) % points.length)])),
  });
  return join(flat(high, [0, 1, 0]), flat(low, [0, -1, 0]), walls([low, high]));
}
