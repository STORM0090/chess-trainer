import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { randomArmy } from '../src/chess2/sea/army.ts';
import { aimOf } from '../src/chess2/sea/beast.ts';
import { chooseOrder, makePlan, playTurn } from '../src/chess2/sea/bot.ts';
import { isSeen, look, shown, viewFor } from '../src/chess2/sea/fog.ts';
import { ALL_VARIATIONS, BASTION, BISHOP, FRIGATE, KING, KNIGHT, PAWN, PETREL, QUEEN, ROOK } from '../src/chess2/sea/kinds.ts';
import { BRIDGE, BUSH, CASTLE, CELLS, LAND, MOUNTAIN, UNKNOWN, cellNamed, distance, nameOf } from '../src/chess2/sea/map.ts';
import { legalOrders, newBattle, orderText, play } from '../src/chess2/sea/play.ts';
import { DAWN } from '../src/chess2/sea/field.ts';
import { clone, pieceAt, type Side, type State } from '../src/chess2/sea/state.ts';
import { at, give, scene, whats } from './chess2-sea-scene.ts';

const seen = (state: State, side: Side, name: string) => state.seen[side][cellNamed(name)] === 1;

describe('the fog', () => {
  it('shows three cells around every piece, and one around a pawn', () => {
    const reach = (kind: number) => {
      const state = scene([`0:${kind} j10`]);
      return ['j11', 'j12', 'j13', 'j14'].filter((name) => seen(state, 0, name)).length;
    };
    expect(reach(PAWN)).toBe(1);
    expect(new Set([KNIGHT, BISHOP, ROOK, QUEEN, ...ALL_VARIATIONS, FRIGATE].map(reach))).toEqual(new Set([3]));
    const corner = scene([`0:${QUEEN} e10`]);
    expect([seen(corner, 0, 'b13'), seen(corner, 0, 'a13'), seen(corner, 0, 'b14')]).toEqual([true, false, false]);
    // The king too: he stands on k6.
    const alone = scene([]);
    expect([seen(alone, 0, 'k9'), seen(alone, 0, 'h9'), seen(alone, 0, 'k10')]).toEqual([true, true, false]);
  });

  it('keeps the land that was seen and hides who stands there', () => {
    const state = scene([`0:${ROOK} j11`, `1:${KNIGHT} l13`]);
    expect(at(viewFor(state, 0), 'l13')?.kind).toBe(KNIGHT);
    const away = give(state, 'go:j11-j9');
    const view = viewFor(away, 0);
    expect(view.terrain[cellNamed('l13')]).toBe(state.terrain[cellNamed('l13')]);
    expect(at(view, 'l13')).toBeUndefined();
    expect(at(away, 'l13')?.kind).toBe(KNIGHT);
    // Where it was seen last is remembered.
    expect(view.memory[0]).toMatchObject([{ kind: KNIGHT, at: cellNamed('l13') }]);
  });

  it('knows nothing of land where nobody has been, not even in the map itself', () => {
    const state = scene([`1:${KNIGHT} e17`]);
    const view = viewFor(state, 0);
    expect(view.terrain[cellNamed('e17')]).toBe(UNKNOWN);
    expect(view.map.terrain[cellNamed('e17')]).toBe(UNKNOWN);
    expect(at(view, 'e17')).toBeUndefined();
    expect([view.map.chests, view.lost[1], view.chance]).toEqual([[], [], 0]);
  });


  it('shows who threatens the king from the fog, and does not carry out an order that opens the king', () => {
    // The knight stands between the king and a rook far away.
    const open = Object.fromEntries(['k8', 'k9', 'k10', 'k11', 'k12'].map((name) => [name, LAND]));
    const state = scene([`0:${KNIGHT} k7`, `1:${ROOK} k12`], { terrain: open });
    expect(at(viewFor(state, 0), 'k12')).toBeUndefined();
    const after = give(state, 'go:k7-m8');
    expect(whats(after)).toEqual(['refused']);
    expect(at(after, 'k7')?.kind).toBe(KNIGHT);
    expect(after.left).toBe(state.left);
    expect(at(viewFor(after, 0), 'k12')).toMatchObject({ kind: ROOK, owner: 1 });
    // The bot is told the same way.
    expect(isSeen(after, 0, at(after, 'k12') as never)).toBe(true);
  });

  it('shows the attacker when the king is in check', () => {
    const open = Object.fromEntries(['k7', 'k8', 'k9', 'k10', 'k11', 'k12'].map((name) => [name, LAND]));
    const state = scene([`1:${ROOK} l12`, `0:${BISHOP} e9`], { side: 1, terrain: { ...open, l12: LAND } });
    const after = give(state, 'go:l12-k12');
    expect(after.side).toBe(0);
    expect(seen(after, 0, 'k12')).toBe(false);
    expect(at(viewFor(after, 0), 'k12')).toMatchObject({ kind: ROOK, owner: 1 });
  });

  it(`is gone from round ${DAWN}`, () => {
    const state = scene([`1:${KNIGHT} e17`], { round: DAWN });
    expect(at(viewFor(state, 0), 'e17')?.kind).toBe(KNIGHT);
  });

  it('tells the player only of what happened before the eyes', () => {
    const state = scene([`1:${KNIGHT} e17`, `1:${KNIGHT} k17`, `0:${ROOK} k10`], { side: 1 });
    const hidden = give(state, 'go:e17-d19');
    expect(shown(state, hidden, 0)).toEqual([]);
    expect(whats(hidden)).toContain('go');
  });
});

