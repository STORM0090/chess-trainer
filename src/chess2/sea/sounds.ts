// The sounds of the sea map, computed like all the others (core/sound-synthesis.ts) and just as calm.
// They are loaded with the map.

import { cook, noise, swell, type Recipe, type Strike } from '../../core/sound-synthesis.ts';
import { tone, wash } from '../tones.ts';

export const SEA_SOUND_NAMES = ['splash', 'ram', 'pirates', 'chime', 'cannon', 'boom', 'ice', 'kraken', 'dive', 'teeth', 'fallen', 'trumpet'] as const;
export type SeaSound = (typeof SEA_SOUND_NAMES)[number];

/** Drops and bubbles: short tones that slide up, each with a place and a pitch of its own. */
function drops(at: number, seconds: number, count: number, level: number, seed: number, low = 380): Strike {
  return (out, rate) => {
    const random = noise(seed);
    const unit = () => 0.5 + 0.5 * random();
    for (let i = 0; i < count; i++) {
      const pitch = low * (1 + 1.4 * unit());
      tone(at + seconds * unit(), pitch, level * (0.4 + 0.6 * unit()), 0.018 + 0.02 * unit(), { to: pitch * 1.5, rise: 0.004 })(out, rate);
    }
  };
}

/** A drum with a loose skin: the pitch falls while it dies away. */
const drum = (at: number, level: number): Strike => (out, rate) => {
  tone(at, 250, level, 0.09, { to: 175, rise: 0.004 })(out, rate);
  wash(at, 0.05, level * 0.25, 900, Math.round(at * 1000) + 3)(out, rate);
};

/** Two rows of small teeth that knock together, faster and slower, with a breath in the middle. */
const chatter = (level: number): Strike => (out, rate) => {
  const random = noise(77);
  for (let i = 0, at = 0; i < 9; i++) {
    const pitch = 860 + 130 * random();
    const loud = level * (i % 2 === 0 ? 1 : 0.7) * (1 - 0.04 * i);
    tone(at, pitch, loud, 0.013, { rise: 0.003 })(out, rate);
    tone(at, pitch * 0.52, loud * 0.8, 0.018, { rise: 0.003 })(out, rate);
    at += 0.052 + 0.012 * random() + (i === 4 ? 0.09 : 0);
  }
};

/** A slide whistle on the way down, and a soft landing. */
const slide = (at: number, seconds: number, from: number, to: number, level: number): Strike => (out, rate) => {
  const start = Math.round(at * rate);
  const end = Math.min(out.length, start + Math.round(seconds * rate));
  let phase = 0;
  for (let i = start; i < end; i++) {
    const time = (i - start) / rate;
    const part = time / seconds;
    phase += (2 * Math.PI * from * (to / from) ** (part ** 1.25) * (1 + 0.012 * Math.sin(2 * Math.PI * 9 * time))) / rate;
    out[i] = (out[i] ?? 0) + level * swell(time, 0.04) * swell(seconds - time, 0.12) * (Math.sin(phase) + 0.07 * Math.sin(2 * phase));
  }
};

/** A trumpet of tin, for children: every note is a little beside where it should be. */
const tin = (at: number, pitch: number, level: number, seconds: number): Strike => (out, rate) => {
  const start = Math.round(at * rate);
  const end = Math.min(out.length, start + Math.round(seconds * rate));
  let phase = 0;
  for (let i = start; i < end; i++) {
    const time = (i - start) / rate;
    phase += (2 * Math.PI * pitch * (1 - 0.06 * Math.exp(-time / 0.02) + 0.006 * Math.sin(2 * Math.PI * 7 * time))) / rate;
    const shape = swell(time, 0.018) * swell(seconds - time, 0.05);
    out[i] = (out[i] ?? 0) + level * shape * (0.7 * Math.sin(phase) + 0.55 * Math.sin(2 * phase) + 0.3 * Math.sin(3 * phase) + 0.1 * Math.sin(4 * phase));
  }
};

/** A reed of a squeeze-box, with a slow tremble. */
const reed = (at: number, pitch: number, level: number, seconds: number): Strike => (out, rate) => {
  const start = Math.round(at * rate);
  const end = Math.min(out.length, start + Math.round(seconds * rate));
  for (let i = start; i < end; i++) {
    const time = (i - start) / rate;
    const phase = 2 * Math.PI * pitch * time;
    const shape = swell(time, 0.03) * Math.min(1, (end - i) / (0.05 * rate)) * (1 + 0.18 * Math.sin(2 * Math.PI * 5.5 * time));
    out[i] = (out[i] ?? 0) + level * shape * (Math.sin(phase) + 0.42 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase));
  }
};

