import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import {
  ARMY,
  PLAIN_FIELD,
  armyPrice,
  deedOf,
  duelField,
  duelFrom,
  newDuel,
  play,
  positionKey,
  positionOf,
  replay,
  roundOf,
  startPosition,
  timesSeen,
  type Duel,
} from '../src/chess2/game';
import {
  EAGLE,
  JOKER,
  PRICE,
  QUEEN,
  giveOrder,
  inCheck,
  isMate,
  legalOrders,
  nameOf,
  orderText,
  parseOrder,
  reachOf,
  squareOf,
  type Position,
  type Side,
} from '../src/chess2/rules';

const FIELD = duelField(30);

/** A position of the duel, with its bushes and banners. */
const at = (placement: string, side: Side = 0, more: Partial<Position> = {}) => positionOf(placement, side, FIELD, more);

/** Where the piece on a square may go. */
const from = (position: Position, square: string) =>
  legalOrders(position)
    .map(orderText)
    .filter((order) => order.startsWith(square))
    .map((order) => order.slice(2))
    .sort();

const order = (text: string) => {
  const parsed = parseOrder(text);
  if (parsed === undefined) throw new Error(text);
  return parsed;
};
const after = (position: Position, text: string) => giveOrder(position, order(text));
const game = (position: Position, ...orders: string[]): Duel => orders.map(order).reduce(play, duelFrom(position));
const pieceOn = (position: Position, square: string) => position.board[squareOf(square)];

function count(position: Position, depth: number): number {
  const orders = legalOrders(position);
  if (depth === 1) return orders.length;
  return orders.reduce((sum, one) => sum + count(giveOrder(position, one), depth - 1), 0);
}

function countChess(chess: Chess, depth: number): number {
  const moves = chess.moves();
  if (depth === 1) return moves.length;
  let sum = 0;
  for (const move of moves) {
    chess.move(move);
    sum += countChess(chess, depth - 1);
    chess.undo();
  }
  return sum;
}

describe('the old pieces move as in chess', () => {
  it('gives the known numbers of games from the start', () => {
    const start = positionOf('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', 0, PLAIN_FIELD);
    expect([1, 2, 3, 4].map((depth) => count(start, depth))).toEqual([20, 400, 8902, 197281]);
  });

  // No castling rights and no pawns on their first rank: castling and en passant do not exist here.
  it.each([
    ['r3k2r/1b4bq/8/8/8/8/7B/R3K2R', 'w', 3],
    ['n1n5/PPPk4/8/8/8/8/4Kppp/5N1N', 'b', 3],
    ['2r2k2/8/1p1q1n2/3b4/4P3/1Q1B1N2/8/2R2K2', 'w', 3],
    ['4k3/2q5/8/8/1b6/2N5/3P4/4K2R', 'w', 2],
  ] as const)('counts as many positions as chess.js: %s', (placement, side, depth) => {
    const position = positionOf(placement, side === 'w' ? 0 : 1, PLAIN_FIELD);
    expect(count(position, depth)).toBe(countChess(new Chess(`${placement} ${side} - - 0 1`), depth));
  });
});

describe('the start of the duel', () => {
  const start = startPosition(30);

  it('has armies of 31 points, and Black sees the board as White does', () => {
    expect(armyPrice(ARMY)).toBe(31);
    for (let square = 0; square < 64; square++) {
      expect(start.board[63 - square], nameOf(square)).toBe(0 - (start.board[square] ?? 0));
      expect(FIELD.bushes[63 - square], nameOf(square)).toBe(FIELD.bushes[square]);
    }
    expect(FIELD.banners[1]).toBe(63 - FIELD.banners[0]);
    expect([pieceOn(start, 'b1'), pieceOn(start, 'e1'), pieceOn(start, 'd8'), pieceOn(start, 'g8')]).toEqual([7, 6, -6, -7]);
  });

  it('is worked out again from the list of orders', () => {
    const orders = ['e2e4', 'd7d5', 'e4d5', 'e8d7'].map(order);
    const duel = replay(30, orders);
    expect(duel.position.spoils).toEqual([1, 0]);
    expect(roundOf(duel)).toBe(3);
    expect(replay(30, duel.orders).position).toEqual(duel.position);
    expect(() => replay(30, [order('e2e5')])).toThrow();
  });

  it('reads and writes orders', () => {
    expect(orderText(order('a7a8q'))).toBe('a7a8q');
    for (const bad of ['', 'e2', 'e2e9', 'e2e4x', 'e2e4k', 'e2e4p']) expect(parseOrder(bad), bad).toBeUndefined();
  });
});

