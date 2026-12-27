// The levels that can be played. The campaign has seven of them; the others come one after the other.

import type { Level } from './level.ts';
import { level1 } from './level1.ts';

export type { Level } from './level.ts';

/** How many levels the campaign will have. */
export const ALL_LEVELS = 7;
export const LEVELS: readonly Level[] = [level1];

export const levelOf = (number: number): Level | undefined => LEVELS.find((level) => level.number === number);
