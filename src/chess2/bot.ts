// The bots of the duel (docs/CHESS2.md, 7.2). Pure code: it runs in a worker in the app and in
// Node for the matches of bots against each other (scripts/chess2-selfplay.ts).
//
//   1 looks at the position after its own order and no further;
//   2 also sees what the opponent then takes, and what it takes back;
//   3 also sees every answer of the opponent, and the captures after it.
//
// Every third order of bot 1 is a random one of the decent orders. Every seventh order of bots 2
// and 3 is made as bot 1 makes its own: it takes what can be taken and does not see the answer.

import {
  KING,
  PAWN,
  PRICE,
  countWinner,
  distance,
  giveOrder,
  inCheck,
  legalOrders,
  orderFrom,
  orderPromotion,
  orderTo,
  type Order,
  type Position,
  type Side,
} from './rules.ts';
import { REPEATS, follow, timesSeen, type Duel } from './game.ts';

export const LEVELS = [1, 2, 3] as const;
export type Level = (typeof LEVELS)[number];

interface Way {
  /** Orders looked at in full, the bot's own included. */
  depth: number;
  /** Captures looked at after them. */
  captures: number;
  /** How often it errs. */
  slip: number;
  /** Differences below this, in hundredths of a pawn, are left to chance. */
  noise: number;
}

const WAYS: Record<Level, Way> = {
  1: { depth: 1, captures: 0, slip: 1 / 3, noise: 20 },
  2: { depth: 1, captures: 3, slip: 1 / 7, noise: 14 },
  3: { depth: 2, captures: 4, slip: 1 / 7, noise: 14 },
};

/** An order so much worse than the best is still decent for bot 1. */
const DECENT = 120;
/** A won game. Shorter ways are better, so the depth is added. */
const WON = 90_000;
/** What it costs to come back to a position while the count belongs to the opponent. */
const REPEATED = 120;
const INFINITE = 1e9;

/** By how many ranks a pawn has gone. */
const PAWN_WAY = [0, 0, 4, 8, 16, 35, 70, 0];

/** How good a position is for White, in hundredths of a pawn. */
export function evaluate(position: Position): number {
  const { board, field, kings, round, held } = position;
  let score = 0;
  for (let square = 0; square < 64; square++) {
    const piece = board[square] as number;
    if (piece === 0) continue;
    const kind = piece > 0 ? piece : -piece;
    if (kind === KING) continue;
    let value = (PRICE[kind] as number) * 100;
    if (kind === PAWN) value += PAWN_WAY[piece > 0 ? square >> 3 : 7 - (square >> 3)] as number;
    else value -= 3 * distance(square, kings[piece > 0 ? 1 : 0]);
    score += piece > 0 ? value : -value;
  }
  if (round >= field.bannersFrom - 4) {
    score += 45 * (held[0] * held[0] - held[1] * held[1]);
    const white = board[field.banners[0]] as number;
    const black = board[field.banners[1]] as number;
    if (white > 0 && white !== KING) score += 40;
    if (black < 0 && black !== -KING) score -= 40;
  }
  // The nearer the last round, the more it matters who would win the count.
  const late = (round - (field.lastRound - 20)) / 20;
  if (late > 0) score += (countWinner(position) === 0 ? 150 : -150) * late * late;
  return score;
}

const forSide = (score: number, side: Side) => (side === 0 ? score : -score);

/** The time a bot may take, and how much it has looked at. */
export interface Effort {
  /** `performance.now()` after which it answers with the best it has found. */
  until: number;
  positions: number;
  late: boolean;
}

export const effort = (milliseconds = Infinity): Effort => ({
  until: performance.now() + milliseconds,
  positions: 0,
  late: false,
});

/** The most promising orders first: a cheap piece takes an expensive one. */
function sorted(position: Position, orders: Order[]): Order[] {
  const { board } = position;
  const promise = (order: Order) => {
    const taken = Math.abs(board[orderTo(order)] as number);
    return (
      (taken ? 100 + 10 * (PRICE[taken] as number) - (PRICE[Math.abs(board[orderFrom(order)] as number)] as number) : 0) +
      (PRICE[orderPromotion(order)] ?? 0) * 10
    );
  };
  return orders
    .map((order) => [promise(order), order] as const)
    .sort((a, b) => b[0] - a[0])
    .map(([, order]) => order);
}