describe('bushes', () => {
  it('stop a long piece in the bush, and it goes on from there', () => {
    expect(from(at('4k3/8/8/8/8/8/8/R3K3'), 'a1')).toContain('a5');
    expect(from(at('4k3/8/8/8/8/8/8/R3K3'), 'a1')).not.toContain('a6');
    expect(from(at('4k3/8/8/R7/8/8/8/4K3'), 'a5')).toEqual(expect.arrayContaining(['a8', 'a1', 'c5', 'd5']));
    // The next bush on its way stops it again.
    expect(from(at('4k3/8/8/R7/8/8/8/4K3'), 'a5')).not.toContain('e5');
  });

  it('hide what is behind them, but not what stands in them', () => {
    expect(from(at('4k3/8/n7/8/8/8/8/R3K3'), 'a1')).not.toContain('a6');
    expect(from(at('4k3/8/8/n7/8/8/8/R3K3'), 'a1')).toContain('a5');
    expect(inCheck(at('4k3/8/8/8/4K3/8/8/4r3'))).toBe(true);
    expect(inCheck(at('4k3/8/8/4K3/8/8/8/4r3'))).toBe(false);
  });

  it('let a pawn end its double step in them and mean nothing to jumpers', () => {
    expect(from(at('4k3/8/8/8/8/8/4P3/4K3'), 'e2')).toEqual(['e3', 'e4']);
    expect(from(at('4k3/8/8/8/8/E7/8/4K3'), 'a3')).toEqual(['a1', 'a5', 'a6', 'c3', 'd3']);
  });
});

describe('the eagle', () => {
  it('jumps two or three squares straight, over anything', () => {
    expect(from(at('4k3/8/8/2ppp3/2pEp3/2ppp3/8/4K3'), 'd4')).toEqual(['a4', 'b4', 'd1', 'd2', 'd6', 'd7', 'f4', 'g4']);
  });

  it('gives check over a piece, and not from close by', () => {
    expect(inCheck(at('4k3/4p3/8/4E3/8/8/8/4K3', 1))).toBe(true);
    expect(inCheck(at('4k3/4E3/8/8/8/8/8/4K3', 1))).toBe(false);
    expect(inCheck(at('4k3/3E4/8/8/8/8/8/4K3', 1))).toBe(false);
  });
});

