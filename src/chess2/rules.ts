// The rules of the duel (docs/CHESS2.md, sections 1 to 3): how pieces move, what an order does,
// what happens at the end of a turn. Pure code without the screen; positions are never changed
// in place. What needs the history of a game (repeats, skipped turns) is in game.ts.
//
// Node runs this file too (scripts/chess2-selfplay.ts), so imports have extensions.

/** White is 0 and always moves first. */
export type Side = 0 | 1;

/** Kinds of pieces. On the board White's are positive and Black's negative. */
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;
export const JOKER = 7;
export const EAGLE = 8;
export const HEDGEHOG = 9;

/** By kind. A captured piece adds its price to the spoils. */
export const PRICE: readonly number[] = [0, 1, 3, 3, 5, 9, 0, 4, 3, 2];
export const KIND_LETTERS = '.pnbrqkjeh';

/** Squares are numbered from a1 (0) along the rank to h8 (63). */
export const squareOf = (name: string): number => name.charCodeAt(0) - 97 + (name.charCodeAt(1) - 49) * 8;
export const nameOf = (square: number): string =>
  String.fromCharCode(97 + (square & 7)) + String.fromCharCode(49 + (square >> 3));

/** One order: from, to and, for a pawn that reaches the last rank, the new kind. */
export type Order = number;
export const makeOrder = (from: number, to: number, promotion = 0): Order => from | (to << 6) | (promotion << 12);
export const orderFrom = (order: Order): number => order & 63;
export const orderTo = (order: Order): number => (order >> 6) & 63;
export const orderPromotion = (order: Order): number => order >> 12;

/** "e2e4", "a7a8q": the way orders are saved. */
export function orderText(order: Order): string {
  const promotion = orderPromotion(order);
  return nameOf(orderFrom(order)) + nameOf(orderTo(order)) + (promotion ? KIND_LETTERS[promotion] : '');
}

export function parseOrder(text: string): Order | undefined {
  const parts = /^([a-h][1-8])([a-h][1-8])([nbrqjeh]?)$/.exec(text);
  if (!parts?.[1] || !parts[2]) return undefined;
  return makeOrder(squareOf(parts[1]), squareOf(parts[2]), parts[3] ? KIND_LETTERS.indexOf(parts[3]) : 0);
}

/** What does not change during a game. */
export interface Field {
  /** 1 on squares with a bush: a piece may enter and goes no further, long moves do not pass. */
  bushes: Uint8Array;
  /** The square each side has to hold: White's is on Black's half and the other way round. */
  banners: readonly [number, number];
  /** The banners stand from this round on. */
  bannersFrom: number;
  /** After this round the spoils are counted. */
  lastRound: number;
  promotions: readonly number[];
}

/** So many own turns in a row a side has to hold its banner. */
export const HOLD = 5;

export type EndKind = 'mate' | 'bare' | 'banner' | 'count' | 'resign';

export interface End {
  kind: EndKind;
  winner: Side;
  /** The round in which it happened. */
  round: number;
  /** Why the spoils were counted. */
  by?: 'rounds' | 'repeat' | 'bare';
}

export interface Position {
  field: Field;
  board: Int8Array;
  side: Side;
  /** From 1; a round is a turn of White and a turn of Black. */
  round: number;
  /** For how many own turns in a row each side has held its banner. */
  held: readonly [number, number];
  /** What each side has captured, in prices. */
  spoils: readonly [number, number];
  kings: readonly [number, number];
  /** Set by the turn that ended the game. A mate without another end is found by `isMate`. */
  end?: End;
}

const other = (side: Side): Side => (side === 0 ? 1 : 0);
export { other as otherSide };

// --- Tables: where a piece could go on an empty board -------------------------------------

type Steps = readonly (readonly [number, number])[];
const STRAIGHT: Steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL: Steps = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const JUMPS: Steps = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

const inside = (file: number, rank: number) => file >= 0 && file < 8 && rank >= 0 && rank < 8;

function table(steps: Steps): readonly (readonly number[])[] {
  return Array.from({ length: 64 }, (_, square) =>
    steps
      .map(([file, rank]) => [(square & 7) + file, (square >> 3) + rank] as const)
      .filter(([file, rank]) => inside(file, rank))
      .map(([file, rank]) => rank * 8 + file),
  );
}

const at = (list: readonly (readonly number[])[], square: number): readonly number[] => list[square] as readonly number[];

