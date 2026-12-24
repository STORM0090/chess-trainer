// Makes a triangle mesh smaller without losing its shape: edge collapse by quadric error
// (Garland and Heckbert, 1997), where the direction of the surface counts as well (Hoppe, 1999).
// Used by scripts/build-knight.ts; pure functions, no files.

export interface Mesh {
  /** x, y, z of every point. */
  points: Float64Array;
  /** Three point numbers for every triangle, counter-clockwise seen from outside. */
  triangles: Uint32Array;
}

export type Vec = [number, number, number];

export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: Vec): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec): Vec => {
  const l = length(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const pointOf = (mesh: Mesh, index: number): Vec => [
  mesh.points[index * 3] ?? 0,
  mesh.points[index * 3 + 1] ?? 0,
  mesh.points[index * 3 + 2] ?? 0,
];

/** A symmetric 4 by 4 matrix as its 10 upper numbers: the squared error of a point. */
type Quadric = number[];

/**
 * What a point stands for. The first 10 numbers sum up the squared distances to its planes and the
 * squared changes of direction; then for x, y and z of the direction the sum of its slope (3) and
 * offset (1); the last one is the area.
 */
const Q = 10 + 12 + 1;

function addPlane(q: Float64Array, at: number, n: Vec, d: number, weight: number): void {
  const row = [n[0], n[1], n[2], d];
  let k = at * Q;
  for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) q[k] = (q[k++] ?? 0) + weight * (row[i] ?? 0) * (row[j] ?? 0);
}

/** The direction at the corners of a face as a slope: value = slope * point + offset, flat across the face. */
function slopeOf(a: Vec, b: Vec, c: Vec, values: Vec): { slope: Vec; offset: number } {
  const [u, v] = [sub(b, a), sub(c, a)];
  const [uu, uv, vv] = [dot(u, u), dot(u, v), dot(v, v)];
  const det = uu * vv - uv * uv;
  const [du, dv] = [values[1] - values[0], values[2] - values[0]];
  const s = det > 0 ? (vv * du - uv * dv) / det : 0;
  const t = det > 0 ? (uu * dv - uv * du) / det : 0;
  const slope: Vec = [u[0] * s + v[0] * t, u[1] * s + v[1] * t, u[2] * s + v[2] * t];
  return { slope, offset: values[0] - dot(slope, a) };
}

/** Both points together, with the best common direction already taken out. */
function together(q: Float64Array, a: number, b: number): Quadric {
  const s = (i: number) => (q[a * Q + i] ?? 0) + (a === b ? 0 : (q[b * Q + i] ?? 0));
  const sum = Array.from({ length: 10 }, (_, i) => s(i));
  const area = s(22);
  if (area > 0) {
    for (let axis = 0; axis < 3; axis++) {
      const row = [0, 1, 2, 3].map((i) => s(10 + axis * 4 + i));
      let k = 0;
      for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) sum[k] = (sum[k++] ?? 0) - ((row[i] ?? 0) * (row[j] ?? 0)) / area;
    }
  }
  return sum;
}

function errorAt(q: Quadric, [x, y, z]: Vec): number {
  const [xx = 0, xy = 0, xz = 0, xd = 0, yy = 0, yz = 0, yd = 0, zz = 0, zd = 0, dd = 0] = q;
  return xx * x * x + yy * y * y + zz * z * z + 2 * (xy * x * y + xz * x * z + yz * y * z + xd * x + yd * y + zd * z) + dd;
}

/** The point with the smallest error, or `undefined` on a flat or straight part. */
function bestPoint(q: Quadric): Vec | undefined {
  const [xx = 0, xy = 0, xz = 0, xd = 0, yy = 0, yz = 0, yd = 0, zz = 0, zd = 0] = q;
  const c0 = yy * zz - yz * yz;
  const c1 = xz * yz - xy * zz;
  const c2 = xy * yz - xz * yy;
  const det = xx * c0 + xy * c1 + xz * c2;
  const scale = (xx + yy + zz) / 3;
  if (Math.abs(det) < 1e-4 * scale * scale * scale) return undefined;
  const c4 = xx * zz - xz * xz;
  const c5 = xy * xz - xx * yz;
  const c8 = xx * yy - xy * xy;
  return [
    -(c0 * xd + c1 * yd + c2 * zd) / det,
    -(c1 * xd + c4 * yd + c5 * zd) / det,
    -(c2 * xd + c5 * yd + c8 * zd) / det,
  ];
}

export interface SimplifyOptions {
  /** Stop at this number of triangles. */
  target: number;
  /** Points with `x` equal to this number keep it: the plane of a mirror. */
  mirrorX: number;
  /** An edge sharper than this angle, in degrees, is a feature and is held in place. */
  sharp: number;
  /** The smooth direction at every corner of every triangle, in the order of `triangles`. */
  normals: Vec[];
  /**
   * How far a point may move to save a wrong direction: the length that weighs as much as turning
   * the surface by a radian. It keeps the lines where a flat side goes over into a round one.
   */
  shading: number;
}

