// The sounds of the app, computed instead of recorded: no files, no licences, no network.
// Pure functions from a name to samples, the same every time, so tests can check them.
//
// Calm on purpose (owner, 2026-12-23): a move is heard a hundred times a day. Every sound swells
// in a few milliseconds instead of clicking, and has almost nothing above 2.5 kHz.
//
// Two materials. "Wood" is a piece with a felt base put on a board: a few damped tones at the
// uneven ratios of a small wooden block and a breath of dull noise for the touch. "Bar" is a
// wooden bar struck with a soft mallet: a tone and a faint fourth-octave partial.
// The tones stay above 200 Hz: a phone speaker hardly plays anything lower.

import type { MoveSound } from './move-sound.ts';

/** The badges of the game review that have a sound; the others keep the sound of the move. */
export const BADGE_SOUND_NAMES = ['brilliant', 'only', 'inaccuracy', 'mistake', 'blunder', 'missedMate', 'missedWin'] as const;
export type BadgeSound = (typeof BADGE_SOUND_NAMES)[number];

export type SoundName = MoveSound | 'wrong' | 'end' | BadgeSound;

/** In the order of the settings list. */
export const SOUND_NAMES: readonly Exclude<SoundName, BadgeSound>[] = ['move', 'capture', 'check', 'castle', 'promotion', 'mate', 'wrong', 'end'];

/** One strike: adds itself to the samples. */
export type Strike = (out: Float32Array, rate: number) => void;

/** Repeatable noise, so a sound is the same on every start (mulberry32). */
export function noise(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2147483648 - 1;
  };
}

/** Pitch relative to the first tone, loudness, decay time in seconds. */
const WOOD_TONES = [
  [1, 1, 0.034],
  [1.58, 0.42, 0.02],
  [2.41, 0.16, 0.012],
] as const;

/** How long a sound swells, in seconds. Shorter clicks, longer sounds late. */
const WOOD_RISE = 0.005;
const BAR_RISE = 0.01;

/** From 0 to 1 without a corner, so nothing clicks. */
export const swell = (time: number, rise: number): number => (time >= rise ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * time) / rise));

function wood(at: number, pitch: number, level: number, touch = 0.3): Strike {
  return (out, rate) => {
    const start = Math.round(at * rate);
    const random = noise(Math.round(pitch));
    let smooth = 0;
    for (let i = start; i < out.length; i++) {
      const time = (i - start) / rate;
      if (time > 0.25) break;
      let sample = 0;
      for (const [ratio, loud, decay] of WOOD_TONES) {
        sample += loud * Math.exp(-time / decay) * Math.sin(2 * Math.PI * pitch * ratio * time);
      }
      smooth += 0.07 * (random() - smooth);
      sample += touch * 3 * smooth * Math.exp(-time / 0.01);
      out[i] = (out[i] ?? 0) + level * swell(time, WOOD_RISE) * sample;
    }
  };
}

function bar(at: number, pitch: number, level: number, decay: number): Strike {
  return (out, rate) => {
    const start = Math.round(at * rate);
    for (let i = start; i < out.length; i++) {
      const time = (i - start) / rate;
      const phase = 2 * Math.PI * pitch * time;
      const sample =
        Math.exp(-time / decay) * Math.sin(phase) +
        0.07 * Math.exp(-time / (decay * 0.28)) * Math.sin(3.93 * phase);
      out[i] = (out[i] ?? 0) + level * swell(time, BAR_RISE) * sample;
    }
  };
}

export interface Recipe {
  seconds: number;
  /** The loudest sample at the volume "обычно". Moves stay a little below the rest. */
  peak: number;
  strikes: Strike[];
}