const KING_STEPS = table([...STRAIGHT, ...DIAGONAL]);
const HEDGEHOG_STEPS = table(STRAIGHT);
const KNIGHT_JUMPS = table(JUMPS);
const EAGLE_JUMPS = table(STRAIGHT.flatMap(([file, rank]) => [[file * 2, rank * 2], [file * 3, rank * 3]] as const));
/** Every square within two squares: whom a joker copies. */
const NEAR = table(
  Array.from({ length: 25 }, (_, index) => [(index % 5) - 2, Math.floor(index / 5) - 2] as const).filter(
    ([file, rank]) => file !== 0 || rank !== 0,
  ),
);
/** Rays from every square: four straight ones, then four diagonal ones. */
const RAYS: readonly (readonly (readonly number[])[])[] = Array.from({ length: 64 }, (_, square) =>
  [...STRAIGHT, ...DIAGONAL].map(([file, rank]) => {
    const ray: number[] = [];
    for (let x = (square & 7) + file, y = (square >> 3) + rank; inside(x, y); x += file, y += rank) ray.push(y * 8 + x);
    return ray;
  }),
);

export const distance = (a: number, b: number): number =>
  Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));

// --- Attacks --------------------------------------------------------------------------------

/** Whether a long piece on `from` sees `to`: only empty squares without bushes are between. */
function sees(board: Int8Array, bushes: Uint8Array, from: number, to: number, straight: boolean, diagonal: boolean): boolean {
  const files = (to & 7) - (from & 7);
  const ranks = (to >> 3) - (from >> 3);
  if (files === 0 || ranks === 0 ? !straight : Math.abs(files) !== Math.abs(ranks) || !diagonal) return false;
  const step = Math.sign(files) + 8 * Math.sign(ranks);
  for (let square = from + step; square !== to; square += step) {
    if (board[square] !== 0 || bushes[square] === 1) return false;
  }
  return true;
}

/** Whether a joker of `by` on `from` could take on `to`. */
function jokerHits(board: Int8Array, bushes: Uint8Array, from: number, to: number, by: Side): boolean {
  if (distance(from, to) === 1) return true;
  const files = Math.abs((from & 7) - (to & 7));
  const ranks = Math.abs((from >> 3) - (to >> 3));
  for (const near of at(NEAR, from)) {
    const piece = board[near] as number;
    if (by === 0 ? piece >= 0 : piece <= 0) continue;
    switch (by === 0 ? -piece : piece) {
      case KNIGHT:
        if (files * ranks === 2) return true;
        break;
      case EAGLE:
        if (files * ranks === 0 && files + ranks <= 3) return true;
        break;
      case BISHOP:
        if (sees(board, bushes, from, to, false, true)) return true;
        break;
      case ROOK:
        if (sees(board, bushes, from, to, true, false)) return true;
        break;
      case QUEEN:
        if (sees(board, bushes, from, to, true, true)) return true;
        break;
    }
  }
  return false;
}

/** Whether a piece of `by` could take on `target`, whoever stands there. */
export function isAttacked(board: Int8Array, bushes: Uint8Array, target: number, by: Side): boolean {
  const sign = by === 0 ? 1 : -1;
  const file = target & 7;
  // Where a pawn of `by` would have to stand.
  const rank = (target >> 3) - sign;
  if (rank >= 0 && rank < 8) {
    if (file > 0 && board[rank * 8 + file - 1] === sign * PAWN) return true;
    if (file < 7 && board[rank * 8 + file + 1] === sign * PAWN) return true;
  }
  for (const square of at(KING_STEPS, target)) if (board[square] === sign * KING) return true;
  for (const square of at(HEDGEHOG_STEPS, target)) if (board[square] === sign * HEDGEHOG) return true;
  for (const square of at(KNIGHT_JUMPS, target)) if (board[square] === sign * KNIGHT) return true;
  for (const square of at(EAGLE_JUMPS, target)) if (board[square] === sign * EAGLE) return true;
  const rays = RAYS[target] as readonly (readonly number[])[];
  for (let direction = 0; direction < 8; direction++) {
    for (const square of rays[direction] as readonly number[]) {
      const piece = (board[square] as number) * sign;
      if (piece !== 0) {
        if (piece === QUEEN || piece === (direction < 4 ? ROOK : BISHOP)) return true;
        break;
      }
      if (bushes[square] === 1) break;
    }
  }
  for (let square = 0; square < 64; square++) {
    if (board[square] === sign * JOKER && square !== target && jokerHits(board, bushes, square, target, by)) return true;
  }
  return false;
}

