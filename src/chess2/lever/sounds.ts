// What the lever sounds like: a hatch, a machine that gives way, and the light that comes back.

import { cook, type Recipe } from '../../core/sound-synthesis.ts';
import { playSound } from '../../platform/sound';
import { getStore } from '../../storage/store';
import { tone, wash } from '../tones.ts';

export const LEVER_SOUND_NAMES = ['hatch', 'clunk', 'world', 'screw', 'cover'] as const;
export type LeverSound = (typeof LEVER_SOUND_NAMES)[number];

const RECIPES: Record<LeverSound, Recipe> = {
  // A bolt, hinges, and something heavy that comes up and stops.
  hatch: {
    seconds: 0.86,
    peak: 0.15,
    strikes: [
      tone(0, 320, 0.7, 0.03, { rise: 0.004, overtone: 0.4 }),
      wash(0.02, 0.3, 0.6, 700, 71),
      tone(0.3, 210, 0.35, 0.22, { to: 330, rise: 0.12, overtone: 0.3 }),
      tone(0.6, 240, 1, 0.045, { to: 190, rise: 0.004, overtone: 0.35 }),
    ],
  },
  // Iron falls into its place.
  clunk: {
    seconds: 0.58,
    peak: 0.2,
    strikes: [
      tone(0, 260, 1, 0.05, { to: 150, rise: 0.004, overtone: 0.5 }),
      wash(0, 0.09, 1.1, 1000, 73),
      tone(0.045, 392, 0.4, 0.07, { overtone: 0.3 }),
      tone(0.05, 587.3, 0.22, 0.12),
    ],
  },
  // The light goes round: a soft wave with a chord in it.
  world: {
    seconds: 1.42,
    peak: 0.16,
    strikes: [
      wash(0, 1.0, 0.8, 620, 79),
      tone(0.1, 220, 0.4, 0.3, { to: 293.7, rise: 0.18 }),
      tone(0.34, 440, 0.32, 0.22, { rise: 0.03 }),
      tone(0.44, 587.3, 0.3, 0.22, { rise: 0.03 }),
      tone(0.56, 880, 0.24, 0.24, { rise: 0.03 }),
    ],
  },
  screw: { seconds: 0.3, peak: 0.13, strikes: [tone(0, 700, 0.6, 0.03, { rise: 0.004 }), tone(0.1, 560, 0.5, 0.03, { rise: 0.004 }), tone(0.17, 620, 0.3, 0.02)] },
  cover: { seconds: 0.72, peak: 0.17, strikes: [tone(0, 300, 1, 0.06, { to: 210, rise: 0.004, overtone: 0.6 }), wash(0, 0.3, 0.9, 1000, 83), tone(0.22, 280, 0.5, 0.05, { overtone: 0.5 }), tone(0.36, 270, 0.25, 0.05)] },
};

export const synthesiseLever = (name: LeverSound, rate: number) => cook(RECIPES[name], rate);

export function leverSound(name: LeverSound): void {
  if (getStore().data.settings.soundOn) playSound({ name: `lever-${name}`, make: (rate) => synthesiseLever(name, rate) });
}
