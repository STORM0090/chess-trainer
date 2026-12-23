// What the player hears and feels. The two switches of the settings are looked up at the
// moment of playing, so a change works at once and on every screen.

import { BADGE_SOUND_NAMES, type BadgeSound, type SoundName } from '../core/sound-synthesis';
import type { MoveEffect } from '../core/move-sound';
import type { Badge } from '../core/review';
import { playSound, stopBadgeSound } from '../platform/sound';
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

/** On a step forward the piece lands first, then the badge is heard. */
const BADGE_DELAY_MS = 150;
let badgeTimer: ReturnType<typeof setTimeout> | undefined;

const hasSound = (badge: Badge): badge is Badge & BadgeSound => (BADGE_SOUND_NAMES as readonly string[]).includes(badge);

/** Nothing more is heard of the badge before: the player went on, or left. */
export function silenceBadge(): void {
  clearTimeout(badgeTimer);
  stopBadgeSound();
}

/**
 * The sound of a badge in the game review. After a jump there is no knock of a piece, so the
 * badge sounds at once, and a badge without a sound of its own gets the sound of the move.
 */
export function badgeFeedback(badge: Badge | undefined, jump?: MoveEffect): void {
  silenceBadge();
  if (badge && hasSound(badge)) {
    if (jump) sound(badge);
    else badgeTimer = setTimeout(() => sound(badge), BADGE_DELAY_MS);
  } else if (jump) sound(jump.sound);
}

/** A game ended without a mate, which has a sound of its own. */
export function endFeedback(): void {
  sound('end');
}
