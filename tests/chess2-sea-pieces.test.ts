import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import {
  BEAVER,
  BISHOP,
  BLIZZARD,
  CATAPULT,
  CONJURER,
  DRUMMER,
  FRIGATE,
  JOKER,
  KNIGHT,
  LAMPLIGHTER,
  MAGNET,
  MINER,
  MORTAR,
  RHINO,
  ROOK,
  SCOUT,
  SHIELD,
  SOLDIER,
} from '../src/chess2/sea/kinds.ts';
import { BUSH, DAM, ICE_FLOE, ICE_WALL, LAND, SHALLOW, cellNamed } from '../src/chess2/sea/map.ts';
import { legalOrders, orderText } from '../src/chess2/sea/play.ts';
import type { State } from '../src/chess2/sea/state.ts';
import { at, give, scene, whats } from './chess2-sea-scene.ts';

/** Where a piece can do this, by the names of the cells. */
const places = (state: State, what: 'go' | 'use', name: string): string[] =>
  legalOrders(state).map(orderText).filter((text) => text.startsWith(`${what}:${name}-`)).map((text) => (text.split('-')[1] as string).split(':')[0] as string);

describe('the mortar', () => {
  it('shoots three to eight cells, a near shell falls before the next own turn', () => {
    let state = scene([`0:${MORTAR} h8`, `1:${ROOK} l8`]);
    expect(places(state, 'use', 'h8')).toEqual(expect.arrayContaining(['l8', 'p8']));
    expect(places(state, 'use', 'h8')).not.toContain('j8');
    expect(places(state, 'go', 'h8')).not.toContain('l8');
    state = give(state, 'use:h8-l8', 'end');
    expect(at(state, 'l8')?.kind).toBe(ROOK);
    // Everybody sees where it will come down.
    expect(viewFor(state, 1).shells).toHaveLength(1);
    state = give(state, 'end');
    expect(at(state, 'l8')).toBeUndefined();
    expect(state.spoils).toEqual([5, 0]);
  });

  it('a far shell needs a turn more, and hits whoever stands there then', () => {
    let state = scene([`0:${MORTAR} h8`, `0:${SOLDIER} e4`, `1:${KNIGHT} n8`]);
    state = give(state, 'use:h8-n8', 'end', 'end');
    expect(at(state, 'n8')?.kind).toBe(KNIGHT);
    // One shell at a time.
    expect(places(state, 'use', 'h8')).toEqual([]);
    state = give(state, 'end', 'go:n8-p9', 'end');
    expect(state.shells).toEqual([]);
    expect(at(state, 'p9')?.kind).toBe(KNIGHT);
  });

  it('splinters break the shields next to it', () => {
    const state = give(scene([`0:${MORTAR} h8`, `0:${SOLDIER} e4`, `1:${SHIELD} l8`]), 'use:h8-k8', 'end', 'end');
    expect(at(state, 'l8')).toMatchObject({ kind: SHIELD, shield: 0 });
  });
});

it('the bot sees a shell coming and goes away from under it', () => {
  const state = scene([`0:${ROOK} h4`, `0:${SOLDIER} e4`, `1:${SOLDIER} e21`]);
  state.shells.push({ at: cellNamed('h4'), owner: 1, left: 1 });
  const { state: after } = playTurn(state, 3, seededRandom(5));
  expect(at(after, 'h4')).toBeUndefined();
  expect(after.pieces.some((piece) => piece?.owner === 0 && piece.kind === ROOK)).toBe(true);
});

describe('the shield bearer', () => {
  it('holds two light blows, the striker goes back', () => {
    const start = scene([`0:${KNIGHT} h8`, `0:${SOLDIER} e4`, `1:${SHIELD} j9`]);
    let state = give(start, 'go:h8-j9');
    expect(at(state, 'h8')?.kind).toBe(KNIGHT);
    expect(at(state, 'j9')?.shield).toBe(1);
    expect(whats(state)).toContain('block');
    state = give(state, 'end', 'end', 'go:h8-j9', 'end', 'end', 'go:h8-j9');
    expect(at(state, 'j9')).toMatchObject({ kind: KNIGHT, owner: 0 });
  });

  it('does not hold a heavy one', () => {
    const state = give(scene([`0:${ROOK} h8`, `1:${SHIELD} m8`]), 'go:h8-m8');
    expect(at(state, 'm8')).toMatchObject({ kind: ROOK, owner: 0 });
  });
});

