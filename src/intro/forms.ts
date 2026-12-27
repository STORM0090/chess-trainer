// Simple bodies the scenes of the intro are built from. All of them are shapes of the modelling kit of the
// trainer (piece3d/shape.ts), so the two can be joined.

import { join, type Shape, type Vec } from '../ui/piece3d/shape.ts';
import { cross, turned, type Spin } from '../chess2/flip/space.ts';

const unit = (v: Vec): Vec => {
  const long = Math.hypot(...v) || 1;
  return [v[0] / long, v[1] / long, v[2] / long];
};

/** Makes a body longer or flatter along its axes, turns it and puts it somewhere. */
export function shaped({ vertices, triangles }: Shape, at: Vec = [0, 0, 0], size: number | Vec = 1, spin: Spin = [0, 0, 0, 1]): Shape {
  const [x, y, z] = typeof size === 'number' ? [size, size, size] : size;
  return {
    vertices: vertices.map((vertex) => {
      const [p, n] = [turned(spin, [vertex.at[0] * x, vertex.at[1] * y, vertex.at[2] * z]), turned(spin, unit([vertex.up[0] / x, vertex.up[1] / y, vertex.up[2] / z]))];
      return { ...vertex, at: [p[0] + at[0], p[1] + at[1], p[2] + at[2]], up: n };
    }),
    // A mirror image turns its triangles around.
    triangles: x * y * z < 0 ? triangles.slice().reverse() : triangles,
  };
}

export const stuffed = (stuff: number, { vertices, triangles }: Shape): Shape => ({ vertices: vertices.map((vertex) => ({ ...vertex, stuff })), triangles });
/** Darkens a body from one height to another, as if it stood in a corner. */
export const shaded = ({ vertices, triangles }: Shape, light: (at: Vec, up: Vec) => number): Shape => ({
  vertices: vertices.map((vertex) => ({ ...vertex, light: vertex.light * light(vertex.at, vertex.up) })),
  triangles,
});

/** A ball of radius 1; `from` and `to` cut it: 1 is its top, -1 its bottom. */
export function orb(turns = 32, rows = 16, from = -1, to = 1): Shape {
  const shape: Shape = { vertices: [], triangles: [] };
  const [low, high] = [Math.asin(from), Math.asin(to)];
  for (let j = 0; j <= rows; j++) {
    const b = low + ((high - low) * j) / rows;
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * 2 * Math.PI;
      const at: Vec = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
      shape.vertices.push({ at, up: at, light: 1 });
      if (j === rows || i === turns) continue;
      const k = j * (turns + 1) + i;
      shape.triangles.push(k, k + 1, k + turns + 2, k, k + turns + 2, k + turns + 1);
    }
  }
  return shape;
}

/** A box around the middle with rounded edges. */
export function slab([wide, high, deep]: Vec, bevel = 0.01): Shape {
  const half: Vec = [wide / 2, high / 2, deep / 2];
  const shape: Shape = { vertices: [], triangles: [] };
  const id = new Map<string, number>();
  const signs = [-1, 1] as const;
  for (const sx of signs) for (const sy of signs) for (const sz of signs) for (const face of [0, 1, 2] as const) {
    const s: Vec = [sx, sy, sz];
    const at = half.map((h, k) => (s[k] ?? 1) * (k === face ? h : h - bevel)) as Vec;
    const up: Vec = [0, 0, 0];
    up[face] = s[face];
    id.set([sx, sy, sz, face].join(), shape.vertices.length);
    shape.vertices.push({ at, up, light: 1 });
  }
  /** Turns the corners so that they run against the clock seen from outside. */
  const put = (names: (readonly [number, number, number, number])[]): void => {
    const points = names.map((name) => id.get(name.join()) ?? 0);
    const [a, b, c] = points.map((k) => shape.vertices[k]?.at as Vec) as [Vec, Vec, Vec];
    const way = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    if (way[0] * a[0] + way[1] * a[1] + way[2] * a[2] < 0) points.reverse();
    for (let i = 1; i + 1 < points.length; i++) shape.triangles.push(points[0] ?? 0, points[i] ?? 0, points[i + 1] ?? 0);
  };
  for (const face of [0, 1, 2] as const) {
    const [u, v] = [(face + 1) % 3, (face + 2) % 3];
    const corner = (s: number, a: number, b: number, own: number): readonly [number, number, number, number] => {
      const c: [number, number, number, number] = [0, 0, 0, own];
      [c[face], c[u], c[v]] = [s, a, b];
      return c;
    };
    for (const s of signs) put([corner(s, -1, -1, face), corner(s, 1, -1, face), corner(s, 1, 1, face), corner(s, -1, 1, face)]);
    // The edges along the axis `face`: between the faces u and v.
    if (bevel > 0) for (const a of signs) for (const b of signs) put([corner(-1, a, b, u), corner(1, a, b, u), corner(1, a, b, v), corner(-1, a, b, v)]);
  }
  if (bevel > 0) for (const sx of signs) for (const sy of signs) for (const sz of signs) put([0, 1, 2].map((face) => [sx, sy, sz, face] as const));
  return shape;
}

