// The six pieces. Five are turned on the lathe in code; the head of the knight is a model of its
// own, made smaller by scripts/build-knight.ts and loaded only when it is needed.

import { unpackModel, type ModelHead } from '../../../shared/mesh-pack.ts';
import { ball, block, cut, join, lathe, mirrored, moved, rounded, type Plane, type Shape } from './shape.ts';

export const PIECES = ['p', 'n', 'b', 'r', 'q', 'k'] as const;
export type Piece = (typeof PIECES)[number];

/** The foot is the same for all: a band, a round moulding and a ring. It ends 0.14 inside the edge, at 0.29. */
const foot = (r: number): string =>
  `M0 0L${r - 0.03} 0Q${r - 0.005} 0 ${r - 0.005} .025L${r - 0.005} .07Q${r - 0.005} .09 ${r - 0.025} .09L${r - 0.045} .092` +
  `C${r + 0.02} .1 ${r + 0.03} .205 ${r - 0.095} .238L${r - 0.11} .24Q${r - 0.085} .262 ${r - 0.11} .284L${r - 0.14} .29`;

/**
 * How finely a piece is made. `near` is for a look at one piece. On a board there are 32 and each is small:
 * less than half as many steps around it, and curves in longer steps, are enough and quickly made.
 */
export type Fineness = 'near' | 'board';
type Turn = (path: string, turns?: number) => Shape;
const TURN: Record<Fineness, Turn> = {
  near: (path, turns = 96) => lathe(path, turns),
  board: (path, turns = 96) => lathe(path, Math.round(turns * 0.42), 0.14),
};

/** The head of the knight comes out of a neck of this radius. */
const NECK = 0.175;
/** The source is in centimetres. */
const UNIT = 1 / 4.15;

async function horse(fineness: Fineness): Promise<Shape> {
  const { default: stored } = (await import('../../../content/models/knight.json')) as { default: ModelHead & { data: string } };
  const packed = Uint8Array.from(atob(stored.data), (letter) => letter.charCodeAt(0));
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const { points, normals, light, triangles } = unpackModel(stored, new Uint8Array(await new Response(stream).arrayBuffer()));
  const three = (list: Float32Array, i: number) => Array.from(list.subarray(i * 3, i * 3 + 3)) as [number, number, number];
  const half: Shape = {
    vertices: Array.from(light, (value, i) => ({ at: three(points, i), up: three(normals, i), light: value })),
    triangles: [...triangles],
  };
  return moved(mirrored(fineness === 'near' ? rounded(half) : half), [0, -0.03, 0], UNIT);
}

const pawn = (turned: Turn): Shape =>
  join(
    turned(`${foot(0.42)}C.2 .33 .145 .46 .135 .61L.15 .615Q.165 .63 .15 .645L.2 .65C.25 .652 .25 .69 .2 .7L.12 .72C.11 .73 .11 .76 .12 .78L0 .8`),
    turned(ball(0.86, 0.195)),
  );

const rook = (turned: Turn): Shape => {
  const tower = turned(
    `${foot(0.47)}C.25 .36 .225 .56 .22 .76L.24 .765Q.262 .785 .24 .805L.25 .81C.3 .825 .335 .85 .335 .89L.335 1.13Q.335 1.15 .315 1.15` +
      'L.255 1.15Q.235 1.15 .235 1.13L.235 1.01Q.235 .99 .215 .99L0 .99',
  );
  const gaps = Array.from({ length: 6 }, (_, i): Plane[] => {
    const [c, s] = [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)];
    return [
      { out: [-s, 0, c], at: 0.06 },
      { out: [s, 0, -c], at: 0.06 },
      { out: [0, -1, 0], at: -1.02 },
      { out: [-c, 0, -s], at: 0 },
    ];
  });
  return cut(tower, gaps, [0.6, 0.8]);
};

