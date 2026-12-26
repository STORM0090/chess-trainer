import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { BOARD, bodyAt, createWorld, footOf, scatter, TABLE, type Kind } from '../src/chess2/flip/bodies.ts';
import { answerTo, LOST } from '../src/chess2/flip/lost.ts';
import { STRAIGHT, taken, turned } from '../src/chess2/flip/space.ts';
import { FLIP_SOUND_NAMES, knockRecipe, synthesiseFlip } from '../src/chess2/flip/noises.ts';
import { cook } from '../src/core/sound-synthesis.ts';
import { GAIN } from '../src/platform/sound.ts';
import { windingOf } from '../src/chess2/flip/winding.ts';
import { BLADE, boardAt, drawn, pace, placeOfBoard, placeOfSea, RISES, SLAMS, swordAt, STICKS } from '../src/chess2/flip/times.ts';
import { menOf, spotOf } from '../src/ui/board3d/men.ts';

describe('the position that is lost', () => {
  const start = new Chess(LOST);
  const moves = start.moves({ verbose: true });

  it('lets the king go where he likes, and castle', () => {
    const own = moves.filter(({ piece }) => piece === 'k').map(({ san }) => san);
    expect(own).toEqual(expect.arrayContaining(['O-O', 'Kf1', 'Kd2']));
  });

  it.each(moves.map(({ san }) => san))('%s is answered by mate', (san) => {
    const game = new Chess(LOST);
    game.move(san);
    const answer = answerTo(game);
    expect(answer).toBeDefined();
    if (answer) game.move(answer);
    expect(game.isCheckmate()).toBe(true);
    // The mated king has no move: the secret can take none away.
    expect(game.moves()).toEqual([]);
  });

  it('has every piece that the sea map calls', () => {
    const men = LOST.split(' ')[0] ?? '';
    for (const letter of 'KQRBNPkqrbnp') expect(men).toContain(letter);
  });
});

describe('the fall of the pieces', () => {
  /** Throws all men of a position and waits until they lie. */
  const fall = (fen: string, seed: number) => {
    const bodies = menOf(fen, undefined)
      .filter(({ kind, white }) => kind !== 'k' || !white)
      .map(({ kind, square }) => {
        const [x, z] = spotOf(square, false);
        return bodyAt(kind, [x, 0, z], STRAIGHT);
      });
    const world = createWorld(bodies);
    scatter(bodies, seed);
    let [seconds, hits] = [0, 0];
    while (seconds < 6 && !(world.still && seconds > SLAMS)) {
      world.fence = seconds < RISES + 0.4 ? 'none' : seconds < SLAMS ? 'comes' : 'lies';
      hits += world.step(1 / 60).length;
      seconds += 1 / 60;
    }
    return { world, seconds, hits };
  };

  it.each([1, 2, 3, 4, 5, 6])('ends beside the board, on the table and soon (%i)', (seed) => {
    const { world, seconds, hits } = fall(seed % 2 ? LOST : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', seed);
    expect(world.still).toBe(true);
    expect(seconds).toBeLessThan(4.5);
    expect(hits, 'it is heard').toBeGreaterThan(40);
    for (const body of world.bodies) {
      const [x, y, z] = body.at;
      expect(Number.isFinite(x + y + z)).toBe(true);
      expect(y, 'on the table').toBeGreaterThan(TABLE + 0.05);
      expect(y, 'and not on another one').toBeLessThan(TABLE + 1.3);
      expect(Math.max(Math.abs(x), Math.abs(z)), 'beside the board').toBeGreaterThan(BOARD - 0.1);
      expect(footOf(body)[1]).toBeGreaterThan(TABLE - 0.05);
    }
  });

  it('is the same every time', () => {
    const [a, b] = [fall(LOST, 3), fall(LOST, 3)];
    expect(a.world.bodies).toEqual(b.world.bodies);
  });

  it('a screw comes to rest too', () => {
    const screw = bodyAt('screw' satisfies Kind, [4.2, 0.4, 4.2], STRAIGHT);
    screw.speed = [1, 5, 4];
    screw.whirl = [9, 3, 2];
    const world = createWorld([screw]);
    for (let i = 0; i < 400; i++) world.step(1 / 60);
    expect(world.still).toBe(true);
    expect(screw.at[1]).toBeGreaterThan(TABLE);
  });
});

describe('the board that is turned over', () => {
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [0, -0.3].map((y): [number, number, number] => [x * BOARD, y, z * BOARD])));

  it('never goes through the table', () => {
    for (let t = 0; t < 2; t += 0.01) {
      const place = placeOfBoard(boardAt(t));
      for (const corner of corners) expect(taken(place, corner)[1], `after ${t.toFixed(2)} s`).toBeGreaterThan(TABLE - 0.02);
    }
  });

  it('shows the chessboard first and the sea at last, the right way round and at the same height', () => {
    expect(taken(placeOfBoard(boardAt(0)), [1, 0, 2])).toEqual([1, 0, 2]);
    const [x, y, z] = taken(placeOfSea(boardAt(3)), [1, 0, 2]);
    expect([x, y, z].map((value) => Math.round(value * 1e6) / 1e6)).toEqual([1, 0, 2]);
    // In the middle of the way the player looks at the sea, not at the back of it.
    const wall = placeOfSea(boardAt(0.68));
    expect(wall[6] ?? 0, 'the sea looks at the player').toBeGreaterThan(0.6);
  });

  it('moves without a jump', () => {
    for (let t = 0; t < 2; t += 0.004) {
      const [a, b] = [boardAt(t), boardAt(t + 0.004)];
      expect(Math.abs(b.lift - a.lift), `after ${t.toFixed(2)} s`).toBeLessThan(0.35);
      expect(Math.abs(b.angle - a.angle)).toBeLessThan(0.03);
    }
  });

  it('time never stands still', () => {
    for (let t = 0; t < 5; t += 0.01) expect(pace(t)).toBeGreaterThan(0.25);
  });
});