/** A round tube along a line of points; its ends are round. `radius` gives its thickness along the way. */
export function tube(points: readonly Vec[], radius: number | ((share: number) => number), turns = 12): Shape {
  const thick = typeof radius === 'number' ? () => radius : radius;
  const shape: Shape = { vertices: [], triangles: [] };
  const last = points.length - 1;
  const ways = points.map((_, i) => {
    const [a, b] = [points[Math.max(0, i - 1)] as Vec, points[Math.min(last, i + 1)] as Vec];
    return unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  });
  const rings: { at: Vec; way: Vec; r: number; lean: number }[] = [];
  const caps = 4;
  const end = (i: number, sign: number): void => {
    const [at, way, r] = [points[i] as Vec, ways[i] as Vec, thick(i / last)];
    for (let k = 0; k < caps; k++) {
      const a = (((sign < 0 ? k : caps - k) - (sign < 0 ? 0 : 0)) / caps) * (Math.PI / 2);
      const [out, along] = [Math.sin(a) * r, Math.cos(a) * r * sign];
      if (sign > 0 && k === 0) continue;
      rings.push({ at: [at[0] + way[0] * along, at[1] + way[1] * along, at[2] + way[2] * along], way, r: out, lean: Math.cos(a) * sign });
    }
  };
  end(0, -1);
  points.forEach((at, i) => rings.push({ at, way: ways[i] as Vec, r: thick(i / last), lean: 0 }));
  end(last, 1);
  const tip = points[last] as Vec;
  const [way, r] = [ways[last] as Vec, thick(1)];
  rings.push({ at: [tip[0] + way[0] * r, tip[1] + way[1] * r, tip[2] + way[2] * r], way, r: 0, lean: 1 });
  // The side vector is carried along without twisting.
  const start = (ways[0] as Vec);
  let across = unit(cross(start, Math.abs(start[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  for (const ring of rings) {
    const dot = across[0] * ring.way[0] + across[1] * ring.way[1] + across[2] * ring.way[2];
    across = unit([across[0] - ring.way[0] * dot, across[1] - ring.way[1] * dot, across[2] - ring.way[2] * dot]);
    const over = cross(ring.way, across);
    for (let i = 0; i < turns; i++) {
      const [c, s] = [Math.cos((i / turns) * 2 * Math.PI), Math.sin((i / turns) * 2 * Math.PI)];
      const out: Vec = [across[0] * c + over[0] * s, across[1] * c + over[1] * s, across[2] * c + over[2] * s];
      const flat = Math.sqrt(1 - ring.lean ** 2);
      shape.vertices.push({
        at: [ring.at[0] + out[0] * ring.r, ring.at[1] + out[1] * ring.r, ring.at[2] + out[2] * ring.r],
        up: unit([out[0] * flat + ring.way[0] * ring.lean, out[1] * flat + ring.way[1] * ring.lean, out[2] * flat + ring.way[2] * ring.lean]),
        light: 1,
      });
    }
  }
  for (let k = 0; k + 1 < rings.length; k++) {
    for (let i = 0; i < turns; i++) {
      const [a, b] = [k * turns + i, k * turns + ((i + 1) % turns)];
      shape.triangles.push(a, b, a + turns, b, b + turns, a + turns);
    }
  }
  return shape;
}

/** Points on a circle around the middle, in the plane of the picture; angles in degrees, 0 is on the right. */
export const arc = (radius: number, from: number, to: number, steps = 12, flat = 1): Vec[] =>
  Array.from({ length: steps + 1 }, (_, i): Vec => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [radius * Math.cos(a), radius * Math.sin(a) * flat, 0];
  });

/** A flat net: `u` and `v` are its sides, from the corner `at`. Its front is where u goes to the right and v up. */
export function sheet(at: Vec, u: Vec, v: Vec, across = 1, down = 1, light: (a: number, b: number) => number = () => 1): Shape {
  const up = unit(cross(u, v));
  const shape: Shape = { vertices: [], triangles: [] };
  for (let j = 0; j <= down; j++) {
    for (let i = 0; i <= across; i++) {
      const [a, b] = [i / across, j / down];
      shape.vertices.push({ at: [at[0] + u[0] * a + v[0] * b, at[1] + u[1] * a + v[1] * b, at[2] + u[2] * a + v[2] * b], up, light: light(a, b) });
      if (i === across || j === down) continue;
      const k = j * (across + 1) + i;
      shape.triangles.push(k, k + 1, k + across + 2, k, k + across + 2, k + across + 1);
    }
  }
  return shape;
}

/** A cloud: balls that sink into each other, each darker below. */
export const cloud = (balls: readonly (readonly [x: number, y: number, z: number, r: number])[], turns = 18): Shape =>
  shaded(join(...balls.map(([x, y, z, r]) => shaped(orb(turns, Math.round(turns / 2)), [x, y, z], r))), (_, up) => 0.72 + 0.28 * up[1]);
