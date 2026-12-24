// A move made ahead on the 3D board, while the other side is to move.

import { read } from '@lichess-org/chessground/fen';
import { premove } from '@lichess-org/chessground/premove';
import type { HeadlessState } from '@lichess-org/chessground/state';
import type { Square } from 'chess.js';
import type { Color, Dests } from '../../core/chess-helpers';

/**
 * Where the pieces of this colour may go ahead of their turn. The usual board asks the same
 * function, so both offer the same squares: every way that the other side could open.
 */
export function aheadDests(fen: string, color: Color): Dests {
  // All that the function looks at; the whole state of a board is made for a page only.
  const state = {
    pieces: read(fen),
    turnColor: color === 'white' ? 'black' : 'white',
    premovable: { additionalPremoveRequirements: () => true },
  } as unknown as HeadlessState;
  const dests: Dests = new Map();
  for (const [square, piece] of state.pieces) {
    if (piece.color !== color) continue;
    // chess.js squares and chessground keys are the same strings ("e4").
    const targets = premove(state, square) as Square[];
    if (targets.length > 0) dests.set(square as Square, targets);
  }
  return dests;
}
