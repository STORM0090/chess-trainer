// A detailed triangle mesh as a source: reading an STL file, cutting it, and asking it for the
// nearest surface, its smooth direction and how much of the sky a point of it sees.
// Used by scripts/build-knight.ts.

import { cross, dot, pointOf, sub, unit, type Mesh, type Vec } from './simplify.ts';

/** Joins points that are the same up to `tolerance` and drops triangles that vanish by it. */
export function weld(corners: Vec[], tolerance: number): Mesh {
  const known = new Map<string, number>();
  const points: number[] = [];
  const triangles: number[] = [];
  const numberOf = (p: Vec): number => {
    const key = p.map((value) => Math.round(value / tolerance)).join();
    const found = known.get(key);
    if (found !== undefined) return found;
    const index = points.length / 3;
    known.set(key, index);
    points.push(...p);
    return index;
  };
  for (let i = 0; i + 2 < corners.length; i += 3) {
    const [a, b, c] = [corners[i], corners[i + 1], corners[i + 2]].map((corner) => numberOf(corner as Vec)) as Vec;
    if (a !== b && b !== c && a !== c) triangles.push(a, b, c);
  }
  return { points: Float64Array.from(points), triangles: Uint32Array.from(triangles) };
}

/** The triangles of a binary STL file as a list of corners. */
export function readStl(file: Buffer): Vec[] {
  const corners: Vec[] = [];
  const count = file.readUInt32LE(80);
  for (let t = 0; t < count; t++) {
    for (let corner = 0; corner < 3; corner++) {
      const at = 84 + t * 50 + 12 + corner * 12;
      corners.push([file.readFloatLE(at), file.readFloatLE(at + 4), file.readFloatLE(at + 8)]);
    }
  }
  return corners;
}

export function cornersOf(mesh: Mesh, keep: (triangle: [Vec, Vec, Vec]) => boolean = () => true): Vec[] {
  const corners: Vec[] = [];
  for (let i = 0; i < mesh.triangles.length; i += 3) {
    const triangle = [0, 1, 2].map((j) => pointOf(mesh, mesh.triangles[i + j] ?? 0)) as [Vec, Vec, Vec];
    if (keep(triangle)) corners.push(...triangle);
  }
  return corners;
}

/** The part with x of at most `plane`. Points on the cut get exactly this x. */
export function cutAtX(corners: Vec[], plane: number): Vec[] {
  const kept: Vec[] = [];
  for (let i = 0; i + 2 < corners.length; i += 3) {
    const triangle = corners.slice(i, i + 3).map(([x, y, z]): Vec => [Math.abs(x - plane) < 1e-4 ? plane : x, y, z]);
    const part: Vec[] = [];
    triangle.forEach((from, j) => {
      const to = triangle[(j + 1) % 3] as Vec;
      if (from[0] <= plane) part.push(from);
      if ((from[0] < plane && to[0] > plane) || (from[0] > plane && to[0] < plane)) {
        // Always from the same end, so both triangles of an edge get the same point.
        const [low, high] = from[0] < to[0] ? [from, to] : [to, from];
        const s = (plane - low[0]) / (high[0] - low[0]);
        part.push([plane, low[1] + s * (high[1] - low[1]), low[2] + s * (high[2] - low[2])]);
      }
    });
    // A triangle that lies in the plane belongs to neither side.
    if (part.every(([x]) => x === plane)) continue;
    for (let j = 1; j + 1 < part.length; j++) kept.push(part[0] as Vec, part[j] as Vec, part[j + 1] as Vec);
  }
  return kept;
}

/**
 * The smooth direction at every corner of every triangle. Faces that meet at more than `sharp`
 * degrees keep their own. Points at `mirrorX` count the other half as well.
 */
