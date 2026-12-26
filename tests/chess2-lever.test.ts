import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { createGrip, GIVES, strained } from '../src/chess2/lever/grip.ts';
import { ballAt } from '../src/chess2/lever/picture.ts';
import { LEVER_SOUND_NAMES, synthesiseLever } from '../src/chess2/lever/sounds.ts';
import { isKingStuck } from '../src/chess2/lever/stuck.ts';
import { CLOSES_MS, closing, hopOf, LANDS_MS, LOOSE_MS, opening, OPENS_MS, STANDS, tilted, TREMBLES_MS, unrest, type Pose } from '../src/chess2/lever/times.ts';
import { GAIN } from '../src/platform/sound.ts';

const looks = import.meta.glob<string>('../src/chess2/look.css', { eager: true, query: '?raw', import: 'default' });

/** Pulls and lets go; returns every place of the lever, one for each picture. */
function played(act: (grip: ReturnType<typeof createGrip>, ms: number) => void, ms = 2000, frame = 16) {
  let given = 0;
  const grip = createGrip(() => given++);
  const places: number[] = [];
  for (let now = 0; now <= ms; now += frame) {
    act(grip, now);
    places.push(grip.step(now));
  }
  return { places, last: places.at(-1) ?? -1, given, grip };
}

describe('the king over the lever', () => {
  const after = (...moves: string[]) => {
    const chess = new Chess();
    for (const move of moves) chess.move(move);
    return chess.fen();
  };

  it('is there at the start of a game, for both sides and whoever is to move', () => {
    for (const color of ['w', 'b'] as const) {
      expect(isKingStuck(after(), color)).toBe(true);
      expect(isKingStuck(after('Nf3'), color)).toBe(true);
    }
    expect(isKingStuck(after('e4'), 'b')).toBe(true);
  });

  it('is not there when the king can castle or step, in his own turn or before it', () => {
    const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'];
    expect(isKingStuck(after(...moves), 'w')).toBe(false);
    expect(isKingStuck(after(...moves, 'Nf6'), 'w')).toBe(false);
    expect(isKingStuck(after(...moves), 'b')).toBe(false);
    // Castling and the step beside it are all he has.
    const castles = 'rnbqk2r/ppppppbp/5np1/8/8/5NP1/PPPPPPBP/RNBQK2R';
    for (const turn of ['w', 'b']) {
      expect(isKingStuck(`${castles} ${turn} KQkq - 4 4`, 'w')).toBe(false);
      expect(isKingStuck(`${castles} ${turn} KQkq - 4 4`, 'b')).toBe(false);
    }
  });

  it('counts legal moves only, and may be asked while the other king is in check', () => {
    // The queen looks at d2 too.
    expect(isKingStuck(after('d3', 'c5', 'a3', 'Qa5+'), 'w')).toBe(true);
    expect(isKingStuck(after('Nc3', 'a6', 'Nd5', 'a5', 'Nxc7+'), 'w')).toBe(true);
    expect(isKingStuck(after('e4', 'e5', 'Bc4', 'a6', 'Bxf7+'), 'w')).toBe(false);
  });
});

describe('the feel of the lever', () => {
  it('follows the finger at first, and resists more and more after that', () => {
    expect(strained(0.3)).toBe(0.3);
    let before = 0;
    for (let share = 0; share < GIVES; share += 0.01) {
      const at = strained(share);
      expect(at).toBeGreaterThanOrEqual(before);
      expect(at).toBeLessThanOrEqual(share + 1e-9);
      before = at;
    }
    expect(strained(GIVES - 0.01)).toBeLessThan(0.55);
    expect(strained(-3)).toBeGreaterThanOrEqual(-0.05);
  });

  it('gives way once, and goes to its end by itself', () => {
    const { last, given, grip } = played((grip, now) => {
      if (now === 0) grip.hold(true);
      if (now <= 480) grip.pull(now / 480);
      if (now === 496) grip.hold(false);
    });
    expect(given).toBe(1);
    expect(last).toBeCloseTo(1, 2);
    expect(grip.still).toBe(true);
  });

  it('goes back when the finger lets it go halfway', () => {
    const { places, last, given, grip } = played((grip, now) => {
      if (now === 0) grip.hold(true);
      if (now <= 480) grip.pull((0.6 * now) / 480);
      if (now === 496) grip.hold(false);
    });
    expect(Math.max(...places)).toBeGreaterThan(0.4);
    expect(given).toBe(0);
    expect(last).toBe(0);
    expect(grip.still).toBe(true);
  });

  it('a tap only shakes it', () => {
    const { places, last, given } = played((grip, now) => now === 0 && grip.nudge());
    expect(Math.max(...places)).toBeGreaterThan(0.05);
    expect(Math.max(...places)).toBeLessThan(0.4);
    expect(given).toBe(0);
    expect(last).toBe(0);
  });

  it('stays in its slot when the pictures come late', () => {
    const { places } = played((grip) => (grip.hold(true), grip.pull(1)), 3000, 300);
    for (const at of places) expect(Math.abs(at - 0.5)).toBeLessThan(0.7);
  });
});

