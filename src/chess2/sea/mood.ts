// What the music of a battle feels. It knows only what the player sees: a marimba must not betray who hides in the fog.

import { KING, KRAKEN } from './kinds.ts';
import { pieceAt, type Piece, type State } from './state.ts';

/** Nobody in sight; an enemy in sight; something is about to strike. */
export type SeaMood = 'calm' | 'foe' | 'hush';

/** `view` is what the player sees, `check` whether their king is attacked. */
export function moodOf(view: State, check: boolean): SeaMood {
  if (check || view.beast?.marks.length) return 'hush';
  return view.pieces.some((piece) => piece && piece.owner !== 0 && piece.kind !== KRAKEN) ? 'foe' : 'calm';
}

/** The player's pieces in the arms of the kraken: it lets kings alone, and what stands in ice. */
export const caughtIn = (view: State): Piece[] =>
  (view.beast?.marks ?? []).flatMap((cell) => {
    const piece = pieceAt(view, cell);
    return piece && piece.owner === 0 && piece.kind !== KING && piece.frozen === 0 ? [piece] : [];
  });
