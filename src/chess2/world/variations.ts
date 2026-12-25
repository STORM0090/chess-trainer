// The six variations in 3D. Each one is the chess piece it moves like, with one thing added, so the
// outline says how it goes and the gold (or the ice) says what it can do besides.

import { shapeOf, type Piece } from '../../ui/piece3d/pieces.ts';
import { add, ball, block, join, lathe, madeOf, moved, spun, type Shape, type Vec } from '../../ui/piece3d/shape.ts';
import { STUFF } from './stuff.ts';

export const VARIATIONS = ['bastion', 'thunderer', 'petrel', 'siren', 'mockingbird', 'frost'] as const;
export type Variation = (typeof VARIATIONS)[number];

/** The officer that a variation stands for and moves like. */
export const BASE: Record<Variation, Piece> = { bastion: 'r', thunderer: 'r', petrel: 'n', siren: 'n', mockingbird: 'b', frost: 'b' };

/* Tools */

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

/** A stone with six sides and a point, standing on the ground. Every side is flat. */
export function crystal(radius: number, high: number, lean = 0): Shape {
  const shape: Shape = { vertices: [], triangles: [] };
  const corner = (i: number, r: number, y: number): Vec => [r * cos((i * PI) / 3), y, r * sin((i * PI) / 3)];
  const face = (...corners: Vec[]): void => {
    const [a, b, c] = corners as [Vec, Vec, Vec];
    const [p, q] = [add(b, a, -1), add(c, a, -1)];
    const up: Vec = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const long = hypot(...up) || 1;
    const first = shape.vertices.length;
    for (const at of corners) shape.vertices.push({ at, up: [up[0] / long, up[1] / long, up[2] / long], light: 0.55 + 0.45 * Math.min(1, at[1] / high + 0.3) });
    for (let i = 1; i + 1 < corners.length; i++) shape.triangles.push(first, first + i, first + i + 1);
  };
  const shoulder = high * 0.62;
  for (let i = 0; i < 6; i++) {
    face(corner(i, radius * 0.7, 0), corner(i, radius, shoulder), corner(i + 1, radius, shoulder), corner(i + 1, radius * 0.7, 0));
    face(corner(i, radius, shoulder), [0, high, 0], corner(i + 1, radius, shoulder));
  }
  return tilted(shape, lean);
}

/** The part of a piece above a height gets another stuff. No triangle may have two of them. */
function crowned(shape: Shape, above: number, stuff: number): Shape {
  const vertices = shape.vertices.slice();
  const other = new Map<number, number>();
  const triangles = shape.triangles.slice();
  for (let i = 0; i < triangles.length; i += 3) {
    const corners = triangles.slice(i, i + 3);
    if (corners.some((index) => (vertices[index]?.at[1] ?? 0) < above)) continue;
    corners.forEach((index, k) => {
      const known = other.get(index) ?? vertices.push({ ...(vertices[index] as Shape['vertices'][number]), stuff }) - 1;
      other.set(index, known);
      triangles[i + k] = known;
    });
  }
  return { vertices, triangles };
}

/* What is added */

const around = (count: number, first: number, part: (i: number) => Shape): Shape[] =>
  Array.from({ length: count }, (_, i) => spun(part(i), first + (i / count) * 2 * PI));

/** Four shields on the tower, gold with a cross in the colour of the side. */
function shields(): Shape {
  const plate = gold(block('M.2 .21Q.1 .17 0 .235Q-.1 .17 -.2 .21C-.215 .02 -.16 -.16 0 -.28C.16 -.16 .215 .02 .2 .21', [0, 0], 0.03, 0.014));
  const cross = block(
    'M.034 .034L.034 .15L-.034 .15L-.034 .034L-.125 .034L-.125 -.034L-.034 -.034L-.034 -.18L.034 -.18L.034 -.034L.125 -.034L.125 .034L.034 .034',
    [0, 0],
    0.048,
    0.01,
  );
  const shield = moved(tilted(join(plate, cross), -0.07), [0, 0.6, 0.275]);
  return join(...around(4, PI / 4, () => shield));
}

/** A mortar that looks over the battlements, and a flash of lightning on the tower. */
function mortar(): Shape {
  const barrel = madeOf(
    STUFF.iron,
    turnedSmall('M0 -.12C.1 -.12 .17 -.06 .17 .02L.155 .42Q.155 .44 .175 .45L.19 .47L.19 .55Q.19 .57 .17 .57L.125 .57Q.115 .57 .115 .55L.105 .2L0 .2', 28),
  );
  const rings = [0.07, 0.36].map((y) => gold(turnedSmall(`M.15 ${y - 0.03}L.178 ${y - 0.025}Q.19 ${y} .178 ${y + 0.025}L.15 ${y + 0.03}`, 28)));
  const flash = gold(block('M.075 .25L-.115 -.045L-.02 -.045L-.075 -.25L.115 .05L.02 .05L.075 .25', [0, 0], 0.03, 0.01));
  return join(moved(tilted(join(barrel, ...rings), -0.62), [0, 1.04, 0.06]), ...around(4, PI / 4, () => moved(tilted(flash, -0.07), [0, 0.59, 0.25])));
}

