// Where snow lies in a game against the bot. It follows from the moves of the game and from
// nothing else: a move taken back and a game that is continued show the same snow again.
//
// The rules (owner, 2026-12-23). A move is a pair, White's and Black's.
//   - Before the first move every square and every piece is covered.
//   - A piece that moves shakes its snow off. It clears the middle of the square where it stops;
//     along the edges the snow stays.
//   - Snow begins to cover an empty square again 5 moves after it was left, and all of it is
//     white after 7.
//   - Snow begins to cover a piece 8 moves after it moved, and covers it after 10.

import { SQUARES, type Move, type Square } from 'chess.js';

const PLIES_IN_MOVE = 2;

/** After how many moves snow begins to lie again, and after how many all of it is there. */
const GROUND = { begins: 5, full: 7 };
const PIECE = { begins: 8, full: 10 };

/** How much of the snow is back after so many plies, from 0 to 1, a step with every ply. */
function back(plies: number, { begins, full }: typeof GROUND): number {
  const steps = (full - begins) * PLIES_IN_MOVE + 1;
  return Math.min(1, Math.max(0, (plies - begins * PLIES_IN_MOVE + 1) / steps));
}

/** From 0, no snow, to 1, all of it. */
type Amount = number;

/** How much snow lies there, or `trodden`: a piece came there and stands in the place that it has cleared. */
export type Ground = Amount | 'trodden';

export interface Snow {
  /** On the middle of every square. Its edges are always white. */
  ground: Record<Square, Ground>;
  /** On the piece that stands on the square; means nothing for an empty one. */
  pieces: Record<Square, Amount>;
  /** The last move put a piece into snow: that can be heard. */
  crunch: boolean;
  /** The snow that fell off in the last move, by the square on which it was. */
  shaken: { square: Square; amount: Amount }[];
}

/** From where to where the pieces of a move go: two of them when it is castling. */
function paths(move: Move): [Square, Square][] {
  const rank = move.from[1];
  const own: [Square, Square] = [move.from, move.to];
  if (move.isKingsideCastle()) return [own, [`h${rank}`, `f${rank}`] as [Square, Square]];
  if (move.isQueensideCastle()) return [own, [`a${rank}`, `d${rank}`] as [Square, Square]];
  return [own];
}

/** The snow after these moves, played from the first position of a game. */
export function snowOf(moves: readonly Move[]): Snow {
  /** What happened on a square last, and at which ply. A square that is not here was never touched. */
  const touched = new Map<Square, { ply: number; stands: boolean }>();
  const groundAt = (square: Square, ply: number): Amount => {
    const last = touched.get(square);
    if (!last) return 1;
    return last.stands ? 0 : back(ply - last.ply, GROUND);
  };
  const pieceAt = (square: Square, ply: number): Amount => {
    const last = touched.get(square);
    return last ? back(ply - last.ply, PIECE) : 1;
  };

  let crunch = false;
  let shaken: Snow['shaken'] = [];
  moves.forEach((move, before) => {
    const ply = before + 1;
    const steps = paths(move);
    crunch = steps.some(([, to]) => groundAt(to, before) > 0);
    shaken = steps.map(([from]) => ({ square: from, amount: pieceAt(from, before) })).filter(({ amount }) => amount > 0);
    // The pawn that is taken in passing leaves a square that nobody goes to.
    if (move.isEnPassant()) touched.set(`${move.to[0]}${move.from[1]}` as Square, { ply, stands: false });
    for (const [from, to] of steps) {
      touched.set(from, { ply, stands: false });
      touched.set(to, { ply, stands: true });
    }
  });

  const all = <Value>(valueOf: (square: Square) => Value) =>
    Object.fromEntries(SQUARES.map((square) => [square, valueOf(square)])) as Record<Square, Value>;
  return {
    ground: all((square) => (touched.get(square)?.stands ? 'trodden' : groundAt(square, moves.length))),
    pieces: all((square) => pieceAt(square, moves.length)),
    crunch,
    shaken,
  };
}
