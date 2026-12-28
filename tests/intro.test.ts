import { beforeAll, describe, expect, it } from 'vitest';
import { turned, type Spin } from '../src/chess2/flip/space.ts';
import { frameAt } from '../src/intro/film.ts';
import { GLYPHS } from '../src/intro/letters.ts';
import { paceOf } from '../src/intro/player.ts';
import { propsOfAll } from '../src/intro/props.ts';
import { watchAt } from '../src/intro/scenes/grump.ts';
import { blowsOf, scoreOf, storyAt } from '../src/intro/score.ts';
import { hz } from '../src/intro/sound/dsp.ts';
import { MOTIFS, TAIL, trackOf, type MotifName, type Track } from '../src/intro/sound/track.ts';
import { wavOf } from '../src/intro/sound/wav.ts';
import type { Frame } from '../src/intro/stage.ts';
import { seenAt } from '../src/intro/view.ts';

const LONG = scoreOf(true);
const SHORT = scoreOf(false);
const VERSIONS = [['long', LONG], ['short', SHORT]] as const;
/** A phone, a tablet, a monitor. */
const SHAPES = [['phone', 384 / 824], ['tablet', 3 / 4], ['monitor', 16 / 9]] as const;

/** From `from` on, always before `to`. */
const timesOf = (from: number, to: number, step: number): number[] => Array.from({ length: Math.ceil((to - from) / step - 1e-6) }, (_, i) => from + i * step);
const meshesOf = ({ shot, through, lens }: Frame): string[] =>
  [...shot.bodies, ...(shot.floor?.bodies ?? []), ...(through ? [...through.shot.bodies, ...(through.shot.floor?.bodies ?? []), ...through.hole, ...through.front] : []), ...(lens?.bodies ?? [])].map(({ mesh }) => mesh);

describe('the times of the intro', () => {
  it('lasts 13.3 seconds, and 12 before Chess 2 is found', () => {
    expect(LONG.end).toBeCloseTo(13.3, 6);
    expect(SHORT.end).toBeCloseTo(12, 6);
  });

  it.each(VERSIONS)('has everything in its order (%s)', (_, s) => {
    const order = [...s.ticks, s.gather, s.whole, s.open, ...s.words, s.clock[1], s.cover, s.heart, s.slam, s.turn, s.dive, s.back, s.dark, s.bolt, s.knock, ...s.motif, s.end];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(order.length);
  });

  it('is the same in both versions until the eye is in the sea', () => {
    const early = (s: typeof LONG) => [...s.ticks, s.gather, s.whole, s.open, ...s.words, ...s.clock, s.cover, s.heart, s.slam, s.turn, s.dive];
    expect(early(SHORT)).toEqual(early(LONG));
  });

  it('stops the watch at 2.13', () => {
    const [, stop] = LONG.clock;
    expect(watchAt(LONG, stop - 0.02)).toMatchObject({ stopped: false });
    for (const time of [stop + 0.001, LONG.cover]) {
      expect(watchAt(LONG, time).stopped).toBe(true);
      expect(watchAt(LONG, time).seconds.toFixed(2)).toBe('2.13');
    }
  });

  it.each(VERSIONS)('takes the moves back from the sea to the finished king (%s)', (_, s) => {
    const story = timesOf(s.back, s.dark, 1 / 120).map((time) => storyAt(s, time));
    expect(story[0]).toBeCloseTo(s.back, 6);
    expect(story.at(-1)).toBeLessThan(s.whole + 0.25);
    for (let i = 1; i < story.length; i++) expect(story[i]).toBeLessThan(story[i - 1] as number);
    expect(storyAt(s, s.back - 0.01)).toBeCloseTo(s.back - 0.01, 6);
  });
});

