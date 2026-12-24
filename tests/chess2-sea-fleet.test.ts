import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { READY } from '../src/chess2/sea/army.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { DIVER, EAGLE, FIRESHIP, FRIGATE, KING, KNIGHT, PIRATE, PIRATE_SHIP, QUEEN, ROOK, SHIELD, SOLDIER, TURTLE } from '../src/chess2/sea/kinds.ts';
import { ROCK, cellNamed, nameOf } from '../src/chess2/sea/map.ts';
import { bribeOf, isRaidOpen, ransomOf } from '../src/chess2/sea/pirates.ts';
import { campOrders, legalOrders, newBattle, orderText } from '../src/chess2/sea/play.ts';
import { clone, passengersOf, type Side, type State } from '../src/chess2/sea/state.ts';
import { at, give, scene, whats } from './chess2-sea-scene.ts';

const texts = (state: State): string[] => legalOrders(state).map(orderText);
const goes = (state: State, name: string): string[] => texts(state).filter((text) => text.startsWith(`go:${name}-`)).map((text) => text.split('-')[1] as string);
const idAt = (state: State, name: string): number => at(state, name)?.id as number;
const crew = (state: State, name: string) => passengersOf(state, at(state, name) as never).map(({ kind }) => kind);

describe('ships', () => {
  it('sail six cells over water and strike only what swims', () => {
    const state = scene([`0:${FRIGATE} j3`, `1:${KNIGHT} i4`, `0:${SOLDIER} e4`, `1:${FRIGATE} m2`]);
    const ways = goes(state, 'j3');
    expect(ways).toContain('d3');
    expect(ways).not.toContain('c3');
    expect(ways).not.toContain('i4');
    const after = give(state, 'go:j3-m2');
    expect(at(after, 'm2')).toMatchObject({ kind: FRIGATE, owner: 0 });
    expect(whats(after)).toContain('sink');
    expect(after.spoils).toEqual([3, 0]);
  });

  it('take two light ones on board, or a single heavy one', () => {
    let state = scene([`0:${FRIGATE} h3`, `0:${KNIGHT} g4`, `0:${EAGLE} h4`, `0:${SOLDIER} i4`]);
    state = give(state, 'go:g4-h3', 'go:h4-h3');
    expect(crew(state, 'h3')).toEqual([KNIGHT, EAGLE]);
    expect(goes(state, 'i4')).not.toContain('h3');
    const heavy = give(scene([`0:${FRIGATE} h3`, `0:${ROOK} h4`, `0:${KNIGHT} g4`]), 'go:h4-h3');
    expect(crew(heavy, 'h3')).toEqual([ROOK]);
    expect(goes(heavy, 'g4')).not.toContain('h3');
  });

  it('carry their passengers along and put them ashore in the same turn', () => {
    let state = scene([`0:${FRIGATE} h3`, `0:${KNIGHT} g4`]);
    const id = idAt(state, 'g4');
    state = give(state, 'go:g4-h3', 'end', 'end', 'go:h3-e3');
    expect(state.pieces[id]?.at).toBe(cellNamed('e3'));
    state = give(state, `land:e3-e4:${id}`);
    expect(at(state, 'e4')).toMatchObject({ kind: KNIGHT, ship: 0, done: true });
    // Nobody who is on board sees anything or can be struck.
    expect(crew(state, 'e3')).toEqual([]);
  });

  it('take everybody on board down with them', () => {
    const state = give(scene([`0:${FRIGATE} h3`, `0:${KNIGHT} g4`, `1:${FRIGATE} k2`]), 'go:g4-h3', 'end', 'go:k2-h3');
    expect(state.pieces.filter((piece) => piece?.owner === 0).map((piece) => piece?.kind)).toEqual([KING]);
    expect(state.spoils).toEqual([0, 6]);
  });

  it('pass under a bridge when nobody is on it, and block it while they are there', () => {
    // e12, e13 and e14 are the narrow bridge.
    expect(goes(scene([`0:${FRIGATE} d13`]), 'd13')).toContain('f13');
    const shut = scene([`0:${FRIGATE} d13`, `0:${SOLDIER} e13`, `0:${SOLDIER} e12`, `0:${SOLDIER} e14`]);
    expect(goes(shut, 'd13')).not.toContain('f13');
    const under = scene([`0:${KNIGHT} e11`, `0:${FIRESHIP} e12`, `0:${SHIELD} f11`]);
    expect(goes(under, 'f11')).not.toContain('e12');
  });

  it('kings and turtles do not go on board', () => {
    const state = scene([`0:${FRIGATE} j3`, `0:${TURTLE} j4`]);
    expect(goes(state, 'j4')).not.toContain('j3');
  });

  it('a turtle carries one light piece over land and water, and its shell holds one light blow', () => {
    let state = scene([`0:${TURTLE} i5`, `0:${KNIGHT} i4`, `0:${EAGLE} h5`, `1:${KNIGHT} g6`]);
    state = give(state, 'go:i4-i5');
    expect(goes(state, 'h5')).not.toContain('i5');
    state = give(state, 'end', 'go:g6-i5');
    expect(at(state, 'i5')).toMatchObject({ kind: TURTLE, shield: 0 });
    expect(at(state, 'g6')?.kind).toBe(KNIGHT);
  });

  it('a diver sinks ships, a fire ship takes everybody around it along', () => {
    expect(at(give(scene([`0:${DIVER} j3`, `1:${FRIGATE} k2`]), 'go:j3-k2'), 'k2')?.kind).toBe(DIVER);
    const state = give(scene([`0:${FIRESHIP} i3`, `1:${FRIGATE} j2`, `1:${ROOK} h4`, `0:${KNIGHT} i4`, `1:${KNIGHT} g4`]), 'use:i3-i3');
    expect(['i3', 'j2', 'h4', 'i4'].map((name) => at(state, name))).toEqual([undefined, undefined, undefined, undefined]);
    expect(at(state, 'g4')?.kind).toBe(KNIGHT);
    // Own losses are nobody's spoils.
    expect(state.spoils).toEqual([8, 0]);
  });
});

