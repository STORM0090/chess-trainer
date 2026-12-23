// What a tap on the 3D board means. The eye sees a slanted board, and a tall piece hides the square
// behind it, so the line of sight is followed through everything that stands in its way.

import type { Square } from 'chess.js';
import type { Dests } from '../../core/chess-helpers';
import type { Shape } from '../piece3d/shape.ts';
import { groundOf, type Ray } from './camera.ts';
import { squareAt } from './men.ts';

/** How wide a piece is at every height, as on the lathe: its widest radius in slices from the foot to the top. */
export interface Outline {
  height: number;
  radii: number[];
}

const SLICES = 24;
/** A finger is wider than the neck of a pawn. */
const LEAST = 0.17;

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
  x: number;
  z: number;
  outline: Outline;
}

/** How far along the line of sight a piece is met, if at all. */
function met({ from, way }: Ray, { x, z, outline: { height, radii } }: Standing): number | undefined {
  if (way[1] > -1e-4) return undefined;
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const y = height * (1 - i / steps);
    const far = (y - from[1]) / way[1];
    const wide = radii[Math.min(radii.length - 1, Math.floor((y / height) * radii.length))] ?? 0;
    if (Math.hypot(from[0] + way[0] * far - x, from[2] + way[2] * far - z) < wide) return far;
  }
  return undefined;
}

/** The squares that lie on the line of sight: first what is seen there, then what is hidden behind it. */
export function squaresOn(ray: Ray, men: readonly Standing[], black: boolean): Square[] {
  const hit = men
    .map((man) => ({ square: man.square, far: met(ray, man) }))
    .filter((one): one is { square: Square; far: number } => one.far !== undefined)
    .sort((a, b) => a.far - b.far)
    .map(({ square }) => square);
  const ground = groundOf(ray);
  const under = ground && squareAt(...ground, black);
  return [...new Set(under ? [...hit, under] : hit)];
}

export type Tap = { choose: Square } | { from: Square; to: Square } | 'drop' | 'nothing';

/**
 * A tap on the first of these squares. What is seen comes first: a piece of one's own that can move is
 * chosen, also instead of another one. When something else stands in the way, the tap goes to a square
 * behind it that the chosen piece can reach.
 */
export function tapOn(squares: readonly Square[], chosen: Square | undefined, dests: Dests): Tap {
  const [seen, ...hidden] = squares;
  const targets = (chosen && dests.get(chosen)) || [];
  if (seen && chosen && targets.includes(seen)) return { from: chosen, to: seen };
  if (seen && seen !== chosen && dests.has(seen)) return { choose: seen };
  if (!chosen) return 'nothing';
  const behind = seen === chosen ? undefined : hidden.find((square) => targets.includes(square));
  return behind ? { from: chosen, to: behind } : 'drop';
}
