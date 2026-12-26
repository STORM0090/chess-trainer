// The land of the 3D sea map: from letters, one for each cell, to a map of heights and to mountains.
// Only numbers, no graphics. Lengths are in cells; the surface of the land is at 0, x goes to the
// right, z towards the player, and the middle of the map is 0.

import type { Shape, Vec, Vertex } from '../../ui/piece3d/shape.ts';
import { finish, type Steps } from './steps.ts';
import { STUFF } from './stuff.ts';

export const GROUND = { sea: 0, land: 1, mountain: 2, castle: 3, bridge: 4, island: 5, wood: 6 } as const;
const LETTERS: Record<string, number> = { '~': 0, '.': 1, '^': 2, '#': 3, '=': 4, i: 5, t: 6 };

export interface Land {
  width: number;
  height: number;
  /** What every cell is, row after row from the far left corner. */
  kinds: number[];
}

/** The sea lies so far under the land. */
export const WATER = -0.15;
/** Points of the map of heights along one cell. */
export const FINE = 32;
/** The beach begins so far inside the coast. */
const BEACH = 0.17;
/** Farther than this from its edge a post neither darkens the ground nor gathers foam. */
const REACH = 0.9;

export function landOf(rows: readonly string[]): Land {
  return { width: rows[0]?.length ?? 0, height: rows.length, kinds: rows.flatMap((row) => [...row].map((letter) => LETTERS[letter] ?? 0)) };
}

export const isWet = (kind: number): boolean => kind === GROUND.sea || kind === GROUND.bridge;

/** The middle of a cell. */
export const middleOf = ({ width, height }: Land, cell: number): [x: number, z: number] => [
  (cell % width) + 0.5 - width / 2,
  Math.floor(cell / width) + 0.5 - height / 2,
];

/** The cell at a place, or -1 beside the map. */
export function cellAt({ width, height }: Land, x: number, z: number): number {
  const [column, row] = [Math.floor(x + width / 2), Math.floor(z + height / 2)];
  return column < 0 || row < 0 || column >= width || row >= height ? -1 : row * width + column;
}

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A number from 0 to 1 for a point of a grid. */
const hash = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export function noise(x: number, y: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [smooth(0, 1, x - ix), smooth(0, 1, y - iy)];
  const above = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
  const below = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
  return above * (1 - fy) + below * fy;
}

/** For every point the distance to the nearest one that is `inside` (Felzenszwalb and Huttenlocher). */
function distances(inside: Uint8Array, width: number, height: number): Float32Array {
  const far = 1e9;
  const out = Float32Array.from(inside, (value) => (value ? 0 : far));
  const longest = Math.max(width, height);
  const [value, hills, edges] = [new Float64Array(longest), new Int32Array(longest), new Float64Array(longest + 1)];
  const line = (start: number, step: number, count: number): void => {
    for (let i = 0; i < count; i++) value[i] = out[start + i * step] ?? far;
    let last = 0;
    [edges[0], edges[1]] = [-Infinity, Infinity];
    const meet = (q: number, v: number): number => ((value[q] ?? 0) + q * q - (value[v] ?? 0) - v * v) / (2 * q - 2 * v);
    for (let q = 1; q < count; q++) {
      let at = meet(q, hills[last] ?? 0);
      while (at <= (edges[last] ?? 0)) at = meet(q, hills[--last] ?? 0);
      hills[++last] = q;
      [edges[last], edges[last + 1]] = [at, Infinity];
    }
    for (let q = 0, k = 0; q < count; q++) {
      while ((edges[k + 1] ?? 0) < q) k++;
      const v = hills[k] ?? 0;
      out[start + q * step] = (q - v) ** 2 + (value[v] ?? 0);
    }
  };
  for (let x = 0; x < width; x++) line(x, width, height);
  for (let y = 0; y < height; y++) line(y * width, 1, width);
  return out.map(Math.sqrt);
}

/** Something round that stands on the ground or in the water: it takes light away around it, and foam gathers there. */
export interface Post {
  x: number;
  z: number;
  radius: number;
  /** How dark it is beside it, 0 to 1. */
  shade: number;
  /** Whether foam gathers around it. */
  foam: boolean;
}

export interface Heights {
  width: number;
  height: number;
  data: Float32Array;
}

/**
 * The map of heights, four numbers for a point: the height; how much light is left beside what stands
 * there; how far the coast is, more than 0 on land; how far the nearest foam is, for the sea.
 */
