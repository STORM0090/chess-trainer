import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy';
import { LEVELS, chooseOrder, effort, evaluate, repeatRisk, type Level } from '../src/chess2/bot';
import { duelField, duelFrom, follow, newDuel, play, positionOf, startPosition, type Duel } from '../src/chess2/game';
import { legalOrders, makeOrder, orderFrom, orderText, orderTo, parseOrder, type Order, type Position, type Side } from '../src/chess2/rules';

const FIELD = duelField(30);
const at = (placement: string, side: Side = 0, more: Partial<Position> = {}) => positionOf(placement, side, FIELD, more);
const order = (text: string) => parseOrder(text) as Order;
const after = (duel: Duel, ...orders: string[]) => orders.map(order).reduce(play, duel);
const seeds = Array.from({ length: 20 }, (_, index) => index + 1);

/** How often each order is chosen over all seeds. */
function choices(duel: Duel, level: Level): Map<string, number> {
  const found = new Map<string, number>();
  for (const seed of seeds) {
    const text = orderText(chooseOrder(duel, level, seededRandom(seed)).order);
    found.set(text, (found.get(text) ?? 0) + 1);
  }
  return found;
}

describe('the bots', () => {
  it('give the same order for the same numbers', () => {
    const duel = newDuel(30);
    for (const level of LEVELS) {
      const [one, two] = [chooseOrder(duel, level, seededRandom(7)), chooseOrder(duel, level, seededRandom(7))];
      expect(one).toEqual(two);
      expect(legalOrders(duel.position)).toContain(one.order);
    }
  });

  it('see both sides alike', () => {
    expect(evaluate(startPosition(30))).toBe(0);
  });

  it('never miss a mate in one', () => {
    const duel = duelFrom(at('6k1/5ppp/8/R7/8/8/8/4K3'));
    for (const level of LEVELS) expect([...choices(duel, level).keys()], `bot ${level}`).toEqual(['a5a8']);
  });

  it('do not miss the last turn at the banner either', () => {
    const duel = duelFrom(at('7k/p7/8/4E3/8/8/P7/K7', 0, { round: 40, held: [4, 0] }));
    for (const level of LEVELS) {
      for (const seed of seeds) {
        expect(follow(duel, chooseOrder(duel, level, seededRandom(seed)).order).end?.kind, `bot ${level}`).toBe('banner');
      }
    }
  });

  it('differ in what they see: only the first takes a protected pawn with the queen', () => {
    const duel = duelFrom(at('6k1/1p6/2p5/8/8/2Q5/8/6K1'));
    const often = (level: Level) => choices(duel, level).get('c3c6') ?? 0;
    expect(often(1)).toBeGreaterThan(10);
    expect(often(2)).toBeLessThan(8);
    expect(often(3)).toBeLessThan(8);
  });

  it('hold a rival off the banner when its last turn there has come', () => {
    // Black's eagle needs one more turn on d4; the rook on d1 can take it.
    const duel = duelFrom(at('7k/8/8/8/3e4/8/7P/3R3K', 0, { round: 40, held: [0, 4] }));
    expect(choices(duel, 3).get('d1d4')).toBeGreaterThan(15);
  });

  it('answer in time, whatever is left to look at', () => {
    const spent = effort(0);
    const { order: chosen } = chooseOrder(newDuel(30), 3, seededRandom(1), spent);
    expect(legalOrders(newDuel(30).position)).toContain(chosen);
    expect(spent.positions).toBeLessThan(2000);
  });
});

