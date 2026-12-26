// When the secret under the own king sleeps: a king who can move belongs to the game alone.

import { Chess, type Color } from 'chess.js';

/**
 * Whether the king of this colour has no legal move. While the other side is to move, the answer is
 * what it would be if it were his turn already.
 */
export function isKingStuck(fen: string, color: Color): boolean {
  // Whoever can castle can also step to the square beside him: the men on the board are enough.
  const chess = new Chess(`${fen.split(' ')[0]} ${color} - - 0 1`);
  const [square] = chess.findPiece({ type: 'k', color });
  return square !== undefined && chess.moves({ square }).length === 0;
}
