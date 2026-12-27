// The camera of the intro. A phone is high and narrow, a monitor low and wide: the angle belongs to the
// shorter side of the picture, so what is in the middle has the same size on both.

import { cross, dot } from '../chess2/flip/space.ts';
import type { Vec } from '../ui/piece3d/shape.ts';
import type { View } from './stage.ts';

export interface Eye {
  at: Vec;
  /** What it looks at. */
  to: Vec;
  /** The angle of the shorter side, in degrees. */
  field: number;
  roll?: number;
}

const [NEAR, FAR] = [0.04, 140];

export function viewOf({ at, to, field, roll = 0 }: Eye, aspect: number): View {
  const unit = (v: Vec): Vec => {
    const long = Math.hypot(...v) || 1;
    return [v[0] / long, v[1] / long, v[2] / long];
  };
  const ahead = unit([to[0] - at[0], to[1] - at[1], to[2] - at[2]]);
  const flat = unit(cross(ahead, [0, 1, 0]));
  const high = cross(flat, ahead);
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  const right = [0, 1, 2].map((k) => (flat[k] ?? 0) * c + (high[k] ?? 0) * s) as Vec;
  const up = [0, 1, 2].map((k) => (high[k] ?? 0) * c - (flat[k] ?? 0) * s) as Vec;
  const zoom = 1 / Math.tan((field * Math.PI) / 360);
  const [fx, fy] = aspect >= 1 ? [zoom / aspect, zoom] : [zoom, zoom * aspect];
  const [deep, start] = [(FAR + NEAR) / (FAR - NEAR), (-2 * FAR * NEAR) / (FAR - NEAR)];
  const matrix = [0, 1, 2].flatMap((k) => [(right[k] ?? 0) * fx, (up[k] ?? 0) * fy, (ahead[k] ?? 0) * deep, ahead[k] ?? 0]);
  const off = -dot(ahead, at);
  matrix.push(-dot(right, at) * fx, -dot(up, at) * fy, off * deep + start, off);
  const by = (v: Vec, share: number): Vec => [v[0] * share, v[1] * share, v[2] * share];
  return { matrix, eye: at, ahead, right: by(right, 1 / fx), up: by(up, 1 / fy) };
}

/** Where a place is in the picture, in shares of it from the lower left corner. */
export function seenAt(matrix: readonly number[], [x, y, z]: Vec): [number, number] {
  const row = (k: number): number => (matrix[k] ?? 0) * x + (matrix[k + 4] ?? 0) * y + (matrix[k + 8] ?? 0) * z + (matrix[k + 12] ?? 0);
  return [row(0) / row(3) / 2 + 0.5, row(1) / row(3) / 2 + 0.5];
}

/** Half of what is seen at a distance, to the side and upwards, when the shorter side of the picture has an angle of `field` degrees. */
export function reach(field: number, far: number, aspect: number): [side: number, up: number] {
  const half = Math.tan((field * Math.PI) / 360) * far;
  return [half * Math.max(1, aspect), half / Math.min(1, aspect)];
}

/** How high the lower and the upper edge of the picture are at a depth: what is to be read stands between them. */
export function edgesAt({ at, to, field }: Eye, z: number, aspect: number): [low: number, high: number] {
  const half = Math.atan(reach(field, 1, aspect)[1]);
  const tilt = Math.atan2(to[1] - at[1], at[2] - to[2]);
  const far = at[2] - z;
  return [at[1] + far * Math.tan(tilt - half), at[1] + far * Math.tan(tilt + half)];
}

/** 1 for a phone, 0 for a monitor, between them for a tablet: where things stand depends on it. */
export const tallness = (aspect: number): number => Math.min(1, Math.max(0, (1.25 - aspect) / 0.65));
