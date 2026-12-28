// Small tools for shapes, for all that Chess 2 makes itself.

import { lathe, madeOf, spun, type Shape, type Vec } from '../../ui/piece3d/shape.ts';
import { STUFF } from './stuff.ts';

const { sin, cos, PI, hypot } = Math;

/** Turned around the line from left to right: what looked up looks to the near side after a quarter. */
export const tilted = ({ vertices, triangles }: Shape, angle: number): Shape => {
  const [c, s] = [cos(angle), sin(angle)];
  const turn = ([x, y, z]: Vec): Vec => [x, c * y - s * z, s * y + c * z];
  return { vertices: vertices.map((vertex) => ({ ...vertex, at: turn(vertex.at), up: turn(vertex.up) })), triangles };
};

/** Turned around the line of sight: what looked up looks to the left after a quarter. */
export const rolled = (shape: Shape, angle: number): Shape => spun(tilted(spun(shape, PI / 2), angle), -PI / 2);

/** Made longer or flatter; the directions of the surface follow. */
export const stretched = ({ vertices, triangles }: Shape, by: Vec): Shape => ({
  vertices: vertices.map((vertex) => {
    const up = vertex.up.map((value, k) => value / (by[k] as number)) as Vec;
    const long = hypot(...up) || 1;
    return { ...vertex, at: vertex.at.map((value, k) => value * (by[k] as number)) as Vec, up: up.map((value) => value / long) as Vec };
  }),
  triangles,
});

export const turnedSmall = (path: string, turns = 20): Shape => lathe(path, turns, 0.12);
export const gold = (shape: Shape): Shape => madeOf(STUFF.gold, shape);