export function* heightsInSteps(land: Land, posts: readonly Post[] = [], fine = FINE): Steps<Heights> {
  const [width, height] = [land.width * fine, land.height * fine];
  const count = width * height;
  // Dry cells, a little restless at the edge and with round corners.
  const dry = (x: number, y: number): number => {
    const [column, row] = [Math.min(land.width - 1, Math.max(0, Math.floor(x))), Math.min(land.height - 1, Math.max(0, Math.floor(y)))];
    return isWet(land.kinds[row * land.width + column] ?? 0) ? 0 : 1;
  };
  const ways = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)] as const);
  // Where all cells around are alike there is no coast, and nothing to look for.
  const alike = land.kinds.map((_, cell) => {
    const [column, row] = [cell % land.width, Math.floor(cell / land.width)];
    const here = dry(column, row);
    return [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => dry(column + dx, row + dy) === here));
  });
  const inside = new Uint8Array(count);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = Math.floor(y / fine) * land.width + Math.floor(x / fine);
      if (alike[cell]) {
        inside[y * width + x] = isWet(land.kinds[cell] ?? 0) ? 0 : 1;
        continue;
      }
      const [px, py] = [(x + 0.5) / fine, (y + 0.5) / fine];
      const [wx, wy] = [px + 0.11 * (noise(px * 2.6, py * 2.6) - 0.5), py + 0.11 * (noise(px * 2.6 + 9, py * 2.6 + 5) - 0.5)];
      let sum = 2 * dry(wx, wy);
      for (const [c, s] of ways) sum += dry(wx + 0.17 * c, wy + 0.17 * s) + dry(wx + 0.34 * c, wy + 0.34 * s);
      inside[y * width + x] = sum > 15.4 ? 1 : 0;
    }
    yield;
  }
  const toLand = distances(inside, width, height);
  yield;
  const toSea = distances(inside.map((value) => 1 - value), width, height);
  yield;
  // Every cell knows the posts that are near enough to matter.
  const near: Post[][] = land.kinds.map(() => []);
  for (const post of posts) {
    const [column, row] = [post.x + land.width / 2, post.z + land.height / 2];
    const reach = post.radius + REACH;
    for (let y = Math.max(0, Math.floor(row - reach)); y <= Math.min(land.height - 1, Math.floor(row + reach)); y++) {
      for (let x = Math.max(0, Math.floor(column - reach)); x <= Math.min(land.width - 1, Math.floor(column + reach)); x++) near[y * land.width + x]?.push(post);
    }
  }
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    if (i % width === 0) yield;
    const [x, y] = [((i % width) + 0.5) / fine, (Math.floor(i / width) + 0.5) / fine];
    // Halfway between the two last points of either side lies the coast.
    const coast = (inside[i] ? (toSea[i] ?? 0) - 0.5 : 0.5 - (toLand[i] ?? 0)) / fine;
    const rough = noise(x * 7, y * 7) - 0.5;
    const beach = WATER * (1 - smooth(-0.015, BEACH, coast));
    const bed = WATER - 0.05 - 0.62 * smooth(0, 1.5, -coast) + 0.07 * rough * smooth(0, 0.3, -coast);
    const [px, pz] = [x - land.width / 2, y - land.height / 2];
    let [open, foam] = [1, -coast];
    for (const post of near[Math.floor(y) * land.width + Math.floor(x)] ?? []) {
      const far = Math.hypot(post.x - px, post.z - pz) - post.radius;
      open *= 1 - post.shade * Math.exp(-Math.max(0, far) * 11);
      if (post.foam) foam = Math.min(foam, far);
    }
    data[i * 4] = coast > 0 ? beach + 0.012 * rough * smooth(0, 0.1, coast) * (1 - smooth(BEACH, 0.3, coast)) : Math.min(bed, WATER);
    data[i * 4 + 1] = open;
    data[i * 4 + 2] = coast;
    data[i * 4 + 3] = foam;
  }
  return { width, height, data };
}

export const heightsOf = (land: Land, posts?: readonly Post[], fine?: number): Heights => finish(heightsInSteps(land, posts, fine));

/** The height of the land at a place, without what stands on it. */
export const levelOf = (kind: number): number => (kind === GROUND.sea ? WATER : 0);

/* Mountains */

interface Peak {
  x: number;
  z: number;
  high: number;
  steep: number;
  turn: number;
}

/** Steps of the net of a mountain along one cell. */
const NET = 9;

