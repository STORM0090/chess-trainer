// The sounds of the app, computed instead of recorded: no files, no licences, no network.
// Pure functions from a name to samples, the same every time, so tests can check them.
//
// Two materials. "Wood" is a piece put on a board: a few damped tones at the uneven ratios of
// a small wooden block plus a very short burst of noise for the touch itself. "Bar" is a
// struck wooden bar, as on a marimba: a tone, its fourth-octave partial and a soft start.
// The tones stay above 200 Hz: a phone speaker hardly plays anything lower.

import type { MoveSound } from './move-sound';

export type SoundName = MoveSound | 'wrong' | 'end';

/** In the order of the settings list. */
export const SOUND_NAMES: readonly SoundName[] = ['move', 'capture', 'check', 'castle', 'promotion', 'mate', 'wrong', 'end'];

/** One strike: adds itself to the samples. */
type Strike = (out: Float32Array, rate: number) => void;

/** Repeatable noise, so a sound is the same on every start (mulberry32). */
function noise(seed: number): () => number {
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
  [1, 1, 0.03],
  [1.58, 0.55, 0.021],
  [2.41, 0.38, 0.014],
  [3.67, 0.22, 0.009],
  [5.2, 0.12, 0.006],
] as const;

function wood(at: number, pitch: number, level: number, touch = 0.5): Strike {
  return (out, rate) => {
    const start = Math.round(at * rate);
    const random = noise(Math.round(pitch));
    let smooth = 0;
    for (let i = start; i < out.length; i++) {
      const time = (i - start) / rate;
      if (time > 0.25) break;
      // Half a millisecond of rise: no click, still a sharp touch.
      const rise = Math.min(1, time / 0.0005);
      let sample = 0;
      for (const [ratio, loud, decay] of WOOD_TONES) {
        sample += loud * Math.exp(-time / decay) * Math.sin(2 * Math.PI * pitch * ratio * time);
      }
      smooth += 0.45 * (random() - smooth);
      sample += touch * 2.2 * smooth * Math.exp(-time / 0.0035);
      out[i] = (out[i] ?? 0) + level * rise * sample;
    }
  };
}

function bar(at: number, pitch: number, level: number, decay: number): Strike {
  return (out, rate) => {
    const start = Math.round(at * rate);
    for (let i = start; i < out.length; i++) {
      const time = (i - start) / rate;
      const rise = Math.min(1, time / 0.002);
      const phase = 2 * Math.PI * pitch * time;
      const sample =
        Math.exp(-time / decay) * Math.sin(phase) +
        0.28 * Math.exp(-time / (decay * 0.28)) * Math.sin(3.93 * phase) +
        0.1 * Math.exp(-time / (decay * 0.1)) * Math.sin(9.2 * phase);
      out[i] = (out[i] ?? 0) + level * rise * sample;
    }
  };
}

interface Recipe {
  seconds: number;
  /** The loudest sample. A move is heard a hundred times a day and stays below the rest. */
  peak: number;
  strikes: Strike[];
}

const RECIPES: Record<SoundName, Recipe> = {
  move: { seconds: 0.2, peak: 0.5, strikes: [wood(0, 620, 1)] },
  // The taken piece is knocked, then the new one lands: lower and heavier.
  capture: { seconds: 0.26, peak: 0.75, strikes: [wood(0, 890, 0.6, 0.9), wood(0.042, 480, 1, 0.8)] },
  castle: { seconds: 0.34, peak: 0.55, strikes: [wood(0, 620, 0.9), wood(0.12, 540, 1)] },
  check: { seconds: 0.6, peak: 0.6, strikes: [wood(0, 620, 0.8), bar(0.03, 880, 0.55, 0.13), bar(0.13, 1174.7, 0.5, 0.15)] },
  promotion: {
    seconds: 0.95,
    peak: 0.6,
    strikes: [wood(0, 620, 0.7), bar(0.05, 523.3, 0.5, 0.16), bar(0.13, 659.3, 0.5, 0.16), bar(0.21, 784, 0.5, 0.18), bar(0.29, 1046.5, 0.55, 0.24)],
  },
  mate: {
    seconds: 1.5,
    peak: 0.75,
    strikes: [
      wood(0, 480, 1, 0.8),
      bar(0.06, 392, 0.5, 0.3),
      bar(0.2, 523.3, 0.5, 0.32),
      bar(0.34, 659.3, 0.5, 0.34),
      bar(0.5, 523.3, 0.4, 0.42),
      bar(0.5, 784, 0.45, 0.42),
      bar(0.5, 1046.5, 0.4, 0.42),
    ],
  },
  // Two dull steps down: "not this one", without a scolding buzz.
  wrong: { seconds: 0.5, peak: 0.5, strikes: [bar(0, 311.1, 0.8, 0.08), bar(0.12, 233.1, 1, 0.12)] },
  end: { seconds: 1.2, peak: 0.6, strikes: [bar(0, 659.3, 0.5, 0.26), bar(0.18, 523.3, 0.5, 0.36), bar(0.18, 392, 0.4, 0.36)] },
};

/** Early reflections of a small room, in seconds and loudness: without them it sounds like a toy. */
const ROOM = [
  [0.0113, 0.16],
  [0.0191, 0.11],
  [0.0297, 0.07],
] as const;

const FADE_SECONDS = 0.02;

/** The samples of a sound, between -1 and 1. */
export function synthesise(name: SoundName, rate: number): Float32Array<ArrayBuffer> {
  const { seconds, peak, strikes } = RECIPES[name];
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
