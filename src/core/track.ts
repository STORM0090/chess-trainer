// Follows one piece through a game.

import type { Square } from 'chess.js';

/** On the counter of StormTrack. Only an example: nothing counts yet. */
export const STORM_EXAMPLE = 147;

/** What a move of chess.js says about where pieces go. */
export interface Step {
  from: Square;
  to: Square;
  /** `k` and `q`: castling, `e`: en passant. */
  flags: string;
}

/** Where the piece stands after these moves that stood on `start` before them; nothing when it was taken. */
export function trackPiece(moves: readonly Step[], start: Square): Square | undefined {
  let at: Square | undefined = start;
  for (const { from, to, flags } of moves) {
    if (!at) return undefined;
    const rank = from[1];
    if (at === from) at = to;
    // Taken: on the square itself, or beside it when a pawn takes in passing.
    else if (at === to || (flags.includes('e') && at === `${to[0]}${rank}`)) at = undefined;
    else if (flags.includes('k') && at === `h${rank}`) at = `f${rank}` as Square;
    else if (flags.includes('q') && at === `a${rank}`) at = `d${rank}` as Square;
  }
  return at;
}
