// What a battle is fought on, and by which numbers: the big map here, the levels of the campaign in levels/.

import { lineUp, type Army } from './army.ts';
import { KRAKEN_LIVES } from './kinds.ts';
import { HEIGHT, cellOf, seaMap, type SeaMap } from './map.ts';
import type { Side } from './state.ts';

/** The numbers of a battle. Everybody knows them. */
export interface Rules {
  /** The fog lifts at the start of this round. */
  dawn: number;
  /** After it the spoils are counted. */
  last: number;
  /** Blows on its head that kill the kraken. */
  lives: number;
  /** Which sides have a fleet: the others get no ship at their dock either. */
  fleets: readonly [boolean, boolean];
}

export interface Man {
  owner: Side;
  kind: number;
  /** The cell on the map as it is drawn. */
  at: number;
}

export interface Field {
  /** As it is drawn, and turned over left to right: the lot decides. */
  maps: readonly [SeaMap, SeaMap];
  rules: Rules;
  /** Where everybody stands at the start. */
  men(armies: readonly [Army, Army]): Man[];
}

export const DAWN = 40;
export const LAST_ROUND = 60;

export const BIG: Field = {
  maps: [seaMap(false), seaMap(true)],
  rules: { dawn: DAWN, last: LAST_ROUND, lives: KRAKEN_LIVES, fleets: [true, true] },
  men: (armies) =>
    ([0, 1] as const).flatMap((owner) => lineUp(armies[owner]).map(({ kind, x, y }): Man => ({ owner, kind, at: cellOf(x, owner === 0 ? y : HEIGHT - 1 - y) }))),
};
