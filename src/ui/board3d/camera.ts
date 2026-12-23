// Where the eye stands over the 3D board, and what lies under a finger. Only numbers, so it can be
// tested, and the browser tests can ask where a square is on the screen.
//
// The board as the player sees it from their side: a square is 1 wide, x goes to the right, z towards
// the player, y up; the middle of the board is 0 and its surface is at y = 0.
//
// The camera: `yaw` is how far the player has walked around the board, in radians, 0 is their own
// side; `pitch` how high the eye stands, 1.57 is straight from above; `zoom` 1 shows the whole board
// from wherever one looks; `x` and `z` are the place on the board in the middle of the picture, 0 and 0
// when all of it is seen.

import type { Camera } from '../../core/progress.ts';
import type { Vec } from '../piece3d/shape.ts';

export type { Camera };

/** How the board stands before anybody has turned it. */
export const HOME: Camera = { yaw: 0, pitch: 0.9, zoom: 1, x: 0, z: 0 };

export const LIMITS = { lowest: 0.42, highest: Math.PI / 2, farthest: 1, nearest: 3 };

/** Half of the board with its frame, and how thick it is. */
export const EDGE = 4.44;
export const THICK = 0.3;
/** The tops of the pieces have to be in the picture too: a king in a corner. */
const TALL = 1.42;
const ASIDE = 3.6;

/** The view angle, from the middle to the edge of the picture. */
const SLOPE = Math.tan((11 * Math.PI) / 180);
/** Free room around the board, as a part of half the picture. */
const MARGIN = 0.015;

export interface View {
  /** For the shaders: from a place on the board to the picture, column after column. */
  matrix: number[];
  eye: Vec;
  right: Vec;
  up: Vec;
  /** From what is looked at to the eye. */
  back: Vec;
  /** Width of the picture divided by its height. */
  aspect: number;
  shift: [x: number, y: number];
}

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

const CORNERS: Vec[] = [-1, 1].flatMap((x) =>
  [-1, 1].flatMap((z): Vec[] => [
    [x * EDGE, 0, z * EDGE],
    [x * EDGE, -THICK, z * EDGE],
    [x * ASIDE, TALL, z * ASIDE],
  ]),
);

/** How far away the eye must be to see all of the board, and by how much the picture is moved so that it is in the middle. */
function fit(right: Vec, up: Vec, back: Vec, aspect: number): { away: number; shift: [number, number] } {
  let away = 16;
  let shift: [number, number] = [0, 0];
  for (let round = 0; round < 8; round++) {
    let [left, wide, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const corner of CORNERS) {
      const deep = (away - dot(corner, back)) * SLOPE;
      const [x, y] = [dot(corner, right) / deep / aspect, dot(corner, up) / deep];
      [left, wide, low, high] = [Math.min(left, x), Math.max(wide, x), Math.min(low, y), Math.max(high, y)];
    }
    shift = [-(left + wide) / 2, -(low + high) / 2];
    away *= Math.max(wide - left, high - low) / 2 / (1 - MARGIN);
  }
  return { away, shift };
}

export function viewOf({ yaw, pitch, zoom, x, z }: Camera, aspect: number): View {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const right: Vec = [cy, 0, -sy];
  const up: Vec = [-sp * sy, cp, -sp * cy];
  const back: Vec = [cp * sy, sp, cp * cy];
  const { away, shift } = fit(right, up, back, aspect);
  const far = away / zoom;
  const eye: Vec = [x + back[0] * far, back[1] * far, z + back[2] * far];
  const [first, last] = [Math.max(0.2, far - 8), far + 8];
  const [across, down] = [1 / SLOPE / aspect, 1 / SLOPE];
  const [deep, start] = [(last + first) / (last - first), (-2 * last * first) / (last - first)];
  const from = { right: -dot(eye, right), up: -dot(eye, up), back: -dot(eye, back) };
  // Every column: the picture's x and y, moved by the shift, then the depth, then the distance.
  const column = (r: number, u: number, b: number, more = 0): number[] => [across * r - shift[0] * b, down * u - shift[1] * b, -deep * b + more, -b];
  const matrix = [0, 1, 2].flatMap((k) => column(right[k] ?? 0, up[k] ?? 0, back[k] ?? 0));
  return { matrix: [...matrix, ...column(from.right, from.up, from.back, start)], eye, right, up, back, aspect, shift };
}

