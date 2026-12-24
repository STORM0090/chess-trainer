import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Square } from 'chess.js';
import { moveEffect } from '../src/core/move-sound';
import { BADGE_SOUND_NAMES, SOUND_NAMES, synthesise, type SoundName } from '../src/core/sound-synthesis';
import { synthesiseWinter, WINTER_SOUND_NAMES } from '../src/core/winter-sounds';
import { GAIN } from '../src/platform/sound';

const START = new Chess().fen();

/** The effect of `san` played after `before`, a list of moves or a FEN. */
function effectOf(before: string, san: string) {
  const chess = before.includes('/') ? new Chess(before) : new Chess();
  if (!before.includes('/')) for (const move of before.split(' ').filter(Boolean)) chess.move(move);
  const fen = chess.fen();
  const move = chess.move(san);
  return moveEffect(fen, chess.fen(), [move.from, move.to]);
}

describe('the sound of a move', () => {
  it.each([
    ['a quiet move', '', 'e4', 'move', false],
    ['a capture', 'e4 d5', 'exd5', 'capture', true],
    ['en passant', 'e4 a6 e5 d5', 'exd6', 'capture', true],
    ['castling short', 'e4 e5 Nf3 Nc6 Bc4 Bc5', 'O-O', 'castle', false],
    ['castling long', 'd4 d5 Nc3 Nc6 Bf4 Bf5 Qd2 Qd7', 'O-O-O', 'castle', false],
    ['a check', 'e4 f5', 'Qh5+', 'check', false],
    ['a mate', 'f3 e5 g4', 'Qh4#', 'mate', false],
    ['a promotion', '8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a8=N', 'promotion', false],
    ['a promotion with check', '7k/P7/8/8/8/8/8/K7 w - - 0 1', 'a8=Q+', 'check', false],
    ['a promotion that takes', '1r6/P6k/8/8/8/8/8/K7 w - - 0 1', 'axb8=N', 'promotion', true],
  ])('%s', (_name, before, san, sound, capture) => {
    expect(effectOf(before, san)).toEqual({ sound, capture });
  });

  it('a capture with check is a check that still counts as a capture', () => {
    expect(effectOf('e4 e5 Qh5 Nc6 Bc4 g6', 'Qxe5+')).toEqual({ sound: 'check', capture: true });
  });

  it('silence for everything that is not one move forward', () => {
    const chess = new Chess();
    chess.move('e4');
    const one = chess.fen();
    chess.move('e5');
    const two = chess.fen();
    const last: [Square, Square] = ['e7', 'e5'];
    expect(moveEffect(two, two, last), 'the same position').toBeUndefined();
    expect(moveEffect(two, one, ['e2', 'e4']), 'a step back').toBeUndefined();
    expect(moveEffect(START, two, last), 'a jump over two moves').toBeUndefined();
    expect(moveEffect(two, START, undefined), 'a new game').toBeUndefined();
    expect(moveEffect(one, two, undefined), 'no last move').toBeUndefined();
  });
});

