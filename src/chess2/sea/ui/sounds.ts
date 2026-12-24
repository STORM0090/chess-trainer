// What the battle sounds like. The sounds of the trainer are used where they fit; the two switches of
// the settings hold here too.

import { playSound } from '../../../platform/sound';
import { getStore } from '../../../storage/store';
import { endFeedback, moveFeedback } from '../../../ui/feedback';
import { synthesiseSea, type SeaSound } from '../sounds';
import { isWater, type Happening, type State } from '../state';

export function seaSound(name: SeaSound): void {
  if (getStore().data.settings.soundOn) playSound({ name: `sea-${name}`, make: (rate) => synthesiseSea(name, rate) });
}

/** The loudest first: one order makes one sound of the sea. */
const BY_DEED: readonly (readonly [SeaSound, readonly Happening['what'][]])[] = [
  ['kraken', ['surface', 'strike']],
  ['pirates', ['raid']],
  ['boom', ['boom', 'fall']],
  ['cannon', ['shoot']],
  ['ram', ['sink']],
  ['ice', ['freeze', 'melt']],
  ['dive', ['dive']],
  ['coins', ['coins', 'paid', 'mill', 'hire']],
];

/** The sounds of one order, of those things the player has noticed. */
export function heard(happened: readonly Happening[], after: State, own: boolean): void {
  if (after.end) return endFeedback();
  const did = (...whats: Happening['what'][]) => happened.some(({ what }) => whats.includes(what));
  // Somebody taken on land is heard like in chess, and one move of a piece too.
  if (did('hit')) moveFeedback({ sound: 'capture', capture: true }, own);
  const special = BY_DEED.find(([, whats]) => did(...whats));
  if (special) return seaSound(special[0]);
  if (did('hit')) return;
  if (did('refused')) return;
  const wet = happened.some(({ what, at }) => what === 'board' || what === 'land' || (what === 'go' && isWater(after.terrain[at] as number)));
  if (wet) seaSound('splash');
  if (did('go', 'board', 'land', 'pull', 'swap', 'march', 'throw', 'build', 'gnaw', 'mine', 'lamp', 'block')) {
    if (!wet) moveFeedback({ sound: 'move', capture: false }, own);
  }
}
