import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { randomArmy } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { FRIGATE, KNIGHT, PAWN, QUEEN, ROOK } from '../src/chess2/sea/kinds.ts';
import { BUSH, CELLS, LAND, MOUNTAIN } from '../src/chess2/sea/map.ts';
import { giveUp, legalOrders, newBattle, orderText, parseOrder, play } from '../src/chess2/sea/play.ts';
import { LAST_ROUND } from '../src/chess2/sea/field.ts';
import { ORDERS, clone, type State } from '../src/chess2/sea/state.ts';
import { give, scene, whats } from './chess2-sea-scene.ts';

/** Where the piece on this cell may go. */
const goes = (state: State, name: string): string[] =>
  legalOrders(state)
    .map(orderText)
    .filter((text) => text.startsWith(`go:${name}-`))
    .map((text) => text.split('-')[1] as string)
    .sort();

describe('a turn', () => {
  it(`has ${ORDERS} orders, and a piece acts once in it`, () => {
    let state = scene([`0:${KNIGHT} e5`, `0:${KNIGHT} o5`, `0:${KNIGHT} g5`]);
    state = give(state, 'go:e5-g6');
    expect([state.side, state.left]).toEqual([0, 2]);
    expect(goes(state, 'g6')).toEqual([]);
    expect(() => give(state, 'go:g6-e5')).toThrow('Not an order');
    state = give(state, 'go:o5-m4', 'go:g5-h7');
    expect([state.side, state.left, state.round]).toEqual([1, ORDERS, 1]);
    // Those of the other side can act; those that have acted are known till their next turn.
    expect(state.pieces.filter((piece) => piece?.done).map((piece) => piece?.owner)).toEqual([0, 0, 0]);
  });

  it('can be ended before that, but not in check', () => {
    const state = scene([`0:${KNIGHT} e5`]);
    expect(give(state, 'end').side).toBe(1);
    const checked = scene([`0:${KNIGHT} l8`, `1:${ROOK} k9`], { terrain: { k8: LAND } });
    expect(legalOrders(checked).map(orderText)).not.toContain('end');
    expect(() => give(checked, 'end')).toThrow('Not an order');
  });

  it('ends at once with a check', () => {
    const state = scene([`0:${ROOK} l17`, `0:${KNIGHT} e5`], { terrain: { l18: LAND, k18: LAND } });
    const after = give(state, 'go:l17-k17');
    expect(after.side).toBe(1);
  });

  it('counts rounds after both sides', () => {
    expect(give(scene([]), 'end', 'end')).toMatchObject({ round: 2, side: 0 });
  });

  it('does not touch the battle it began with', () => {
    let state = newBattle({ seed: 5, armies: [randomArmy(seededRandom(1)), randomArmy(seededRandom(2))], raids: true, beast: false });
    for (let turn = 0; turn < 12 && !state.end; turn++) {
      const kept = structuredClone(state);
      const next = playTurn(state, 1, seededRandom(turn)).state;
      expect(state).toEqual(kept);
      state = next;
    }
  });
});

describe('the officers', () => {
  it('long moves end after seven cells, at a bush, and before a mountain', () => {
    const line = Object.fromEntries('defghijklmnop'.split('').map((file) => [`${file}8`, LAND]));
    const free = goes(scene([`0:${ROOK} d8`], { terrain: line }), 'd8');
    expect(free).toContain('k8');
    expect(free).not.toContain('l8');
    const bushy = goes(scene([`0:${ROOK} d8`], { terrain: { ...line, f8: BUSH } }), 'd8');
    expect(bushy).toContain('f8');
    expect(bushy).not.toContain('g8');
    const shut = goes(scene([`0:${ROOK} d8`], { terrain: { ...line, f8: MOUNTAIN } }), 'd8');
    expect(shut).toContain('e8');
    expect(shut).not.toContain('f8');
  });

  it('knights jump over mountains', () => {
    expect(goes(scene([`0:${KNIGHT} f8`]), 'f8')).toContain('g10');
  });

  it('a king stays in his castle', () => {
    expect(goes(scene([]), 'k6')).toEqual(['j5', 'j6', 'j7', 'k5', 'k7', 'l5', 'l6', 'l7']);
    expect(goes(give(scene([]), 'go:k6-k7', 'end', 'end'), 'k7')).toEqual(['j6', 'j7', 'k6', 'l6', 'l7']);
  });
});

