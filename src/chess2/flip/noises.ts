// What the board that is turned over sounds like: screws, a blade in stone, a table full of wood, the sea.
// All of it is computed, as every sound of the app.

import { cook, type Recipe } from '../../core/sound-synthesis.ts';
import { playSound } from '../../platform/sound';
import { vibrate } from '../../platform/vibration';
import { getStore } from '../../storage/store';
import { tone, wash } from '../tones.ts';
import type { Hit } from './bodies.ts';

/** Steel that rings: tones at the uneven ratios of a bar that is free at both ends. */
const steel = (at: number, pitch: number, level: number, decay: number) =>
  [
    [1, 1, 1],
    [2.76, 0.4, 0.55],
    [4.1, 0.13, 0.3],
  ].map(([ratio = 1, loud = 1, long = 1]) => tone(at, pitch * ratio, level * loud, decay * long, { rise: 0.004 }));
/** A block of wood: short, dull, with a breath of noise. */
const block = (at: number, pitch: number, level: number, seed: number) => [
  tone(at, pitch, level, 0.036, { rise: 0.003, to: pitch * 0.94 }),
  tone(at, pitch * 1.58, level * 0.42, 0.02, { rise: 0.003 }),
  wash(at, 0.05, level * 0.5, 900, seed),
];

const RECIPES = {
  // Four screws come up through the wood.
  screws: { seconds: 1.12, peak: 0.13, strikes: [0, 1, 2, 3].flatMap((i) => [tone(0.16 * i, 300 + 40 * i, 0.4, 0.11, { to: 420 + 50 * i, rise: 0.05, overtone: 0.5 }), wash(0.16 * i, 0.3, 0.35, 1100, 5 + i), ...steel(0.16 * i + 0.5, 640 + 30 * i, 0.14, 0.05)]) },
  creak: { seconds: 0.13, peak: 0.14, strikes: [tone(0, 410, 0.6, 0.03, { to: 520, rise: 0.012, overtone: 0.6 }), wash(0, 0.1, 0.4, 1200, 11)] },
  creak2: { seconds: 0.15, peak: 0.13, strikes: [tone(0, 370, 0.6, 0.034, { to: 455, rise: 0.012, overtone: 0.6 }), wash(0, 0.12, 0.4, 1100, 12)] },
  pop: { seconds: 0.5, peak: 0.16, strikes: [...block(0, 300, 0.8, 13), ...steel(0.015, 620, 0.5, 0.12)] },
  // The board is loose: a deep knock, and the sea is heard under it.
  seam: { seconds: 1.5, peak: 0.15, strikes: [...block(0, 220, 1, 17), wash(0.1, 1.35, 0.9, 520, 19), tone(0.12, 220, 0.24, 0.4, { to: 261.6, rise: 0.2 }), tone(0.3, 392, 0.12, 0.4, { rise: 0.15 })] },
  grab: { seconds: 0.18, peak: 0.12, strikes: [...block(0, 340, 0.7, 23), ...steel(0.01, 720, 0.16, 0.05)] },
  scrape: { seconds: 0.25, peak: 0.16, strikes: [wash(0, 0.22, 1, 1500, 29), ...steel(0, 560, 0.34, 0.08)] },
  scrape2: { seconds: 0.27, peak: 0.15, strikes: [wash(0, 0.24, 1, 1300, 31), ...steel(0, 610, 0.34, 0.08)] },
  back: { seconds: 0.4, peak: 0.16, strikes: [...block(0, 250, 1, 37), ...steel(0, 480, 0.4, 0.09), ...block(0.09, 300, 0.3, 38)] },
  // The blade is out: it sings, and a chord opens.
  free: { seconds: 1.9, peak: 0.2, strikes: [wash(0, 0.3, 0.8, 1500, 41), ...steel(0, 587.3, 0.8, 0.5), ...steel(0.02, 880, 0.3, 0.42), tone(0.05, 293.7, 0.5, 0.42, { rise: 0.02 }), tone(0.1, 440, 0.35, 0.42, { rise: 0.03 })] },
  whoosh: { seconds: 1.15, peak: 0.15, strikes: [wash(0, 0.75, 1, 420, 43), wash(0.35, 0.8, 1.1, 800, 47), tone(0.1, 200, 0.2, 0.3, { to: 320, rise: 0.3 })] },
  // A table full of wood.
  slam: { seconds: 1.3, peak: 0.25, strikes: [tone(0, 210, 1.3, 0.1, { to: 130, rise: 0.003, overtone: 0.6 }), ...block(0, 260, 1, 53), wash(0, 0.5, 1.6, 700, 59), ...block(0.19, 290, 0.45, 61), wash(0.25, 1, 0.9, 560, 67)] },
  returns: { seconds: 0.42, peak: 0.12, strikes: [tone(0, 1250, 0.6, 0.3, { to: 520, rise: 0.12 }), wash(0, 0.4, 0.5, 1300, 71)] },
  stick: { seconds: 1.05, peak: 0.21, strikes: [...block(0, 230, 1.2, 73), ...[0, 1, 2, 3, 4, 5, 6].map((i) => tone(0.02 + i * 0.075, 392 + 6 * (i % 2), 0.6 * 0.72 ** i, 0.05, { rise: 0.006, overtone: 0.5 }))] },
  // Trees, walls and hills come out of the ground, one after the other.
  grow: { seconds: 1.55, peak: 0.14, strikes: [wash(0, 1.4, 0.6, 600, 79), ...[261.6, 329.6, 392, 440, 523.3, 587.3, 659.3, 784].map((pitch, i) => tone(0.05 + i * 0.12, pitch * 0.8, 0.5, 0.09, { to: pitch, rise: 0.012, overtone: 0.15 }))] },
} satisfies Record<string, Recipe>;

