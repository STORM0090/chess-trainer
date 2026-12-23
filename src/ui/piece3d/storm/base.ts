// What all three looks share: the base under the piece, and where its front is.

import type { Look } from '../renderer.ts';
import { join, lathe, madeOf, moved, type Shape, type Vec, type Vertex } from '../shape.ts';
import { STILL } from '../spin.ts';

/** A piece in one of the looks: with everything around it, and what the renderer needs to draw it. */
export interface Dressed {
  shape: Shape;
  look: Look;
}

/** The base is this high. The digits stand on its wall. */
export const HEIGHT = 0.27;
/** How far the base stands out under the foot of the piece. */
const RIM = 0.055;

/** The side that looks at the player when nobody touches the piece, and what is to the right of it. */
export const FRONT: Vec = [-Math.sin(STILL.yaw), 0, Math.cos(STILL.yaw)];
export const SIDE: Vec = [Math.cos(STILL.yaw), 0, Math.sin(STILL.yaw)];
export const vec3 = (v: Vec): string => `vec3(${v.map((value) => value.toFixed(5)).join()})`;
export const DIRECTIONS = `const vec3 FRONT = ${vec3(FRONT)}, SIDE = ${vec3(SIDE)};`;

export const footOf = ({ vertices }: Shape): number =>
  vertices.reduce((widest, { at: [x, y, z] }) => (y === 0 ? Math.max(widest, Math.hypot(x, z)) : widest), 0);

/** A point on the wall of the base: `along` is the way to the right of the front, `out` stands out of the wall. */
export function onWall(radius: number, along: number, y: number, out = 0): Vec {
  const [c, s] = [Math.cos(along / radius), Math.sin(along / radius)];
  const far = radius + out;
  return [far * (FRONT[0] * c + SIDE[0] * s), y, far * (FRONT[2] * c + SIDE[2] * s)];
}

/** The piece on its base. The outline of the wall goes from the bottom to the top, at the radius \`r\`. */
export function onBase(piece: Shape, stuff: number, wall: (r: number) => string): { shape: Shape; radius: number } {
  const foot = footOf(piece);
  const radius = foot + RIM;
  // The foot of the piece takes light away from the top of the base.
  const above = Array.from({ length: 12 }, (_, i): [number, number] => [foot + 0.012, HEIGHT + 0.012 + i * 0.02]);
  const base = madeOf(stuff, lathe(`M0 0${wall(radius)}L0 ${HEIGHT}`, 96, 0.05, above));
  return { shape: join(base, moved(piece, [0, HEIGHT, 0])), radius };
}

/** Makes the triangles of other stuff whose corners all pass the test. */
export function fitted({ vertices, triangles }: Shape, stuff: number, test: (r: number, y: number) => boolean): Shape {
  const hit = vertices.map(({ at: [x, y, z] }) => test(Math.hypot(x, z), y));
  const result: Shape = { vertices: vertices.slice(), triangles: [] };
  const copies = new Map<number, number>();
  for (let i = 0; i < triangles.length; i += 3) {
    const corners = triangles.slice(i, i + 3);
    const all = corners.every((index) => hit[index]);
    for (const index of corners) {
      if (all && !copies.has(index)) copies.set(index, result.vertices.push({ ...(vertices[index] as Vertex), stuff }) - 1);
      result.triangles.push(all ? (copies.get(index) ?? 0) : index);
    }
  }
  return result;
}
