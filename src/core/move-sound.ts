// Which sound a change of the position on the board deserves. Pure: the board compares the
// position it showed with the one it shows now, so every screen with a board gets the sounds
// (traps, puzzles, the bot, the free board) without knowing about them.

import { Chess, type Square } from 'chess.js';

/** The sounds of moves, the most important first: one move makes one sound. */
export type MoveSound = 'mate' | 'check' | 'promotion' | 'castle' | 'capture' | 'move';

export interface MoveEffect {
  sound: MoveSound;
  /** Also when a more important sound hides the capture: the vibration still tells it. */
  capture: boolean;
}

/** Placement and side to move: the counters of a FEN do not matter here. */
const position = (fen: string) => fen.split(' ', 2).join(' ');

/**
 * The effect of the move `lastMove` when it leads from `before` to `after`. Undefined for
 * every other change: a step back, a jump through the moves, a new exercise.
 */
export function moveEffect(before: string, after: string, lastMove: [Square, Square] | undefined): MoveEffect | undefined {
  if (!lastMove || position(before) === position(after)) return undefined;
  const [from, to] = lastMove;
  const move = new Chess(before)
    .moves({ square: from, verbose: true })
    .find((candidate) => candidate.to === to && position(candidate.after) === position(after));
  if (!move) return undefined;
  const reached = new Chess(after);
  // En passant is a capture of its own kind in chess.js; both name the captured piece.
  const capture = move.captured !== undefined;
  const sound = (): MoveSound => {
    if (reached.isCheckmate()) return 'mate';
    if (reached.isCheck()) return 'check';
    if (move.promotion) return 'promotion';
    if (move.isKingsideCastle() || move.isQueensideCastle()) return 'castle';
    return capture ? 'capture' : 'move';
  };
  return { sound: sound(), capture };
}