/** Where the piece on the last cell of an order stands now, and what has happened. */
const went = (state: State, text: string) => {
  const after = give(state, text);
  const go = after.happened.find(({ what }) => what === 'go');
  return { after, stands: go && nameOf(go.at), whats: whats(after), met: after.happened.flatMap(({ what, n }) => (what === 'halt' ? [n && after.pieces[n]?.kind] : [])) };
};

describe('a long move', () => {
  it('of the battle that asked for it: the queen on l15 sees the pawn on i16 before she goes', () => {
    const state = scene([`0:${QUEEN} l15`, `1:${PAWN} i16`]);
    expect(at(viewFor(state, 0), 'i16')?.kind).toBe(PAWN);
    // From farther away she stops where she sees it, three cells before.
    const { after, stands, whats: did, met } = went(scene([`0:${QUEEN} m15`, `1:${PAWN} i16`]), 'go:m15-j15');
    expect([stands, did, met]).toEqual(['l15', ['go', 'halt'], [PAWN]]);
    expect(at(after, 'l15')).toMatchObject({ kind: QUEEN, done: true });
    expect(after.left).toBe(2);
    expect(at(viewFor(after, 0), 'i16')?.kind).toBe(PAWN);
  });

  it.each([
    ['a rook', ROOK, 'i7', 'i14', 'i12', 'i9'],
    ['a bishop', BISHOP, 'm8', 'i12', 'i14', 'j11'],
    ['a queen', QUEEN, 'i7', 'i14', 'i12', 'i9'],
    ['a bastion', BASTION, 'i7', 'i14', 'i12', 'i9'],
    ['a frigate', FRIGATE, 'a9', 'a12', 'a14', 'a11'],
    ['a pawn that goes two cells', PAWN, 'p7', 'p9', 'p9', 'p8'],
  ])('of %s ends where it first sees somebody', (_, kind, from, to, foe, stop) => {
    const state = scene([`0:${kind} ${from}`, `1:${kind === FRIGATE ? FRIGATE : KNIGHT} ${foe}`]);
    expect(at(viewFor(state, 0), foe)).toBeUndefined();
    const { stands, whats: did, after } = went(state, `go:${from}-${to}`);
    expect([stands, did]).toEqual([stop, ['go', 'halt']]);
    expect(after.spoils).toEqual([0, 0]);
  });

  it('goes on past somebody who was seen before, by whomever', () => {
    const hidden = [`0:${ROOK} i7`, `1:${KNIGHT} k13`];
    expect(went(scene(hidden), 'go:i7-i14').stands).toBe('i10');
    // A knight of the player looks at it already.
    expect(went(scene([...hidden, `0:${KNIGHT} l11`]), 'go:i7-i14')).toMatchObject({ stands: 'i14', whats: ['go'] });
    // In the last rounds everybody is seen.
    expect(went(scene(hidden, { round: DAWN }), 'go:i7-i14')).toMatchObject({ stands: 'i14', whats: ['go'] });
  });

  it('that wants to strike is cut short as well', () => {
    const state = scene([`0:${ROOK} i7`, `1:${PAWN} i13`, `0:${KNIGHT} k11`, `1:${KNIGHT} g14`]);
    expect([at(viewFor(state, 0), 'i13')?.kind, at(viewFor(state, 0), 'g14')]).toEqual([PAWN, undefined]);
    expect(went(state, 'go:i7-i13')).toMatchObject({ stands: 'i11', whats: ['go', 'halt'], met: [KNIGHT] });
  });

  it('that ends where somebody comes into sight is no shorter for it', () => {
    expect(went(scene([`0:${ROOK} i7`, `1:${KNIGHT} i12`]), 'go:i7-i9')).toMatchObject({ stands: 'i9', whats: ['go'] });
  });

  it('is no leap: a knight and a petrel arrive', () => {
    expect(went(scene([`0:${KNIGHT} i8`, `1:${ROOK} j13`]), 'go:i8-j10')).toMatchObject({ stands: 'j10', whats: ['go'] });
    // A petrel leaps to land it knows: here the rook has shown it.
    const state = scene([`0:${PETREL} i7`, `0:${ROOK} l10`, `1:${ROOK} j14`]);
    expect(went(state, 'go:i7-k11')).toMatchObject({ stands: 'k11', whats: ['go'] });
  });

  it('of the bot ends in the same way, and the player is not told why', () => {
    const state = scene([`1:${ROOK} i18`, `0:${KNIGHT} i13`], { side: 1 });
    const { after, stands, whats: did } = went(state, 'go:i18-i14');
    expect([stands, did]).toEqual(['i16', ['go', 'halt']]);
    expect(shown(state, after, 1).map(({ what }) => what)).toEqual(['go', 'halt']);
    expect(shown(state, after, 0).map(({ what }) => what)).not.toContain('halt');
  });

  it('that would have saved the king is given back, with the one who was met', () => {
    // The rook on k13 strikes along the file, which is open here. Only the rook on e10 can step in between.
    const open = Object.fromEntries(['k7', 'k8', 'k9', 'k10', 'k11', 'k12', 'k13', 'f10', 'g10', 'h10', 'i10', 'j10'].map((name) => [name, LAND]));
    const start = scene([`1:${ROOK} l13`, `1:${KNIGHT} i13`, `0:${ROOK} e10`], { side: 1, terrain: { ...open, l13: LAND } });
    const checked = give(start, 'go:l13-k13');
    expect([checked.side, checked.end]).toEqual([0, undefined]);
    expect(at(viewFor(checked, 0), 'i13')).toBeUndefined();
    const back = give(checked, 'go:e10-k10');
    expect(back.happened).toMatchObject([{ what: 'refused', n: at(checked, 'i13')?.id }]);
    expect([nameOf(at(back, 'e10')?.at as number), back.left]).toEqual(['e10', checked.left]);
    expect(at(viewFor(back, 0), 'i13')?.kind).toBe(KNIGHT);
    // Now that it is seen nobody stops the rook.
    expect(whats(give(back, 'go:e10-k10'))).toEqual(['go']);
    // Only the side that gave the order hears of it.
    expect([0, 1].map((side) => shown(checked, back, side as 0 | 1).length)).toEqual([1, 0]);
    // The bot finds the same way out by itself.
    const { orders } = playTurn(checked, 3, seededRandom(3));
    expect(orders.map(orderText)).toContain('go:e10-k10');
    expect(orders.reduce(play, checked).end).toBeUndefined();
  });

  it('is never offered beyond a mountain, a wood or water that shows through the haze', () => {
    const { terrain } = scene([]);
    let dark = 0;
    for (const kind of [PAWN, ROOK, BISHOP, QUEEN]) {
      for (const [cell, ground] of terrain.entries()) {
        if (ground !== LAND) continue;
        const state = scene([`0:${kind} ${nameOf(cell)}`]);
        const view = viewFor(state, 0);
        for (const { from, to } of legalOrders(view)) {
          if (from !== cell || distance(from, to) < 2 || view.board[to] !== 0) continue;
          if (view.terrain[to] === UNKNOWN) dark++;
          const steps = distance(from, to);
          const between = Array.from({ length: steps - 1 }, (_, i) => from + ((to - from) / steps) * (i + 1));
          expect(between.filter((one) => ![LAND, CASTLE, BRIDGE].includes(terrain[one] as number)).map(nameOf)).toEqual([]);
          expect([LAND, CASTLE, BRIDGE, BUSH]).toContain(terrain[to]);
        }
      }
    }
    // There are still ways into the unknown.
    expect(dark).toBeGreaterThan(100);
  });
});

