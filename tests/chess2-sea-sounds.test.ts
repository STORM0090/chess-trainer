import { describe, expect, it } from 'vitest';
import { SEA_SOUND_NAMES, synthesiseSea } from '../src/chess2/sea/sounds.ts';
import { GAIN } from '../src/platform/sound.ts';

const RATE = 48_000;

describe.each(SEA_SOUND_NAMES)('the sound of the sea: %s', (name) => {
  const samples = synthesiseSea(name, RATE);

  it('is clean', () => {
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

  it('is about as loud as the sounds of the trainer', () => {
    const width = 0.05 * RATE;
    let most = 0;
    for (let from = 0; from + width <= samples.length; from += width / 10) {
      most = Math.max(most, samples.subarray(from, from + width).reduce((sum, sample) => sum + sample * sample, 0) / width);
    }
    // Teeth chatter softly: the player is not to be frightened as well.
    expect(10 * Math.log10(most)).toBeGreaterThan(name === 'teeth' ? -33 : -29);
    expect(10 * Math.log10(most)).toBeLessThan(-18);
  });

  it('has next to nothing above 2.5 kHz', () => {
    let steps = 0;
    let all = 0;
    for (let i = 1; i < samples.length; i++) {
      steps += ((samples[i] ?? 0) - (samples[i - 1] ?? 0)) ** 2;
      all += (samples[i] ?? 0) ** 2;
    }
    expect(Math.sqrt(steps / all)).toBeLessThan(0.2);
  });
});

it('every sound has a length of its own: the browser tests know them by it', () => {
  const lengths = SEA_SOUND_NAMES.map((name) => (synthesiseSea(name, RATE).length / RATE).toFixed(2));
  expect(new Set(lengths).size).toBe(SEA_SOUND_NAMES.length);
});