/** Collapses edges, the cheapest first, until `target` triangles are left. */
export function simplify(mesh: Mesh, { target, mirrorX, sharp, normals, shading }: SimplifyOptions): Mesh {
  const count = mesh.points.length / 3;
  const P = Float64Array.from(mesh.points);
  const T = Uint32Array.from(mesh.triangles);
  const alive = new Uint8Array(T.length / 3).fill(1);
  const around: Set<number>[] = Array.from({ length: count }, () => new Set<number>());
  const q = new Float64Array(count * Q);
  const onMirror = new Uint8Array(count);
  const at = (i: number): Vec => [P[i * 3] ?? 0, P[i * 3 + 1] ?? 0, P[i * 3 + 2] ?? 0];
  const corners = (t: number): Vec => [T[t * 3] ?? 0, T[t * 3 + 1] ?? 0, T[t * 3 + 2] ?? 0];
  const normalOf = (t: number): Vec => {
    const [a, b, c] = corners(t);
    return cross(sub(at(b), at(a)), sub(at(c), at(a)));
  };

  for (let i = 0; i < count; i++) onMirror[i] = Math.abs((P[i * 3] ?? 0) - mirrorX) < 1e-6 ? 1 : 0;
  const edges = new Map<number, number[]>();
  const edgeKey = (a: number, b: number) => (a < b ? a * count + b : b * count + a);
  for (let t = 0; t < alive.length; t++) {
    const ends = corners(t);
    const n = normalOf(t);
    const face = unit(n);
    const area = length(n) / 2 / 3;
    const [pa, pb, pc] = ends.map(at) as [Vec, Vec, Vec];
    const slopes = [0, 1, 2].map((axis) => {
      const values = [0, 1, 2].map((j) => (normals[t * 3 + j]?.[axis] ?? 0) * shading) as Vec;
      return slopeOf(pa, pb, pc, values);
    });
    for (let j = 0; j < 3; j++) {
      const a = ends[j] ?? 0;
      const b = ends[(j + 1) % 3] ?? 0;
      around[a]?.add(t);
      addPlane(q, a, face, -dot(face, pa), area);
      slopes.forEach(({ slope, offset }, axis) => {
        // On the mirror the direction is the same on both sides: none of it points across.
        addPlane(q, a, slope, offset, area);
        [...slope, offset].forEach((value, i) => (q[a * Q + 10 + axis * 4 + i] = (q[a * Q + 10 + axis * 4 + i] ?? 0) + area * value));
      });
      q[a * Q + 22] = (q[a * Q + 22] ?? 0) + area;
      const key = edgeKey(a, b);
      const list = edges.get(key);
      if (list) list.push(t);
      else edges.set(key, [t]);
    }
  }
  // Rims and sharp edges: a plane through the edge, upright on the face, keeps the line in place.
  const cosSharp = Math.cos((sharp * Math.PI) / 180);
  for (const [key, faces] of edges) {
    const a = Math.floor(key / count);
    const b = key % count;
    const rim = faces.length === 1;
    const [first = 0, second = 0] = faces;
    if (!rim && dot(unit(normalOf(first)), unit(normalOf(second))) > cosSharp) continue;
    const along = sub(at(b), at(a));
    const weight = dot(along, along) * (rim ? 40 : 4);
    for (const face of faces) {
      const n = unit(cross(along, unit(normalOf(face))));
      addPlane(q, a, n, -dot(n, at(a)), weight);
      addPlane(q, b, n, -dot(n, at(b)), weight);
    }
  }

  const version = new Uint32Array(count);
  const isRim = (a: number, b: number): boolean => {
    let shared = 0;
    for (const t of around[a] ?? []) if (around[b]?.has(t)) shared++;
    return shared === 1;
  };
  const rimPoint = (a: number): boolean => {
    const seen = new Map<number, number>();
    for (const t of around[a] ?? []) for (const c of corners(t)) if (c !== a) seen.set(c, (seen.get(c) ?? 0) + 1);
    return [...seen.values()].some((times) => times === 1);
  };
  /** The error a point has now. At a sharp edge it is never 0: two directions meet there. */
  const own = new Float64Array(count);
  for (let i = 0; i < count; i++) own[i] = errorAt(together(q, i, i), at(i));

  const heap = new Heap();
  const push = (a: number, b: number): void => {
    const both = together(q, a, b);
    const candidates: Vec[] = [];
    const best = bestPoint(both);
    const [pa, pb] = [at(a), at(b)];
    const span = length(sub(pa, pb));
    // A solution far away is a sign of a nearly flat part, not of a better point.
    if (best && length(sub(best, pa)) < 2 * span && length(sub(best, pb)) < 2 * span) candidates.push(best);
    candidates.push([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2], pa, pb);
    let chosen: Vec = pa;
    let error = Infinity;
    for (const candidate of candidates) {
      if (onMirror[a] || onMirror[b]) candidate[0] = mirrorX;
      const now = errorAt(both, candidate);
      if (now < error) [chosen, error] = [candidate, now];
    }
    const cost = Math.max(0, error - (own[a] ?? 0) - (own[b] ?? 0));
    // Among equal ones the short edge first: a flat part gets even triangles.
    heap.push({ cost: cost + 1e-8 * span * span, a, b, stamp: (version[a] ?? 0) + (version[b] ?? 0), point: chosen });
  };
  for (const key of edges.keys()) push(Math.floor(key / count), key % count);

  let left = alive.length;
  while (left > target) {
    const next = heap.pop();
    if (!next) break;
    const { a, b, point, stamp } = next;
    if (stamp !== (version[a] ?? 0) + (version[b] ?? 0) || !around[a]?.size || !around[b]?.size) continue;
    const shared = [...(around[a] ?? [])].filter((t) => around[b]?.has(t));
    if (shared.length === 0) continue;
    // Two points of different rims, or a mirror point off the mirror, must not meet across the surface.
    const rim = isRim(a, b);
    if (!rim && rimPoint(a) && rimPoint(b)) continue;
    // The surface stays a surface: the ends share exactly the points opposite the edge.
    const near = (i: number) => new Set([...(around[i] ?? [])].flatMap((t) => corners(t).filter((c) => c !== i)));
    const nearB = near(b);
    if ([...near(a)].filter((c) => nearB.has(c)).length !== shared.length) continue;
    const spoils = [a, b].some((end) =>
      [...(around[end] ?? [])].some((t) => {
        if (shared.includes(t)) return false;
        const before = normalOf(t);
        const old = corners(t).map(at) as [Vec, Vec, Vec];
        const [x, y, z] = corners(t).map((c) => (c === end ? point : at(c))) as [Vec, Vec, Vec];
        const after = cross(sub(y, x), sub(z, x));
        const thin = ([k, l, m]: [Vec, Vec, Vec], n: Vec) => length(n) / Math.max(length(sub(l, k)), length(sub(m, k)), length(sub(m, l))) ** 2;
        // It must not turn over, and must not become a needle, unless it already was one.
        const shape = thin([x, y, z], after);
        return dot(before, after) < 0.5 * length(before) * length(after) || (shape < 0.03 && shape < thin(old, before));
      }),
    );
    // Tried again when something around it has changed.
    if (spoils) continue;
    P.set(point, a * 3);
    onMirror[a] = onMirror[a] || onMirror[b] ? 1 : 0;
    for (let i = 0; i < Q; i++) q[a * Q + i] = (q[a * Q + i] ?? 0) + (q[b * Q + i] ?? 0);
    own[a] = errorAt(together(q, a, a), point);
    for (const t of shared) {
      alive[t] = 0;
      left--;
      for (const c of corners(t)) around[c]?.delete(t);
    }
    for (const t of around[b] ?? []) {
      for (let j = 0; j < 3; j++) if (T[t * 3 + j] === b) T[t * 3 + j] = a;
      around[a]?.add(t);
    }
    around[b]?.clear();
    version[a] = (version[a] ?? 0) + 1;
    version[b] = (version[b] ?? 0) + 1;
    // The edges one step further may have waited for this change.
    for (const c of near(a)) {
      push(a, c);
      for (const d of near(c)) if (d !== a && c < d) push(c, d);
    }
  }

  const number = new Int32Array(count).fill(-1);
  const points: number[] = [];
  const triangles: number[] = [];
  for (let t = 0; t < alive.length; t++) {
    if (!alive[t]) continue;
    for (const c of corners(t)) {
      if (number[c] === -1) {
        number[c] = points.length / 3;
        points.push(...at(c));
      }
      triangles.push(number[c] ?? 0);
    }
  }
  return { points: Float64Array.from(points), triangles: Uint32Array.from(triangles) };
}

interface Collapse {
  cost: number;
  a: number;
  b: number;
  /** Changes when one of the ends has moved since: the entry is stale. */
  stamp: number;
  point: Vec;
}

/** A queue that gives the cheapest entry first. */
class Heap {
  private items: Collapse[] = [];

  push(item: Collapse): void {
    const { items } = this;
    let i = items.length;
    items.push(item);
    while (i > 0) {
      const up = (i - 1) >> 1;
      const parent = items[up];
      if (!parent || parent.cost <= item.cost) break;
      items[i] = parent;
      i = up;
    }
    items[i] = item;
  }

  pop(): Collapse | undefined {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (!last || items.length === 0) return top;
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child >= items.length) break;
      if (child + 1 < items.length && (items[child + 1]?.cost ?? 0) < (items[child]?.cost ?? 0)) child++;
      const next = items[child];
      if (!next || next.cost >= last.cost) break;
      items[i] = next;
      i = child;
    }
    items[i] = last;
    return top;
  }
}
