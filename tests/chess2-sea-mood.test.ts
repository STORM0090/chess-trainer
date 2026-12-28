import { describe, expect, it } from 'vitest';
import { armsAt } from '../src/chess2/sea/beast.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { BISHOP, FRIGATE, KING, KRAKEN, PAWN, PIRATE, ROOK } from '../src/chess2/sea/kinds.ts';
import { cellNamed } from '../src/chess2/sea/map.ts';
import { caughtIn, moodOf } from '../src/chess2/sea/mood.ts';
import { scene } from './chess2-sea-scene.ts';

describe('the mood of the music', () => {
  it('is calm while nobody is in sight, and does not betray who hides in the fog', () => {
    const state = scene([`0:${PAWN} e4`, `1:${ROOK} e20`]);
    expect(state.pieces.some((piece) => piece?.kind === ROOK)).toBe(true);
    expect(moodOf(viewFor(state, 0), false)).toBe('calm');
  });

  it('hears an enemy or a pirate in sight', () => {
    expect(moodOf(viewFor(scene([`0:${PAWN} e4`, `1:${BISHOP} e6`]), 0), false)).toBe('foe');
    expect(moodOf(viewFor(scene([`0:${PAWN} e4`, `2:${PIRATE} e6`]), 0), false)).toBe('foe');
  });

  it('holds its breath at a check and when the kraken is about to strike', () => {
    const state = scene([`0:${PAWN} e4`]);
    expect(moodOf(viewFor(state, 0), true)).toBe('hush');
    const at = cellNamed('c8');
    // Under water it is a secret, or only a shadow.
    state.beast = { at, hits: 0, rest: 0, marks: [], id: 0 };
    expect(moodOf(viewFor(state, 0), false)).toBe('calm');
    state.pieces.push({ id: state.pieces.length, kind: KRAKEN, owner: 1, at, ship: 0, frozen: 0, rest: 0, done: false, held: false } as unknown as (typeof state.pieces)[number]);
    state.beast = { at, hits: 0, rest: 0, marks: armsAt(state.map, at), id: state.pieces.length - 1 };
    expect(moodOf(viewFor(state, 0), false)).toBe('hush');
  });

  it('knows whose teeth chatter: own pieces on the marked cells, but no kings and none in ice', () => {
    const state = scene([`0:${FRIGATE} b9`, `0:${PAWN} e4`]);
    const at = cellNamed('b10');
    state.beast = { at, hits: 0, rest: 0, marks: armsAt(state.map, at), id: 0 };
    expect(caughtIn(viewFor(state, 0)).map(({ kind }) => kind)).toEqual([FRIGATE]);
    const ship = state.pieces.find((piece) => piece?.kind === FRIGATE);
    if (ship) ship.frozen = 1;
    expect(caughtIn(viewFor(state, 0))).toEqual([]);
    const king = state.pieces.find((piece) => piece?.kind === KING && piece.owner === 0);
    state.beast.marks = [king?.at as number];
    expect(caughtIn(viewFor(state, 0))).toEqual([]);
  });
});
