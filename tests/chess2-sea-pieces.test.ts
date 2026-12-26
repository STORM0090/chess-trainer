import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { BASTION, BISHOP, FRIGATE, FROST, KING, KNIGHT, MOCKINGBIRD, PAWN, PETREL, QUEEN, ROOK, SIREN, THUNDERER } from '../src/chess2/sea/kinds.ts';
import { BUSH, LAND, cellNamed } from '../src/chess2/sea/map.ts';
import { isInCheck, isShielded } from '../src/chess2/sea/moves.ts';
import { legalOrders, orderText } from '../src/chess2/sea/play.ts';
import type { State } from '../src/chess2/sea/state.ts';
import { at, give, pass, scene, whats } from './chess2-sea-scene.ts';

/** Where a piece can do this, by the names of the cells. */
const places = (state: State, what: 'go' | 'use', name: string): string[] => [
  ...new Set(
    legalOrders(state).map(orderText).filter((text) => text.startsWith(`${what}:${name}-`)).map((text) => (text.split('-')[1] as string).split(':')[0] as string),
  ),
];
const goes = (state: State, name: string): string[] => places(state, 'go', name).sort();

describe('a pawn', () => {
  it('goes one cell ahead, two from the row it started on, and strikes slantwise', () => {
    expect(goes(scene([`0:${PAWN} i7`]), 'i7')).toEqual(['i8', 'i9']);
    expect(goes(scene([`0:${PAWN} i8`]), 'i8')).toEqual(['i9']);
    expect(goes(scene([`0:${PAWN} i8`, `1:${KNIGHT} h9`, `1:${KNIGHT} j9`]), 'i8')).toEqual(['h9', 'i9', 'j9']);
    // The pawns of the bot come down the map.
    expect(goes(scene([`1:${PAWN} i19`, `0:${KNIGHT} h18`], { side: 1 }), 'i19')).toEqual(['h18', 'i17', 'i18']);
  });

  it('does not run over a bush or over somebody', () => {
    expect(goes(scene([`0:${PAWN} i7`], { terrain: { i8: BUSH } }), 'i7')).toEqual(['i8']);
    expect(goes(scene([`0:${PAWN} i7`, `0:${KNIGHT} i8`]), 'i7')).toEqual([]);
    expect(goes(scene([`0:${PAWN} i7`, `1:${KNIGHT} i9`, `0:${KNIGHT} g8`]), 'i7')).toEqual(['i8']);
  });

  it('steps aside only where a mountain or water closes the way ahead', () => {
    // f9, g9 and h9 are mountains, g12 is water, and at e12 a bridge begins.
    expect(goes(scene([`0:${PAWN} g8`]), 'g8')).toEqual(['f8', 'h8']);
    expect(goes(scene([`0:${PAWN} h8`]), 'h8')).toEqual(['g8', 'i8']);
    expect(goes(scene([`0:${PAWN} f11`]), 'f11')).toEqual(['e11']);
    expect(goes(scene([`0:${PAWN} e11`]), 'e11')).toEqual(['e12']);
    // Somebody in the way is no wall.
    expect(goes(scene([`0:${PAWN} i8`, `1:${KNIGHT} i9`]), 'i8')).toEqual([]);
    const around = give(scene([`0:${PAWN} h8`]), 'go:h8-i8', 'end', 'end', 'go:i8-i9');
    expect(at(around, 'i9')?.kind).toBe(PAWN);
  });

  it('that meets somebody hidden straight ahead stops in front of him', () => {
    // The king sees three cells, so this is far from him.
    const state = scene([`0:${PAWN} p7`, `1:${KNIGHT} p9`]);
    expect(at(viewFor(state, 0), 'p9')).toBeUndefined();
    const after = give(state, 'go:p7-p9');
    expect([at(after, 'p8')?.kind, at(after, 'p9')?.kind]).toEqual([PAWN, KNIGHT]);
    expect(whats(after)).toEqual(['go', 'halt']);
    expect(after.spoils).toEqual([0, 0]);
  });

  it('becomes an officer by the walls of the castle of the enemy, and the player says which', () => {
    const state = scene([`0:${PAWN} i17`]);
    const orders = legalOrders(state).map(orderText).filter((text) => text.startsWith('go:i17'));
    expect(orders).toEqual([QUEEN, ROOK, BISHOP, KNIGHT].map((kind) => `go:i17-i18:${kind}`));
    const after = give(state, `go:i17-i18:${ROOK}`);
    expect(at(after, 'i18')).toMatchObject({ kind: ROOK, owner: 0, done: true });
    expect(whats(after)).toContain('promote');
    expect(() => give(state, 'go:i17-i18')).toThrow('Not an order');
    // One cell farther away from the castle nothing happens.
    expect(at(give(scene([`0:${PAWN} h17`], { terrain: { h17: LAND } }), 'go:h17-h18'), 'h18')?.kind).toBe(PAWN);
  });

  it('stays ashore', () => {
    expect(goes(scene([`0:${PAWN} j4`, `0:${FRIGATE} j3`, `0:${FRIGATE} i3`]), 'j4')).not.toContain('j3');
  });

  it('of the bot becomes a queen', () => {
    const { state } = playTurn(scene([`1:${PAWN} i9`, `0:${KNIGHT} p10`], { side: 1 }), 3, seededRandom(2));
    expect(state.pieces.some((piece) => piece?.owner === 1 && piece.kind === QUEEN)).toBe(true);
  });
});

