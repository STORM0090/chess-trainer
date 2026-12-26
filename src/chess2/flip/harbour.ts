// What stands on the back of the board at every moment: rocks, trees, walls and mountains that grow out of
// the land when the sword hits the castle, and the ships on the water. Only numbers, no graphics.

import type { Piece } from '../../ui/piece3d/pieces.ts';
import { cellOf, LAND, TROOPS } from '../world/diorama.ts';
import type { Thing } from '../world/picture.ts';
import { STYLES } from '../world/styles.ts';
import { middleOf, WATER } from '../world/terrain.ts';
import type { SeaParts } from './parts.ts';
import { ease, within } from './space.ts';
import { grown, GROWS, growsAt, slosh, STICKS } from './times.ts';

/** On the sea map the horses show their side. */
export const AT_SEA: Partial<Record<Piece, number>> = { n: 1.15 };
/** The castle of the player, where the king comes down. */
export const CASTLE = middleOf(LAND, cellOf('a1'));
/** By this second everything stands. */
export const GROWN = 60;

/** `story`: seconds since the blade is out. `water`: the time of the waves. */
export function harbourAt(parts: SeaParts, story: number, water: number): { things: Thing[]; hulls: number[] } {
  if (story < STICKS) return { things: [...parts.awash], hulls: [] };
  const things: Thing[] = [];
  const hulls: number[] = [];
  const farOf = (x: number, z: number): number => Math.hypot(x - CASTLE[0], z - CASTLE[1]);
  for (const thing of parts.things) {
    if (parts.awash.has(thing)) {
      things.push(thing);
      continue;
    }
    const share = grown((story - growsAt(farOf(thing.x, thing.z))) / GROWS);
    if (share > 0) things.push(share === 1 ? thing : { ...thing, size: thing.size * share });
  }
  const hills = ease((story - growsAt(6)) / 0.9);
  if (hills > 0) things.push({ shape: 'mountains', x: 0, y: -1.4 * (1 - hills), z: 0, size: 1, turn: 0, white: true, seed: 0 });
  const high = STYLES.study.swell * slosh(story);
  const swell = (x: number, z: number): number => high * (Math.sin(x * 2.1 + z * 1.3 + water * 1.1) + Math.sin(z * 2.4 - x * 1.2 + water * 1.4) + 0.6 * Math.sin(x * 3.7 + z * 0.6 - water * 1.9));
  for (const { sort, white, cell } of TROOPS.chess) {
    if (sort !== 'ship') continue;
    const [x, z] = middleOf(LAND, cell);
    const up = grown((story - growsAt(farOf(x, z))) / 1);
    if (up <= 0) continue;
    const turn = white ? 0.55 : Math.PI + 0.7;
    const roll = 0.05 * Math.sin(water * 0.9 + x) + (swell(x + 0.3, z) - swell(x - 0.3, z)) * 1.4;
    things.push({ shape: white ? 'ship' : 'pirate', x, y: WATER - 0.03 + swell(x, z) * 1.2 - 1.1 * (1 - up), z, size: 1, turn, white, seed: 0.3, tip: [roll, (swell(x, z + 0.3) - swell(x, z - 0.3)) * 1.2 + 0.3 * (1 - up)] });
    hulls.push(x, z, Math.sin(turn) * within(up), Math.cos(turn) * within(up));
  }
  return { things, hulls };
}
