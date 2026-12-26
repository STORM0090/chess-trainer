// Everything the sea on the back of the board is made of. Some of it takes a tenth of a second and more, so
// it is computed in the silence after the mate, and in small steps: the buttons of the result must answer.

import { join, type Shape } from '../../ui/piece3d/shape.ts';
import { decorOf, LAND } from '../world/diorama.ts';
import { ripplesInSteps } from '../world/noise.ts';
import type { Thing } from '../world/picture.ts';
import { loadProps } from '../world/props.ts';
import { unhurried } from '../world/steps.ts';
import { FINE, GROUND, heightsInSteps, mountainsOf, type Heights } from '../world/terrain.ts';

export interface SeaParts {
  shapes: Map<string, Shape>;
  /** What stands on the land and in the sea and never moves. */
  things: Thing[];
  /** Those of them with foam around them: without them there would be a hole in the sea. */
  awash: ReadonlySet<Thing>;
  heights: Heights;
  ripples: Uint8Array;
}

/** Lets the page breathe between two pieces of work. */
export const pause = (): Promise<void> => new Promise((done) => setTimeout(done, 16));

let made: Promise<SeaParts> | undefined;
/** Computed once: the next board that is turned over has the same sea. */
export function seaParts(): Promise<SeaParts> {
  made ??= makeSea().catch((error: unknown) => {
    made = undefined;
    throw error;
  });
  return made;
}

async function makeSea(): Promise<SeaParts> {
  const props = await loadProps();
  await pause();
  const { things, posts } = decorOf();
  await pause();
  const heights = await unhurried(heightsInSteps(LAND, posts, FINE));
  const water = await unhurried(ripplesInSteps());
  const ranges: Shape[] = [];
  for (const [cell, kind] of LAND.kinds.entries()) {
    if (kind !== GROUND.mountain) continue;
    await pause();
    ranges.push(mountainsOf(LAND, cell));
  }
  const shapes = new Map<string, Shape>([...props, ['mountains', join(...ranges)]]);
  const awash = new Set(things.filter(({ x, z }) => posts.some((post) => post.foam && Math.hypot(post.x - x, post.z - z) < 0.3)));
  return { shapes, things, awash, heights, ripples: water };
}