describe('the bastion', () => {
  it('holds one blow of anybody, and the shield is back after four own turns', () => {
    const start = scene([`0:${ROOK} h8`, `0:${KNIGHT} e4`, `1:${BASTION} m8`, `1:${KNIGHT} p20`]);
    const held = give(start, 'go:h8-m8');
    expect(whats(held)).toContain('block');
    expect([at(held, 'h8')?.kind, at(held, 'm8')?.kind]).toEqual([ROOK, BASTION]);
    expect(isShielded(held, at(held, 'm8') as never)).toBe(false);
    const again = pass(held, 2);
    expect(at(give(again, 'go:h8-m8'), 'm8')).toMatchObject({ kind: ROOK, owner: 0 });
    const later = pass(held, 8);
    expect(isShielded(later, at(later, 'm8') as never)).toBe(true);
    expect(whats(give(later, 'go:h8-m8'))).toContain('block');
  });

  it('has its shield up only when it has not moved in its turn', () => {
    // The knight sees the bastion, or the rook would stop on its way to it.
    const start = scene([`0:${BASTION} h8`, `0:${KNIGHT} e4`, `1:${ROOK} m4`, `1:${KNIGHT} p10`]);
    expect(isShielded(start, at(start, 'h8') as never)).toBe(true);
    const moved = give(start, 'go:h8-m8');
    expect(isShielded(moved, at(moved, 'm8') as never)).toBe(false);
    // It is open in the turn of the enemy, and covered again if it stays where it is.
    expect(at(give(moved, 'end', 'go:m4-m8'), 'm8')).toMatchObject({ kind: ROOK, owner: 1 });
    const stays = pass(moved, 3);
    expect(isShielded(stays, at(stays, 'm8') as never)).toBe(true);
    expect(whats(give(stays, 'go:m4-m8'))).toContain('block');
  });

  it('moves like a rook, and a king breaks through it', () => {
    const state = scene([`1:${BASTION} k7`, `0:${KNIGHT} e4`]);
    expect(isInCheck(state, 0)).toBe(true);
    expect(at(give(state, 'go:k6-k7'), 'k7')?.kind).toBe(KING);
  });
});