export type FlipSound = keyof typeof RECIPES;
export const FLIP_SOUND_NAMES = Object.keys(RECIPES) as FlipSound[];
export const synthesiseFlip = (name: FlipSound, rate: number) => cook(RECIPES[name], rate);

type Samples = ReturnType<typeof cook>;
/** Sounds that are ready before they are needed: a long one takes as long as several pictures. */
const ready = new Map<string, { rate: number; samples: Samples }>();
/** What nearly every phone and computer plays; another one computes them again. */
const USUAL_RATE = 48_000;

function play(name: string, make: (rate: number) => Samples): void {
  if (!getStore().data.settings.soundOn) return;
  playSound({
    name,
    make(rate) {
      const known = ready.get(name);
      return known?.rate === rate ? known.samples : make(rate);
    },
  });
}

export const flipSound = (name: FlipSound): void => play(`flip-${name}`, (rate) => synthesiseFlip(name, rate));

/** One piece of work after the other, so that the page can breathe between them. */
export function soundWork(): (() => void)[] {
  if (!getStore().data.settings.soundOn) return [];
  const work = (name: string, make: (rate: number) => Samples) => (): void => {
    if (!ready.has(name)) ready.set(name, { rate: USUAL_RATE, samples: make(USUAL_RATE) });
  };
  return [
    ...FLIP_SOUND_NAMES.map((name) => work(`flip-${name}`, (rate) => synthesiseFlip(name, rate))),
    ...(Object.keys(PITCH) as Hit['kind'][]).map((kind) => () => {
      for (const loud of [0, 1, 2] as const) for (const piece of [false, true]) work(knockName(kind, loud, piece), (rate) => cook(knockRecipe(kind, loud, piece), rate))();
    }),
  ];
}

/** Only these, one after the other. */
export async function cookSounds(names: readonly FlipSound[], signal: AbortSignal): Promise<void> {
  if (!getStore().data.settings.soundOn) return;
  for (const name of names) {
    if (signal.aborted) return;
    const own = `flip-${name}`;
    if (!ready.has(own)) ready.set(own, { rate: USUAL_RATE, samples: synthesiseFlip(name, USUAL_RATE) });
    await new Promise((done) => setTimeout(done, 16));
  }
}

export function shake(pattern: number | number[]): void {
  if (getStore().data.settings.vibrationOn) vibrate(pattern);
}

/** How deep each sounds: the king is the heaviest. */
const PITCH = { p: 620, n: 470, b: 500, r: 430, q: 370, k: 350, screw: 760 } as const;
const LOUD = [0.045, 0.08, 0.12] as const;

const knockName = (kind: Hit['kind'], loud: number, piece: boolean): string => `flip-knock-${kind}-${loud}-${piece}`;
export const knockRecipe = (kind: Hit['kind'], loud: 0 | 1 | 2, piece: boolean): Recipe =>
  kind === 'screw'
    ? { seconds: 0.4, peak: LOUD[loud], strikes: steel(0, PITCH.screw, 1, 0.09) }
    : { seconds: 0.2, peak: LOUD[loud], strikes: block(0, PITCH[kind] * (piece ? 1.28 : 1), 1, PITCH[kind]) };

/** Not more knocks than this in a tenth of a second: more of them are only noise. */
const MOST = 4;
let [last, many] = [0, 0];

/** Something has hit the table, or another piece. */
export function knock({ kind, hard, piece }: Hit): void {
  const now = performance.now();
  if (now - last > 100) [last, many] = [now, 0];
  if (many++ >= MOST) return;
  const loud = hard > 6.5 ? 2 : hard > 3 ? 1 : 0;
  play(knockName(kind, loud, piece), (rate) => cook(knockRecipe(kind, loud, piece), rate));
}