describe('the hedgehog', () => {
  it('goes and takes one square straight', () => {
    expect(from(at('4k3/8/8/8/3H4/8/8/4K3'), 'd4')).toEqual(['c4', 'd3', 'd5', 'e4']);
    expect(from(at('4k3/8/8/2p1p3/3H4/8/8/4K3'), 'd4')).toEqual(['c4', 'd3', 'd5', 'e4']);
  });

  it('dies together with whoever took it, and both count as spoils', () => {
    const next = after(at('4k3/8/8/8/3h4/8/8/3QK3'), 'd1d4');
    expect([pieceOn(next, 'd1'), pieceOn(next, 'd4')]).toEqual([0, 0]);
    expect(next.spoils).toEqual([2, 9]);
  });

  it('is taken by the king without harm, unless it is protected', () => {
    const next = after(at('4k3/8/8/8/3h4/4K3/8/R7'), 'e3d4');
    expect(pieceOn(next, 'd4')).toBe(6);
    expect(next.spoils).toEqual([2, 0]);
    expect(from(at('4k3/8/8/4p3/3h4/4K3/8/R7'), 'e3')).not.toContain('d4');
  });

  it('gives a check that another piece ends at the price of itself', () => {
    const position = at('4k3/8/8/8/8/4h3/4K3/2B4p');
    expect(inCheck(position)).toBe(true);
    const next = after(position, 'c1e3');
    expect([pieceOn(next, 'e3'), pieceOn(next, 'c1')]).toEqual([0, 0]);
    expect(next.spoils).toEqual([2, 3]);
  });

  it('uncovers the own king when both have gone', () => {
    // The rook dies on c4 and leaves the file to the rook on c8.
    const position = at('k1r5/8/8/8/2h5/2R5/8/2K5');
    expect(from(position, 'c3')).toContain('d3');
    expect(from(position, 'c3')).not.toContain('c4');
  });

  it('takes a pawn on the last rank as a pawn, without a choice of a new piece', () => {
    const position = at('3h3k/4P3/8/8/8/8/8/R3K3');
    expect(from(position, 'e7').filter((to) => to.startsWith('d8'))).toEqual(['d8']);
    const next = after(position, 'e7d8');
    expect(pieceOn(next, 'd8')).toBe(0);
    expect(next.spoils).toEqual([2, 1]);
  });
});

describe('the joker', () => {
  const king = ['c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'];

  it('always has the step of a king', () => {
    expect(from(at('4k3/8/8/8/3J4/8/8/4K3'), 'd4')).toEqual(king);
  });

  it('takes the moves of every enemy within two squares, all at once', () => {
    // The lines of the rook on a3 and the jumps of the knight on e5.
    const to = from(at('4k3/8/8/4n3/8/r1J5/8/4K3'), 'c3');
    const lines = ['a3', 'b3', 'd3', 'e3', 'f3', 'g3', 'h3', 'c1', 'c2', 'c4', 'c5', 'c6', 'c7', 'c8'];
    const jumps = ['a2', 'a4', 'b1', 'b5', 'd1', 'd5', 'e2', 'e4'];
    expect(to).toEqual([...lines, ...jumps, 'b2', 'b4', 'd2', 'd4'].sort());
    // Three squares away is too far.
    expect(from(at('4k3/8/8/8/r2J4/8/8/4K3'), 'd4')).toEqual(king);
  });

  it('copies the eagle, the bishop and the queen', () => {
    expect(from(at('4k3/8/3e4/8/3J4/8/8/4K3'), 'd4')).toEqual(expect.arrayContaining(['d6', 'd7', 'a4', 'g4']));
    expect(from(at('4k3/8/1b6/8/3J4/8/8/4K3'), 'd4')).toEqual(expect.arrayContaining(['b6', 'g7', 'a1']));
    expect(from(at('4k3/8/1q6/8/3J4/8/8/4K3'), 'd4')).toEqual(expect.arrayContaining(['b6', 'd1', 'h8', 'b2']));
  });

  it('gets nothing from pawns, hedgehogs, the king, another joker and its own side', () => {
    expect(from(at('8/8/3k4/2p1p3/3J4/1j1h4/8/4K3', 0), 'd4')).toEqual(expect.arrayContaining(['c5', 'e5']));
    expect(from(at('7k/8/1j6/8/3J4/8/1R1Q1h2/4K3'), 'd4')).toEqual(king);
  });

  it('gives a check with the move of the other side, which ends when that piece goes away', () => {
    // The rook of White on b4 lends its move to the joker on d4, and the king stands on d1.
    const position = at('4k3/8/8/8/1R1j4/8/8/3K4');
    expect(inCheck(position)).toBe(true);
    expect(from(position, 'b4')).toEqual(expect.arrayContaining(['a4', 'b7', 'd4']));
    expect(from(position, 'b4')).not.toContain('b3');
  });

  it('dies on the spines like others', () => {
    expect(after(at('4k3/8/8/3h4/3J4/8/8/4K3'), 'd4d5').spoils).toEqual([2, 4]);
  });
});