describe('coins', () => {
  it('come from chests, and only the first one finds something', () => {
    // e2 is the island before the shore of the player.
    const start = scene([`0:${FRIGATE} f3`, `0:${KNIGHT} f4`], { trade: true, coins: [0, 9] });
    const id = idAt(start, 'f4');
    const chest = start.chests[cellNamed('e2')] as number;
    expect(chest).toBeGreaterThanOrEqual(5);
    expect(chest).toBeLessThanOrEqual(9);
    const state = give(start, 'go:f4-f3', 'end', 'end', `land:f3-e2:${id}`);
    expect(state.coins[0]).toBe(chest);
    expect(state.terrain[cellNamed('e2')]).toBe(ROCK);
    // And back on board.
    expect(goes(give(state, 'end', 'end'), 'e2')).toContain('f3');
  });

  it('come from the mills of a side, one in a round', () => {
    const state = give(scene([`0:${KNIGHT} e5`], { trade: true, coins: [0, 2] }), 'go:e5-d7');
    expect(state.mills.find(({ at: cell }) => cell === cellNamed('d7'))?.owner).toBe(0);
    expect(give(state, 'end', 'end').coins).toEqual([1, 2]);
    expect(give(state, 'end', 'end', 'end', 'end').coins).toEqual([2, 2]);
  });

  it('come for what was taken, by its price', () => {
    expect(give(scene([`0:${KNIGHT} i8`, `1:${ROOK} j10`], { trade: true, coins: [0, 9] }), 'go:i8-j10').coins[0]).toBe(5);
  });

  it('hire at twice the price: walkers in the castle, ships at an own dock', () => {
    const state = scene([`0:${SOLDIER} e4`], { trade: true, coins: [6, 2] });
    const places = (kind: number) => campOrders(state).filter((one) => one.do === 'hire' && one.n === kind).map(({ to }) => nameOf(to));
    expect(places(KNIGHT)).toHaveLength(8);
    expect(places(KNIGHT)).toContain('j7');
    expect(places(FRIGATE)).toContain('c5');
    expect(places(QUEEN)).toEqual([]);
    const hired = give(state, `hire:c5-c5:${FRIGATE}`);
    expect(at(hired, 'c5')).toMatchObject({ kind: FRIGATE, owner: 0, done: true });
    expect([hired.coins[0], hired.left]).toEqual([0, 2]);
  });

  it('do not hire a ship where somebody hidden waits: the own docks see the cells around them', () => {
    const state = scene([`1:${DIVER} c5`, `1:${KNIGHT} d6`], { trade: true, coins: [6, 2] });
    const view = viewFor(state, 0);
    expect([at(view, 'c5')?.kind, at(view, 'd6')?.kind]).toEqual([DIVER, KNIGHT]);
    const places = campOrders(view).filter((one) => one.do === 'hire' && one.n === FRIGATE).map(({ to }) => nameOf(to));
    expect(places).toContain('c4');
    expect(places).not.toContain('c5');
  });

  it('do not hire a second queen or a fourth ship', () => {
    const state = scene([`0:${QUEEN} e5`, `0:${FRIGATE} a1`, `0:${FRIGATE} b1`, `0:${FIRESHIP} c1`], { trade: true, coins: [50, 9] });
    const kinds = new Set(campOrders(state).filter((one) => one.do === 'hire').map(({ n }) => n));
    expect([kinds.has(QUEEN), kinds.has(FRIGATE), kinds.has(ROOK)]).toEqual([false, false, true]);
  });

  it('a frigate comes for free after six rounds without one', () => {
    let state = scene([`0:${KNIGHT} e5`, `1:${KNIGHT} e21`], { trade: true });
    const ships = (side: Side) => state.pieces.filter((piece) => piece?.owner === side && piece.kind === FRIGATE).length;
    for (let round = 0; round < 6; round++) {
      expect(ships(0)).toBe(0);
      state = give(state, 'end', 'end');
    }
    expect(ships(0)).toBe(1);
    expect(ships(1)).toBeLessThanOrEqual(1);
  });
});

