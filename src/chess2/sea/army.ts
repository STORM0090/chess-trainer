// Armies for the big map: always a chess set and a ship. Before the battle up to three officers can be
// changed for a variation of the same officer.

import { PAWNS } from './map.ts';
import { BISHOP, FRIGATE, KING, KNIGHT, PAWN, QUEEN, ROOK, VARIATIONS, baseOf, isVariation } from './kinds.ts';

/** The officers that can be changed, from left to right as they stand: rook, knight, bishop, bishop, knight, rook. */
export type Army = readonly number[];
export const CLASSIC: Army = [ROOK, KNIGHT, BISHOP, BISHOP, KNIGHT, ROOK];

/** Officers that may be changed for a variation. */
export const MOST_VARIATIONS = 3;

export const variationsOf = (army: Army): number[] => army.filter(isVariation);

/** An army that may go to battle: every officer is itself or a variation of itself, and no more than three are. */
export const isArmy = (army: unknown): army is Army =>
  Array.isArray(army) &&
  army.length === CLASSIC.length &&
  army.every((kind: unknown, slot) => typeof kind === 'number' && baseOf(kind) === CLASSIC[slot]) &&
  variationsOf(army).length <= MOST_VARIATIONS;

/** What can stand on this place: the officer and its two variations. */
export const choicesFor = (slot: number): readonly number[] => {
  const officer = CLASSIC[slot] as number;
  return [officer, ...(VARIATIONS[officer] ?? [])];
};

/** The army with somebody else on this place; the same one when that would be a variation too many. */
export function withOfficer(army: Army, slot: number, kind: number): Army {
  const changed = army.map((old, at) => (at === slot ? kind : old));
  return isArmy(changed) ? changed : army;
}

/** Three officers changed by lot. */
export function randomArmy(random: () => number): number[] {
  const army = [...CLASSIC];
  const slots = army.map((_, slot) => slot);
  for (let n = 0; n < MOST_VARIATIONS; n++) {
    const [slot] = slots.splice(Math.floor(random() * slots.length), 1) as [number];
    army[slot] = choicesFor(slot)[random() < 0.5 ? 1 : 2] as number;
  }
  return army;
}

/** The row in which the officers stand on the big map as it is drawn, for the side below; the pawns stand before them. */
const OFFICERS = PAWNS + 1;
/** The first of the eight files. The king of a chess set then stands in the middle of the castle. */
const FIRST = 6;

/** Where everybody stands at the start on the big map, for the side below and as it is drawn: as at chess, and the ship by the dock. */
export function lineUp(army: Army): { kind: number; x: number; y: number }[] {
  const officers = [...army.slice(0, 3), QUEEN, KING, ...army.slice(3)];
  return [
    ...officers.map((kind, file) => ({ kind, x: FIRST + file, y: OFFICERS })),
    ...officers.map((_, file) => ({ kind: PAWN, x: FIRST + file, y: PAWNS })),
    { kind: FRIGATE, x: 2, y: 20 },
  ];
}