describe('orders and the king', () => {
  it('never leave the own king attacked', () => {
    // Beside the file the hedgehog would leave its king to the rook.
    expect(from(at('2r4k/8/8/8/8/2H5/8/2K5'), 'c3')).toEqual(['c2', 'c4']);
  });

  it('forbid an order that ends one check and opens another', () => {
    const position = at('2r4k/8/8/8/8/b1R5/8/2K5');
    expect(inCheck(position)).toBe(true);
    expect(from(position, 'c3')).toEqual([]);
  });

  it('let a pawn become a queen or any piece of this game', () => {
    const position = at('7k/P7/8/8/8/8/8/4K3');
    expect(from(position, 'a7')).toEqual(['a8e', 'a8h', 'a8j', 'a8q', 'a8r']);
    expect(pieceOn(after(position, 'a7a8j'), 'a8')).toBe(JOKER);
    // The new piece has its own price.
    expect(after(at('q6k/1P6/8/8/8/8/8/4K3'), 'b7a8r').spoils).toEqual([9, 0]);
  });

  it('shows where a piece of the other side could go', () => {
    const position = at('4k3/8/3e4/8/8/8/8/4K3');
    expect(reachOf(position, squareOf('d6')).map(nameOf).sort()).toEqual(['a6', 'b6', 'd3', 'd4', 'd8', 'f6', 'g6']);
    expect(reachOf(position, squareOf('a1'))).toEqual([]);
  });

  it('tells what an order did', () => {
    const position = at('4k3/8/8/8/3h4/8/8/3QK3');
    const deed = deedOf(position, order('d1d4'), after(position, 'd1d4'));
    expect(deed).toMatchObject({ side: 0, piece: QUEEN, taken: 9, died: true, check: false });
  });
});

describe('the end of the game', () => {
  it('is a mate at once', () => {
    const duel = game(at('6k1/5ppp/8/8/8/8/8/R3K3'), 'a1a5', 'g8h8', 'a5a8');
    expect(duel.end).toEqual({ kind: 'mate', winner: 0, round: 2 });
    expect(() => play(duel, order('h8g8'))).toThrow();
  });

  it('is a mate also in the last round and with a banner in hand', () => {
    const last = game(at('6k1/5ppp/8/R7/8/8/8/4K3', 0, { round: 60, spoils: [0, 9] }), 'a5a8');
    expect(last.end).toEqual({ kind: 'mate', winner: 0, round: 60 });
    const held = game(at('6k1/5ppp/8/R3E3/8/8/8/4K3', 0, { round: 40, held: [4, 0] }), 'a5a8');
    expect(held.end?.kind).toBe('mate');
  });

  it('comes when a side has nobody who can capture', () => {
    const duel = game(at('4k3/8/8/3p4/4P3/8/8/4K3'), 'e4d5');
    expect(duel.end).toEqual({ kind: 'bare', winner: 0, round: 1 });
    // One's own last piece on the spines, while the other side still has somebody.
    expect(game(at('4k3/7p/8/8/3h4/3R4/8/K7'), 'd3d4').end).toEqual({ kind: 'bare', winner: 1, round: 1 });
  });

  it('counts the spoils when both kings are bare', () => {
    const duel = game(at('4k3/8/8/8/3h4/3R4/8/K7'), 'd3d4');
    expect(duel.end).toEqual({ kind: 'count', winner: 1, round: 1, by: 'bare' });
  });

  it('counts the spoils after round 60', () => {
    const position = at('r3k3/8/8/8/8/8/8/R3K3', 1, { round: 60, spoils: [3, 2] });
    expect(game(position, 'a8a7').end).toEqual({ kind: 'count', winner: 0, round: 60, by: 'rounds' });
    expect(game({ ...position, spoils: [3, 3] }, 'a8a7').end?.winner).toBe(1);
    // What the last order takes counts too, and White's half of the round is not the end.
    expect(game({ ...position, side: 0 }, 'a1a2').end).toBeUndefined();
    expect(game(at('r3k3/8/8/n7/8/8/8/R3K3', 0, { round: 60 }), 'a1a5', 'a8a5').end?.winner).toBe(1);
  });

  it('counts the spoils when a position comes for the third time', () => {
    const there = ['b1a1', 'g8h8', 'a1b1', 'h8g8'];
    const once = game(newDuelPosition(), 'b1c3', 'g8f6', 'c3b1', 'f6g8');
    expect(timesSeen(once)).toBe(2);
    const duel = game(at('4k1r1/8/8/8/8/8/8/1R2K3'), ...there, ...there);
    expect(duel.end).toEqual({ kind: 'count', winner: 1, round: 4, by: 'repeat' });
  });

  it('skips the turn of a side without orders and without a check', () => {
    // The king of Black has nowhere to go, and its pawn is blocked: no stalemate, White goes on.
    const duel = game(at('k7/8/8/7p/7P/8/2Q5/4K3'), 'c2c7');
    expect(duel.end).toBeUndefined();
    expect(duel.position.side).toBe(0);
    expect(duel.position.round).toBe(2);
    expect(legalOrders(duel.position).length).toBeGreaterThan(0);
  });

  function newDuelPosition(): Position {
    return at('r5nk/8/8/8/8/8/8/RN2K3');
  }
});