export function cornerNormals(mesh: Mesh, sharp: number, mirrorX?: number): Vec[] {
  const { points, triangles } = mesh;
  const around: number[][] = Array.from({ length: points.length / 3 }, () => []);
  const faces: Vec[] = [];
  const weights: number[] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const all = [0, 1, 2].map((j) => pointOf(mesh, triangles[i + j] ?? 0)) as [Vec, Vec, Vec];
    const face = cross(sub(all[1], all[0]), sub(all[2], all[0]));
    faces.push(unit(face));
    all.forEach((corner, j) => {
      around[triangles[i + j] ?? 0]?.push(i + j);
      const [u, v] = [unit(sub(all[(j + 1) % 3] as Vec, corner)), unit(sub(all[(j + 2) % 3] as Vec, corner))];
      // By the angle at the point, so a sliver does not pull the direction, and by the area, so a
      // large flat side stays flat up to the rounded edge next to it.
      weights.push(Math.acos(Math.min(1, Math.max(-1, dot(u, v)))) * Math.hypot(...face));
    });
  }
  const smooth = Math.cos((sharp * Math.PI) / 180);
  return Array.from(triangles, (point, corner) => {
    const own = faces[Math.floor(corner / 3)] as Vec;
    const sum: Vec = [0, 0, 0];
    const mirrored = mirrorX !== undefined && Math.abs((points[point * 3] ?? 0) - mirrorX) < 1e-6;
    for (const other of around[point] ?? []) {
      const face = faces[Math.floor(other / 3)] as Vec;
      const sides: Vec[] = mirrored ? [face, [-face[0], face[1], face[2]]] : [face];
      for (const side of sides) {
        if (dot(own, side) > smooth) for (let k = 0; k < 3; k++) sum[k] = (sum[k] ?? 0) + (side[k] ?? 0) * (weights[other] ?? 0);
      }
    }
    return unit(sum);
  });
}

export interface SurfacePoint {
  distance: number;
  /** The smooth direction of the surface there. Across a sharp edge the two sides keep their own. */
  normal: Vec;
}

/** Answers questions about a detailed mesh, with its triangles sorted into cubes of `cell`. */
export class Surface {
  private readonly cell: number;
  private readonly cells: number[][];
  private readonly low: Vec = [Infinity, Infinity, Infinity];
  private readonly size: Vec = [0, 0, 0];
  /** Nine numbers for every triangle: its first corner and the two edges from it. */
  private readonly shape: Float64Array;
  private readonly faces: Vec[] = [];
  private readonly normals: Vec[];

  constructor(mesh: Mesh, cell: number, sharp: number) {
    this.cell = cell;
    this.normals = cornerNormals(mesh, sharp);
    const high: Vec = [-Infinity, -Infinity, -Infinity];
    mesh.points.forEach((value, i) => {
      const axis = i % 3;
      this.low[axis] = Math.min(this.low[axis] ?? 0, value);
      high[axis] = Math.max(high[axis] ?? 0, value);
    });
    for (let axis = 0; axis < 3; axis++) this.size[axis] = Math.floor(((high[axis] ?? 0) - (this.low[axis] ?? 0)) / cell) + 1;
    this.cells = Array.from({ length: this.size[0] * this.size[1] * this.size[2] }, () => []);

    const count = mesh.triangles.length / 3;
    this.shape = new Float64Array(count * 9);
    for (let t = 0; t < count; t++) {
      const [a, b, c] = [0, 1, 2].map((j) => pointOf(mesh, mesh.triangles[t * 3 + j] ?? 0)) as [Vec, Vec, Vec];
      const face = unit(cross(sub(b, a), sub(c, a)));
      this.faces.push(face);
      this.shape.set([...a, ...sub(b, a), ...sub(c, a)], t * 9);
      const [min, max] = [Math.min, Math.max].map((pick) => this.cube([0, 1, 2].map((k) => pick(a[k] ?? 0, b[k] ?? 0, c[k] ?? 0)) as Vec)) as [Vec, Vec];
      // A cube is only touched when the plane of the triangle goes through it.
      const reach = (cell / 2) * (Math.abs(face[0]) + Math.abs(face[1]) + Math.abs(face[2])) + 1e-9;
      for (let x = min[0]; x <= max[0]; x++) {
        for (let y = min[1]; y <= max[1]; y++) {
          for (let z = min[2]; z <= max[2]; z++) {
            const middle = [x, y, z].map((value, axis) => (this.low[axis] ?? 0) + (value + 0.5) * cell) as Vec;
            if (Math.abs(dot(face, sub(middle, a))) <= reach) this.cells[this.key(x, y, z)]?.push(t);
          }
        }
      }
    }
  }