describe('the end', () => {
  const inside = [`0:${KNIGHT} j19`, `1:${KNIGHT} e17`];

  it('comes when a castle was held at three ends of a turn in a row', () => {
    const state = scene(inside);
    const two = give(state, 'end', 'end', 'end', 'end');
    expect(two.siege).toEqual([2, 0]);
    expect(give(two, 'end').end).toEqual({ kind: 'castle', winner: 0, round: 3 });
  });

  it('does not come when the castle was left in between', () => {
    const left = give(scene(inside), 'end', 'end', 'go:j19-h18', 'end', 'end');
    expect(left.siege).toEqual([0, 0]);
  });

  it('comes with a mate, also from the fog', () => {
    // Two rooks and a queen: files j, k and l are all under fire.
    const lines = Object.fromEntries(['j', 'k', 'l'].flatMap((file) => ['8', '9', '10'].map((rank) => [`${file}${rank}`, LAND])));
    const state = scene([`1:${ROOK} j9`, `1:${ROOK} l9`, `1:${QUEEN} m10`], { side: 1, terrain: { ...lines, m10: LAND, m9: LAND } });
    const after = give(state, 'go:m10-k10');
    expect(after.end).toEqual({ kind: 'mate', winner: 1, round: 2 });
  });

  it('is no mate while the attacker can be taken', () => {
    const lines = Object.fromEntries(['j', 'k', 'l'].flatMap((file) => ['8', '9', '10'].map((rank) => [`${file}${rank}`, LAND])));
    const state = scene([`1:${ROOK} j9`, `1:${ROOK} l9`, `1:${QUEEN} m10`, `0:${KNIGHT} i9`], { side: 1, terrain: { ...lines, m10: LAND, m9: LAND } });
    const after = give(state, 'go:m10-k10');
    expect(after.end).toBeUndefined();
    expect(legalOrders(viewFor(after, 0)).map(orderText)).toContain('go:i9-k10');
  });

  it('comes when a side has nobody left who can take', () => {
    const state = scene([`0:${KNIGHT} i8`, `1:${PAWN} j10`, `1:${FRIGATE} b20`], { bare: true });
    expect(give(state, 'go:i8-j10', 'end').end).toEqual({ kind: 'bare', winner: 0, round: 1 });
  });

  it(`comes with a count after round ${LAST_ROUND}, and equal spoils are for the second side`, () => {
    const last = scene([`0:${KNIGHT} e5`, `1:${KNIGHT} e21`], { round: LAST_ROUND });
    expect(give(last, 'end', 'end').end).toEqual({ kind: 'count', winner: 1, round: LAST_ROUND });
    const ahead = clone(last);
    ahead.spoils = [3, 2];
    expect(give(ahead, 'end', 'end').end).toEqual({ kind: 'count', winner: 0, round: LAST_ROUND });
  });

  it('comes when somebody gives up', () => {
    const over = giveUp(scene([]), 0);
    expect(over.end).toEqual({ kind: 'resign', winner: 1, round: 1 });
    expect(() => give(over, 'end')).toThrow('over');
  });
});

describe('orders as text', () => {
  it('come back the same', () => {
    let state = newBattle({ seed: 3, armies: [randomArmy(seededRandom(5)), randomArmy(seededRandom(6))], raids: true, beast: false });
    for (let turn = 0; turn < 10; turn++) {
      for (const one of legalOrders(viewFor(state, state.side))) expect(parseOrder(orderText(one))).toEqual(one);
      state = playTurn(state, 1, seededRandom(turn)).state;
      if (state.end) break;
    }
  });

  it('are refused when they make no sense', () => {
    for (const text of ['', 'go', 'go:a1', 'go:a1-z9', 'go:a0-a1', 'go:a26-a1', 'fly:a1-a2', 'go:j6-j7:x', 'hire:j6-j6:3']) expect(parseOrder(text)).toBeUndefined();
  });
});

it('keeps the board and the pieces in step over whole battles', () => {
  for (let seed = 1; seed <= 3; seed++) {
    const random = seededRandom(seed);
    let state = newBattle({ seed, armies: [randomArmy(random), randomArmy(random)], raids: true, beast: false });
    for (let turn = 0; turn < 60 && !state.end; turn++) {
      const { state: next, orders } = playTurn(state, 1, random);
      // The same orders lead to the same battle.
      expect(orders.reduce(play, state)).toEqual(next);
      state = next;
      const ids = [...state.board].filter(Boolean);
      const standing = state.pieces.filter((piece) => piece && piece.ship === 0);
      expect(ids.length).toBe(standing.length);
      for (const piece of state.pieces) {
        if (!piece) continue;
        if (piece.ship === 0) expect(state.board[piece.at]).toBe(piece.id);
        else expect(state.pieces[piece.ship]?.at).toBe(piece.at);
      }
      expect(state.board.length).toBe(CELLS);
    }
  }
  expect(whats(scene([]))).toEqual([]);
}, 30_000);