describe('banners', () => {
  /** An eagle of each side on its banner. */
  const position = (round: number, more: Partial<Position> = {}) =>
    at('7k/p7/8/4E3/3e4/8/P7/K7', 0, { round, ...more });
  const shuffle = ['a1b1', 'h8g8', 'b1a1', 'g8h8'];

  it('are won by five own turns in a row, counted from the round in which they are raised', () => {
    const duel = game(position(29), 'a2a3', 'a7a6', ...shuffle, ...shuffle);
    expect(duel.end).toBeUndefined();
    expect(duel.position.held).toEqual([4, 4]);
    expect(play(duel, order('a3a4')).end).toEqual({ kind: 'banner', winner: 0, round: 34 });
  });

  it('are won by Black at the end of its own turn', () => {
    const alone = at('7k/p7/8/8/3e4/8/P7/K7', 0, { round: 30 });
    const duel = game(alone, ...shuffle, ...shuffle, 'a2a3', 'a7a6');
    expect(duel.end).toEqual({ kind: 'banner', winner: 1, round: 34 });
  });

  it('rise in round 20 when the player wants it so', () => {
    const early = { ...position(20), field: duelField(20) };
    expect(game(early, 'a2a3').position.held).toEqual([1, 0]);
    expect(game(position(20), 'a2a3').position.held).toEqual([0, 0]);
  });

  it('do not count a king, nor a piece on the banner of the other side', () => {
    const duel = game(at('4k3/p7/8/8/3EK3/8/P7/8', 0, { round: 30 }), 'e4e5');
    expect(duel.position.held).toEqual([0, 0]);
  });

  it('start anew when the piece was taken, even if the next order takes the square back', () => {
    const start = at('7k/8/8/4E3/6n1/2B5/8/K7', 0, { round: 40, held: [3, 0] });
    const taken = game(start, 'a1b1', 'g4e5');
    expect(taken.position.held).toEqual([0, 0]);
    expect(play(taken, order('c3e5')).position.held).toEqual([1, 0]);
  });

  it('start anew when the piece goes away', () => {
    expect(game(position(40, { held: [2, 3] }), 'e5e7').position.held).toEqual([0, 3]);
  });

  it('are a part of the position: holding is not a repeat', () => {
    const start = position(30, { held: [1, 0] });
    expect(positionKey(start)).not.toBe(positionKey(position(30)));
    expect(PRICE[EAGLE]).toBe(3);
  });
});

it('a new duel starts in round one with White to move', () => {
  const duel = newDuel(30);
  expect([roundOf(duel), duel.position.side, timesSeen(duel), isMate(duel.position)]).toEqual([1, 0, 1, false]);
});
