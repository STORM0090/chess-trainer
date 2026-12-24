// A game of the duel: the start, the list of orders and everything that follows from them. A
// position is always worked out from the list, so a saved game is only the setup and the list.

import {
  BISHOP,
  EAGLE,
  HEDGEHOG,
  JOKER,
  KING,
  KIND_LETTERS,
  KNIGHT,
  PAWN,
  PRICE,
  QUEEN,
  ROOK,
  countWinner,
  giveOrder,
  inCheck,
  isMate,
  legalOrders,
  orderFrom,
  orderTo,
  otherSide,
  skipTurn,
  squareOf,
  type End,
  type Field,
  type Order,
  type Position,
  type Side,
} from './rules.ts';

/** From which round the banners stand: the one thing the prototype lets the player choose. */
export const BANNER_ROUNDS = [30, 20] as const;
export type BannerRound = (typeof BANNER_ROUNDS)[number];

export const LAST_ROUND = 60;
export const BUSHES = ['a5', 'd5', 'g5', 'b4', 'e4', 'h4'] as const;
/** White holds e5, Black d4: both are on the other half, and turning the board swaps them. */
export const BANNERS = ['e5', 'd4'] as const;

/** The army of the prototype, 31 points, from the a-file on. Black's is turned round, not mirrored. */
export const ARMY = [ROOK, JOKER, EAGLE, QUEEN, KING, HEDGEHOG, EAGLE, ROOK] as const;

export const armyPrice = (army: readonly number[]): number => army.reduce((sum, kind) => sum + (PRICE[kind] as number), 0);

export function duelField(bannersFrom: number): Field {
  const bushes = new Uint8Array(64);
  for (const name of BUSHES) bushes[squareOf(name)] = 1;
  return {
    bushes,
    banners: [squareOf(BANNERS[0]), squareOf(BANNERS[1])],
    bannersFrom,
    lastRound: LAST_ROUND,
    // A queen or any other piece of this game, except the king.
    promotions: [QUEEN, ROOK, JOKER, EAGLE, HEDGEHOG],
  };
}

/** The rules of plain chess as far as this engine knows them, to compare it with chess.js. */
export const PLAIN_FIELD: Field = {
  bushes: new Uint8Array(64),
  banners: [squareOf('e5'), squareOf('d4')],
  bannersFrom: Infinity,
  lastRound: Infinity,
  promotions: [QUEEN, ROOK, BISHOP, KNIGHT],
};

/**
 * A position from its placement, written as in a FEN: ranks from the eighth down, White's pieces
 * in capitals, with j, e and h for the joker, the eagle and the hedgehog.
 */
export function positionOf(placement: string, side: Side, field: Field, more: Partial<Position> = {}): Position {
  const board = new Int8Array(64);
  const kings: [number, number] = [-1, -1];
  placement.split('/').forEach((row, index) => {
    let file = 0;
    for (const letter of row) {
      if (/\d/.test(letter)) {
        file += Number(letter);
        continue;
      }
      const kind = KIND_LETTERS.indexOf(letter.toLowerCase());
      if (kind < 1 || file > 7) throw new Error(`Bad placement: ${placement}`);
      const square = (7 - index) * 8 + file++;
      const white = letter !== letter.toLowerCase();
      board[square] = white ? kind : -kind;
      if (kind === KING) kings[white ? 0 : 1] = square;
    }
  });
  if (kings.includes(-1)) throw new Error(`No king: ${placement}`);
  return { field, board, side, round: 1, held: [0, 0], spoils: [0, 0], kings, ...more };
}

export function startPosition(bannersFrom: number): Position {
  const board = new Int8Array(64);
  ARMY.forEach((kind, file) => {
    board[file] = kind;
    board[8 + file] = PAWN;
    board[63 - file] = -kind;
    board[55 - file] = -PAWN;
  });
  const king = ARMY.indexOf(KING);
  return { field: duelField(bannersFrom), board, side: 0, round: 1, held: [0, 0], spoils: [0, 0], kings: [king, 63 - king] };
}

/**
 * Two positions are the same when everything on the board and the side to move are the same. How
 * long the banners have been held belongs to it: while somebody holds one, the game goes on.
 */
export const positionKey = ({ board, side, held }: Position): string =>
  String.fromCharCode(...board.map((piece) => piece + 78)) + side + held.join('');

/** This many times the same position, and the spoils are counted. */
export const REPEATS = 3;

export interface Duel {
  orders: readonly Order[];
  position: Position;
  /** How often every position has occurred. */
  seen: ReadonlyMap<string, number>;
  end?: End;
}

export function newDuel(bannersFrom: number): Duel {
  return duelFrom(startPosition(bannersFrom));
}

export function duelFrom(position: Position): Duel {
  return { orders: [], position, seen: new Map([[positionKey(position), 1]]) };
}

export const roundOf = ({ position, end }: Duel): number => end?.round ?? position.round;

/** How often the position on the board has occurred, this time included. */
export const timesSeen = ({ position, seen }: Duel): number => seen.get(positionKey(position)) ?? 0;

/** Gives an order for the side to move. Throws when the order is not legal or the game is over. */
export function play(duel: Duel, order: Order): Duel {
  if (duel.end) throw new Error('The game is over');
  if (!legalOrders(duel.position).includes(order)) throw new Error('Not a legal order');
  return follow(duel, order);
}

/** The same without the question whether the order is legal; for the bot, which has just listed them. */
export function follow(duel: Duel, order: Order): Duel {
  const seen = new Map(duel.seen);
  let position = giveOrder(duel.position, order);
  const orders = [...duel.orders, order];
  for (;;) {
    if (position.end) return { orders, position, seen, end: position.end };
    const mover = otherSide(position.side);
    // The round in which the turn that has just ended took place.
    const round = mover === 1 ? position.round - 1 : position.round;
    if (isMate(position)) return { orders, position, seen, end: { kind: 'mate', winner: mover, round } };
    const key = positionKey(position);
    const times = (seen.get(key) ?? 0) + 1;
    seen.set(key, times);
    if (times >= REPEATS) {
      return { orders, position, seen, end: { kind: 'count', winner: countWinner(position), round, by: 'repeat' } };
    }
    if (legalOrders(position).length > 0) return { orders, position, seen };
    position = skipTurn(position);
  }
}

/** The game after a list of orders. Throws when one of them is not legal. */
export function replay(bannersFrom: number, orders: readonly Order[]): Duel {
  return orders.reduce(play, newDuel(bannersFrom));
}

/** What an order did, for the words and the sounds. */
export interface Deed {
  from: number;
  to: number;
  side: Side;
  /** Kinds. */
  piece: number;
  taken: number;
  /** The piece died on the spines of the hedgehog it took. */
  died: boolean;
  check: boolean;
}

export function deedOf(before: Position, order: Order, after: Position): Deed {
  const from = orderFrom(order);
  const to = orderTo(order);
  const piece = Math.abs(before.board[from] as number);
  const taken = Math.abs(before.board[to] as number);
  return {
    from,
    to,
    side: before.side,
    piece,
    taken,
    died: taken === HEDGEHOG && piece !== KING,
    check: inCheck(after, otherSide(before.side)),
  };
}
