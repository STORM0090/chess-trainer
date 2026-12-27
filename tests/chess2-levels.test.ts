// The levels of the campaign: every map holds what docs/CHESS2-LEVELS.md promises, and the rules know where it ends.

import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { CLASSIC, withOfficer } from '../src/chess2/sea/army.ts';
import { aimOf } from '../src/chess2/sea/beast.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { FRIGATE, KING, KNIGHT, KRAKEN, PAWN, PETREL, QUEEN, ROOK, THUNDERER } from '../src/chess2/sea/kinds.ts';
import { ALL_LEVELS, LEVELS, type Level } from '../src/chess2/sea/levels/index.ts';
import { BEYOND, BRIDGE, BUSH, CASTLE, CELLS, DX, DY, ISLAND, LAND, NEAR, SEA, SHALLOW, UNKNOWN, cellNamed, cellsOf, distance, isOn, kingCell, nameOf, next, plotOf, topOf, turned, yOf, type SeaMap } from '../src/chess2/sea/map.ts';
import { legalOrders, newBattle } from '../src/chess2/sea/play.ts';
import { addPiece, clone, pieceAt, type State } from '../src/chess2/sea/state.ts';
import { startOf } from '../src/chess2/sea/record.ts';
import { give, whats } from './chess2-sea-scene.ts';

const near = (cell: number): number[] => (NEAR[cell] as readonly number[]).filter((to) => to >= 0);
/** Steps from here to every cell, over the cells that are good for it. */
function steps(from: readonly number[], isGood: (cell: number) => boolean): Map<number, number> {
  const found = new Map(from.map((cell) => [cell, 0]));
  for (const [cell, far] of found) for (const to of near(cell)) if (isGood(to) && !found.has(to)) found.set(to, far + 1);
  return found;
}
const battle = (level: Level, seed = 2): State => newBattle({ seed, armies: [CLASSIC, level.foe], raids: false, beast: true, field: level });