/** How good a position is for the side to move, after `depth` more orders and then only captures. */
function search(position: Position, depth: number, captures: number, floor: number, ceiling: number, spent: Effort): number {
  const { side, end } = position;
  if (end) return end.winner === side ? WON + depth : -WON - depth;
  if ((++spent.positions & 255) === 0 && performance.now() > spent.until) spent.late = true;

  const check = inCheck(position);
  const quiet = depth <= 0;
  let orders: Order[];
  let best = -INFINITE;
  if (quiet && !check) {
    best = forSide(evaluate(position), side);
    if (captures <= 0 || best >= ceiling || spent.late) return best;
    orders = legalOrders(position, true);
  } else {
    orders = legalOrders(position);
    if (orders.length === 0) return check ? -WON - depth : forSide(evaluate(position), side);
    // One look at a check beyond the depth is enough: is it a mate?
    if ((quiet && captures <= 0) || spent.late) return forSide(evaluate(position), side);
  }
  for (const order of sorted(position, orders)) {
    const value = -search(
      giveOrder(position, order),
      quiet ? 0 : depth - 1,
      quiet ? captures - 1 : captures,
      -ceiling,
      -Math.max(floor, best),
      spent,
    );
    if (value > best) best = value;
    if (best >= ceiling) break;
  }
  return best;
}

/**
 * What an order does to the count by repeats. `lost`: the position comes for the third time while
 * the opponent has the count, or the opponent can bring that about with the next order. `again`:
 * the position comes for the second time while the opponent has the count.
 */
export function repeatRisk(duel: Duel, order: Order): 'none' | 'again' | 'lost' {
  const me = duel.position.side;
  const next = follow(duel, order);
  if (next.end) return next.end.by === 'repeat' && next.end.winner !== me ? 'lost' : 'none';
  if (countWinner(next.position) === me) return 'none';
  const nearly = [...next.seen.values()].some((times) => times >= REPEATS - 1);
  if (nearly && next.position.side !== me) {
    for (const answer of legalOrders(next.position)) {
      const { end } = follow(next, answer);
      if (end?.by === 'repeat' && end.winner !== me) return 'lost';
    }
  }
  return timesSeen(next) > 1 ? 'again' : 'none';
}

/** What the bot does with an order; also for the tests. */
export interface Choice {
  order: Order;
  /** It was one of the errors a bot of this level makes. */
  slipped: boolean;
}

/**
 * Chooses an order for the side to move. `random` gives numbers in [0, 1): with the same numbers
 * and enough time the choice is the same.
 */
export function chooseOrder(duel: Duel, level: Level, random: () => number, spent: Effort = effort()): Choice {
  const { position } = duel;
  const { side } = position;
  const { depth, captures, slip, noise } = WAYS[level];
  const orders = sorted(position, legalOrders(position));
  if (orders.length === 0) throw new Error('No order to choose from');
  const slipped = random() < slip;

  /** The start of every score: what the repeats cost, and chance. */
  const starts = new Map<Order, number>();
  for (const order of orders) {
    const risk = repeatRisk(duel, order);
    starts.set(order, (risk === 'lost' ? -WON : risk === 'again' ? -REPEATED : 0) + (random() - 0.5) * noise);
  }

  /** The own order alone, without the answer. */
  const blind = (order: Order) => {
    const next = follow(duel, order);
    if (next.end) return next.end.winner === side ? WON : -WON;
    return forSide(evaluate(next.position), side) + (starts.get(order) as number);
  };

  if (level === 1 || slipped) {
    const scored = orders.map((order) => ({ order, score: blind(order) })).sort((a, b) => b.score - a.score);
    const best = scored[0] as (typeof scored)[number];
    // Nobody misses a win, and only the first bot plays at random.
    if (level > 1 || !slipped || best.score >= WON) return { order: best.order, slipped };
    const decent = scored.filter(({ score }) => score >= best.score - DECENT);
    return { order: (decent[Math.floor(random() * decent.length)] ?? best).order, slipped };
  }

  let best = orders[0] as Order;
  let bestScore = -INFINITE;
  for (const order of orders) {
    const start = starts.get(order) as number;
    const next = follow(duel, order);
    let value: number;
    if (next.end) value = next.end.winner === side ? WON + depth : -WON - depth;
    else if (next.position.side === side) value = forSide(evaluate(next.position), side);
    else value = -search(next.position, depth - 1, captures, -INFINITE, -(bestScore - start), spent);
    // Out of time in the middle of an order: what came out of it means nothing.
    if (spent.late && bestScore > -INFINITE) break;
    const score = value + start;
    if (score > bestScore) {
      bestScore = score;
      best = order;
    }
  }
  return { order: best, slipped };
}