describe('the thunderer', () => {
  it('shoots over everything, and the shell comes down when its next turn begins', () => {
    let state = scene([`0:${THUNDERER} h8`, `1:${ROOK} l8`]);
    const targets = places(state, 'use', 'h8');
    expect(targets).toEqual(expect.arrayContaining(['l8', 'n8', 'h10', 'j10']));
    for (const near of ['i8', 'h9', 'o8']) expect(targets).not.toContain(near);
    state = give(state, `use:h8-l8:${THUNDERER}`, 'end');
    expect(at(state, 'l8')?.kind).toBe(ROOK);
    // The other side sees where, if it sees the cell.
    expect(viewFor(state, 1).shells).toHaveLength(1);
    state = give(state, 'end');
    expect(at(state, 'l8')).toBeUndefined();
    expect(state.spoils).toEqual([5, 0]);
    expect(whats(state)).toContain('fall');
  });

  it('hits whoever stands there then, friends too, but no king; a shield holds it', () => {
    const shot = give(scene([`0:${THUNDERER} h8`, `1:${ROOK} l8`]), `use:h8-l8:${THUNDERER}`, 'end', 'go:l8-l9', 'end');
    expect(at(shot, 'l9')?.kind).toBe(ROOK);
    const friend = give(scene([`0:${THUNDERER} h8`, `0:${KNIGHT} l8`]), `use:h8-l8:${THUNDERER}`, 'end', 'end');
    expect(at(friend, 'l8')).toBeUndefined();
    expect(friend.spoils).toEqual([0, 0]);
    const shield = give(scene([`0:${THUNDERER} h8`, `1:${BASTION} l8`]), `use:h8-l8:${THUNDERER}`, 'end', 'end');
    expect(at(shield, 'l8')).toMatchObject({ kind: BASTION });
    const king = give(scene([`0:${THUNDERER} k15`], { terrain: { k15: LAND, k16: BUSH } }), `use:k15-k20:${THUNDERER}`, 'end');
    expect(isInCheck(king, 1)).toBe(false);
    expect(at(give(king, 'end'), 'k20')?.kind).toBe(KING);
  });

  it('can shoot again in the fourth turn after that, and moves like a rook in between', () => {
    let state = give(scene([`0:${THUNDERER} h8`]), `use:h8-h4:${THUNDERER}`, 'end', 'end');
    for (let turn = 1; turn < 4; turn++) {
      expect(places(state, 'use', 'h8')).toEqual([]);
      expect(goes(state, 'h8')).toContain('i8');
      state = pass(state, 2);
    }
    expect(places(state, 'use', 'h8')).not.toEqual([]);
  });

  it('is feared by the bot: it goes away from under a shell', () => {
    const state = scene([`0:${ROOK} h4`, `0:${PAWN} e4`]);
    state.shells.push({ at: cellNamed('h4'), owner: 1 });
    const { state: after } = playTurn(state, 3, seededRandom(5));
    expect(at(after, 'h4')).toBeUndefined();
    expect(after.pieces.some((piece) => piece?.owner === 0 && piece.kind === ROOK)).toBe(true);
  });
});

describe('the petrel', () => {
  it('leaps twice as far as a knight, and then has to rest', () => {
    const start = scene([`0:${PETREL} h7`, `0:${KNIGHT} l11`]);
    expect(goes(start, 'h7')).toEqual(expect.arrayContaining(['i9', 'l9', 'j11']));
    let state = give(start, 'go:h7-j11', 'end', 'end');
    expect(at(state, 'j11')?.kind).toBe(PETREL);
    // The usual leaps are always there.
    for (let turn = 1; turn < 4; turn++) {
      expect(goes(state, 'j11')).toContain('i9');
      expect(goes(state, 'j11')).not.toContain('h7');
      state = pass(state, 2);
    }
    expect(goes(state, 'j11')).toContain('h7');
    // A usual leap costs nothing.
    expect(at(give(start, 'go:h7-i9'), 'i9')?.rest).toBe(0);
  });

  it('gives check from afar only while it is ready', () => {
    const state = scene([`0:${PETREL} i16`]);
    expect(isInCheck(state, 1)).toBe(true);
    (at(state, 'i16') as { rest: number }).rest = 2;
    expect(isInCheck(state, 1)).toBe(false);
  });
});

describe('the siren', () => {
  it('draws an enemy along an open line to the cell next to it, and nobody touches it in this turn', () => {
    const start = scene([`0:${SIREN} h8`, `0:${KNIGHT} m6`, `0:${ROOK} i5`, `1:${KNIGHT} n8`]);
    const state = give(start, `use:h8-n8:${SIREN}`);
    expect(at(state, 'i8')).toMatchObject({ kind: KNIGHT, owner: 1, held: true });
    expect(goes(state, 'i5')).not.toContain('i8');
    expect(goes(give(state, 'end', 'end'), 'i5')).toContain('i8');
  });

  it('is not heard by kings, ships and friends, behind somebody else or behind a mountain', () => {
    expect(places(scene([`0:${SIREN} h8`, `0:${KNIGHT} m8`]), 'use', 'h8')).toEqual([]);
    expect(places(scene([`0:${SIREN} h8`, `0:${KNIGHT} k8`, `1:${ROOK} m8`]), 'use', 'h8')).toEqual([]);
    expect(places(scene([`0:${SIREN} e5`, `0:${FRIGATE} b3`, `1:${FRIGATE} a5`]), 'use', 'e5')).toEqual([]);
    expect(places(scene([`0:${SIREN} h8`, `0:${PAWN} h11`, `1:${ROOK} h11`]), 'use', 'h8')).toEqual([]);
    expect(places(scene([`0:${SIREN} k17`], { terrain: { k17: LAND, k18: LAND } }), 'use', 'k17')).toEqual([]);
  });
});

