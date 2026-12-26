// The game of the prototype: White is to move and may go where they like, also castle, and is mated
// after every move. So the player can try whether anything of the secret is in the way of a move.

import type { Chess, Move } from 'chess.js';

export const LOST = '4n2k/1p3pp1/1N3nr1/3p1r1p/Rb2p1b1/1PQPPq2/2P2P1P/2B1K2R w K - 0 1';

/** Black mates; the shortest name of a move is the first of them. */
export function answerTo(game: Chess): Move | undefined {
  return game.moves({ verbose: true }).find(({ san }) => san.endsWith('#'));
}
