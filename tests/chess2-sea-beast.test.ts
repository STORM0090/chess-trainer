import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { randomArmy } from '../src/chess2/sea/army.ts';
import { DIGESTS, aimOf, armsAt } from '../src/chess2/sea/beast.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { DIVER, EAGLE, FIRESHIP, FRIGATE, KING, KNIGHT, KRAKEN, QUEEN, ROOK, SCOUT, SOLDIER } from '../src/chess2/sea/kinds.ts';
import { cellNamed, distance, nameOf } from '../src/chess2/sea/map.ts';
import { newBattle } from '../src/chess2/sea/play.ts';
import { clone, isWater, type Beast, type State } from '../src/chess2/sea/state.ts';
import { at, give, scene, whats, type Extra } from './chess2-sea-scene.ts';

/** The kraken under water at this cell, ready to hunt, and it is the turn of the bot. */
function below(pieces: readonly string[], cell: string, extra: Extra = {}, beast: Partial<Beast> = {}): State {
  // Somebody of the bot who can always make a harmless step.
  const state = scene([`1:${SOLDIER} e21`, `0:${SOLDIER} e4`, ...pieces], { side: 1, ...extra });
  state.beast = { at: cellNamed(cell), hits: 0, rest: 0, marks: [], id: 0, ...beast };
  return state;
}