describe('the blizzard', () => {
  it('freezes a piece for two turns, then has to rest', () => {
    let state = scene([`0:${BLIZZARD} h8`, `0:${SOLDIER} e4`, `1:${KNIGHT} j9`]);
    state = give(state, 'use:h8-j9', 'end');
    expect(at(state, 'j9')?.frozen).toBe(2);
    expect(places(state, 'go', 'j9')).toEqual([]);
    state = give(state, 'end', 'end');
    expect(places(state, 'go', 'j9')).toEqual([]);
    state = give(state, 'end');
    expect(places(state, 'use', 'h8')).toEqual([]);
    state = give(state, 'end');
    expect(places(state, 'go', 'j9').length).toBeGreaterThan(0);
  });

  it('puts a block of ice on land and a bridge on shallow water, and both melt', () => {
    const block = give(scene([`0:${BLIZZARD} h8`, `0:${SOLDIER} e4`]), 'use:h8-i9');
    expect(block.terrain[cellNamed('i9')]).toBe(ICE_WALL);
    const bridge = scene([`0:${BLIZZARD} f10`, `0:${KNIGHT} e9`]);
    expect(bridge.terrain[cellNamed('g11')]).toBe(SHALLOW);
    let state = give(bridge, 'use:f10-g11', 'go:e9-f11');
    expect(state.terrain[cellNamed('g11')]).toBe(ICE_FLOE);
    state = give(state, 'end', 'end', 'end', 'end', 'end', 'end');
    expect(state.terrain[cellNamed('g11')]).toBe(SHALLOW);
  });
});

describe('the rhino', () => {
  it('runs until something stops it and tramples bushes', () => {
    const start = scene([`0:${RHINO} h8`], { terrain: { k8: BUSH } });
    expect(places(start, 'go', 'h8')).toContain('o8');
    const state = give(start, 'go:h8-o8');
    expect(state.terrain[cellNamed('k8')]).toBe(LAND);
    expect(at(state, 'o8')?.kind).toBe(RHINO);
  });

  it('strikes through a shield', () => {
    expect(at(give(scene([`0:${RHINO} h8`, `1:${SHIELD} m8`]), 'go:h8-m8'), 'm8')?.kind).toBe(RHINO);
  });
});

describe('the magnet', () => {
  it('pulls a light piece next to itself, which then cannot be pulled again', () => {
    const start = scene([`0:${MAGNET} h8`, `0:${MAGNET} i5`, `0:${KNIGHT} m6`, `1:${KNIGHT} n8`]);
    const state = give(start, 'use:h8-n8');
    expect(at(state, 'i8')).toMatchObject({ kind: KNIGHT, owner: 1, held: true });
    expect(places(state, 'use', 'i5')).toEqual([]);
  });

  it('does not move heavy ones, kings or ships', () => {
    expect(places(scene([`0:${MAGNET} h8`, `0:${KNIGHT} m6`, `1:${ROOK} n8`]), 'use', 'h8')).toEqual([]);
    expect(places(scene([`0:${MAGNET} e5`, `0:${FRIGATE} b3`, `1:${FRIGATE} a5`]), 'use', 'e5')).toEqual([]);
  });

  it('takes an own piece out of danger, and that is its move', () => {
    const state = give(scene([`0:${MAGNET} h8`, `0:${KNIGHT} m8`]), 'use:h8-m8');
    expect(at(state, 'i8')).toMatchObject({ kind: KNIGHT, done: true });
  });
});

it('the conjurer changes places with an own piece anywhere, and both have acted', () => {
  const start = scene([`0:${CONJURER} h8`, `0:${KNIGHT} p4`, `0:${FRIGATE} b4`]);
  expect(places(start, 'use', 'h8')).toEqual(['p4']);
  const state = give(start, 'use:h8-p4');
  expect([at(state, 'h8')?.kind, at(state, 'p4')?.kind]).toEqual([KNIGHT, CONJURER]);
  expect(at(state, 'h8')?.done).toBe(true);
});