describe.each(LEVELS.map((level) => [level.number, level] as const))('level %i', (_, level) => {
  const lands: readonly [string, SeaMap][] = [['as it is drawn', level.maps[0]], ['turned over', level.maps[1]]];

  it.each(lands)('has a map that keeps the promises, %s', (_name, map) => {
    const { terrain } = map;
    const isLand = (cell: number): boolean => [LAND, BUSH, CASTLE, BRIDGE].includes(terrain[cell] as number);
    const isSea = (cell: number): boolean => terrain[cell] === SEA || terrain[cell] === SHALLOW;
    const [home, goal] = [kingCell(map, 0), kingCell(map, 1)];
    for (const side of [0, 1] as const) expect(map.castles[side].map((cell) => terrain[cell])).toEqual(Array(9).fill(CASTLE));

    // On foot one gets from castle to castle and everywhere else, only not to a chest.
    const walk = steps([home], isLand);
    expect(walk.has(goal)).toBe(true);
    expect(cellsOf(map).filter((cell) => isLand(cell) && !walk.has(cell)).map(nameOf)).toEqual([]);
    for (const chest of map.chests) {
      expect(terrain[chest]).toBe(ISLAND);
      expect(near(chest).some(isLand)).toBe(false);
      expect(near(chest).some(isSea)).toBe(true);
    }

    // Nobody runs from one castle into the other in one go.
    for (const from of map.castles[0]) {
      for (let d = 0; d < 8; d++) {
        let at = from;
        for (let n = 0; n < 7; n++) {
          at = next(at, DX[d] as number, DY[d] as number);
          if (at < 0 || !isLand(at)) break;
          expect(map.castles[1].includes(at), `${nameOf(from)}-${nameOf(at)}`).toBe(false);
        }
      }
    }

    // A dock lies at the water, and from there a ship gets to every cell of the sea, also behind the castle of the bot.
    for (const side of [0, 1] as const) {
      expect(map.docks[side].length).toBeGreaterThan(0);
      for (const dock of map.docks[side]) {
        expect(terrain[dock]).toBe(LAND);
        const sail = steps(near(dock).filter(isSea).slice(0, 1), (cell) => isSea(cell) || terrain[cell] === BRIDGE);
        expect(cellsOf(map).filter((cell) => isSea(cell) && !sail.has(cell)).map(nameOf)).toEqual([]);
        const rival = side === 0 ? goal : home;
        const isBehind = (cell: number): boolean => (side === 0 ? yOf(cell) < yOf(rival) : yOf(cell) > yOf(rival));
        expect([...sail.keys()].some((cell) => near(cell).some((to) => isLand(to) && isBehind(to) && distance(to, rival) <= 3))).toBe(true);
      }
    }
    expect(isSea(map.lair)).toBe(true);
    expect(map.haunt.some(isSea)).toBe(true);
    // Outside there is nothing, and nothing else is nothing.
    for (let cell = 0; cell < CELLS; cell++) expect(terrain[cell] === BEYOND).toBe(!isOn(map, cell));
  });

  it('begins with a chess set for the player on both maps, and the ship at its dock', () => {
    for (const seed of [2, 3]) {
      const state = battle(level, seed);
      const { map } = state;
      expect(map).toBe(level.maps[seed % 2]);
      const own = state.pieces.filter((piece) => piece?.owner === 0).map((piece) => piece?.kind);
      expect(own.slice(0, 8).sort((a, b) => Number(a) - Number(b))).toEqual([...CLASSIC, KING, QUEEN].sort((a, b) => a - b));
      expect(own.slice(8)).toEqual([...Array(8).fill(PAWN), FRIGATE]);
      for (const piece of state.pieces) {
        if (!piece || piece.kind === KRAKEN) continue;
        const ground = state.terrain[piece.at] as number;
        expect(piece.kind === FRIGATE ? [SEA, SHALLOW] : [LAND, CASTLE], nameOf(piece.at)).toContain(ground);
        if (piece.kind === KING) expect(piece.at).toBe(kingCell(map, piece.owner as 0 | 1));
        if (piece.kind === PAWN) expect(yOf(piece.at)).toBe(map.pawns[piece.owner as 0 | 1]);
        if (piece.kind === FRIGATE) expect(map.docks[piece.owner as 0 | 1].some((dock) => distance(dock, piece.at) === 1)).toBe(true);
      }
      expect(state.board.filter((id) => id !== 0)).toHaveLength(state.pieces.filter(Boolean).length);
    }
  });

  it('puts the chosen variation into its place, whichever way the map lies', () => {
    const army = withOfficer(CLASSIC, 1, PETREL);
    const [drawn, over] = [2, 3].map((seed) => startOf({ seed, army, level: level.number }));
    const placeOf = (state?: State): number => state?.pieces.find((piece) => piece?.kind === PETREL && piece.owner === 0)?.at ?? -1;
    expect(placeOf(drawn)).toBeGreaterThan(0);
    expect(placeOf(over)).toBe(turned(level.maps[0], placeOf(drawn)));
    expect(drawn?.pieces.filter((piece) => piece?.owner === 0 && piece.kind === KNIGHT)).toHaveLength(1);
  });

  it('stays on its map in whole battles, and every one of them has an end', { timeout: 30_000 }, () => {
    for (const seed of [4, 5]) {
      const random = seededRandom(seed);
      let state = battle(level, seed);
      while (!state.end) {
        const turn = playTurn(state, state.side === 0 ? 2 : level.bot, random);
        state = turn.state;
        const strays = state.pieces.filter((piece) => piece && !isOn(state.map, piece.at)).map((piece) => `${piece?.kind} ${nameOf(piece?.at ?? 0)}`);
        expect(strays).toEqual([]);
        expect(state.beast ? isOn(state.map, state.beast.at) : true).toBe(true);
        expect((state.beast?.marks ?? []).filter((cell) => !isOn(state.map, cell))).toEqual([]);
        // Nobody has to explore what is not there.
        expect(viewFor(state, 0).terrain.filter((ground, cell) => ground === UNKNOWN && !isOn(state.map, cell))).toHaveLength(0);
      }
      expect(state.round).toBeLessThanOrEqual(level.last);
    }
  });

  it('is easier when the player asks for it', () => {
    expect(level.easier.slips).toBeGreaterThan(level.bot.slips);
    expect(level.easier.care).toBeLessThanOrEqual(level.bot.care);
  });
});