describe('the synthesised sounds', () => {
  const RATE = 48_000;

  const ALL = [...SOUND_NAMES, ...BADGE_SOUND_NAMES];

  it.each(ALL)('%s is clean', (name) => {
    const samples = synthesise(name, RATE);
    let peak = 0;
    let sum = 0;
    for (const sample of samples) {
      if (!Number.isFinite(sample)) throw new Error('not a number');
      peak = Math.max(peak, Math.abs(sample));
      sum += sample;
    }
    expect(peak, 'audible').toBeGreaterThan(0.1);
    expect(peak * GAIN.loud, 'never clipped').toBeLessThan(0.8);
    expect(Math.abs(sum / samples.length), 'no constant push on the speaker').toBeLessThan(0.01);
    expect(Math.abs(samples[0] ?? 1), 'no click at the start').toBeLessThan(0.02);
    expect(Math.abs(samples.at(-1) ?? 1), 'no click at the end').toBeLessThan(0.001);
    expect(samples.length / RATE).toBeLessThanOrEqual(1.6);
  });

  /** Loudness of the loudest 50 ms, in decibels. */
  const loudness = (name: SoundName) => {
    const samples = synthesise(name, RATE);
    const width = 0.05 * RATE;
    let most = 0;
    for (let from = 0; from + width <= samples.length; from += width / 10) {
      most = Math.max(most, samples.subarray(from, from + width).reduce((sum, sample) => sum + sample * sample, 0) / width);
    }
    return 10 * Math.log10(most);
  };

  it('moves are the quietest, the rest only a little louder', () => {
    for (const name of ALL) {
      const frequent = name === 'move' || name === 'capture' || name === 'castle';
      expect(loudness(name), name).toBeGreaterThan(frequent ? -27 : -24);
      expect(loudness(name), name).toBeLessThan(frequent ? -24.5 : -22);
    }
  });

  it.each(ALL)('%s has no click: next to nothing above 2.5 kHz', (name) => {
    const samples = synthesise(name, RATE);
    // The difference of neighbours grows with the frequency: a pure tone of 2.5 kHz gives 0.33.
    let steps = 0;
    let all = 0;
    for (let i = 1; i < samples.length; i++) {
      steps += ((samples[i] ?? 0) - (samples[i - 1] ?? 0)) ** 2;
      all += (samples[i] ?? 0) ** 2;
    }
    expect(Math.sqrt(steps / all)).toBeLessThan(0.12);
  });

  it('every sound has a length of its own: the browser tests know them by it', () => {
    const lengths = ALL.map((name) => (synthesise(name, RATE).length / RATE).toFixed(2));
    expect(new Set(lengths).size).toBe(ALL.length);
  });

  it('a move is short and starts at once', () => {
    const samples = synthesise('move', RATE);
    const loud = (from: number, to: number) =>
      Math.max(...Array.from(samples.subarray(Math.round(from * RATE), Math.round(to * RATE)), Math.abs));
    expect(loud(0, 0.012)).toBeGreaterThan(0.12);
    expect(loud(0.15, 0.2)).toBeLessThan(0.01);
  });

  /** The loudest sample, and how much of the sound is high: the difference of neighbours. */
  const measure = (samples: Float32Array) => {
    let [peak, steps, all] = [0, 0, 0];
    samples.forEach((sample, i) => {
      peak = Math.max(peak, Math.abs(sample));
      steps += (sample - (samples[i - 1] ?? 0)) ** 2;
      all += sample ** 2;
    });
    return { peak, high: Math.sqrt(steps / all) };
  };

  it.each(WINTER_SOUND_NAMES)('the winter: %s is clean, quieter than a move, and has a length of its own', (name) => {
    const samples = synthesiseWinter(name, RATE);
    expect(samples.every(Number.isFinite)).toBe(true);
    const { peak } = measure(samples);
    expect(peak).toBeLessThan(measure(synthesise('move', RATE)).peak * 0.7);
    expect(Math.abs(samples[0] ?? 1), 'no click at the start').toBeLessThan(0.001);
    expect(Math.abs(samples.at(-1) ?? 1), 'no click at the end').toBeLessThan(0.001);
    expect(samples).toEqual(synthesiseWinter(name, RATE));
    const length = (samples.length / RATE).toFixed(2);
    expect(ALL.map((other) => (synthesise(other, RATE).length / RATE).toFixed(2))).not.toContain(length);
  });

  it('the winter: the crunch is as dull as the other sounds, the bells are far away', () => {
    expect(measure(synthesiseWinter('crunch', RATE)).high).toBeLessThan(0.15);
    // A fifth of the knock of a move, and still there with the volume "тихо".
    const bells = measure(synthesiseWinter('bells', RATE)).peak;
    expect(bells).toBeLessThanOrEqual(0.16 / 5 + 0.001);
    expect(bells * GAIN.quiet).toBeGreaterThan(0.01);
  });

  it('is the same every time and on every sample rate of about the same length', () => {
    expect(synthesise('capture', RATE)).toEqual(synthesise('capture', RATE));
    expect(synthesise('capture', 44_100).length / 44_100).toBeCloseTo(synthesise('capture', RATE).length / RATE, 3);
  });
});