const bishop = (turned: Turn): Shape => {
  const mitre = turned(
    `${foot(0.5)}C.24 .37 .19 .5 .175 .68L.2 .685Q.225 .705 .2 .725L.23 .73C.31 .735 .31 .775 .23 .785L.19 .79Q.16 .81 .165 .85` +
      'C.28 .92 .3 1.06 .255 1.17C.21 1.28 .12 1.38 .06 1.45L0 1.46',
  );
  // The slit is a slanted slab that begins at the edge of the head and ends in its middle.
  const [c, s, y] = [Math.cos(0.68), Math.sin(0.68), 1.13];
  const slit: Plane[] = [
    { out: [c, -s, 0], at: 0.03 - y * s },
    { out: [-c, s, 0], at: 0.03 + y * s },
    { out: [-s, -c, 0], at: -y * c },
  ];
  return join(cut(mitre, [slit], [0.1, 0.45]), turned(ball(1.515, 0.075), 64));
};

const queen = (turned: Turn): Shape => {
  const body = turned(
    `${foot(0.55)}C.29 .38 .235 .58 .22 .82L.25 .825Q.275 .845 .25 .865L.29 .87C.37 .875 .37 .915 .29 .925L.23 .93Q.2 .95 .21 .99` +
      'L.235 .995Q.255 1.015 .235 1.035C.25 1.16 .3 1.28 .4 1.37Q.41 1.39 .39 1.395L.33 1.375C.27 1.36 .25 1.4 .2 1.44Q.1 1.49 0 1.49',
  );
  const pearl = turned(ball(0, 0.072), 32);
  const crown = Array.from({ length: 8 }, (_, i) => (i / 8) * 2 * Math.PI).map((angle) =>
    moved(pearl, [0.385 * Math.cos(angle), 1.445, 0.385 * Math.sin(angle)]),
  );
  return join(body, turned(ball(1.57, 0.1), 64), ...crown);
};

const king = (turned: Turn): Shape => {
  const body = turned(
    `${foot(0.55)}C.3 .38 .245 .58 .23 .82L.26 .825Q.285 .845 .26 .865L.3 .87C.38 .875 .38 .915 .3 .925L.24 .93Q.21 .95 .22 .99` +
      'L.245 .995Q.265 1.015 .245 1.035C.255 1.15 .3 1.24 .375 1.32Q.385 1.345 .36 1.355C.3 1.4 .2 1.42 .1 1.44L.09 1.46Q.1 1.475 .08 1.49L0 1.49',
  );
  const cross =
    'M.052 .052L.088 .205Q0 .23 -.088 .205L-.052 .052L-.19 .085Q-.212 0 -.19 -.085L-.052 -.052L-.075 -.21L.075 -.21L.052 -.052L.19 -.085Q.212 0 .19 .085L.052 .052';
  return join(body, block(cross, [0, 1.695], 0.066, 0.018));
};

const knight = async (turned: Turn, fineness: Fineness): Promise<Shape> =>
  join(turned(`${foot(0.45)}C.23 .33 .2 .36 .195 .395L.21 .4Q.232 .42 .21 .44L${NECK + 0.01} .445Q${NECK} .45 ${NECK} .46L${NECK} .66L0 .66`), await horse(fineness));

const MAKERS: Record<Piece, (turned: Turn, fineness: Fineness) => Shape | Promise<Shape>> = { p: pawn, n: knight, b: bishop, r: rook, q: queen, k: king };
const made = new Map<string, Promise<Shape>>();

/** The shape of a piece. Made once; a failed load can be tried again. */
export function shapeOf(piece: Piece, fineness: Fineness = 'near'): Promise<Shape> {
  const name = `${piece} ${fineness}`;
  const known = made.get(name);
  if (known) return known;
  const shape = Promise.resolve().then(() => MAKERS[piece](TURN[fineness], fineness));
  made.set(name, shape);
  shape.catch(() => made.delete(name));
  return shape;
}