describe('the pirates', () => {
  const begin = (): State => newBattle({ seed: 4, armies: [READY.sea, READY.sea], raids: true, beast: false });
  /** Only rounds go by. */
  const wait = (state: State, until: (now: State) => boolean): State => {
    let now = state;
    for (let turn = 0; turn < 60 && !until(now) && !now.end; turn++) now = give(now, 'end');
    expect(until(now)).toBe(true);
    return now;
  };
  const byTarget = (target: Side): State => {
    const state = clone(begin());
    if (state.raid) state.raid.target = target;
    return state;
  };

  it('are heard two rounds before they come, by both sides', () => {
    const start = begin();
    expect(start.raid).toMatchObject({ number: 1, round: 8, crew: 2, out: false });
    expect(isRaidOpen(start)).toBe(false);
    const heard = wait(start, ({ round }) => round === 6);
    expect(isRaidOpen(heard)).toBe(true);
    expect(viewFor(heard, 0).raid).toEqual(viewFor(heard, 1).raid);
    const come = wait(heard, ({ raid }) => raid?.out === true);
    expect(come.round).toBe(9);
    expect(come.pieces.find((piece) => piece?.kind === PIRATE_SHIP)).toMatchObject({ owner: 2, rest: 2 });
  });

  it('go away for a ransom that grows, or to the other side for three times as much', () => {
    const state = wait(byTarget(0), ({ round }) => round === 6);
    expect([ransomOf(state, 0), bribeOf(state, 0), ransomOf(state, 1)]).toEqual([2, 6, Infinity]);
    const paid = give(state, 'pay');
    expect(paid.coins[0]).toBe(state.coins[0] - 2);
    expect(paid.raid).toMatchObject({ number: 2, target: 1, out: false });
    expect(paid.paid[0]).toBe(1);
    const rich = clone(state);
    rich.coins[0] = 6;
    const turned = give(rich, 'set');
    expect(turned.coins[0]).toBe(0);
    expect(turned.raid).toMatchObject({ number: 1, target: 1 });
  });

  it('land at the shore they came for, strike whoever is near, and leave again', () => {
    const landed = wait(byTarget(0), ({ pieces }) => pieces.some((piece) => piece?.kind === PIRATE));
    const first = landed.pieces.find((piece) => piece?.kind === PIRATE);
    // On the half of the player.
    expect(first?.at).toBeGreaterThan(cellNamed('t13'));
    const gone = wait(landed, ({ pieces }) => !pieces.some((piece) => piece?.owner === 2));
    expect(gone.pieces.filter((piece) => piece?.kind === KING)).toHaveLength(2);
    expect(gone.raid?.number).toBe(2);
  });

  it('leave kings alone and strike both sides', () => {
    const state = scene([`2:${PIRATE} l7`, `1:${SOLDIER} m8`], { side: 1 });
    const pirate = at(state, 'l7');
    if (pirate) pirate.rest = 8;
    state.raid = { number: 1, round: 1, target: 0, at: 0, crew: 2, out: true };
    const after = give(state, 'end');
    expect(at(after, 'k6')?.kind).toBe(KING);
    expect(after.end).toBeUndefined();
    expect(at(after, 'm8')).toMatchObject({ kind: PIRATE, owner: 2 });
  });

  it('bring two coins, their ship four', () => {
    const state = scene([`0:${KNIGHT} i8`, `2:${PIRATE} j10`], { trade: true, coins: [0, 9] });
    const after = give(state, 'go:i8-j10');
    expect(after.coins[0]).toBe(2);
    // They are nobody's army: no spoils for the count.
    expect(after.spoils).toEqual([0, 0]);
  });
});

it('a battle with a fleet has room for everybody at the start', () => {
  const state = newBattle({ seed: 11, armies: [READY.sea, READY.sea], raids: true, beast: false });
  expect(state.pieces.filter(Boolean)).toHaveLength(2 * (READY.sea.length + 1));
  expect(seededRandom(1)()).toBeGreaterThan(0);
});
