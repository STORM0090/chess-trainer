import { describe, expect, it } from 'vitest';
import { CLASSIC } from '../src/chess2/sea/army.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { BASTION, FRIGATE, KING, KNIGHT, PAWN, PIRATE, PIRATE_SHIP, QUEEN, ROOK } from '../src/chess2/sea/kinds.ts';
import { ROCK, cellNamed, distance } from '../src/chess2/sea/map.ts';
import { legalOrders, newBattle, orderText } from '../src/chess2/sea/play.ts';
import { clone, passengersOf, type Side, type State } from '../src/chess2/sea/state.ts';
import { raidText } from '../src/chess2/sea/ui/words.ts';
import { at, give, pass, scene, whats } from './chess2-sea-scene.ts';

const texts = (state: State): string[] => legalOrders(state).map(orderText);
const goes = (state: State, name: string): string[] => texts(state).filter((text) => text.startsWith(`go:${name}-`)).map((text) => text.split('-')[1] as string);
const idAt = (state: State, name: string): number => at(state, name)?.id as number;
const crew = (state: State, name: string) => passengersOf(state, at(state, name) as never).map(({ kind }) => kind);

describe('ships', () => {
  it('sail six cells over water and strike only what swims', () => {
    const state = scene([`0:${FRIGATE} j3`, `1:${KNIGHT} i4`, `0:${PAWN} e4`, `1:${FRIGATE} m2`]);
    const ways = goes(state, 'j3');
    expect(ways).toContain('d3');
    expect(ways).not.toContain('c3');
    expect(ways).not.toContain('i4');
    const after = give(state, 'go:j3-m2');
    expect(at(after, 'm2')).toMatchObject({ kind: FRIGATE, owner: 0 });
    expect(whats(after)).toContain('sink');
    expect(after.spoils).toEqual([3, 0]);
  });

  it('take two on board, whoever they are, but no pawns', () => {
    let state = scene([`0:${FRIGATE} h3`, `0:${KNIGHT} g4`, `0:${QUEEN} h4`, `0:${ROOK} i4`]);
    state = give(state, 'go:g4-h3', 'go:h4-h3');
    expect(crew(state, 'h3')).toEqual([KNIGHT, QUEEN]);
    expect(goes(state, 'i4')).not.toContain('h3');
    expect(goes(scene([`0:${FRIGATE} h3`, `0:${PAWN} h4`]), 'h4')).toEqual(['h5']);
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
    const shut = scene([`0:${FRIGATE} d13`, `0:${PAWN} e13`, `0:${PAWN} e12`, `0:${PAWN} e14`]);
    expect(goes(shut, 'd13')).not.toContain('f13');
  });

});

describe('a chest', () => {
  /** The knight goes ashore on the island e2; these were lost before. */
  const opened = (lost: number[]): State => {
    const start = scene([`0:${FRIGATE} f3`, `0:${KNIGHT} f4`, `0:${ROOK} e5`]);
    start.lost[0] = lost;
    const id = idAt(start, 'f4');
    return give(start, 'go:f4-f3', 'end', 'end', `land:f3-e2:${id}`);
  };

  it('brings back the dearest piece that was lost, but no queen, to the castle', () => {
    const state = opened([PAWN, KNIGHT, QUEEN, BASTION, KNIGHT]);
    expect(whats(state)).toEqual(expect.arrayContaining(['chest', 'back']));
    const back = state.pieces.find((piece) => piece?.kind === BASTION);
    expect(back).toMatchObject({ owner: 0, done: true });
    expect(distance(back?.at as number, cellNamed('k6'))).toBe(1);
    expect(state.lost[0]).toEqual([PAWN, KNIGHT, QUEEN, KNIGHT]);
    expect(state.terrain[cellNamed('e2')]).toBe(ROCK);
    // And back on board.
    expect(goes(pass(state, 2), 'e2')).toContain('f3');
  });

  it('has a pawn for those who have lost nobody, or only the queen', () => {
    for (const lost of [[], [QUEEN]]) {
      const state = opened(lost);
      expect(state.pieces.filter((piece) => piece?.kind === PAWN && piece.owner === 0)).toHaveLength(1);
      expect(state.lost[0]).toEqual(lost);
    }
  });

  it('knows who was lost: what is taken and what is drowned, but no ships', () => {
    const state = give(scene([`0:${FRIGATE} h3`, `0:${KNIGHT} g4`, `0:${PAWN} e4`, `1:${FRIGATE} k2`, `1:${KNIGHT} d6`]), 'go:g4-h3', 'end', 'go:k2-h3', 'go:d6-e4');
    expect(state.lost).toEqual([[KNIGHT, PAWN], []]);
  });
});

describe('a new frigate', () => {
  it('a frigate comes for free after six rounds without one', () => {
    let state = scene([`0:${KNIGHT} e5`, `1:${KNIGHT} e21`]);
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
  const begin = (seed = 4): State => newBattle({ seed, armies: [CLASSIC, CLASSIC], raids: true, beast: false });
  /** Only rounds go by. */
  const wait = (state: State, until: (now: State) => boolean): State => {
    let now = state;
    for (let turn = 0; turn < 90 && !until(now) && !now.end; turn++) now = give(now, 'end');
    expect(until(now)).toBe(true);
    return now;
  };
  const byTarget = (target: Side): State => {
    const state = clone(begin());
    if (state.raid) state.raid.target = target;
    return state;
  };

  it('come seldom: first between rounds 12 and 18, then twenty rounds later', () => {
    const rounds = Array.from({ length: 40 }, (_, seed) => begin(seed).raid?.round as number);
    expect([Math.min(...rounds), Math.max(...rounds)]).toEqual([12, 18]);
    const first = begin();
    const second = wait(first, ({ raid }) => raid?.number === 2);
    expect(second.raid).toMatchObject({ round: (first.raid?.round as number) + 20, target: first.raid?.target === 0 ? 1 : 0, out: false });
  });

  it('are heard two rounds before they come, by both sides', () => {
    const start = begin();
    expect(start.raid).toMatchObject({ number: 1, crew: 2, out: false });
    const round = start.raid?.round as number;
    expect(raidText(start)).toBeUndefined();
    const heard = wait(start, (now) => now.round === round - 2);
    expect(raidText(heard)).toContain('Барабаны!');
    expect(viewFor(heard, 0).raid).toEqual(viewFor(heard, 1).raid);
    const come = wait(heard, ({ raid }) => raid?.out === true);
    expect(come.round).toBe(round + 1);
    expect(come.pieces.find((piece) => piece?.kind === PIRATE_SHIP)).toMatchObject({ owner: 2, rest: 2 });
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
    const state = scene([`2:${PIRATE} l7`, `1:${PAWN} m8`], { side: 1 });
    const pirate = at(state, 'l7');
    if (pirate) pirate.rest = 8;
    state.raid = { number: 1, round: 1, target: 0, at: 0, crew: 2, out: true };
    const after = give(state, 'end');
    expect(at(after, 'k6')?.kind).toBe(KING);
    expect(after.end).toBeUndefined();
    expect(at(after, 'm8')).toMatchObject({ kind: PIRATE, owner: 2 });
  });

  it('are worth two of the spoils', () => {
    expect(give(scene([`0:${KNIGHT} i8`, `2:${PIRATE} j10`]), 'go:i8-j10').spoils).toEqual([2, 0]);
  });
});
