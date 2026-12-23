// How a 3D model is stored: a list of small whole numbers that compress well. The script
// writes it (scripts/build-knight.ts), the app reads it; both use this file, so they cannot
// disagree. Compression and base64 are done outside.

/** A model as the app draws it. */
export interface PackedModel {
  /** x, y, z of every point, in centimetres. */
  points: Float32Array;
  /** The direction of the surface at every point, x, y, z of length 1. */
  normals: Float32Array;
  /** How much light reaches every point, 0 to 1. */
  light: Float32Array;
  triangles: Uint16Array;
}

/** What is stored next to the numbers. */
export interface ModelHead {
  points: number;
  triangles: number;
  /** The length of one step, in centimetres, and the smallest corner of the box around the model in steps. */
  step: number;
  low: number[];
}

/** Steps along the longest side of the model: 0.015 mm on a knight of 59 mm. */
const POSITION_STEPS = 4095;
/** Steps of the two numbers a direction is stored as. */
const NORMAL_STEPS = 1023;
const LIGHT_STEPS = 255;

/** A direction as two numbers from -1 to 1: the octahedron unfolded into a square. */
function toSquare(x: number, y: number, z: number): [number, number] {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  const [u, v] = [x / sum, y / sum];
  if (z >= 0) return [u, v];
  return [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)];
}

function fromSquare(u: number, v: number): [number, number, number] {
  const z = 1 - Math.abs(u) - Math.abs(v);
  const x = z >= 0 ? u : (1 - Math.abs(v)) * (u < 0 ? -1 : 1);
  const y = z >= 0 ? v : (1 - Math.abs(u)) * (v < 0 ? -1 : 1);
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

/** Whole numbers, small ones in one byte: 0, -1, 1, -2 become 0, 1, 2, 3. */
class Writer {
  readonly bytes: number[] = [];
  signed(value: number): void {
    this.unsigned(value < 0 ? -2 * value - 1 : 2 * value);
  }
  unsigned(value: number): void {
    let rest = value;
    while (rest > 127) {
      this.bytes.push((rest & 127) | 128);
      rest >>>= 7;
    }
    this.bytes.push(rest);
  }
}

class Reader {
  private at = 0;
  private readonly bytes: Uint8Array;
  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }
  signed(): number {
    const value = this.unsigned();
    return value & 1 ? -(value + 1) / 2 : value / 2;
  }
  unsigned(): number {
    let value = 0;
    for (let shift = 0; ; shift += 7) {
      const byte = this.bytes[this.at++];
      if (byte === undefined) throw new Error('The model ends too early');
      value |= (byte & 127) << shift;
      if (byte < 128) return value;
    }
  }
}

/** Numbers every point by its first use, going from triangle to neighbouring triangle. */
function sortTriangles(triangles: ArrayLike<number>, points: number): { order: number[]; sorted: number[] } {
  const count = triangles.length / 3;
  const around: number[][] = Array.from({ length: points }, () => []);
  for (let i = 0; i < triangles.length; i++) around[triangles[i] ?? 0]?.push(Math.floor(i / 3));
  const done = new Uint8Array(count);
  const place = new Int32Array(points).fill(-1);
  const order: number[] = [];
  const sorted: number[] = [];
  /** Points whose triangles are still to be written, the latest last. */
  const open: number[] = [];
  const write = (t: number): void => {
    done[t] = 1;
    for (let j = 0; j < 3; j++) {
      const point = triangles[t * 3 + j] ?? 0;
      if (place[point] === -1) {
        place[point] = order.length;
        order.push(point);
        open.push(point);
      }
      sorted.push(place[point] ?? 0);
    }
  };
  for (let first = 0; first < count; first++) {
    if (!done[first]) write(first);
    while (open.length > 0) {
      const next = around[open[open.length - 1] ?? 0]?.find((t) => !done[t]);
      if (next === undefined) open.pop();
      else write(next);
    }
  }
  return { order, sorted };
}

export function packModel(model: { points: ArrayLike<number>; normals: ArrayLike<number>; light: ArrayLike<number>; triangles: ArrayLike<number> }): {
  head: ModelHead;
  bytes: Uint8Array;
} {
  const count = model.points.length / 3;
  const side = (axis: number) => Array.from({ length: count }, (_, i) => model.points[i * 3 + axis] ?? 0);
  const sides = [0, 1, 2].map(side);
  const step = Number((Math.max(...sides.map((all) => Math.max(...all) - Math.min(...all))) / POSITION_STEPS).toPrecision(4));
  // Counted from 0, so a point in the middle, where the two halves of a model meet, stays there.
  const low = sides.map((all) => Math.round(Math.min(...all) / step));
  const { order, sorted } = sortTriangles(model.triangles, count);
  const out = new Writer();
  // The next new point is written as 0, the one before it as 1, and so on.
  let next = 0;
  for (const point of sorted) {
    out.unsigned(next - point);
    if (point === next) next++;
  }
  // Every row holds one kind of number, each as the difference to the point before it.
  const row = (value: (point: number) => number): void => {
    let before = 0;
    for (const point of order) {
      const now = value(point);
      out.signed(now - before);
      before = now;
    }
  };
  for (let axis = 0; axis < 3; axis++) {
    row((point) => Math.round((model.points[point * 3 + axis] ?? 0) / step) - (low[axis] ?? 0));
  }
  for (const k of [0, 1] as const) {
    row((point) => {
      const square = toSquare(model.normals[point * 3] ?? 0, model.normals[point * 3 + 1] ?? 0, model.normals[point * 3 + 2] ?? 0);
      return Math.round(((square[k] + 1) / 2) * NORMAL_STEPS);
    });
  }
  row((point) => Math.round((model.light[point] ?? 0) * LIGHT_STEPS));
  return { head: { points: count, triangles: sorted.length / 3, step, low }, bytes: Uint8Array.from(out.bytes) };
}

export function unpackModel(head: ModelHead, bytes: Uint8Array): PackedModel {
  const read = new Reader(bytes);
  const triangles = new Uint16Array(head.triangles * 3);
  let next = 0;
  for (let i = 0; i < triangles.length; i++) {
    const back = read.unsigned();
    triangles[i] = next - back;
    if (back === 0) next++;
  }
  const row = (take: (value: number, point: number) => void): void => {
    let value = 0;
    for (let point = 0; point < head.points; point++) take((value += read.signed()), point);
  };
  const points = new Float32Array(head.points * 3);
  for (let axis = 0; axis < 3; axis++) {
    row((value, point) => (points[point * 3 + axis] = ((head.low[axis] ?? 0) + value) * head.step));
  }
  const square = new Float32Array(head.points * 2);
  for (const k of [0, 1]) row((value, point) => (square[point * 2 + k] = (value / NORMAL_STEPS) * 2 - 1));
  const normals = new Float32Array(head.points * 3);
  for (let point = 0; point < head.points; point++) normals.set(fromSquare(square[point * 2] ?? 0, square[point * 2 + 1] ?? 0), point * 3);
  const light = new Float32Array(head.points);
  row((value, point) => (light[point] = value / LIGHT_STEPS));
  return { points, normals, light, triangles };
}