/** Where a place is seen, in parts of the picture from its top left corner. */
export function project({ matrix }: View, [x, y, z]: Vec): [number, number] {
  const row = (k: number): number => (matrix[k] ?? 0) * x + (matrix[k + 4] ?? 0) * y + (matrix[k + 8] ?? 0) * z + (matrix[k + 12] ?? 0);
  return [0.5 + row(0) / row(3) / 2, 0.5 - row(1) / row(3) / 2];
}

/** A line of sight. */
export interface Ray {
  from: Vec;
  way: Vec;
}

/** The line of sight through a place of the picture, in parts from its top left corner. */
export function rayAt({ eye, right, up, back, aspect, shift }: View, across: number, down: number): Ray {
  const r = (2 * across - 1 - shift[0]) * aspect * SLOPE;
  const u = (1 - 2 * down - shift[1]) * SLOPE;
  return { from: eye, way: [0, 1, 2].map((k) => (right[k] ?? 0) * r + (up[k] ?? 0) * u - (back[k] ?? 0)) as Vec };
}

/** The place on the surface of the board, or around it, that a line of sight meets. */
export function groundOf({ from, way }: Ray): [x: number, z: number] | undefined {
  if (way[1] > -1e-4) return undefined;
  const far = -from[1] / way[1];
  return [from[0] + way[0] * far, from[2] + way[2] * far];
}

/** Keeps the camera above the board, and the board in the picture. */
export function kept({ yaw, pitch, zoom, x, z }: Camera): Camera {
  const near = within(zoom, LIMITS.farthest, LIMITS.nearest);
  const reach = EDGE * (1 - 1 / near);
  return {
    // One turn is enough to remember.
    yaw: yaw - 2 * Math.PI * Math.round(yaw / (2 * Math.PI)),
    pitch: within(pitch, LIMITS.lowest, LIMITS.highest),
    zoom: near,
    x: within(x, -reach, reach),
    z: within(z, -reach, reach),
  };
}

/** A finger that crosses the picture turns the board half around. */
const ACROSS = Math.PI;
const UP_AND_DOWN = 1.7;

/** The near edge of the board follows the finger. The way is in parts of the width of the picture. */
export const turned = (camera: Camera, dx: number, dy: number): Camera =>
  kept({ ...camera, yaw: camera.yaw - dx * ACROSS, pitch: camera.pitch + dy * UP_AND_DOWN });

/**
 * Two fingers: `ratio` is how much farther apart they are now. What was between them stays between
 * them, so they also push the board along when it is seen from near. Places are parts of the picture.
 */
export function pinched(camera: Camera, aspect: number, ratio: number, from: [number, number], to: [number, number]): Camera {
  const next = kept({ ...camera, zoom: camera.zoom * ratio });
  const before = groundOf(rayAt(viewOf(camera, aspect), ...from));
  const after = groundOf(rayAt(viewOf(next, aspect), ...to));
  if (!before || !after) return next;
  return kept({ ...next, x: next.x + before[0] - after[0], z: next.z + before[1] - after[1] });
}

export const sameView = (a: Camera, b: Camera): boolean =>
  Math.abs(a.yaw - b.yaw) + Math.abs(a.pitch - b.pitch) + Math.abs(a.zoom - b.zoom) + Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < 0.01;

/** Between two places of the camera, `share` from 0 to 1. */
export const between = (a: Camera, b: Camera, share: number): Camera => {
  const part = (from: number, to: number): number => from + (to - from) * share;
  return { yaw: part(a.yaw, b.yaw), pitch: part(a.pitch, b.pitch), zoom: part(a.zoom, b.zoom), x: part(a.x, b.x), z: part(a.z, b.z) };
};
