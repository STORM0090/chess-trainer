// Everything the sea on the back of the board is made of. Some of it takes a tenth of a second and more, so
// it is computed in the silence after the mate, when nothing moves on the screen.

import type { Shape } from '../../ui/piece3d/shape.ts';
import { decorOf, LAND } from '../world/diorama.ts';
import { ripples } from '../world/noise.ts';
import type { Thing } from '../world/picture.ts';
import { loadProps } from '../world/props.ts';
import { FINE, heightsOf, mountainsOf } from '../world/terrain.ts';

export interface SeaParts {
  shapes: Map<string, Shape>;
  /** What stands on the land and in the sea and never moves. */
  things: Thing[];
  /** Those of them with foam around them: without them there would be a hole in the sea. */
  awash: ReadonlySet<Thing>;
  heights: ReturnType<typeof heightsOf>;
  ripples: Uint8Array;
}

/** Lets the page breathe between two pieces of work. */
export const pause = (): Promise<void> => new Promise((done) => setTimeout(done, 16));

export async function makeSea(): Promise<SeaParts> {
  const props = await loadProps();
  await pause();
  const { things, posts } = decorOf();
  await pause();
  const heights = heightsOf(LAND, posts, FINE);
  await pause();
  const water = ripples();
  await pause();
  const shapes = new Map<string, Shape>([...props, ['mountains', mountainsOf(LAND)]]);
  const awash = new Set(things.filter(({ x, z }) => posts.some((post) => post.foam && Math.hypot(post.x - x, post.z - z) < 0.3)));
  return { shapes, things, awash, heights, ripples: water };
}