// Whole games are played here: a slow machine needs more than the usual five seconds.
describe('repeats', { timeout: 60_000 }, () => {
  /**
   * The player goes there and back: undoes the own last order when that is possible, otherwise
   * makes a step that takes nothing.
   */
  function backAndForth(duel: Duel): Order {
    const orders = legalOrders(duel.position);
    const last = duel.orders.at(-2);
    const back = last === undefined ? undefined : makeOrder(orderTo(last), orderFrom(last));
    if (back !== undefined && orders.includes(back)) return back;
    const { position } = duel;
    const calm = orders.filter((one) => position.board[orderTo(one)] === 0);
    // A piece that goes away and can come back, not a pawn.
    return calm.find((one) => Math.abs(position.board[orderFrom(one)] ?? 0) !== 1) ?? calm[0] ?? (orders[0] as Order);
  }

  function game(start: Duel, bot: Side, level: Level, seed: number): Duel {
    const random = seededRandom(seed);
    let duel = start;
    while (!duel.end) {
      duel = play(duel, duel.position.side === bot ? chooseOrder(duel, level, random).order : backAndForth(duel));
    }
    return duel;
  }

  it('never give the game to Black that goes there and back from the first round', () => {
    for (const level of LEVELS) {
      for (const seed of seeds) {
        const { end } = game(newDuel(30), 0, level, seed);
        expect(end?.by === 'repeat' && end.winner === 1, `bot ${level}, seed ${seed}`).toBe(false);
      }
    }
  });

  // Four pawns against four stand still; only the rooks can get through.
  const quiet = 'r5k1/8/8/p1p1p1p1/P1P1P1P1/8/8/R5K1';

  it('never give the count away on a quiet board, whichever side the bot has', () => {
    for (const level of LEVELS) {
      for (const seed of seeds) {
        const white = game(duelFrom(at(quiet)), 0, level, seed).end;
        expect(white?.by === 'repeat' && white.winner === 1, `White, bot ${level}, seed ${seed}`).toBe(false);
        const black = game(duelFrom(at(quiet, 0, { spoils: [3, 0] })), 1, level, seed).end;
        expect(black?.by === 'repeat' && black.winner === 0, `Black, bot ${level}, seed ${seed}`).toBe(false);
      }
    }
  });

  it('at 0:0 come only when the bot has nothing else left', () => {
    // Only the two kings can move here and nothing can be taken. Black goes there and back, and after
    // fifty rounds the king of the bot may have been on every square around it.
    let forced = 0;
    for (const level of LEVELS) {
      for (const seed of seeds) {
        const random = seededRandom(seed);
        let duel = duelFrom(at('6k1/8/8/p1p1p1p1/P1P1P1P1/8/8/6K1'));
        while (!duel.end) {
          if (duel.position.side === 1) {
            duel = play(duel, backAndForth(duel));
            continue;
          }
          const { order: chosen } = chooseOrder(duel, level, random);
          if (repeatRisk(duel, chosen) === 'lost') {
            forced++;
            const now = duel;
            expect(legalOrders(now.position).every((one) => repeatRisk(now, one) === 'lost')).toBe(true);
          }
          duel = play(duel, chosen);
        }
        expect(duel.position.spoils).toEqual([0, 0]);
        expect(duel.end?.winner).toBe(1);
        expect(duel.end?.round, `bot ${level}, seed ${seed}`).toBeGreaterThan(40);
      }
    }
    expect(forced).toBeLessThan(10);
  });

  const open = at('7k/8/8/8/8/8/6PP/R6K', 0);
  const walk = ['a1a2', 'h8g8', 'a2a1', 'g8h8'];

  it('are told apart: the second time, the third time, and one that the opponent can make', () => {
    // A bare king would have lost, so Black has a pawn that never moves here.
    const start = duelFrom({ ...open, board: Int8Array.from(open.board, (piece, square) => (square === 55 ? -1 : piece)) });
    expect(repeatRisk(start, order('a1a2'))).toBe('none');
    const once = after(start, 'a1a2', 'h8g8');
    expect(repeatRisk(once, order('a2a1'))).toBe('none');
    const twice = after(once, 'a2a1', 'g8h8');
    // Back to a square where this has stood already: the second time.
    expect(repeatRisk(twice, order('a1a2'))).toBe('again');
    const again = after(twice, 'a1a2', 'h8g8');
    // The position after a2a1 comes for the second time, and Black then makes the third one of the start.
    expect(repeatRisk(again, order('a2a1'))).toBe('lost');
    expect(repeatRisk(again, order('a2b2'))).toBe('none');
    for (const level of LEVELS) expect(choices(again, level).has('a2a1'), `bot ${level}`).toBe(false);
    // With more spoils White is glad to repeat.
    const rich = { ...again, position: { ...again.position, spoils: [1, 0] as const } };
    expect(repeatRisk(rich, order('a2a1'))).toBe('none');
  });

  it('win the game for a bot that has the count', () => {
    const start = duelFrom({ ...open, spoils: [5, 0], board: Int8Array.from(open.board, (piece, square) => (square === 55 ? -1 : piece)) });
    const duel = after(start, ...walk, ...walk.slice(0, 3));
    expect(duel.end).toBeUndefined();
    const last = play(duel, order('g8h8'));
    expect(last.end).toMatchObject({ kind: 'count', winner: 0, by: 'repeat' });
  });
});
