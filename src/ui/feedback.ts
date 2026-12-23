// What the player hears and feels. The two switches of the settings are looked up at the
// moment of playing, so a change works at once and on every screen.

import type { SoundName } from '../core/sound-synthesis';
import type { MoveEffect } from '../core/move-sound';
import { playSound } from '../platform/sound';
import { vibrate } from '../platform/vibration';
import { getStore } from '../storage/store';

/** Milliseconds of vibration, or a pattern of vibration and pause. One place to tune the feel. */
const VIBRATION = { pick: 8, move: 14, capture: 32, wrong: [28, 70, 28] };

function sound(name: SoundName): void {
  if (getStore().data.settings.soundOn) playSound(name);
}

function shake(pattern: number | number[]): void {
  if (getStore().data.settings.vibrationOn) vibrate(pattern);
}

/** A move appeared on the board. The phone vibrates only for the player's own moves. */
export function moveFeedback({ sound: name, capture }: MoveEffect, own: boolean): void {
  sound(name);
  if (own) shake(capture ? VIBRATION.capture : VIBRATION.move);
}

/** The player took hold of a piece they may move. */
export function pickFeedback(): void {
  shake(VIBRATION.pick);
}

/** The move was legal but not the one the exercise asks for. */
export function wrongFeedback(): void {
  sound('wrong');
  shake(VIBRATION.wrong);
}

/** A game ended without a mate, which has a sound of its own. */
export function endFeedback(): void {
  sound('end');
}