describe('the king in the stone', () => {
  it('is stuck at first, comes out at last, and never goes back while the finger goes on', () => {
    expect(drawn(0)).toBe(0);
    expect(drawn(0.1)).toBeLessThan(0.04);
    expect(drawn(1)).toBeCloseTo(1);
    for (let p = 0; p < 1; p += 0.01) expect(drawn(p + 0.01)).toBeGreaterThan(drawn(p) - 0.002);
  });

  it('comes back from the sky onto his castle and stands straight there', () => {
    expect(swordAt(0, [1, 2], [-3, 3]).at).toEqual([1, BLADE, 2]);
    const { at, spin } = swordAt(STICKS + 3, [1, 2], [-3, 3]);
    expect(at.map((value) => Math.round(value * 1e4) / 1e4)).toEqual([-3, 0, 3]);
    expect(turned(spin, [0, 1, 0])[1]).toBeCloseTo(1, 4);
  });
});

describe('the finger that goes round', () => {
  /** Goes on a circle around a place, `turns` with the clock, while the screw is somewhere else. */
  const round = (turns: number, radius: number, screw: [number, number] = [0, 0], drift = 0): number => {
    const at = (i: number): [number, number] => [radius * Math.cos((i / 40) * 2 * Math.PI), radius * Math.sin((i / 40) * 2 * Math.PI)];
    const winding = windingOf(...at(0));
    let sum = 0;
    for (let i = 1; i <= Math.abs(turns) * 40; i++) sum += winding(...at(i * Math.sign(turns)), screw[0] + drift * i, screw[1] - drift * i);
    return sum;
  };

  it('turns the screw as far as it goes, in both directions', () => {
    expect(round(-1.25, 26)).toBeCloseTo(-1.25, 0);
    expect(round(1, 26)).toBeCloseTo(1, 0);
  });
  it('need not go around the screw itself', () => expect(round(-1, 20, [60, 40])).toBeLessThan(-0.8));
  it('does not mind that the screw moves away under it', () => expect(round(-1, 24, [0, 0], 1.5)).toBeLessThan(-0.8));
  it('a finger that trembles does nothing', () => {
    const winding = windingOf(30, 0);
    let sum = 0;
    for (let i = 0; i < 50; i++) sum += winding(30 + 2 * (i % 2), 2 * (i % 3), 0, 0);
    expect(sum).toBe(0);
  });
});

describe('the sounds', () => {
  const RATE = 48_000;
  const loudest = (samples: ArrayLike<number>): number => Array.from(samples).reduce((most, value) => Math.max(most, Math.abs(value)), 0);

  it.each(FLIP_SOUND_NAMES)('%s is heard on a phone, does not distort, and does not click', (name) => {
    const samples = synthesiseFlip(name, RATE);
    expect(loudest(samples)).toBeGreaterThan(0.08);
    expect(loudest(samples) * GAIN.loud).toBeLessThan(0.8);
    expect(Math.abs(samples[0] ?? 1)).toBeLessThan(0.01);
    expect(loudest(samples.slice(-64))).toBeLessThan(0.01);
  });

  it.each(FLIP_SOUND_NAMES)('%s is as loud as the other sounds, and not shrill', (name) => {
    const samples = synthesiseFlip(name, RATE);
    const width = 0.05 * RATE;
    let [most, steps, all] = [0, 0, 0];
    for (let from = 0; from + width <= samples.length; from += width / 10) {
      most = Math.max(most, samples.subarray(from, from + width).reduce((sum, sample) => sum + sample * sample, 0) / width);
    }
    for (let i = 1; i < samples.length; i++) {
      steps += ((samples[i] ?? 0) - (samples[i - 1] ?? 0)) ** 2;
      all += (samples[i] ?? 0) ** 2;
    }
    expect(10 * Math.log10(most)).toBeGreaterThan(-30.5);
    expect(10 * Math.log10(most)).toBeLessThan(-18);
    expect(Math.sqrt(steps / all)).toBeLessThan(0.23);
  });

  it('four hard knocks at once and the board that comes down do not distort at the usual level', () => {
    const knock = loudest(cook(knockRecipe('k', 2, false), RATE));
    expect(4 * knock * GAIN.normal).toBeLessThan(0.9);
    expect(loudest(cook(knockRecipe('p', 0, false), RATE))).toBeLessThan(knock / 2);
  });
});