/** A feather that grows upwards, leaning back by an angle. */
const feather = (long: number, angle: number, wide: number, thick: number): Shape =>
  rolled(
    block(`M${wide * 0.5} 0C${wide} ${long * 0.4} ${wide * 0.9} ${long * 0.85} 0 ${long}C${-wide * 0.9} ${long * 0.85} ${-wide} ${long * 0.4} ${-wide * 0.5} 0L${wide * 0.5} 0`, [0, 0], thick, thick * 0.5),
    angle,
  );

/** One wing, lifted: long feathers with a row of short ones over them. */
function wing(): Shape {
  const long = [0.62, 0.64, 0.58, 0.48, 0.36];
  return gold(
    join(
      ...long.map((size, i) => moved(feather(size, 0.12 + 0.33 * i, 0.085, 0.018), [0, -0.02 * i, 0.008 * (i % 2)])),
      ...long.slice(0, 4).map((size, i) => moved(feather(size * 0.55, 0.28 + 0.33 * i, 0.08, 0.034), [0, -0.02 * i, 0.008 * (i % 2)])),
    ),
  );
}

/** The horn of the siren, from its mouth to the sky, and fins like those of a seahorse along the neck. */
function horn(): Shape {
  const pipe = turnedSmall('M0 0L.028 0L.034 .04L.024 .06L.03 .3C.036 .42 .07 .5 .155 .56Q.165 .575 .15 .58C.075 .53 .05 .46 .035 .38L0 .36', 26);
  const ring = turnedSmall('M.02 .2L.044 .205Q.052 .22 .044 .235L.02 .24', 20);
  const fins = [
    [1.33, 0.13, 0.2, 0.55],
    [1.16, 0.2, 0.24, 1.0],
    [0.97, 0.22, 0.24, 1.3],
    [0.79, 0.2, 0.2, 1.55],
  ] as const;
  return gold(
    join(
      moved(tilted(join(pipe, ring), -1.0), [0, 0.99, -0.3]),
      ...fins.map(([y, z, long, angle]) => moved(spun(feather(long, angle, 0.09, 0.02), PI / 2), [0, y, z])),
    ),
  );
}

/** A bird that sits on the top of the bishop. */
function bird(): Shape {
  const body = tilted(stretched(turnedSmall(ball(0, 0.13), 22), [0.86, 0.9, 1.5]), 0.35);
  const head = moved(turnedSmall(ball(0, 0.095), 20), [0, 0.15, -0.17]);
  const beak = moved(tilted(turnedSmall('M0 0L.038 0L0 .13', 12), -1.75), [0, 0.145, -0.24]);
  const tail = moved(tilted(feather(0.32, 0, 0.075, 0.02), 1.25), [0, -0.02, 0.12]);
  const side = (x: number): Shape => moved(spun(feather(0.34, 1.75, 0.095, 0.022), PI / 2 + x * 1.2), [x, 0.07, -0.1]);
  return gold(moved(spun(join(body, head, beak, tail, side(0.115), side(-0.115)), 0.95), [0, 1.66, 0]));
}

/** Ice that has grown on the collar and on the top. */
function shards(): Shape {
  return madeOf(
    STUFF.ice,
    join(
      moved(crystal(0.055, 0.32), [0, 1.5, 0]),
      ...around(9, 0.2, (i) => moved(crystal(0.06, i % 2 === 0 ? 0.42 : 0.3, -0.85), [0, 0.72, -0.13])),
    ),
  );
}

const PARTS: Record<Variation, () => Shape> = {
  bastion: shields,
  thunderer: mortar,
  petrel: () => join(moved(spun(wing(), PI / 2 + 0.55), [0.12, 0.74, 0.06]), moved(spun(wing(), PI / 2 - 0.55), [-0.12, 0.74, 0.06])),
  siren: horn,
  mockingbird: bird,
  frost: shards,
};

const made = new Map<Variation, Promise<Shape>>();

/** The shape of a variation. Made once; a failed load can be tried again. */
export function variationShape(name: Variation): Promise<Shape> {
  const known = made.get(name);
  if (known) return known;
  const shape = shapeOf(BASE[name], 'board').then((base) => join(name === 'frost' ? crowned(base, 0.79, STUFF.ice) : base, PARTS[name]()));
  made.set(name, shape);
  shape.catch(() => made.delete(name));
  return shape;
}