describe('the pictures of the intro', () => {
  let known: Set<string>;
  beforeAll(async () => {
    // The outline on the lathe is made anew for every picture.
    known = new Set([...(await propsOfAll()).map(({ name }) => name), 'lathe']);
  });

  it.each(VERSIONS)('uses only shapes that exist, letters among them (%s)', (_, s) => {
    for (const [, aspect] of SHAPES) {
      const missing = new Set(timesOf(0, s.end, 0.05).flatMap((time) => meshesOf(frameAt(s, time, aspect)).filter((mesh) => !known.has(mesh))));
      expect([...missing]).toEqual([]);
    }
  });

  it.each(VERSIONS)('flies on, also through the joints, and never backwards (%s)', (_, s) => {
    const joints = [s.open, s.cover, s.heart, s.dive];
    const step = 1 / 60;
    for (const [shape, aspect] of SHAPES) {
      const places = timesOf(0, s.back, step).map((time) => ({ time, z: frameAt(s, time, aspect).shot.view.eye[2] }));
      places.forEach(({ time, z }, i) => {
        const next = places[i + 1];
        // Behind a joint is another scene with places of its own.
        if (!next || joints.some((joint) => time < joint && next.time >= joint)) return;
        const near = joints.some((joint) => Math.abs(time - joint) < 0.15);
        expect((z - next.z) / step, `${shape} at ${time.toFixed(2)} s`).toBeGreaterThan(near ? 0.3 : 0);
      });
    }
  });

  it('does not name Chess 2 before the player has found it', () => {
    const isLetter = (mesh: string): boolean => /^(solid|flat) /.test(mesh);
    const inTheSea = (s: typeof LONG, aspect: number): string[] =>
      timesOf(s.turn, s.back, 0.05).flatMap((time) => {
        const { shot, through } = frameAt(s, time, aspect);
        return (time < s.dive ? (through?.shot.bodies ?? []) : shot.bodies).map(({ mesh }) => mesh).filter(isLetter);
      });
    for (const [, aspect] of SHAPES) {
      expect(inTheSea(SHORT, aspect)).toEqual([]);
      expect(new Set(inTheSea(LONG, aspect))).toEqual(new Set(['solid C', 'solid H', 'solid E', 'solid S', 'solid 2']));
    }
  });

  it.each([
    ['CHESS TRAINER', LONG.open + 0.22, LONG.open + 0.48],
    ['I HATE CHESS', (LONG.words[2] as number) + 0.05, LONG.clock[1] + 0.05],
    ['GENGHIS KHAN OPENING', LONG.cover + 0.55, LONG.heart - 0.65],
    ['THE ROOOOK!', LONG.heart + 0.7, LONG.turn - 0.06],
    ['CHESS 2', LONG.dive + 1, LONG.back],
  ])('shows every letter of %s as long as it is read, on every screen', (text, from, to) => {
    // Phones and tablets, upright and on their side, with the bars of a browser and without them, and monitors.
    for (const aspect of [0.46, 0.55, 9 / 16, 0.66, 0.75, 0.8, 4 / 3, 1.45, 16 / 9, 2.4]) {
      for (const time of timesOf(from, to, 0.05)) {
        const { view, bodies } = frameAt(LONG, time, aspect).shot;
        const letters = bodies.filter(({ mesh }) => mesh.startsWith('solid '));
        expect(letters.map(({ mesh }) => mesh.slice(6)).sort()).toEqual([...text.replaceAll(' ', '')].sort());
        const still: Readonly<Spin> = [0, 0, 0, 1];
        for (const { mesh, at, size = 1, spin = still } of letters) {
          const half = ((GLYPHS[mesh.slice(6)]?.wide ?? 0) / 200) * size;
          expect(half).toBeGreaterThan(0);
          for (const [x, y] of [[-half, 0], [half, 0], [-half, size], [half, size]] as const) {
            const by = turned(spin, [x, y, 0]);
            for (const place of seenAt(view.matrix, [at[0] + by[0], at[1] + by[1], at[2] + by[2]])) {
              expect(Math.abs(place - 0.5), `${mesh} at ${time.toFixed(2)} s, ${aspect.toFixed(2)}`).toBeLessThan(0.5);
            }
          }
        }
      }
    }
  });

  it('has one white flash, that of the lightning', () => {
    const flash = (time: number): number => frameAt(LONG, time, 1).finish?.flash?.much ?? 0;
    expect(flash(LONG.bolt)).toBeGreaterThan(0.8);
    for (const time of timesOf(0, LONG.bolt, 0.01)) expect(flash(time), `at ${time.toFixed(2)} s`).toBeLessThan(0.4);
  });

  it('gets dark while the moves are taken back, or the scenes would flicker', () => {
    for (const [, s] of VERSIONS) {
      const late = timesOf(s.back + 0.7 * (s.dark - s.back), s.dark, 0.01);
      for (const time of late) expect(frameAt(s, time, 1).finish?.dark ?? 0).toBeGreaterThan(0.55);
    }
  });
});

