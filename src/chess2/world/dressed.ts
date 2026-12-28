// The chess pieces of the trainer, dressed for a look from above. On the sea map the eye is so high that a turned
// piece is little more than a round top, and a pale one under the sun shows no folds. So every piece has a top of its
// own: the pawn a plain ball, the bishop a dark cleft, the rook a dark well, the queen a crown of gold, the king a large
// cross. What is dark on White stays black wood on Black, whose folds are seen anyway.

import { shapeOf, type Piece } from '../../ui/piece3d/pieces.ts';
import { ball, block, join, moved, type Shape, type Vec } from '../../ui/piece3d/shape.ts';
import { STUFF } from './stuff.ts';
import { gold, tilted, turnedSmall } from './tools.ts';

/** What a part of the surface is made of, by the middle of a triangle and where it looks. Nothing: as it was. */
type Paint = (at: Vec, up: Vec) => number | undefined;

/** The same shape with other stuff on some of its triangles. No triangle may have two of them. */
export function painted(shape: Shape, paint: Paint): Shape {
  const vertices = shape.vertices.slice();
  const triangles = shape.triangles.slice();
  const other = new Map<string, number>();
  for (let i = 0; i < triangles.length; i += 3) {
    const corners = triangles.slice(i, i + 3);
    const [at, up]: [Vec, Vec] = [[0, 0, 0], [0, 0, 0]];
    for (const index of corners) {
      for (const k of [0, 1, 2] as const) {
        at[k] += (shape.vertices[index]?.at[k] ?? 0) / 3;
        up[k] += (shape.vertices[index]?.up[k] ?? 0) / 3;
      }
    }
    const stuff = paint(at, up);
    if (stuff === undefined) continue;
    corners.forEach((index, k) => {
      const key = `${index} ${stuff}`;
      const known = other.get(key) ?? vertices.push({ ...(vertices[index] as Shape['vertices'][number]), stuff }) - 1;
      other.set(key, known);
      triangles[i + k] = known;
    });
  }
  return { vertices, triangles };
}

const far = ([x, , z]: Vec): number => Math.hypot(x, z);
/** Dark rings between two heights. */
const between = (low: number, high: number): Paint => ([, y]) => (y > low && y < high ? STUFF.inlay : undefined);
const without = (shape: Shape, above: number): Shape => {
  const triangles: number[] = [];
  for (let i = 0; i < shape.triangles.length; i += 3) {
    const corners = shape.triangles.slice(i, i + 3);
    if (!corners.every((index) => (shape.vertices[index]?.at[1] ?? 0) > above)) triangles.push(...corners);
  }
  return { vertices: shape.vertices, triangles };
};

const CROSS =
  'M.052 .052L.088 .205Q0 .23 -.088 .205L-.052 .052L-.19 .085Q-.212 0 -.19 -.085L-.052 -.052L-.075 -.21L.075 -.21L.052 -.052L.19 -.085Q.212 0 .19 .085L.052 .052';

const DRESS: Record<Piece, (shape: Shape) => Shape> = {
  p: (shape) => painted(shape, between(0.612, 0.72)),
  // The mane, along the back of the neck.
  n: (shape) => painted(shape, (at, up) => (at[1] > 0.68 && Math.abs(at[0]) < 0.075 && up[2] > 0.25 && at[2] > -0.06 ? STUFF.inlay : between(0.39, 0.455)(at, up))),
  // The band along the cleft is drawn by the shader: a triangle is too coarse for it.
  b: (shape) => painted(shape, (at) => (at[1] > 1.445 ? STUFF.inlay : at[1] > 0.8 ? STUFF.mitre : between(0.68, 0.79)(at, at))),
  r: (shape) => painted(shape, (at, up) => (at[1] > 0.95 && at[1] < 1.03 && up[1] > 0.7 && far(at) < 0.24 ? STUFF.inlay : between(0.755, 0.81)(at, up))),
  q: (shape) =>
    join(
      painted(shape, (at, up) => (at[1] > 1.385 && far(at) > 0.31 ? STUFF.gold : at[1] > 1.35 && far(at) < 0.33 ? STUFF.inlay : between(0.82, 0.93)(at, up))),
      gold(turnedSmall(ball(1.57, 0.125), 32)),
    ),
  k: (shape) =>
    join(
      painted(without(shape, 1.48), (at, up) => (at[1] > 1.35 && far(at) < 0.36 ? STUFF.inlay : between(0.82, 0.93)(at, up))),
      // Larger than that of the trainer, and leaned back: it is looked at from above. So a king is never turned round.
      gold(moved(tilted(moved(block(CROSS, [0, 0.21], 0.09, 0.025), [0, 0, 0], 1.35), -0.6), [0, 1.44, 0])),
    ),
};

const made = new Map<Piece, Promise<Shape>>();

/** The shape of a piece on the sea map. Made once; a failed load can be tried again. */
export function dressedShape(piece: Piece): Promise<Shape> {
  const known = made.get(piece);
  if (known) return known;
  const shape = shapeOf(piece, 'board').then(DRESS[piece]);
  made.set(piece, shape);
  shape.catch(() => made.delete(piece));
  return shape;
}