/** All mountains of the map in one shape, or those of one cell: flat facets, as on the other models. */
export function mountainsOf(land: Land, only?: number): Shape {
  const shape: Shape = { vertices: [], triangles: [] };
  const isMountain = (column: number, row: number): boolean =>
    column >= 0 && row >= 0 && column < land.width && row < land.height && land.kinds[row * land.width + column] === GROUND.mountain;
  const peaks: Peak[] = [];
  for (let row = 0; row < land.height; row++) {
    for (let column = 0; column < land.width; column++) {
      if (!isMountain(column, row)) continue;
      const luck = (n: number): number => hash(column * 5.3 + n, row * 7.7 - n);
      const add = (dx: number, dz: number, high: number, steep: number): void => {
        peaks.push({ x: column + 0.5 + dx, z: row + 0.5 + dz, high, steep, turn: luck(peaks.length) * 6.28 });
      };
      add(0.16 * (luck(1) - 0.5), 0.16 * (luck(2) - 0.5), 0.98 + 0.34 * luck(3), 2.35);
      const angle = luck(4) * 6.28;
      add(0.25 * Math.cos(angle), 0.25 * Math.sin(angle), 0.5 + 0.22 * luck(5), 2.6);
      add(-0.27 * Math.cos(angle + 0.7), -0.27 * Math.sin(angle + 0.7), 0.36 + 0.2 * luck(6), 2.5);
      // Neighbours are one range: a ridge goes over the edge between them.
      if (isMountain(column + 1, row)) add(0.5, 0.1 * (luck(7) - 0.5), 0.72, 2);
      if (isMountain(column, row + 1)) add(0.1 * (luck(8) - 0.5), 0.5, 0.72, 2);
    }
  }
  // Of a peak that is farther away than this nothing is above the ground.
  const near = new Map<string, Peak[]>();
  const around = (x: number, z: number): Peak[] => {
    const key = `${Math.floor(x)} ${Math.floor(z)}`;
    let list = near.get(key);
    if (!list) {
      const [mx, mz] = [Math.floor(x) + 0.5, Math.floor(z) + 0.5];
      near.set(key, (list = peaks.filter((peak) => Math.max(Math.abs(peak.x - mx), Math.abs(peak.z - mz)) < 1.6)));
    }
    return list;
  };
  const highAt = (x: number, z: number): number => {
    let high = -0.3;
    for (const peak of around(x, z)) {
      const [dx, dz] = [x - peak.x, z - peak.z];
      const angle = Math.atan2(dz, dx) + peak.turn;
      const far = Math.hypot(dx, dz) * (1 + 0.2 * Math.sin(3 * angle) + 0.13 * Math.sin(7 * angle + 1));
      high = Math.max(high, peak.high - peak.steep * far);
    }
    return high + 0.09 * (noise(x * 9, z * 9) - 0.5);
  };
  const points = new Map<string, Vec>();
  const at = (i: number, j: number): Vec => {
    const key = `${i} ${j}`;
    const known = points.get(key);
    if (known) return known;
    const [x, z] = [(i + 0.62 * (hash(i, j) - 0.5)) / NET, (j + 0.62 * (hash(j, i + 40) - 0.5)) / NET];
    const point: Vec = [x - land.width / 2, Math.max(-0.08, highAt(x, z)), z - land.height / 2];
    points.set(key, point);
    return point;
  };
  const face = (a: Vec, b: Vec, c: Vec): void => {
    if (Math.max(a[1], b[1], c[1]) <= -0.04) return;
    const [u, v] = [b, c].map((p) => [p[0] - a[0], p[1] - a[1], p[2] - a[2]]) as [Vec, Vec];
    const normal: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...normal) || 1;
    const up = normal.map((value) => value / long) as Vec;
    const first = shape.vertices.length;
    for (const point of [a, b, c]) {
      // It is darker near the ground and between the ridges.
      const [x, z] = [point[0] + land.width / 2, point[2] + land.height / 2];
      const beside = [0, 1, 2, 3, 4, 5].reduce((sum, k) => sum + highAt(x + 0.17 * Math.cos(k * 1.047), z + 0.17 * Math.sin(k * 1.047)), 0) / 6;
      const light = Math.min(1, Math.max(0.25, 0.82 + 1.6 * (point[1] - beside - 0.1))) * (0.62 + 0.38 * smooth(0, 0.35, point[1]));
      shape.vertices.push({ at: point, up, light, stuff: STUFF.mountain } satisfies Vertex);
    }
    shape.triangles.push(first, first + 1, first + 2);
  };
  for (let row = 0; row < land.height; row++) {
    for (let column = 0; column < land.width; column++) {
      if (!isMountain(column, row) || (only !== undefined && only !== row * land.width + column)) continue;
      for (let j = row * NET; j < (row + 1) * NET; j++) {
        for (let i = column * NET; i < (column + 1) * NET; i++) {
          const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
          if ((i + j) % 2 === 0) {
            face(a, c, d);
            face(a, d, b);
          } else {
            face(a, c, b);
            face(b, c, d);
          }
        }
      }
    }
  }
  return shape;
}