const OFFICERS = [KNIGHT, BISHOP, ROOK, QUEEN, PAWN, FRIGATE, ...ALL_VARIATIONS];

/**
 * The same battle for the eyes of one side, and another one in truth: everything that side does not
 * see is moved, swapped, taken away or invented.
 */
function lie(state: State, side: Side, random: () => number): State {
  const other = clone(state);
  const rival = side === 0 ? 1 : 0;
  const hidden = (cell: number) => !state.seen[side][cell];
  const free = () => {
    for (;;) {
      const cell = Math.floor(random() * CELLS);
      if (hidden(cell) && other.board[cell] === 0) return cell;
    }
  };
  for (const piece of state.pieces) {
    if (!piece || piece.owner === side || isSeen(state, side, piece) || piece.kind === KING) continue;
    const twin = other.pieces[piece.id];
    if (!twin) continue;
    if (piece.ship !== 0) {
      // Nobody sees who is on board.
      if (random() < 0.5) other.pieces[twin.id] = undefined;
      else twin.kind = KNIGHT;
      continue;
    }
    if (other.board[twin.at] === twin.id) other.board[twin.at] = 0;
    if (random() < 0.3) {
      other.pieces[twin.id] = undefined;
      continue;
    }
    if (hidden(piece.at)) {
      twin.at = free();
      other.board[twin.at] = twin.id;
      twin.ship = 0;
    } else other.board[twin.at] = twin.id;
    if (hidden(twin.at)) {
      twin.kind = OFFICERS[Math.floor(random() * OFFICERS.length)] as number;
      twin.rest = Math.floor(random() * 4);
    }
  }
  for (let n = 0; n < 4; n++) {
    const cell = free();
    other.board[cell] = other.pieces.length;
    other.pieces.push({ id: other.pieces.length, owner: rival, kind: QUEEN, at: cell, ship: 0, frozen: 0, rest: 0, done: false, held: false });
  }
  for (let cell = 0; cell < CELLS; cell++) if (hidden(cell) && random() < 0.3 && other.terrain[cell] !== CASTLE) other.terrain[cell] = random() < 0.5 ? MOUNTAIN : LAND;
  // The kraken under water may be anywhere, as long as the player sees no shadow.
  if (other.beast && side === 0 && other.beast.marks.length === 0 && hidden(other.beast.at)) other.beast = { ...other.beast, at: free(), rest: 3, hits: 2 };
  other.lost[rival] = [QUEEN, ROOK];
  other.chance = Math.floor(random() * 2 ** 31);
  other.shipless[rival] = 3;
  other.open[rival] = [1, 2, 3];
  other.memory[rival] = [];
  other.known[rival] = new Uint8Array(CELLS);
  return other;
}