  private cube(p: Vec): Vec {
    return p.map((value, axis) => Math.floor((value - (this.low[axis] ?? 0)) / this.cell)) as Vec;
  }

  private key(x: number, y: number, z: number): number {
    return (x * this.size[1] + y) * this.size[2] + z;
  }

  /** The nearest point of a triangle as the shares of its second and third corner (Ericson, 5.1.5). */
  private nearestIn(t: number, p: Vec): [number, number] {
    const s = this.shape;
    const k = t * 9;
    const ab: Vec = [s[k + 3] ?? 0, s[k + 4] ?? 0, s[k + 5] ?? 0];
    const ac: Vec = [s[k + 6] ?? 0, s[k + 7] ?? 0, s[k + 8] ?? 0];
    const ap: Vec = [p[0] - (s[k] ?? 0), p[1] - (s[k + 1] ?? 0), p[2] - (s[k + 2] ?? 0)];
    const [bb, bc, cc] = [dot(ab, ab), dot(ab, ac), dot(ac, ac)];
    const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
    if (d1 <= 0 && d2 <= 0) return [0, 0];
    const [d3, d4] = [d1 - bb, d2 - bc];
    if (d3 >= 0 && d4 <= d3) return [1, 0];
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) return [d1 / (d1 - d3), 0];
    const [d5, d6] = [d1 - bc, d2 - cc];
    if (d6 >= 0 && d5 <= d6) return [0, 1];
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) return [0, d2 / (d2 - d6)];
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
      return [1 - w, w];
    }
    const all = va + vb + vc;
    return [vb / all, vc / all];
  }

  /**
   * The surface next to `p` that looks the same way as `facing`. Among surfaces that are nearly
   * as near as the nearest one, the best match wins: at a sharp edge that is the right side of it.
   */
  near(p: Vec, facing: Vec, slack: number): SurfacePoint {
    const home = this.cube(p);
    const found = new Map<number, { distance: number; b: number; c: number }>();
    let nearest = Infinity;
    for (let x = Math.max(0, home[0] - 1); x <= Math.min(this.size[0] - 1, home[0] + 1); x++) {
      for (let y = Math.max(0, home[1] - 1); y <= Math.min(this.size[1] - 1, home[1] + 1); y++) {
        for (let z = Math.max(0, home[2] - 1); z <= Math.min(this.size[2] - 1, home[2] + 1); z++) {
          for (const t of this.cells[this.key(x, y, z)] ?? []) {
            if (found.has(t)) continue;
            const [b, c] = this.nearestIn(t, p);
            let sum = 0;
            for (let axis = 0; axis < 3; axis++) {
              const k = t * 9 + axis;
              sum += ((this.shape[k] ?? 0) + b * (this.shape[k + 3] ?? 0) + c * (this.shape[k + 6] ?? 0) - (p[axis] ?? 0)) ** 2;
            }
            const distance = Math.sqrt(sum);
            nearest = Math.min(nearest, distance);
            found.set(t, { distance, b, c });
          }
        }
      }
    }
    let best: SurfacePoint | undefined;
    let match = -Infinity;
    for (const [t, { distance, b, c }] of found) {
      const now = dot(facing, this.faces[t] as Vec);
      if (distance > nearest + slack || now <= match) continue;
      match = now;
      const sum: Vec = [0, 0, 0];
      [1 - b - c, b, c].forEach((weight, j) => this.normals[t * 3 + j]?.forEach((value, k) => (sum[k] = (sum[k] ?? 0) + weight * value)));
      best = { distance, normal: unit(sum) };
    }
    if (!best) throw new Error(`No surface near ${p.join(' ')}`);
    return best;
  }

  /** Whether a ray meets the mesh within `reach`. */
  private blocked(from: Vec, way: Vec, reach: number): boolean {
    // Walks through the cubes along the ray (Amanatides and Woo).
    const at = this.cube(from);
    const step = way.map((value) => (value > 0 ? 1 : -1)) as Vec;
    const next = way.map((value, axis) => {
      const wall = (this.low[axis] ?? 0) + ((at[axis] ?? 0) + (value > 0 ? 1 : 0)) * this.cell;
      return value === 0 ? Infinity : (wall - (from[axis] ?? 0)) / value;
    }) as Vec;
    const delta = way.map((value) => (value === 0 ? Infinity : this.cell / Math.abs(value))) as Vec;
    for (let s = 0; s < reach; ) {
      let inside = true;
      for (let axis = 0; axis < 3; axis++) {
        const [value, last, forward] = [at[axis] ?? 0, (this.size[axis] ?? 0) - 1, (step[axis] ?? 0) > 0];
        if ((value < 0 && !forward) || (value > last && forward)) return false;
        if (value < 0 || value > last) inside = false;
      }
      if (inside) for (const t of this.cells[this.key(at[0], at[1], at[2])] ?? []) if (this.hits(t, from, way, reach)) return true;
      const axis = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
      s = next[axis];
      next[axis] += delta[axis];
      at[axis] += step[axis];
    }
    return false;
  }

  /** Möller and Trumbore. */
  private hits(t: number, from: Vec, way: Vec, reach: number): boolean {
    const s = this.shape;
    const k = t * 9;
    const [ux, uy, uz] = [s[k + 3] ?? 0, s[k + 4] ?? 0, s[k + 5] ?? 0];
    const [vx, vy, vz] = [s[k + 6] ?? 0, s[k + 7] ?? 0, s[k + 8] ?? 0];
    const hx = way[1] * vz - way[2] * vy;
    const hy = way[2] * vx - way[0] * vz;
    const hz = way[0] * vy - way[1] * vx;
    const det = ux * hx + uy * hy + uz * hz;
    if (Math.abs(det) < 1e-12) return false;
    const [px, py, pz] = [from[0] - (s[k] ?? 0), from[1] - (s[k + 1] ?? 0), from[2] - (s[k + 2] ?? 0)];
    const b = (px * hx + py * hy + pz * hz) / det;
    if (b < 0 || b > 1) return false;
    const wx = py * uz - pz * uy;
    const wy = pz * ux - px * uz;
    const wz = px * uy - py * ux;
    const c = (way[0] * wx + way[1] * wy + way[2] * wz) / det;
    if (c < 0 || b + c > 1) return false;
    const distance = (vx * wx + vy * wy + vz * wz) / det;
    return distance > 0 && distance < reach;
  }

  /**
   * How open a point is, from 0 (deep in a fold) to 1: the share of `rays` directions, more of
   * them straight up from the surface, that reach the light. The table under the piece counts
   * as half lit.
   */
  openness(p: Vec, normal: Vec, rays: number, reach: number): number {
    const start = p.map((value, k) => value + (normal[k] ?? 0) * 0.004) as Vec;
    const side = unit(Math.abs(normal[1]) < 0.9 ? cross(normal, [0, 1, 0]) : cross(normal, [1, 0, 0]));
    const other = cross(normal, side);
    let light = 0;
    for (let i = 0; i < rays; i++) {
      // Evenly spread directions (a golden spiral), weighted by the cosine.
      const r = Math.sqrt((i + 0.5) / rays);
      const turn = i * Math.PI * (3 - Math.sqrt(5));
      const up = Math.sqrt(1 - r * r);
      const way = [0, 1, 2].map((k) => (side[k] ?? 0) * r * Math.cos(turn) + (other[k] ?? 0) * r * Math.sin(turn) + (normal[k] ?? 0) * up) as Vec;
      if (!this.blocked(start, unit(way), reach)) light += way[1] < 0 ? 1 + 0.5 * way[1] : 1;
    }
    return light / rays;
  }
}

