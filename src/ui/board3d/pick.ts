// What a tap on the 3D board means. The eye sees a slanted board, and a tall piece hides the square
// behind it, so the line of sight is followed through everything that stands in its way.

import type { Square } from 'chess.js';
import type { Dests } from '../../core/chess-helpers';
import type { Shape } from '../piece3d/shape.ts';
import { groundOf, type Ray } from './camera.ts';
import { spotOf, squareAt } from './men.ts';

/** How wide a piece is at every height, as on the lathe: its widest radius in slices from the foot to the top. */
export interface Outline {
  height: number;
  radii: number[];
}

const SLICES = 24;
/** A finger is wider than the neck of a pawn. */
const LEAST = 0.17;
/** Whoever comes so near to the middle of a square, in squares, has hit the dot on it. */
const DOT = 0.25;

export function outlineOf({ vertices }: Shape, scale: number): Outline {
  const height = vertices.reduce((top, { at }) => Math.max(top, at[1]), 0) * scale;
  const radii = new Array<number>(SLICES).fill(LEAST);
  for (const { at } of vertices) {
    const slice = Math.min(SLICES - 1, Math.floor(((at[1] * scale) / height) * SLICES));
    radii[slice] = Math.max(radii[slice] ?? 0, Math.hypot(at[0], at[2]) * scale);
  }
  return { height, radii };
}

export interface Standing {
  square: Square;
  /** Belongs to the player. */
  own: boolean;
  x: number;
  /** How high its foot is: a chosen piece hovers over its square. */
  y: number;
  z: number;
  outline: Outline;
}

/** How far along the line of sight a piece is met. */
function farTo({ from, way }: Ray, { x, y: foot, z, outline: { height, radii } }: Pick<Standing, 'x' | 'y' | 'z' | 'outline'>): number {
  if (way[1] > -1e-4) return Infinity;
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const y = height * (1 - i / steps);
    const far = (y + foot - from[1]) / way[1];
    const wide = radii[Math.min(radii.length - 1, Math.floor((y / height) * radii.length))] ?? 0;
    if (Math.hypot(from[0] + way[0] * far - x, from[2] + way[2] * far - z) < wide) return far;
  }
  return Infinity;
}

/** What a finger points at. */
export interface Sight {
  /** First the square that is seen there, then those that are hidden behind it. */
  squares: Square[];
  /** A piece is seen there, not an empty square or the table. */
  piece: boolean;
  /** The empty square whose dot is under the finger, whatever stands before it: dots shine through the pieces. */
  dot: Square | undefined;
}

/** Follows the line of sight past the player's own pieces. What is behind a piece of the other side nobody means. */
export function sightOf(ray: Ray, men: readonly Standing[], black: boolean): Sight {
  const met = men
    .map(({ square, own, ...man }) => ({ square, own, far: farTo(ray, man) }))
    .filter(({ far }) => far < Infinity)
    .sort((a, b) => a.far - b.far);
  const last = met.findIndex(({ own }) => !own);
  const squares = (last < 0 ? met : met.slice(0, last + 1)).map(({ square }) => square);
  const ground = groundOf(ray);
  const under = ground && squareAt(...ground, black);
  if (under && last < 0 && !squares.includes(under)) squares.push(under);
  const middle = under && spotOf(under, black);
  const hit = middle && Math.hypot(ground[0] - middle[0], ground[1] - middle[1]) < DOT && men.every(({ square }) => square !== under);
  return { squares, piece: met.length > 0, dot: hit ? under : undefined };
}

export type Tap = { choose: Square } | { from: Square; to: Square } | 'drop' | 'nothing';

/**
 * A tap on a dot means the dot, also where a piece stands before it, unless that piece can be taken.
 * Any other tap means the first square on its way with which something can be done: the chosen piece can
 * go there, or a piece stands there that can move. So the king in front of a pawn is not in the way. The
 * chosen piece itself and an empty square let the piece go; a tap that met another piece only missed.
 */
export function tapOn({ squares, piece, dot }: Sight, chosen: Square | undefined, dests: Dests): Tap {
  const targets = (chosen && dests.get(chosen)) || [];
  if (chosen && dot && targets.includes(dot) && !(squares[0] && targets.includes(squares[0]))) return { from: chosen, to: dot };
  if (chosen && squares[0] === chosen) return 'drop';
  for (const square of squares) {
    if (chosen && targets.includes(square)) return { from: chosen, to: square };
    if (square !== chosen && dests.has(square)) return { choose: square };
  }
  return chosen && !piece ? 'drop' : 'nothing';
}