const RECIPES: Record<SeaSound, Recipe> = {
  splash: { seconds: 0.62, peak: 0.16, strikes: [wash(0, 0.55, 1, 1100, 11), drops(0.08, 0.36, 9, 0.16, 5)] },
  // Wood against wood, then the water closes over it.
  ram: {
    seconds: 1.05,
    peak: 0.18,
    strikes: [tone(0, 230, 1, 0.05, { rise: 0.004, overtone: 0.4 }), tone(0.05, 330, 0.6, 0.035, { overtone: 0.3 }), wash(0.1, 0.8, 0.9, 850, 23), drops(0.45, 0.4, 10, 0.14, 8, 300)],
  },
  // Two drums and four notes of a squeeze-box, a tune of our own: they are heard before they are seen.
  pirates: {
    seconds: 1.58,
    peak: 0.17,
    strikes: [
      drum(0, 1), drum(0.36, 0.7), drum(0.54, 0.7), drum(0.72, 1), drum(1.08, 0.9),
      reed(0, 293.7, 0.3, 0.34), reed(0.36, 349.2, 0.3, 0.17), reed(0.54, 392, 0.3, 0.17), reed(0.72, 440, 0.32, 0.34), reed(1.08, 293.7, 0.32, 0.44), reed(1.08, 220, 0.2, 0.44),
    ],
  },
  // Something good: a chest, a new ship, a pawn that has arrived.
  chime: {
    seconds: 0.54,
    peak: 0.145,
    strikes: [tone(0, 1046.5, 0.5, 0.05, { overtone: 0.12 }), tone(0.07, 1318.5, 0.5, 0.05, { overtone: 0.1 }), tone(0.15, 1568, 0.5, 0.09, { overtone: 0.08 })],
  },
  // A deep cough, and the shell whistles away.
  cannon: { seconds: 0.92, peak: 0.17, strikes: [tone(0, 240, 1, 0.07, { to: 150, rise: 0.004 }), wash(0, 0.4, 0.7, 700, 31), tone(0.12, 900, 0.1, 0.4, { to: 520, rise: 0.08 })] },
  boom: { seconds: 1.15, peak: 0.2, strikes: [tone(0, 260, 0.9, 0.12, { to: 130, rise: 0.004 }), wash(0, 1.05, 1.2, 560, 41), drops(0.3, 0.6, 12, 0.07, 14, 260)] },
  ice: {
    seconds: 0.72,
    peak: 0.14,
    strikes: [tone(0, 1174.7, 0.35, 0.08), tone(0.05, 1396.9, 0.3, 0.09), tone(0.11, 1760, 0.25, 0.12), drops(0.02, 0.3, 14, 0.12, 6, 800)],
  },
  // Something large comes up from below.
  kraken: {
    seconds: 1.6,
    peak: 0.21,
    strikes: [tone(0, 205, 0.9, 0.5, { to: 262, rise: 0.25, overtone: 0.5 }), tone(0.05, 218, 0.6, 0.5, { to: 247, rise: 0.3, overtone: 0.5 }), wash(0.3, 1.2, 0.9, 620, 51), drops(0.2, 1, 26, 0.12, 9, 240)],
  },
  dive: { seconds: 0.98, peak: 0.16, strikes: [tone(0, 330, 0.7, 0.2, { to: 205, rise: 0.05, overtone: 0.3 }), wash(0.1, 0.8, 0.8, 700, 61), drops(0.3, 0.55, 16, 0.12, 12, 280)] },
  // Somebody stands where something is about to strike, and knows it.
  teeth: { seconds: 0.66, peak: 0.11, strikes: [chatter(1)] },
  // Whoever was taken flies off the board.
  fallen: { seconds: 0.78, peak: 0.12, strikes: [slide(0, 0.6, 1250, 330, 0.6), tone(0.6, 240, 0.7, 0.045, { to: 180, rise: 0.005 })] },
  // A pawn has become somebody.
  trumpet: {
    seconds: 1.24,
    peak: 0.15,
    strikes: [tin(0, 396, 0.5, 0.13), tin(0.16, 390, 0.5, 0.13), tin(0.32, 528, 0.5, 0.15), tin(0.5, 652, 0.5, 0.15), tin(0.68, 790, 0.5, 0.5)],
  },
};

export const synthesiseSea = (name: SeaSound, rate: number) => cook(RECIPES[name], rate);
