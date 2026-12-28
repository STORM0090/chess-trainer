// What the battle sounds like. The sounds of the trainer are used where they fit; the two switches of
// the settings hold here too.

import { playSound } from '../../../platform/sound';
import { getStore } from '../../../storage/store';
import { endFeedback, moveFeedback } from '../../../ui/feedback';
import { synthesiseSea, type SeaSound } from '../sounds';
import { kindOf } from '../kinds';
import { caughtIn } from '../mood';
import type { Happening, State } from '../state';
import { duckMusic } from './music';

/** While these sound the music steps back, for so many seconds. */
const TELLING: Partial<Record<SeaSound, number>> = { kraken: 1.6, pirates: 1.6, boom: 0.9, cannon: 0.6, trumpet: 1.2, dive: 0.7, fallen: 0.6 };

export function seaSound(name: SeaSound): void {
  if (!getStore().data.settings.soundOn) return;
  playSound({ name: `sea-${name}`, make: (rate) => synthesiseSea(name, rate) });
  const telling = TELLING[name];
  if (telling) duckMusic(telling);
}

/** One sound after another. */
const soon = (name: SeaSound, wait: number) => setTimeout(() => seaSound(name), wait);
/** The whistle of a taken piece waits for the knock, or for the kraken to be heard first. */
const [AFTER_KNOCK_MS, AFTER_STRIKE_MS] = [90, 700];
/** Teeth are heard when the kraken has come up. */
const AFTER_SURFACE_MS = 1350;

/** The loudest first: one order makes one sound of the sea. */
const BY_DEED: readonly (readonly [SeaSound, readonly Happening['what'][]])[] = [
  ['kraken', ['surface', 'strike']],
  ['pirates', ['raid']],
  ['boom', ['fall']],
  ['cannon', ['shoot']],
  ['ram', ['sink']],
  ['ice', ['freeze']],
  ['dive', ['dive']],
  ['trumpet', ['promote']],
  ['chime', ['chest', 'back', 'ship']],
];

/** The sounds of one order, of those things the player has noticed. */
export function heard(happened: readonly Happening[], after: State, own: boolean): void {
  if (after.end) return endFeedback();
  const did = (...whats: Happening['what'][]) => happened.some(({ what }) => whats.includes(what));
  // Somebody taken on land is heard like in chess, and one move of a piece too.
  if (did('hit')) {
    moveFeedback({ sound: 'capture', capture: true }, own);
    soon('fallen', did('strike') ? AFTER_STRIKE_MS : AFTER_KNOCK_MS);
  }
  // The arms of the kraken are no secret: who stands in them is told on the card as well.
  if (did('surface') && caughtIn(after).length > 0) soon('teeth', AFTER_SURFACE_MS);
  const special = BY_DEED.find(([, whats]) => did(...whats));
  if (special) return seaSound(special[0]);
  if (did('hit')) return;
  if (did('refused')) return;
  // Asked is who goes and not where: that may be in the fog.
  const wet = happened.some(({ what, kind }) => what === 'board' || what === 'land' || (what === 'go' && kind !== undefined && kindOf(kind).home === 'water'));
  if (wet) seaSound('splash');
  if (did('go', 'board', 'land', 'pull', 'block')) {
    if (!wet) moveFeedback({ sound: 'move', capture: false }, own);
  }
}
