// What the battle sounds like. The sounds of the trainer are used where they fit; the two switches of
// the settings hold here too.

import { endFeedback, moveFeedback } from '../../../ui/feedback';
import type { Happening, State } from '../state';

/** The sounds of one order, of those things the player has noticed. */
export function heard(happened: readonly Happening[], after: State, own: boolean): void {
  if (after.end) return endFeedback();
  const did = (...whats: Happening['what'][]) => happened.some(({ what }) => whats.includes(what));
  if (did('hit', 'sink')) moveFeedback({ sound: 'capture', capture: true }, own);
  else if (did('go', 'board', 'land', 'pull', 'swap', 'march', 'throw')) moveFeedback({ sound: 'move', capture: false }, own);
}