describe('the sound of the intro', () => {
  const tracks = {} as Record<MotifName, Track>;
  const scores = { bright: LONG, dark: SHORT };
  beforeAll(() => {
    tracks.bright = trackOf(LONG, 'bright');
    tracks.dark = trackOf(SHORT, 'dark');
  }, 60_000);

  const loudness = ({ left, right, rate }: Track, from: number, to: number): number => {
    let sum = 0;
    const [a, b] = [Math.max(0, Math.round(from * rate)), Math.min(left.length, Math.round(to * rate))];
    for (let i = a; i < b; i++) sum += ((left[i] as number) + (right[i] as number)) ** 2 / 4;
    return 10 * Math.log10(sum / Math.max(1, b - a) + 1e-12);
  };
  /** How loud one tone is. */
  const toneIn = ({ left, right, rate }: Track, note: number, from: number, to: number): number => {
    let [re, im] = [0, 0];
    const [a, b] = [Math.round(from * rate), Math.round(to * rate)];
    for (let i = a; i < b; i++) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a));
      const x = (((left[i] as number) + (right[i] as number)) / 2) * window;
      re += x * Math.cos((2 * Math.PI * note * i) / rate);
      im += x * Math.sin((2 * Math.PI * note * i) / rate);
    }
    return 10 * Math.log10((re * re + im * im) / (b - a) ** 2 + 1e-15);
  };

  describe.each(['bright', 'dark'] as const)('%s', (name) => {
    it('is as long as the picture and fades out after it', () => {
      const { left, right, rate } = tracks[name];
      expect(left.length / rate).toBeCloseTo(scores[name].end + TAIL, 2);
      expect(right.length).toBe(left.length);
      expect(loudness(tracks[name], left.length / rate - 0.02, left.length / rate)).toBeLessThan(-60);
    });

    it('is never too loud', () => {
      const { left, right } = tracks[name];
      let most = 0;
      for (const side of [left, right]) for (const x of side) most = Math.max(most, Math.abs(x));
      expect(most).toBeLessThan(0.98);
      expect(most).toBeGreaterThan(0.6);
    });

    it('has its blows where the picture changes, after a moment of silence', () => {
      const track = tracks[name];
      for (const moment of blowsOf(scores[name])) {
        const before = loudness(track, moment - 0.08, moment - 0.005);
        // It begins within 20 ms, and the order was 50.
        expect(loudness(track, moment, moment + 0.02), `at ${moment} s`).toBeGreaterThan(before + 25);
        expect(loudness(track, moment, moment + 0.12), `at ${moment} s`).toBeGreaterThan(-16);
      }
    });

    it('plays the five notes of its motif at their moments', () => {
      const track = tracks[name];
      const { motif } = scores[name];
      expect(MOTIFS[name]).toHaveLength(5);
      motif.forEach((moment, i) => {
        // The chord before it may ring with the note itself, but not with all of its overtones.
        const rises = [1, 2, 3].map((part) => {
          const tone = part * hz(MOTIFS[name][i] as string);
          return toneIn(track, tone, moment + 0.01, moment + 0.13) - toneIn(track, tone, moment - 0.13, moment - 0.01);
        });
        expect(Math.max(...rises), `note ${i + 1}`).toBeGreaterThan(10);
      });
    });
  });

  it('can be written as a file', () => {
    const track: Track = { left: Float32Array.of(0, 0.5, -1), right: Float32Array.of(0, -0.5, 1), rate: 48000 };
    const bytes = wavOf(track);
    const view = new DataView(bytes.buffer);
    expect(String.fromCharCode(...bytes.slice(0, 4), ...bytes.slice(8, 12))).toBe('RIFFWAVE');
    expect(view.getUint32(24, true)).toBe(48000);
    expect(bytes.length).toBe(44 + 3 * 4);
    expect(view.getInt16(44 + 4, true)).toBeGreaterThan(16000);
    expect(view.getInt16(44 + 8, true)).toBeLessThan(-32000);
  });
});

describe('the pace of the pictures', () => {
  it('says how many came in a second and in the worst half second', () => {
    const even = Array.from({ length: 121 }, (_, i) => (i * 1000) / 60);
    expect(paceOf(even)).toMatchObject({ pictures: 121 });
    expect(paceOf(even).mean).toBeCloseTo(60, 6);
    expect(paceOf(even).least).toBeCloseTo(60, 6);
    // One second at half the speed.
    const slow = [...even, ...Array.from({ length: 30 }, (_, i) => 2000 + ((i + 1) * 1000) / 30)];
    expect(paceOf(slow).mean).toBeCloseTo(50, 6);
    expect(paceOf(slow).least).toBeCloseTo(30, 6);
  });

  it('has nothing to say about nothing', () => {
    expect(paceOf([])).toEqual({ pictures: 0, mean: 0, least: 0 });
    expect(paceOf([5])).toEqual({ pictures: 1, mean: 0, least: 0 });
  });
});