describe('the mockingbird', () => {
  it('goes like a bishop, and like whoever stands next to it, friend or enemy', () => {
    const plain = goes(scene([`0:${MOCKINGBIRD} i8`, `1:${KNIGHT} l9`]), 'i8');
    expect(plain).toContain('j9');
    for (const cell of ['i9', 'h10', 'j10']) expect(plain).not.toContain(cell);
    expect(goes(scene([`0:${MOCKINGBIRD} i8`, `1:${KNIGHT} i9`]), 'i8')).toEqual(expect.arrayContaining(['j10', 'j9', 'k7']));
    expect(goes(scene([`0:${MOCKINGBIRD} i8`, `0:${QUEEN} h7`]), 'i8')).toEqual(expect.arrayContaining(['i9', 'j8', 'j9']));
  });

  it('has the abilities of its neighbours, and rests after one like they do', () => {
    const start = scene([`0:${MOCKINGBIRD} i8`, `0:${FROST} h8`, `0:${THUNDERER} h7`, `1:${KNIGHT} k9`]);
    const kinds = new Set(legalOrders(start).filter((one) => one.do === 'use' && one.from === cellNamed('i8')).map(({ n }) => n));
    expect(kinds).toEqual(new Set([FROST, THUNDERER]));
    const state = give(start, `use:i8-k9:${FROST}`);
    expect(at(state, 'k9')?.frozen).toBe(1);
    expect(at(state, 'i8')).toMatchObject({ rest: 4 });
    expect(places(give(state, 'end', 'end'), 'use', 'i8')).toEqual([]);
  });

  it('holds a blow beside a bastion, but learns nothing from kings, pawns and ships', () => {
    const state = give(scene([`1:${MOCKINGBIRD} h8`, `1:${BASTION} i8`, `0:${KNIGHT} f7`]), 'go:f7-h8');
    expect(whats(state)).toContain('block');
    expect(at(state, 'h8')?.kind).toBe(MOCKINGBIRD);
    const pawn = goes(scene([`0:${MOCKINGBIRD} i8`, `0:${PAWN} h8`]), 'i8');
    expect(pawn).not.toContain('i9');
  });
});

describe('the frost', () => {
  it('freezes an enemy for its next turn; the ice protects it too', () => {
    let state = scene([`0:${FROST} h8`, `0:${KNIGHT} h10`, `1:${KNIGHT} j9`]);
    state = give(state, `use:h8-j9:${FROST}`);
    expect(at(state, 'j9')?.frozen).toBe(1);
    expect(goes(state, 'h10')).not.toContain('j9');
    state = give(state, 'end');
    expect(goes(state, 'j9')).toEqual([]);
    state = give(state, 'end');
    expect(at(state, 'j9')?.frozen).toBe(0);
    expect(goes(state, 'h10')).toContain('j9');
    expect(goes(give(state, 'end'), 'j9').length).toBeGreaterThan(0);
  });

  it('reaches three cells, ships too, but no kings and no friends', () => {
    expect(places(scene([`0:${FROST} h8`, `1:${KNIGHT} l8`]), 'use', 'h8')).toEqual([]);
    expect(places(scene([`0:${FROST} h8`, `0:${KNIGHT} i8`]), 'use', 'h8')).toEqual([]);
    expect(places(scene([`0:${FROST} e5`, `1:${FRIGATE} c4`]), 'use', 'e5')).toEqual(['c4']);
    expect(places(scene([`0:${FROST} k17`], { terrain: { k17: LAND } }), 'use', 'k17')).toEqual([]);
  });
});