export const inCheck = (position: Position, side: Side = position.side): boolean =>
  isAttacked(position.board, position.field.bushes, position.kings[side], other(side));

// --- Orders ---------------------------------------------------------------------------------

/** Kinds of enemy pieces from which a joker on `from` takes its moves now, with their squares. */
export function jokerModels(board: Int8Array, from: number, side: Side): { square: number; kind: number }[] {
  const models: { square: number; kind: number }[] = [];
  for (const square of at(NEAR, from)) {
    const piece = (board[square] as number) * (side === 0 ? -1 : 1);
    if (piece === KNIGHT || piece === BISHOP || piece === ROOK || piece === QUEEN || piece === EAGLE) {
      models.push({ square, kind: piece });
    }
  }
  return models;
}

/** Orders of the piece on `from`, without asking whether the own king stays safe. */
function addOrders(position: Position, from: number, captures: boolean, out: Order[]): void {
  const { board, field } = position;
  const piece = board[from] as number;
  const sign = piece > 0 ? 1 : -1;
  const kind = piece * sign;
  const start = out.length;

  const add = (to: number) => {
    const taken = (board[to] as number) * sign;
    if (taken > 0 || (captures && taken === 0)) return;
    out.push(makeOrder(from, to));
  };
  const line = (first: number, last: number) => {
    const rays = RAYS[from] as readonly (readonly number[])[];
    for (let direction = first; direction < last; direction++) {
      for (const to of rays[direction] as readonly number[]) {
        add(to);
        if (board[to] !== 0 || field.bushes[to] === 1) break;
      }
    }
  };
  const move = (model: number) => {
    if (model === KNIGHT) at(KNIGHT_JUMPS, from).forEach(add);
    else if (model === EAGLE) at(EAGLE_JUMPS, from).forEach(add);
    else if (model === ROOK) line(0, 4);
    else if (model === BISHOP) line(4, 8);
    else if (model === QUEEN) line(0, 8);
  };

  switch (kind) {
    case PAWN: {
      const rank = from >> 3;
      const push = (to: number) => {
        // Dead on the spines before it could become anything: nothing to choose.
        const dies = (board[to] as number) * sign === -HEDGEHOG;
        if (dies || to >> 3 !== (sign > 0 ? 7 : 0)) out.push(makeOrder(from, to));
        else for (const promotion of field.promotions) out.push(makeOrder(from, to, promotion));
      };
      const ahead = from + 8 * sign;
      if (ahead < 0 || ahead > 63) return;
      for (const file of [-1, 1]) {
        const to = ahead + file;
        if ((from & 7) + file >= 0 && (from & 7) + file < 8 && (board[to] as number) * sign < 0) push(to);
      }
      if (board[ahead] !== 0) return;
      if (!captures || ahead >> 3 === (sign > 0 ? 7 : 0)) push(ahead);
      if (captures || rank !== (sign > 0 ? 1 : 6) || field.bushes[ahead] === 1) return;
      if (board[ahead + 8 * sign] === 0) push(ahead + 8 * sign);
      return;
    }
    case KING:
      at(KING_STEPS, from).forEach(add);
      return;
    case HEDGEHOG:
      at(HEDGEHOG_STEPS, from).forEach(add);
      return;
    case JOKER: {
      at(KING_STEPS, from).forEach(add);
      const models = jokerModels(board, from, sign > 0 ? 0 : 1);
      if (models.length === 0) return;
      for (const model of models) move(model.kind);
      // Two neighbours may offer the same square.
      const all = new Set(out.splice(start));
      for (const order of all) out.push(order);
      return;
    }
    default:
      move(kind);
  }
}

/** Legal orders of the side to move. With `captures` only captures and promotions. */
export function legalOrders(position: Position, captures = false): Order[] {
  const { board, side } = position;
  const orders: Order[] = [];
  for (let square = 0; square < 64; square++) {
    const piece = board[square] as number;
    if (side === 0 ? piece > 0 : piece < 0) addOrders(position, square, captures, orders);
  }
  return orders.filter((order) => isSafe(position, order));
}

