// Follows one piece through a game.

import type { Square } from 'chess.js';

/** What a move of chess.js says about where pieces go. */
export interface Step {
  from: Square;
  to: Square;
  /** `k` and `q`: castling, `e`: en passant. */
  flags: string;
  /** The kind of the piece that was taken. */
  captured?: string | undefined;
}

/** What a piece can capture. */
export type Capture = 'p' | 'n' | 'b' | 'r' | 'q';

export interface Path {
  /** Where the piece stands after the moves; nothing when it was taken. */
  at: Square | undefined;
  /** What it captured on its way, and where it stood then, in order. */
  captures: { kind: Capture; on: Square }[];
}

/** Follows the piece that stood on `start` before these moves. A pawn that becomes a queen is still the same piece. */
export function follow(moves: readonly Step[], start: Square): Path {
  const captures: Path['captures'] = [];
  let at: Square | undefined = start;
  for (const { from, to, flags, captured } of moves) {
    if (!at) break;
    const rank = from[1];
    if (at === from) {
      at = to;
      if (captured) captures.push({ kind: captured as Capture, on: to });
    }
    // Taken: on the square itself, or beside it when a pawn takes in passing.
    else if (at === to || (flags.includes('e') && at === `${to[0]}${rank}`)) at = undefined;
    else if (flags.includes('k') && at === `h${rank}`) at = `f${rank}` as Square;
    else if (flags.includes('q') && at === `a${rank}`) at = `d${rank}` as Square;
  }
  return { at, captures };
}