describe('the kraken', () => {
  it('comes up where it can drag down the most, and says so a turn before', () => {
    // A frigate of the player in sight of a scout of the bot.
    const start = below([`0:${FRIGATE} b9`, `1:${SCOUT} e12`], 'b13');
    const up = give(start, 'end');
    expect(whats(up)).toContain('surface');
    const head = up.pieces.find((piece) => piece?.kind === KRAKEN);
    expect(head).toMatchObject({ owner: 1, id: up.beast?.id });
    expect(distance(head?.at as number, cellNamed('b9'))).toBe(1);
    expect(up.beast?.marks).toEqual(armsAt(head?.at as number));
    // Nothing is lost yet, and the player sees the head and all the marked cells.
    expect(at(up, 'b9')?.kind).toBe(FRIGATE);
    const view = viewFor(up, 0);
    expect(view.beast?.marks).toEqual(up.beast?.marks);
    expect(view.pieces.some((piece) => piece?.kind === KRAKEN)).toBe(true);
    expect(up.side).toBe(0);

    // The whole turn of the player goes by, then the whole turn of the bot, and only then it strikes.
    const waited = give(up, 'end');
    expect(at(waited, 'b9')?.kind).toBe(FRIGATE);
    const struck = give(waited, 'end');
    expect(whats(struck)).toEqual(expect.arrayContaining(['strike', 'sink']));
    expect(at(struck, 'b9')).toBeUndefined();
    expect(struck.spoils).toEqual([0, 3]);
    expect(struck.beast).toMatchObject({ marks: [], id: 0, rest: DIGESTS });
    expect(struck.pieces.some((piece) => piece?.kind === KRAKEN)).toBe(false);
  });

  it('gets nobody when everybody has gone', () => {
    const up = give(below([`0:${FRIGATE} b9`, `1:${SCOUT} e12`], 'b13'), 'end');
    const after = give(up, 'go:b9-b6', 'end', 'end');
    expect(whats(after)).toContain('strike');
    expect(at(after, 'b6')?.kind).toBe(FRIGATE);
  });

  it('is sent away by a blow on the head, and three of them kill it', () => {
    let state = give(below([`0:${FRIGATE} b9`, `1:${SCOUT} e12`], 'b13'), 'end');
    const head = nameOf(state.beast?.at as number);
    state = give(state, `go:b9-${head}`);
    expect(whats(state)).toContain('dive');
    expect(at(state, head)?.kind).toBe(FRIGATE);
    expect(state.beast).toMatchObject({ hits: 1, marks: [], id: 0 });
    expect(state.spoils[0]).toBe(2);
    const later = give(state, 'end', 'end');
    expect(whats(later)).not.toContain('strike');
    expect(at(later, head)?.kind).toBe(FRIGATE);

    const last = give(below([`0:${FRIGATE} b9`, `1:${SCOUT} e12`], 'b13', {}, { hits: 2 }), 'end');
    const dead = give(last, `go:b9-${nameOf(last.beast?.at as number)}`);
    expect(dead.beast).toBeUndefined();
    expect(dead.pieces.some((piece) => piece?.kind === KRAKEN)).toBe(false);
  });

  it('is answered by a bot too: it strikes the head or leaves', () => {
    const up = give(below([`0:${FRIGATE} b9`, `1:${SCOUT} e12`], 'b13'), 'end');
    const marks = up.beast?.marks as number[];
    const { state: after } = playTurn(up, 3, seededRandom(3));
    const ship = after.pieces.find((piece) => piece?.kind === FRIGATE && piece.owner === 0);
    expect(ship).toBeDefined();
    expect(after.beast?.hits === 1 || !marks.includes(ship?.at as number)).toBe(true);
  });

  it('can be struck from the shore by somebody who then stays there', () => {
    // The head next to the shore at c8, an eagle two cells away from it.
    const state = scene([`0:${EAGLE} e8`, `0:${KNIGHT} d8`], {});
    state.pieces.push({ id: state.pieces.length, owner: 1, kind: KRAKEN, at: cellNamed('c8'), ship: 0, shield: 3, frozen: 0, rest: 0, done: false, held: false });
    state.board[cellNamed('c8')] = state.pieces.length - 1;
    state.beast = { at: cellNamed('c8'), hits: 0, rest: 0, marks: armsAt(cellNamed('c8')), id: state.pieces.length - 1 };
    const after = give(state, 'go:e8-c8');
    expect(at(after, 'e8')?.kind).toBe(EAGLE);
    expect(after.beast?.hits).toBe(1);
  });

  it('takes those who stand on the shore too, but no king, nobody in the ice, and its own friends as well', () => {
    const state = scene([`0:${ROOK} d8`, `1:${KNIGHT} d9`, `0:${KNIGHT} d7`], { side: 1 });
    const cell = cellNamed('c8');
    const frozen = at(state, 'd7');
    if (frozen) frozen.frozen = 2;
    state.board[cell] = state.pieces.length;
    state.pieces.push({ id: state.pieces.length, owner: 1, kind: KRAKEN, at: cell, ship: 0, shield: 3, frozen: 0, rest: 0, done: false, held: false });
    state.beast = { at: cell, hits: 0, rest: 0, marks: armsAt(cell), id: state.pieces.length - 1 };
    const after = give(state, 'end');
    expect([at(after, 'd8'), at(after, 'd9')]).toEqual([undefined, undefined]);
    expect(at(after, 'd7')?.kind).toBe(KNIGHT);
    // The rook is spoils of the bot, its own knight nobody's.
    expect(after.spoils).toEqual([0, 5]);
    expect(after.pieces.filter((piece) => piece?.kind === KING)).toHaveLength(2);
  });

  it('leaves small fry alone, and swims no more than four cells in a round', () => {
    const state = below([`0:${FIRESHIP} b9`, `1:${SCOUT} e12`], 'b13');
    const after = give(state, 'end');
    expect(whats(after)).not.toContain('surface');
    const far = below([`0:${FRIGATE} b3`, `1:${SCOUT} b6`, `1:${SCOUT} b18`], 'b20');
    const swam = give(far, 'end').beast?.at as number;
    expect(distance(swam, cellNamed('b20'))).toBe(4);
    expect(isWater(far.terrain[swam] as number)).toBe(true);
  });

  it('is a shadow for those who are close, and nothing at all for the others', () => {
    expect(viewFor(below([`0:${KNIGHT} d8`], 'b9'), 0).beast?.at).toBe(cellNamed('b9'));
    expect(viewFor(below([`0:${KNIGHT} h8`], 'b9'), 0).beast).toBeUndefined();
  });

  it('hunts by what the bot sees: whoever hides in the fog changes nothing', () => {
    const start = below([], 'b13');
    const quiet = aimOf(viewFor(start, 1), start.beast as Beast);
    // A queen on the shore and a frigate, out of sight of every piece of the bot and of the kraken itself.
    const hidden = below([`0:${QUEEN} d5`, `0:${FRIGATE} b4`], 'b13');
    expect(aimOf(viewFor(hidden, 1), hidden.beast as Beast)).toEqual(quiet);
    // A diver under water next to it is seen, two cells away it is not.
    const diver = below([`0:${DIVER} b10`], 'b13');
    expect(aimOf(viewFor(diver, 1), diver.beast as Beast)).toEqual(quiet);
    expect(give(diver, 'end').pieces.some((piece) => piece?.kind === KRAKEN)).toBe(false);
  });

  it('is in step with the board over whole battles, and is always announced', () => {
    let strikes = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const random = seededRandom(seed + 40);
      let state = newBattle({ seed, armies: [randomArmy(random), randomArmy(random)], raids: true, beast: true });
      let warned: number[] = [];
      for (let turn = 0; turn < 60 && !state.end; turn++) {
        const before = clone(state);
        state = playTurn(state, 3, random).state;
        const happened = whats(state);
        if (happened.includes('strike')) {
          strikes++;
          // The marks were there during the whole turn of the player before it.
          expect(warned).toEqual(before.beast?.marks);
          expect(warned.length).toBeGreaterThan(0);
        }
        if (before.side === 0) warned = before.beast?.marks ?? [];
        const heads = state.pieces.filter((piece) => piece?.kind === KRAKEN);
        expect(heads).toHaveLength(state.beast?.id ? 1 : 0);
        if (heads[0]) expect(state.board[heads[0].at]).toBe(heads[0].id);
        for (const piece of state.pieces) if (piece && piece.ship === 0) expect(state.board[piece.at]).toBe(piece.id);
      }
    }
    expect(strikes).toBeGreaterThan(0);
  }, 30_000);
});