it('the drummer lets every soldier next to it go two cells for one order', () => {
  const state = give(scene([`0:${DRUMMER} i4`, `0:${SOLDIER} h4`, `0:${SOLDIER} h5`, `0:${SOLDIER} m4`]), 'use:i4-i5');
  expect(['h6', 'h7'].map((name) => at(state, name)?.kind)).toEqual([SOLDIER, SOLDIER]);
  // Too far away to hear it.
  expect(at(state, 'm4')?.kind).toBe(SOLDIER);
  expect(state.left).toBe(2);
});

it('the beaver gnaws bushes and builds dams on shallow water, a shell breaks them', () => {
  let state = scene([`0:${BEAVER} f11`, `0:${MORTAR} h8`, `0:${SOLDIER} e4`]);
  expect(places(state, 'use', 'f11')).toContain('g11');
  state = give(state, 'use:f11-g11', 'use:h8-g11', 'end');
  expect(state.terrain[cellNamed('g11')]).toBe(DAM);
  state = give(state, 'end');
  expect(state.terrain[cellNamed('g11')]).toBe(SHALLOW);
  const bush = give(scene([`0:${BEAVER} f8`]), 'use:f8-g8');
  expect(bush.terrain[cellNamed('g8')]).toBe(LAND);
});

it('the catapult throws a light friend three to six cells, also onto somebody', () => {
  const start = scene([`0:${CATAPULT} i8`, `0:${KNIGHT} h8`, `0:${ROOK} h7`, `0:${KNIGHT} m6`, `1:${BISHOP} n8`]);
  const from = cellNamed('h8');
  expect(new Set(legalOrders(start).filter((one) => one.do === 'use').map(({ n }) => n))).toEqual(new Set([from]));
  const state = give(start, `use:i8-n8:${from}`);
  expect(at(state, 'n8')).toMatchObject({ kind: KNIGHT, owner: 0, done: true });
  expect(at(state, 'h8')).toBeUndefined();
});

describe('the miner', () => {
  it('lays mines that only a scout or a miner of the other side sees', () => {
    const plain = give(scene([`0:${MINER} h8`, `1:${KNIGHT} k9`]), 'use:h8-i9');
    expect(viewFor(plain, 0).mines).toHaveLength(1);
    expect(viewFor(plain, 1).mines).toEqual([]);
    const watched = give(scene([`0:${MINER} h8`, `1:${SCOUT} k9`]), 'use:h8-i9');
    expect(viewFor(watched, 1).mines).toHaveLength(1);
  });

  it('a mine takes whoever steps on it and ends a long move', () => {
    let state = scene([`0:${MINER} h8`, `0:${SOLDIER} e4`, `1:${ROOK} n8`]);
    state = give(state, 'use:h8-i8', 'end', 'go:n8-j8');
    expect(at(state, 'j8')?.kind).toBe(ROOK);
    state = give(state, 'end', 'end', 'go:j8-i8');
    expect(at(state, 'i8')).toBeUndefined();
    expect(state.mines).toEqual([]);
    expect(state.spoils[0]).toBe(5);
  });

  it('never has more than three', () => {
    let state = scene([`0:${MINER} h8`, `1:${SOLDIER} e20`]);
    for (const cell of ['i9', 'i8', 'i7']) state = give(state, `use:h8-${cell}`, 'end', 'end');
    expect(places(state, 'use', 'h8')).toEqual([]);
  });
});

it('a lamp shines three cells far until somebody of the other side steps on it', () => {
  let state = scene([`0:${LAMPLIGHTER} h8`, `1:${KNIGHT} k10`]);
  expect(viewFor(state, 0).seen[0][cellNamed('i12')]).toBe(0);
  state = give(state, 'use:h8-i9');
  expect(['i12', 'i13'].map((name) => viewFor(state, 0).seen[0][cellNamed(name)])).toEqual([1, 0]);
  state = give(state, 'end', 'go:k10-i9');
  expect(state.lamps).toEqual([]);
});

it('the joker borrows the moves of strangers close to it', () => {
  expect(places(scene([`0:${JOKER} h8`, `1:${KNIGHT} k9`]), 'go', 'h8')).not.toContain('i10');
  const near = scene([`0:${JOKER} h8`, `1:${KNIGHT} j9`]);
  expect(places(near, 'go', 'h8')).toEqual(expect.arrayContaining(['g10', 'j9', 'i9']));
  expect(places(scene([`0:${JOKER} h8`, `1:${ROOK} j9`]), 'go', 'h8')).toContain('l8');
});