describe('the bot', () => {
  it('never peeps: whatever is changed in the fog, it sees the same and gives the same order', () => {
    let orders = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const random = seededRandom(seed);
      let state = newBattle({ seed, armies: [randomArmy(random), randomArmy(random)], raids: true, beast: seed > 1 });
      for (let turn = 0; turn < 32 && !state.end; turn++) {
        const { side } = state;
        const view = viewFor(state, side);
        const truth = JSON.stringify(state);
        const other = lie(state, side, random);
        expect(JSON.stringify(other)).not.toBe(truth);
        const twin = viewFor(other, side);
        // Comparing cell by cell is slow, so it is done only to show a difference.
        if (JSON.stringify(twin) !== JSON.stringify(view)) expect(twin).toEqual(view);
        const order = (seen: State) => orderText(chooseOrder(seen, 3, seededRandom(seed * 100 + turn), makePlan(seen, side)));
        expect(order(twin)).toBe(order(view));
        // The kraken hunts by the same view.
        if (side === 1 && view.beast) expect(aimOf(twin, view.beast)).toEqual(aimOf(view, view.beast));
        orders++;
        state = playTurn(state, 3, random).state;
      }
    }
    expect(orders).toBeGreaterThan(80);
  }, 60_000);

  it('plays a whole turn by its view alone: the first order is the same over a changed battle', () => {
    const random = seededRandom(77);
    let state = newBattle({ seed: 8, armies: [randomArmy(random), randomArmy(random)], raids: true, beast: false });
    for (let turn = 0; turn < 16 && !state.end; turn++) {
      const other = lie(state, state.side, random);
      const first = playTurn(state, 2, seededRandom(turn)).orders[0];

      let given: ReturnType<typeof playTurn>['orders'][number] | undefined;
      try {
        given = playTurn(other, 2, seededRandom(turn)).orders[0];
      } catch {
        continue;
      }
      expect(given).toEqual(first);
      state = playTurn(state, 2, seededRandom(turn)).state;
    }
  }, 60_000);

  it('finds out about hidden enemies in the same way as the player', () => {
    const state = scene([`0:${KNIGHT} e9`, `1:${KNIGHT} e17`]);
    const [mine, theirs] = [viewFor(state, 0), viewFor(state, 1)];
    expect(pieceAt(mine, cellNamed('e17'))).toBeUndefined();
    expect(pieceAt(theirs, cellNamed('e9'))).toBeUndefined();
    expect(mine.seen[1].some(Boolean) || theirs.seen[0].some(Boolean)).toBe(false);
    expect(distance(cellNamed('e9'), cellNamed('e17'))).toBe(8);
    look(state);
    expect(viewFor(state, 0)).toEqual(mine);
  });
});