/** Where the piece on a square could go if it were its turn; for showing the other side's threats. */
export function reachOf(position: Position, from: number): number[] {
  const piece = position.board[from] as number;
  if (piece === 0) return [];
  const orders: Order[] = [];
  addOrders(position, from, false, orders);
  const side: Side = piece > 0 ? 0 : 1;
  return [...new Set(orders.filter((order) => isSafe({ ...position, side }, order)).map(orderTo))];
}

/** Puts an order on a copy of the board. The spines kill whoever took the hedgehog, except the king. */
function moved(board: Int8Array, order: Order): Int8Array {
  const from = orderFrom(order);
  const to = orderTo(order);
  const promotion = orderPromotion(order);
  const next = board.slice();
  const piece = board[from] as number;
  const taken = board[to] as number;
  const sign = piece > 0 ? 1 : -1;
  next[from] = 0;
  next[to] = taken * sign === -HEDGEHOG && piece * sign !== KING ? 0 : promotion ? promotion * sign : piece;
  return next;
}

function isSafe(position: Position, order: Order): boolean {
  const { board, field, kings, side } = position;
  const king = orderFrom(order) === kings[side] ? orderTo(order) : kings[side];
  return !isAttacked(moved(board, order), field.bushes, king, other(side));
}

/** Somebody besides the king: every other piece of the duel can capture. */
function canCapture(board: Int8Array, side: Side): boolean {
  for (let square = 0; square < 64; square++) {
    const piece = (board[square] as number) * (side === 0 ? 1 : -1);
    if (piece > 0 && piece !== KING) return true;
  }
  return false;
}

/** Who wins when the spoils are counted: equal spoils belong to the side that moved second. */
export const countWinner = ({ spoils }: Pick<Position, 'spoils'>): Side => (spoils[0] > spoils[1] ? 0 : 1);

const holds = (board: Int8Array, banner: number, side: Side): boolean => {
  const piece = (board[banner] as number) * (side === 0 ? 1 : -1);
  return piece > 0 && piece !== KING;
};

/** The end of the turn of `position.side`, whose order is already on the board. */
function endTurn(position: Position): Position {
  const { board, field, side, round, held } = position;
  const next: Position = { ...position, side: other(side) };
  if (round >= field.bannersFrom) {
    // A count starts anew as soon as the piece is gone, also when it was taken in the other's turn.
    const rival = other(side);
    const own = holds(board, field.banners[side], side) ? (held[side] as number) + 1 : 0;
    const theirs = holds(board, field.banners[rival], rival) ? (held[rival] as number) : 0;
    next.held = side === 0 ? [own, theirs] : [theirs, own];
    if (own >= HOLD) next.end = { kind: 'banner', winner: side, round };
  }
  if (!next.end) {
    const mine = canCapture(board, side);
    const theirs = canCapture(board, other(side));
    if (!mine && !theirs) next.end = { kind: 'count', winner: countWinner(position), round, by: 'bare' };
    else if (!mine || !theirs) next.end = { kind: 'bare', winner: mine ? side : other(side), round };
    else if (side === 1 && round >= field.lastRound) {
      next.end = { kind: 'count', winner: countWinner(position), round, by: 'rounds' };
    }
  }
  if (next.end) {
    // A mate is looked at right after the order, so it goes before every other end.
    if (isMate(next)) next.end = { kind: 'mate', winner: side, round };
  } else if (side === 1) next.round = round + 1;
  return next;
}

/** The side to move is in check and has no order. */
export const isMate = (position: Position): boolean => inCheck(position) && legalOrders(position).length === 0;

/** The position after an order of the side to move; the order must be legal. */
export function giveOrder(position: Position, order: Order): Position {
  const { board, side, spoils, kings } = position;
  const from = orderFrom(order);
  const to = orderTo(order);
  const taken = Math.abs(board[to] as number);
  const next = moved(board, order);
  let own = spoils[side] as number;
  let theirs = spoils[other(side)] as number;
  if (taken) {
    own += PRICE[taken] as number;
    // Dead on the spines: the owner of the hedgehog has it.
    if (next[to] === 0) theirs += PRICE[Math.abs(board[from] as number)] as number;
  }
  return endTurn({
    ...position,
    board: next,
    spoils: side === 0 ? [own, theirs] : [theirs, own],
    kings: from === kings[side] ? (side === 0 ? [to, kings[1]] : [kings[0], to]) : kings,
  });
}

/** There is no stalemate: a side without orders and without a check skips its turn. */
export const skipTurn = (position: Position): Position => endTurn(position);