const RECIPES: Record<SoundName, Recipe> = {
  move: { seconds: 0.2, peak: 0.16, strikes: [wood(0, 480, 1)] },
  // The taken piece is knocked, then the new one lands: lower and heavier.
  capture: { seconds: 0.26, peak: 0.17, strikes: [wood(0, 600, 0.5), wood(0.05, 380, 1, 0.5)] },
  castle: { seconds: 0.34, peak: 0.15, strikes: [wood(0, 480, 0.85), wood(0.12, 420, 1)] },
  check: { seconds: 0.6, peak: 0.145, strikes: [wood(0, 440, 0.7), bar(0.04, 587.3, 0.55, 0.13), bar(0.15, 784, 0.5, 0.15)] },
  promotion: {
    seconds: 0.95,
    peak: 0.155,
    strikes: [wood(0, 440, 0.6), bar(0.05, 392, 0.5, 0.16), bar(0.14, 493.9, 0.5, 0.16), bar(0.23, 587.3, 0.5, 0.18), bar(0.32, 784, 0.5, 0.24)],
  },
  mate: {
    seconds: 1.5,
    peak: 0.17,
    strikes: [
      wood(0, 350, 0.8, 0.5),
      bar(0.06, 392, 0.5, 0.3),
      bar(0.21, 523.3, 0.5, 0.32),
      bar(0.36, 659.3, 0.45, 0.34),
      bar(0.53, 392, 0.4, 0.42),
      bar(0.53, 523.3, 0.4, 0.42),
      bar(0.53, 784, 0.3, 0.38),
    ],
  },
  // Two dull steps down: "not this one", without a scolding buzz.
  wrong: { seconds: 0.5, peak: 0.13, strikes: [bar(0, 311.1, 0.8, 0.08), bar(0.13, 246.9, 1, 0.12)] },
  // The badges: no knock, told apart by the number of notes and where they go.
  brilliant: { seconds: 1.3, peak: 0.14, strikes: [bar(0, 523.3, 0.45, 0.16), bar(0.12, 659.3, 0.45, 0.16), bar(0.24, 784, 0.45, 0.18), bar(0.36, 1046.5, 0.45, 0.36)] },
  only: { seconds: 0.8, peak: 0.15, strikes: [bar(0, 440, 0.5, 0.14), bar(0.14, 659.3, 0.5, 0.26)] },
  inaccuracy: { seconds: 0.45, peak: 0.137, strikes: [bar(0, 293.7, 1, 0.12)] },
  mistake: { seconds: 0.7, peak: 0.119, strikes: [bar(0, 440, 0.8, 0.12), bar(0.17, 370, 0.9, 0.18)] },
  blunder: { seconds: 1.1, peak: 0.144, strikes: [bar(0, 392, 0.7, 0.12), bar(0.16, 311.1, 0.75, 0.14), bar(0.33, 220, 1, 0.32)] },
  // The mate melody breaks off and falls.
  missedMate: { seconds: 1, peak: 0.132, strikes: [bar(0, 392, 0.6, 0.2), bar(0.15, 523.3, 0.6, 0.18), bar(0.36, 246.9, 0.9, 0.24)] },
  // Up, and back to where it began.
  missedWin: { seconds: 0.9, peak: 0.15, strikes: [bar(0, 392, 0.7, 0.14), bar(0.15, 587.3, 0.6, 0.16), bar(0.32, 392, 0.7, 0.24)] },
  end: { seconds: 1.2, peak: 0.175, strikes: [bar(0, 523.3, 0.5, 0.26), bar(0.19, 392, 0.5, 0.36), bar(0.19, 329.6, 0.35, 0.36)] },
};

/** Early reflections of a small room, in seconds and loudness: without them it sounds like a toy. */
const ROOM = [
  [0.0113, 0.16],
  [0.0191, 0.11],
  [0.0297, 0.07],
] as const;

const FADE_SECONDS = 0.02;

/** The samples of a sound, between -1 and 1. */
export const synthesise = (name: SoundName, rate: number) => cook(RECIPES[name], rate);

/** The samples of a sound by its recipe. */
export function cook({ seconds, peak, strikes }: Recipe, rate: number): Float32Array<ArrayBuffer> {
  const dry = new Float32Array(Math.ceil(seconds * rate));
  for (const strike of strikes) strike(dry, rate);
  const out = Float32Array.from(dry);
  for (const [delay, level] of ROOM) {
    const shift = Math.round(delay * rate);
    for (let i = shift; i < out.length; i++) out[i] = (out[i] ?? 0) + level * (dry[i - shift] ?? 0);
  }
  let loudest = 0;
  for (const sample of out) loudest = Math.max(loudest, Math.abs(sample));
  const fade = Math.round(FADE_SECONDS * rate);
  for (let i = 0; i < out.length; i++) {
    out[i] = ((out[i] ?? 0) * peak * Math.min(1, (out.length - 1 - i) / fade)) / loudest;
  }
  return out;
}
