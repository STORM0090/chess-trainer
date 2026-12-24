import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { randomArmy } from '../src/chess2/sea/army.ts';
import { aimOf } from '../src/chess2/sea/beast.ts';
import { chooseOrder, makePlan, playTurn } from '../src/chess2/sea/bot.ts';
import { isSeen, isWatching, look, shown, viewFor } from '../src/chess2/sea/fog.ts';
import { BISHOP, DIVER, FRIGATE, KING, KNIGHT, QUEEN, ROOK, SCOUT, SOLDIER } from '../src/chess2/sea/kinds.ts';
import { CASTLE, CELLS, LAND, MOUNTAIN, UNKNOWN, cellNamed, distance } from '../src/chess2/sea/map.ts';
import { newBattle, orderText } from '../src/chess2/sea/play.ts';
import { DAWN, clone, pieceAt, type Side, type State } from '../src/chess2/sea/state.ts';
import { at, give, scene, whats } from './chess2-sea-scene.ts';

const seen = (state: State, side: Side, name: string) => state.seen[side][cellNamed(name)] === 1;

describe('the fog', () => {
  it('shows two cells around a piece, one around a soldier, three around a scout and a frigate', () => {
    const reach = (kind: number) => {
      const state = scene([`0:${kind} j9`]);
      return ['j10', 'j11', 'j12', 'j13'].filter((name) => seen(state, 0, name)).length;
    };
    expect([SOLDIER, KNIGHT, QUEEN, SCOUT, FRIGATE].map(reach)).toEqual([1, 2, 2, 3, 3]);
    const corner = scene([`0:${KNIGHT} e9`]);
    expect([seen(corner, 0, 'c11'), seen(corner, 0, 'b11')]).toEqual([true, false]);
  });

  it('shows a scout to those it watches, and only as long as it watches somebody', () => {
    // Three cells apart: the scout sees the knight, the knight does not see so far.
    const near = scene([`0:${SCOUT} i13`, `1:${KNIGHT} i16`]);
    expect(seen(near, 1, 'i13')).toBe(false);
    expect(at(viewFor(near, 0), 'i16')?.kind).toBe(KNIGHT);
    expect(isWatching(near, at(near, 'i13') as never)).toBe(true);
    expect(at(viewFor(near, 1), 'i13')).toMatchObject({ kind: SCOUT, owner: 0 });
    // One step back and it is hidden again; the other side only remembers where it was.
    const back = give(near, 'go:i13-i12');
    expect(at(viewFor(back, 1), 'i13')).toBeUndefined();
    expect(at(viewFor(back, 1), 'i12')).toBeUndefined();
    expect(viewFor(back, 1).memory[1]).toMatchObject([{ kind: SCOUT, at: cellNamed('i13') }]);
    // The same for the scout of the bot, and for nobody but scouts.
    expect(at(viewFor(scene([`1:${SCOUT} i13`, `0:${KNIGHT} i10`]), 0), 'i13')?.kind).toBe(SCOUT);
    expect(at(viewFor(scene([`1:${KNIGHT} i13`, `0:${KNIGHT} i10`]), 0), 'i13')).toBeUndefined();
  });

  it('does not show a scout that sees nobody: a diver under water, or a crew on board', () => {
    expect(at(viewFor(scene([`0:${SCOUT} h4`, `1:${DIVER} h1`]), 1), 'h4')).toBeUndefined();
    const state = scene([`0:${SCOUT} h4`, `0:${FRIGATE} h3`, `1:${KNIGHT} h7`]);
    expect(at(viewFor(state, 1), 'h4')?.kind).toBe(SCOUT);
    const aboard = give(state, 'go:h4-h3');
    expect(viewFor(aboard, 1).pieces.some((piece) => piece?.kind === SCOUT)).toBe(false);
  });

  it('keeps the land that was seen and hides who stands there', () => {
    const state = scene([`0:${ROOK} k11`, `1:${KNIGHT} l13`]);
    expect(at(viewFor(state, 0), 'l13')?.kind).toBe(KNIGHT);
    const away = give(state, 'go:k11-k9');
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
    expect([view.map.mills, view.map.chests, view.chests, view.chance]).toEqual([[], [], {}, 0]);
    expect(view.coins[1]).toBe(0);
  });

  it('stops a long move at somebody who was hidden, and strikes him', () => {
    const state = scene([`0:${ROOK} i7`, `1:${SOLDIER} i12`]);
    expect(at(viewFor(state, 0), 'i12')).toBeUndefined();
    const after = give(state, 'go:i7-i14');
    expect(at(after, 'i12')).toMatchObject({ kind: ROOK, owner: 0 });
    expect(after.spoils).toEqual([1, 0]);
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

  it('shows a diver under water only to those next to it', () => {
    const state = scene([`0:${KNIGHT} e5`, `1:${DIVER} e3`]);
    expect(seen(state, 0, 'e3')).toBe(true);
    expect(at(viewFor(state, 0), 'e3')).toBeUndefined();
    const next = scene([`0:${KNIGHT} e4`, `1:${DIVER} e3`]);
    expect(at(viewFor(next, 0), 'e3')?.kind).toBe(DIVER);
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
      else twin.kind = SOLDIER;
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
    twin.kind = hidden(twin.at) ? 2 + Math.floor(random() * 23) : twin.kind;
    // A scout next to somebody would be seen, and that is no secret any more.
    if (isWatching(other, twin)) twin.kind = KNIGHT;
    twin.rest = Math.floor(random() * 4);
  }
  for (let n = 0; n < 4; n++) {
    const cell = free();
    other.board[cell] = other.pieces.length;
    other.pieces.push({ id: other.pieces.length, owner: rival, kind: QUEEN, at: cell, ship: 0, shield: 0, frozen: 0, rest: 0, done: false, held: false });
  }
  for (let cell = 0; cell < CELLS; cell++) if (hidden(cell) && random() < 0.3 && other.terrain[cell] !== CASTLE) other.terrain[cell] = random() < 0.5 ? MOUNTAIN : LAND;
  // The kraken under water may be anywhere, as long as the player sees no shadow.
  if (other.beast && side === 0 && other.beast.marks.length === 0 && hidden(other.beast.at)) other.beast = { ...other.beast, at: free(), rest: 3, hits: 2 };
  other.coins[rival] += 50;
  other.chance = Math.floor(random() * 2 ** 31);
  other.chests = {};
  other.shipless[rival] = 3;
  other.paid[rival] = 4;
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

  it('strikes a scout in the fog that gives itself away, and nobody it cannot know of', () => {
    const watched = scene([`0:${SCOUT} i13`, `0:${SOLDIER} e4`, `1:${ROOK} i16`], { side: 1 });
    expect(seen(watched, 1, 'i13')).toBe(false);
    const after = playTurn(watched, 3, seededRandom(4)).state;
    expect(after.pieces.some((piece) => piece?.kind === SCOUT)).toBe(false);
    expect(after.spoils[1]).toBe(2);
    // The same rook does not know of a knight there.
    expect(at(viewFor(scene([`0:${KNIGHT} i13`, `1:${ROOK} i16`], { side: 1 }), 1), 'i13')).toBeUndefined();
  });

  it('clears the line for a friend to strike a scout, two orders for one blow', () => {
    const state = scene([`0:${SCOUT} i13`, `0:${SOLDIER} e4`, `1:${ROOK} i17`, `1:${SOLDIER} i16`], { side: 1 });
    expect(isWatching(state, at(state, 'i13') as never)).toBe(true);
    const turn = playTurn(state, 3, seededRandom(4));
    expect(turn.orders.length).toBeGreaterThan(1);
    expect(turn.state.pieces.some((piece) => piece?.kind === SCOUT)).toBe(false);
  });

  it('comes to where it threatens a scout it cannot strike yet', () => {
    const state = scene([`0:${SCOUT} i13`, `0:${SOLDIER} e4`, `1:${ROOK} k16`], { side: 1, coins: [0, 0], terrain: { i14: LAND, i15: LAND } });
    const first = playTurn(state, 3, seededRandom(4)).orders[0];
    expect(orderText(first as never)).toBe('go:k16-i16');
  });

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