describe('the fall of the king', () => {
  /** The largest step between two moments that are 4 ms apart, for each number of a pose. */
  function jumps(pose: (ms: number) => Pose, end: number): number {
    let most = 0;
    for (let ms = 4; ms <= end; ms += 4) {
      const [a, b] = [pose(ms - 4), pose(ms)];
      for (const key of ['lean', 'fallen', 'hatch', 'rise', 'lever'] as const) most = Math.max(most, Math.abs(a[key] - b[key]));
    }
    return most;
  }
  const held: Pose = { ...STANDS, lean: -0.4, side: -1 };

  it('trembles before he gives way, never far', () => {
    expect(unrest(TREMBLES_MS - 1)).toBe(0);
    for (let held = 0; held < 5000; held += 7) expect(Math.abs(unrest(held))).toBeLessThan(0.13);
    const swings = Array.from({ length: 100 }, (_, i) => unrest(LOOSE_MS + i * 20));
    expect(Math.max(...swings)).toBeGreaterThan(0.1);
    expect(Math.min(...swings)).toBeLessThan(-0.1);
  });

  it('first he lies, then the hatch opens, then the lever comes', () => {
    expect(opening(0, held)).toMatchObject({ fallen: 0, hatch: 0, rise: 0, side: -1 });
    expect(opening(LANDS_MS, held)).toMatchObject({ hatch: 0, rise: 0 });
    expect(opening(LANDS_MS, held).fallen).toBeCloseTo(1, 5);
    expect(opening(OPENS_MS, held)).toMatchObject({ fallen: 1, hatch: 1, rise: 1, lever: 0 });
    expect(jumps((ms) => opening(ms, held), OPENS_MS)).toBeLessThan(0.07);
  });

  it('falls from where the finger has pushed him, to that side', () => {
    let before = tilted(held, 1.6);
    expect(before).toBe(-0.4);
    for (let ms = 0; ms <= LANDS_MS; ms += 4) {
      const now = tilted(opening(ms, held), 1.6);
      expect(now).toBeLessThanOrEqual(before + 0.03);
      before = now;
    }
    expect(before).toBeCloseTo(-1.6, 5);
  });

  it('everything goes back in the other order', () => {
    const open = { ...opening(OPENS_MS, held), lever: 0.3 };
    expect(closing(0, open)).toMatchObject({ fallen: 1, hatch: 1, rise: 1, lever: 0.3, side: -1 });
    for (let ms = 0; ms <= CLOSES_MS; ms += 4) {
      const { rise, hatch, fallen } = closing(ms, open);
      if (hatch < 1) expect(rise).toBe(0);
      if (fallen < 1) expect(hatch).toBe(0);
    }
    const end = closing(CLOSES_MS, open);
    expect(tilted(end, 1.6)).toBeCloseTo(0, 9);
    expect(end).toMatchObject({ hatch: 0, rise: 0, lever: 0 });
    expect(jumps((ms) => closing(ms, open), CLOSES_MS)).toBeLessThan(0.07);
  });

  it('the pieces hop one after the other, and all stand again before the page changes', () => {
    expect(hopOf(undefined, 0)).toBe(0);
    expect(hopOf(150, 0)).toBeGreaterThan(0.3);
    expect(hopOf(150, 7)).toBe(0);
    expect(hopOf(950, Math.hypot(7, 7))).toBe(0);
  });
});

