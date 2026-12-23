// A stroke of lightning that climbs over the surface of a shape. The way of every branch is the
// cheapest one through a cloud of random points on the surface; where many branches share a way,
// the stroke is thick. That is how the burnt figures of real lightning look as well.

import { cross, dot, sub, type Shape, type Vec, type Vertex } from '../shape.ts';

export interface Strike {
  /** Eight numbers for every piece of the stroke: both ends and half the thickness there. */
  lines: Float32Array;
  /** For every cell of space the four nearest lines, counted from 1. */
  cells: { size: [number, number, number]; data: Uint16Array };
}

/** The space around the piece and the size of a cell. The shader needs the same numbers. */
export const LOW: Vec = [-0.72, -0.04, -0.72];
export const CELL = 0.04;
const SIZE: [number, number, number] = [36, 60, 36];
/** Lines are known up to this distance. */
export const REACH = 0.1;

/** The same numbers in the same order for the same seed. */
export function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Finds points that are close to each other. The cells are as large as the largest question. */
class Grid {
  readonly points: number[] = [];
  private readonly wide: [number, number, number];
  private readonly first: Int32Array;
  private readonly next: number[] = [];

  constructor(private readonly cell: number) {
    this.wide = SIZE.map((size) => Math.ceil((size * CELL) / cell) + 2) as [number, number, number];
    this.first = new Int32Array(this.wide[0] * this.wide[1] * this.wide[2]).fill(-1);
  }

  private index(x: number, y: number, z: number): number {
    const [i, j, k] = [x - LOW[0], y - LOW[1], z - LOW[2]].map((value) => Math.floor(value / this.cell) + 1) as Vec;
    return (k * this.wide[1] + j) * this.wide[0] + i;
  }

  add([x, y, z]: Vec): void {
    const cell = this.index(x, y, z);
    this.next.push(this.first[cell] ?? -1);
    this.first[cell] = this.points.push(x, y, z) / 3 - 1;
  }

  /** Every point closer than a cell, until `visit` says stop with `true`. */
  around([x, y, z]: Vec, visit: (point: number, far: number) => boolean | void): boolean {
    const middle = this.index(x, y, z);
    for (let k = -1; k <= 1; k++) {
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          let p = this.first[middle + (k * this.wide[1] + j) * this.wide[0] + i] ?? -1;
          for (; p >= 0; p = this.next[p] ?? -1) {
            const [dx, dy, dz] = [(this.points[p * 3] ?? 0) - x, (this.points[p * 3 + 1] ?? 0) - y, (this.points[p * 3 + 2] ?? 0) - z];
            const far = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (far < this.cell && visit(p, far)) return true;
          }
        }
      }
    }
    return false;
  }
}

/** Random points on the surface, none closer to another one than `apart`. */
function scatter({ vertices, triangles }: Shape, tries: number, apart: number, random: () => number): Vertex[] {
  const corner = (i: number): Vertex => vertices[triangles[i] ?? 0] as Vertex;
  const sums = new Float64Array(triangles.length / 3);
  let area = 0;
  for (let i = 0; i < sums.length; i++) {
    const [a, b, c] = [corner(i * 3).at, corner(i * 3 + 1).at, corner(i * 3 + 2).at];
    area += Math.hypot(...cross(sub(b, a), sub(c, a)));
    sums[i] = area;
  }
  const taken = new Grid(apart);
  const found: Vertex[] = [];
  for (let k = 0; k < tries; k++) {
    const wanted = random() * area;
    let [low, high] = [0, sums.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((sums[middle] ?? 0) < wanted) low = middle + 1;
      else high = middle;
    }
    const [a, b, c] = [corner(low * 3), corner(low * 3 + 1), corner(low * 3 + 2)];
    const root = Math.sqrt(random());
    const [toB, toC] = [root * random(), root];
    const on = (axis: 0 | 1 | 2): number => a.at[axis] + (b.at[axis] - a.at[axis]) * (toC - toB) + (c.at[axis] - a.at[axis]) * toB;
    const at: Vec = [on(0), on(1), on(2)];
    if (taken.around(at, () => true)) continue;
    taken.add(at);
    found.push({ at, up: a.up, light: Math.min(a.light, b.light, c.light) });
  }
  return found;
}

/** Ways from the roots to every point: for each the point before it, and the order they were found in. */
function ways(points: Vertex[], roots: number[], reach: number, random: () => number): { before: Int32Array; order: number[] } {
  const grid = new Grid(reach);
  for (const { at } of points) grid.add(at);
  // Every point is easy or hard to pass: that makes the zigzag. Deep folds are harder.
  const mood = points.map(({ light }) => (0.35 + 2.4 * random() ** 2) * (1.6 - 0.6 * light));
  const cost = new Float64Array(points.length).fill(Infinity);
  const before = new Int32Array(points.length).fill(-1);
  const order: number[] = [];
  const heap: [number, number][] = [];
  const push = (value: number, index: number): void => {
    let i = heap.push([value, index]) - 1;
    for (let up = (i - 1) >> 1; i > 0 && (heap[up]?.[0] ?? 0) > value; up = (i - 1) >> 1) {
      heap[i] = heap[up] as [number, number];
      heap[(i = up)] = [value, index];
    }
  };
  const pop = (): [number, number] | undefined => {
    const [top, last] = [heap[0], heap.pop()];
    if (!last || heap.length === 0) return top;
    let i = 0;
    for (;;) {
      const [left, right] = [2 * i + 1, 2 * i + 2];
      const next = (heap[right]?.[0] ?? Infinity) < (heap[left]?.[0] ?? Infinity) ? right : left;
      if ((heap[next]?.[0] ?? Infinity) >= last[0]) break;
      heap[i] = heap[next] as [number, number];
      i = next;
    }
    heap[i] = last;
    return top;
  };
  for (const root of roots) {
    cost[root] = 0;
    push(0, root);
  }
  for (let top = pop(); top; top = pop()) {
    const [value, i] = top;
    if (value > (cost[i] ?? 0)) continue;
    order.push(i);
    const { at, up } = points[i] as Vertex;
    grid.around(at, (j, far) => {
      const other = points[j] as Vertex;
      if (far === 0 || dot(up, other.up) < -0.3) return;
      // Upwards is easier than down or around.
      const next = value + far * (mood[j] ?? 1) * (1.25 - (0.5 * (other.at[1] - at[1])) / far);
      if (next >= (cost[j] ?? 0)) return;
      cost[j] = next;
      before[j] = i;
      push(next, j);
    });
  }
  return { before, order };
}

