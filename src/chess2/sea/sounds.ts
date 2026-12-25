// The sounds of the sea map, computed like all the others (core/sound-synthesis.ts) and just as calm.
// They are loaded with the map.

import { cook, noise, swell, type Recipe, type Strike } from '../../core/sound-synthesis.ts';

export const SEA_SOUND_NAMES = ['splash', 'ram', 'pirates', 'chime', 'cannon', 'boom', 'ice', 'kraken', 'dive'] as const;
export type SeaSound = (typeof SEA_SOUND_NAMES)[number];

/** A soft tone that may slide from one pitch to another and dies away. */
function tone(at: number, pitch: number, level: number, decay: number, { to = pitch, rise = 0.008, seconds = decay * 6, overtone = 0 } = {}): Strike {
  return (out, rate) => {
    const start = Math.round(at * rate);
    const end = Math.min(out.length, start + Math.round(seconds * rate));
    let phase = 0;
    for (let i = start; i < end; i++) {
      const time = (i - start) / rate;
      phase += (2 * Math.PI * (to + (pitch - to) * Math.exp(-time / (decay * 0.7)))) / rate;
      out[i] = (out[i] ?? 0) + level * swell(time, rise) * Math.exp(-time / decay) * (Math.sin(phase) + overtone * Math.sin(2 * phase));
    }
  };
}

/** Water that is thrown up and falls back: dull noise that swells and dies away. */
function wash(at: number, seconds: number, level: number, dull: number, seed: number): Strike {
  return (out, rate) => {
    const random = noise(seed);
    const start = Math.round(at * rate);
    const end = Math.min(out.length, start + Math.round(seconds * rate));
    let [first, second, slow] = [0, 0, 0];
    const share = Math.min(1, (2 * Math.PI * dull) / rate);
    for (let i = start; i < end; i++) {
      const part = (i - start) / (end - start);
      first += share * (random() - first);
      second += share * (first - second);
      // Without its slowest part the noise does not push on the speaker.
      slow += 0.004 * (second - slow);
      out[i] = (out[i] ?? 0) + level * 6 * (second - slow) * Math.sin(Math.PI * Math.min(1, part * 6) * 0.5) * (1 - part) ** 2;
    }
  };
}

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
};

export const synthesiseSea = (name: SeaSound, rate: number) => cook(RECIPES[name], rate);