it('the ball of the drawing goes down all the way, and comes nearer', () => {
  let before = ballAt(0);
  expect(before.y).toBeLessThan(-80);
  for (let lever = 0.05; lever <= 1; lever += 0.05) {
    const now = ballAt(lever);
    expect(now.y).toBeGreaterThan(before.y);
    before = now;
  }
  expect(before.y).toBeGreaterThan(20);
  expect(ballAt(0.7).near).toBeGreaterThan(ballAt(0).near);
});

describe('the look of Chess 2', () => {
  const css = looks['../src/chess2/look.css'] ?? '';
  const [light = '', dark = ''] = [...css.matchAll(/:root\[data-world='chess2'\] \{([^}]*)\}/g)].map((match) => match[1] ?? '');
  const colours = (rule: string) => new Map([...rule.matchAll(/(--[\w-]+): (#[0-9a-f]{6});/g)].map((match) => [match[1] ?? '', match[2] ?? '']));
  const lightOf = (hex: string): number => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
      const part = parseInt(hex.slice(at, at + 2), 16) / 255;
      return part > 0.04045 ? ((part + 0.055) / 1.055) ** 2.4 : part / 12.92;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  /** The contrast of WCAG. */
  const contrast = (a = '#000000', b = '#000000'): number => {
    const [one, two] = [lightOf(a), lightOf(b)];
    return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
  };

  it.each([['light', light], ['dark', dark]])('%s: every text is easy to read', (_, rule) => {
    const own = colours(rule);
    expect(own.size).toBe(12);
    for (const text of ['--text', '--muted', '--ok', '--warn', '--bad']) {
      for (const ground of ['--bg', '--surface']) expect(contrast(own.get(text), own.get(ground)), `${text} on ${ground}`).toBeGreaterThan(6);
    }
    expect(contrast(own.get('--accent-text'), own.get('--accent')), 'a main button').toBeGreaterThan(5.5);
    expect(contrast(own.get('--header-text'), own.get('--header')), 'the header').toBeGreaterThan(6);
    // Links, and the frame of what is chosen.
    expect(contrast(own.get('--accent'), own.get('--surface')), 'a link').toBeGreaterThan(5.5);
  });
});

describe.each(LEVER_SOUND_NAMES)('the sound of the lever: %s', (name) => {
  const RATE = 48_000;
  const samples = synthesiseLever(name, RATE);

  it('is clean and about as loud as the sounds of the trainer', () => {
    let [peak, sum, steps, all] = [0, 0, 0, 0];
    samples.forEach((sample, i) => {
      if (!Number.isFinite(sample)) throw new Error('not a number');
      peak = Math.max(peak, Math.abs(sample));
      sum += sample;
      steps += i === 0 ? 0 : (sample - (samples[i - 1] ?? 0)) ** 2;
      all += sample ** 2;
    });
    expect(peak, 'audible').toBeGreaterThan(0.1);
    expect(peak * GAIN.loud, 'never clipped').toBeLessThan(0.8);
    expect(Math.abs(sum / samples.length), 'no constant push on the speaker').toBeLessThan(0.01);
    expect(Math.abs(samples[0] ?? 1), 'no click at the start').toBeLessThan(0.02);
    expect(Math.abs(samples.at(-1) ?? 1), 'no click at the end').toBeLessThan(0.001);
    expect(samples.length / RATE).toBeLessThanOrEqual(1.6);
    expect(Math.sqrt(steps / all), 'next to nothing above 2.5 kHz').toBeLessThan(0.2);
    const width = 0.05 * RATE;
    let most = 0;
    for (let from = 0; from + width <= samples.length; from += width / 10) {
      most = Math.max(most, samples.subarray(from, from + width).reduce((sum, sample) => sum + sample * sample, 0) / width);
    }
    expect(10 * Math.log10(most)).toBeGreaterThan(-29);
    expect(10 * Math.log10(most)).toBeLessThan(-18);
  });

  it('has a length of its own', () => {
    const lengths = LEVER_SOUND_NAMES.map((one) => synthesiseLever(one, RATE).length);
    expect(lengths.filter((length) => length === samples.length)).toHaveLength(1);
  });
});