export interface Growth {
  /** Where the stroke starts. */
  roots: Vec[];
  /** Points where it must not go. */
  free: (at: Vec) => boolean;
  /** How much a branch wants to end here; 0 means never. */
  wish: (at: Vec) => number;
  branches: number;
  seed: number;
}

export function strike(shape: Shape, { roots, free, wish, branches, seed }: Growth): Strike {
  const random = dice(seed);
  const points = scatter(shape, 14000, 0.022, random).filter(({ at }) => !free(at));
  const nearest = (to: Vec): number => {
    let best = 0;
    points.forEach(({ at }, i) => {
      if (Math.hypot(...sub(at, to)) < Math.hypot(...sub((points[best] as Vertex).at, to))) best = i;
    });
    return best;
  };
  const { before, order } = ways(points, roots.map(nearest), 0.054, random);
  // The highest point is always an end: the stroke goes through the whole piece.
  const top = order.reduce((best, i) => ((points[i]?.at[1] ?? 0) > (points[best]?.at[1] ?? 0) ? i : best), order[0] ?? 0);
  const ends = [top];
  for (let tries = 0; ends.length < branches && tries < branches * 60; tries++) {
    const i = order[Math.floor(random() * order.length)] ?? 0;
    if (random() < wish((points[i] as Vertex).at)) ends.push(i);
  }
  const load = new Float32Array(points.length);
  for (const end of ends) load[end] = (load[end] ?? 0) + 1;
  for (const i of order.slice().reverse()) {
    const from = before[i] ?? -1;
    if (from >= 0) load[from] = (load[from] ?? 0) + (load[i] ?? 0);
  }
  const half = (i: number): number => 0.0012 + 0.0032 * (load[i] ?? 0) ** 0.5;
  const used = order.filter((i) => (load[i] ?? 0) > 0 && (before[i] ?? -1) >= 0);
  const lines = new Float32Array(Math.max(1, used.length) * 8);
  used.forEach((i, k) => {
    const from = before[i] ?? 0;
    // At a fork the branch starts as thin as it goes on.
    lines.set([...(points[from] as Vertex).at, Math.min(half(from), half(i) * 1.25), ...(points[i] as Vertex).at, half(i)], k * 8);
  });
  return { lines, cells: cellsOf(lines, used.length) };
}

/** Sorts the lines into the cells of space around them. */
function cellsOf(lines: Float32Array, count: number): Strike['cells'] {
  const [w, h, d] = SIZE;
  const data = new Uint16Array(w * h * d * 4);
  const near = new Float32Array(w * h * d * 4).fill(REACH + CELL);
  for (let k = 0; k < count; k++) {
    const [ax = 0, ay = 0, az = 0, wa = 0, bx = 0, by = 0, bz = 0] = lines.subarray(k * 8, k * 8 + 8);
    const [wx, wy, wz] = [bx - ax, by - ay, bz - az];
    const long = wx * wx + wy * wy + wz * wz || 1;
    const from = (a: number, b: number, axis: 0 | 1 | 2): number => Math.max(0, Math.floor((Math.min(a, b) - REACH - LOW[axis]) / CELL));
    const to = (a: number, b: number, axis: 0 | 1 | 2): number =>
      Math.min(SIZE[axis] - 1, Math.floor((Math.max(a, b) + REACH - LOW[axis]) / CELL));
    for (let z = from(az, bz, 2); z <= to(az, bz, 2); z++) {
      for (let y = from(ay, by, 1); y <= to(ay, by, 1); y++) {
        for (let x = from(ax, bx, 0); x <= to(ax, bx, 0); x++) {
          const [qx, qy, qz] = [LOW[0] + (x + 0.5) * CELL - ax, LOW[1] + (y + 0.5) * CELL - ay, LOW[2] + (z + 0.5) * CELL - az];
          const share = Math.min(1, Math.max(0, (qx * wx + qy * wy + qz * wz) / long));
          let far = Math.hypot(qx - wx * share, qy - wy * share, qz - wz * share) - wa;
          let line = k + 1;
          const cell = ((z * h + y) * w + x) * 4;
          // Kept in order, the nearest first.
          for (let i = cell; i < cell + 4; i++) {
            const other = near[i] ?? 0;
            if (far >= other) continue;
            [near[i], far] = [far, other];
            [data[i], line] = [line, data[i] ?? 0];
          }
        }
      }
    }
  }
  return { size: SIZE, data };
}
