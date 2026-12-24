// The two sounds of the winter mode, computed like the others (sound-synthesis.ts). Loaded with
// the rest of the winter, not at the start.

import { cook, noise, swell, type Recipe, type Strike } from './sound-synthesis';

export const WINTER_SOUND_NAMES = ['crunch', 'bells'] as const;
export type WinterSound = (typeof WINTER_SOUND_NAMES)[number];

/**
 * Snow that gives way under a piece: many small dull cracks, close together. The cracks are
 * densest in the middle, and every one has a pitch and a loudness of its own.
 */
function crunch(at: number, seconds: number, level: number, seed: number): Strike {
  return (out, rate) => {
    const random = noise(seed);
    const unit = () => 0.5 + 0.5 * random();
    const cracks = Math.round(seconds * 420);
    for (let i = 0; i < cracks; i++) {
      // The sum of two is more often near the middle than at the ends.
      const place = (unit() + unit()) / 2;
      const start = Math.round((at + place * seconds) * rate);
      const pitch = 420 + 1250 * unit() ** 2;
      const decay = 0.0016 + 0.0034 * unit();
      const loud = level * (0.25 + 0.75 * unit() ** 3);
      for (let k = start; k < out.length; k++) {
        const time = (k - start) / rate;
        if (time > 8 * decay) break;
        out[k] = (out[k] ?? 0) + loud * swell(time, 0.0012) * Math.exp(-time / decay) * Math.sin(2 * Math.PI * pitch * time);
      }
    }
  };
}

/** Adds a tone that dies away. Every sample follows from the two before it: the bells have millions. */
function tone(out: Float32Array, rate: number, start: number, pitch: number, level: number, decay: number): void {
  const fall = Math.exp(-1 / (decay * rate));
  const turn = (2 * Math.PI * pitch) / rate;
  const [last, before] = [2 * fall * Math.cos(turn), fall * fall];
  const swelled = start + 0.006 * rate;
  const end = Math.min(out.length, start + Math.round(6 * decay * rate));
  let old = 0;
  let next = level * fall * Math.sin(turn);
  for (let k = start, now = 0; k < end; k++) {
    out[k] = (out[k] ?? 0) + (k < swelled ? swell((k - start) / rate, 0.006) : 1) * now;
    old = now;
    now = next;
    next = last * now - before * old;
  }
}

/** Overtones of a small round bell: pitch relative to the first, loudness, decay in seconds. */
const BELL_TONES = [
  [1, 1, 0.16],
  [1.483, 0.45, 0.1],
  [2.07, 0.16, 0.05],
] as const;

/** One shake of a string of little bells: each of them is late by a little and has its own pitch. */
function jingle(at: number, level: number, seed: number): Strike {
  return (out, rate) => {
    const random = noise(seed);
    for (const pitch of [1720, 1930, 2180, 2420, 2690]) {
      const start = Math.round((at + 0.02 * (1 + random())) * rate);
      const own = pitch * (1 + 0.012 * random());
      const loud = level * (0.7 + 0.3 * random());
      for (const [ratio, share, decay] of BELL_TONES) tone(out, rate, start, own * ratio, loud * share, decay);
    }
  };
}

/** A sledge that passes by somewhere far away: the shakes come nearer and go. */
const PASSING = [0.22, 0.5, 0.78, 1, 0.86, 0.6, 0.36, 0.18];

const RECIPES: Record<WinterSound, Recipe> = {
  // Below the knock of the piece, which is heard at the same time.
  crunch: { seconds: 0.24, peak: 0.1, strikes: [crunch(0.005, 0.1, 1, 5), crunch(0.075, 0.13, 0.8, 9)] },
  // Very quiet (owner): a fifth of the knock of a move.
  bells: { seconds: 2.9, peak: 0.032, strikes: PASSING.map((level, i) => jingle(0.27 * i + (i % 2) * 0.03, level, 21 + i)) },
};

/** The samples of a winter sound, between -1 and 1. */
export const synthesiseWinter = (name: WinterSound, rate: number) => cook(RECIPES[name], rate);