describe('level 1, the quiet bay', () => {
  const level = LEVELS[0] as Level;
  const map = level.maps[0];

  it('is twelve by fifteen, in the corner of the sheet, so its cells keep their names', () => {
    expect([map.width, map.height, topOf(map)]).toEqual([12, 15, 10]);
    expect([nameOf(kingCell(map, 0)), nameOf(kingCell(map, 1)), nameOf(map.lair)]).toEqual(['g4', 'g12', 'g15']);
    expect(plotOf(map, cellNamed('a15'))).toBe(0);
    expect(plotOf(map, cellNamed('l1'))).toBe(12 * 15 - 1);
    expect(LEVELS.length).toBeLessThanOrEqual(ALL_LEVELS);
  });

  it('gives the bot neither a queen nor a ship, and no new one either', () => {
    let state = battle(level);
    expect(state.pieces.filter((piece) => piece?.owner === 1).map((piece) => piece?.kind)).not.toContain(QUEEN);
    const ship = state.pieces.find((piece) => piece?.kind === FRIGATE);
    if (!ship) throw new Error('No ship');
    // The player has lost the ship: after six rounds there is a new one.
    state = clone(state);
    state.beast = undefined;
    state.board[ship.at] = 0;
    state.pieces[ship.id] = undefined;
    for (let turn = 0; turn < 16; turn++) state = give(state, 'end');
    expect(state.pieces.filter((piece) => piece?.kind === FRIGATE).map((piece) => piece?.owner)).toEqual([0]);
  });

  it('ends after round 40, and the fog lifts in round 25', () => {
    const dawn = clone(battle(level));
    Object.assign(dawn, { round: 24, side: 1, beast: undefined });
    const day = give(dawn, 'end');
    expect(whats(day)).toContain('dawn');
    expect(viewFor(day, 0).pieces.filter((piece) => piece?.owner === 1)).toHaveLength(15);
    const last = clone(battle(level));
    Object.assign(last, { round: 40, side: 1, beast: undefined });
    expect(give(last, 'end').end).toEqual({ kind: 'count', winner: 1, round: 40 });
  });

  it('has a young kraken: one blow on the head, and it never comes back', () => {
    const state = clone(battle(level));
    const at = cellNamed('g8');
    const { id } = addPiece(state, 1, KRAKEN, at);
    state.beast = { at, hits: 0, rest: 0, marks: [at], id };
    addPiece(state, 0, ROOK, cellNamed('g7'));
    expect(level.medal(state)).toBe(false);
    const after = give(state, 'go:g7-g8');
    expect(whats(after)).toContain('dive');
    expect([after.beast, pieceAt(after, at)?.kind]).toEqual([undefined, undefined]);
    expect(level.medal(after)).toBe(true);
  });

  it('lets the kraken wait in the strait of this map', () => {
    const state = clone(battle(level));
    if (!state.beast) throw new Error('No kraken');
    for (const piece of state.pieces) if (piece?.owner === 0 && piece.kind === FRIGATE) state.pieces[piece.id] = undefined;
    let at = state.beast.at;
    for (let round = 0; round < 6; round++) at = aimOf(viewFor(state, 1), { ...state.beast, at }).at;
    expect(map.haunt).toContain(at);
  });

  it('knows no shot over the edge of the map', () => {
    const state = clone(battle(level));
    addPiece(state, 0, THUNDERER, cellNamed('j6'));
    const shots = legalOrders(viewFor(state, 0)).filter((one) => one.do === 'use');
    expect(shots.length).toBeGreaterThan(20);
    expect(shots.filter(({ to }) => !isOn(map, to))).toEqual([]);
  });

  it('is won nearly always by a player who does not err, and more often against the easier bot by one who does', { timeout: 60_000 }, () => {
    const wins = (stand: 1 | 3, easy: boolean): number => {
      let won = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const random = seededRandom(seed * 7919 + 13);
        let state = battle(level, seed);
        while (!state.end) state = playTurn(state, state.side === 0 ? stand : easy ? level.easier : level.bot, random).state;
        if (state.end.winner === 0) won++;
      }
      return won;
    };
    expect(wins(3, false)).toBeGreaterThanOrEqual(10);
    expect(wins(1, true)).toBeGreaterThan(wins(1, false));
  });
});
