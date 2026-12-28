import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HEARD, LEVEL, openMusic, type Mood } from '../src/chess2/music/chess2-music.ts';
import { ALL_NOTES, BARS, BEAT, HUSH_BARS, MOTIFS, MOTIF_NAMES, SECTION_COUNT, hushOf, notesOf, orderOf, pitchOf, read, type Note } from '../src/chess2/music/score.ts';
import { nameOf, samplesOf } from '../src/chess2/music/voices.ts';
import { SEA_SOUND_NAMES, synthesiseSea } from '../src/chess2/sea/sounds.ts';
import { seededRandom } from '../shared/bot/policy.ts';
import { GAIN } from '../src/platform/sound.ts';

const RATE = 24_000;
const made = new Map<string, Float32Array>();
for (const note of ALL_NOTES) if (!made.has(nameOf(note))) made.set(nameOf(note), samplesOf(note, RATE));

/** All that is heard in a mood, one section after another. */
function mixed(mood: Mood): Float32Array {
  const long = mood === 'hush' ? HUSH_BARS * 4 : SECTION_COUNT * BARS * 4;
  const out = new Float32Array(Math.ceil((long * BEAT + 2) * RATE));
  for (const layer of HEARD[mood]) {
    const parts: (readonly Note[])[] = layer === 'hush' ? [hushOf('kraken')] : Array.from({ length: SECTION_COUNT }, (_, n) => notesOf(layer, n));
    parts.forEach((notes, n) => {
      for (const note of notes) {
        const start = Math.round((n * BARS * 4 + note.at) * BEAT * RATE);
        made.get(nameOf(note))?.forEach((sample, i) => (out[start + i] = (out[start + i] ?? 0) + sample * note.loud));
      }
    });
  }
  return out;
}

/** What the speaker of a phone leaves of it: next to nothing below 250 Hz. */
function onPhone(samples: Float32Array, rate: number): Float32Array {
  const keep = 1 / (1 + (2 * Math.PI * 250) / rate);
  let out = samples;
  for (let turn = 0; turn < 2; turn++) {
    let [last, before] = [0, 0];
    out = out.map((sample) => {
      last = keep * (last + sample - before);
      before = sample;
      return last;
    });
  }
  return out;
}

/** The loudest twentieth of a second. */
function loudest(samples: Float32Array, rate: number): number {
  const width = Math.round(0.05 * rate);
  let most = 0;
  for (let from = 0; from + width <= samples.length; from += width / 5) {
    let sum = 0;
    for (let i = from; i < from + width; i++) sum += (samples[i] ?? 0) ** 2;
    most = Math.max(most, sum / width);
  }
  return Math.sqrt(most);
}

/** The share of the energy above 2.5 kHz, by a slope of 24 dB an octave. */
function shrill(samples: Float32Array, rate: number): number {
  const keep = 1 / (1 + (2 * Math.PI * 2500) / rate);
  let high = samples;
  for (let turn = 0; turn < 4; turn++) {
    let [last, before] = [0, 0];
    high = high.map((sample) => {
      last = keep * (last + sample - before);
      before = sample;
      return last;
    });
  }
  const energy = (all: Float32Array) => all.reduce((sum, sample) => sum + sample * sample, 0);
  return energy(high) / energy(samples);
}

describe('the notes', () => {
  it('are read from a line', () => {
    expect(pitchOf('A4')).toBe(440);
    expect(pitchOf('C#5')).toBeCloseTo(554.37, 1);
    expect(() => pitchOf('H4')).toThrow('no such note');
    expect(read('whistle', 'A4 - - . . . D4+F4 .')).toMatchObject([{ at: 0, pitch: 440 }, { at: 3, pitch: pitchOf('D4') }, { at: 3, pitch: pitchOf('F4') }]);
    expect(read('whistle', 'A4 - - . . . . .')[0]?.held).toBeGreaterThan(1.4);
    expect(() => read('bass', 'A2 . .')).toThrow('3 steps');
  });

  it('fill their sections and do not run over them', () => {
    for (let section = 0; section < SECTION_COUNT; section++) {
      for (const layer of ['walk', 'marimba', 'whistle'] as const) {
        for (const { at, held } of notesOf(layer, section)) {
          expect(at).toBeGreaterThanOrEqual(0);
          expect(at + held).toBeLessThanOrEqual(BARS * 4 + 0.7);
        }
      }
      // Something walks in every bar.
      for (let bar = 0; bar < BARS; bar++) expect(notesOf('walk', section).some(({ at }) => Math.floor(at / 4) === bar)).toBe(true);
    }
  });

  it('have a motif of three to five notes for every trump, which waits for the second bar', () => {
    for (const name of MOTIF_NAMES) {
      expect(MOTIFS[name].length).toBeGreaterThanOrEqual(3);
      expect(MOTIFS[name].length).toBeLessThanOrEqual(5);
      expect(hushOf(name).filter(({ voice }) => voice === 'motif')).toMatchObject([{ at: 5 }]);
    }
    expect(hushOf().some(({ voice }) => voice === 'motif')).toBe(false);
  });

  it('come in an order that changes: every section in turn, none twice in a row', () => {
    const order = orderOf(seededRandom(7));
    const line = Array.from({ length: SECTION_COUNT * 30 }, () => order.next().value);
    for (let i = 1; i < line.length; i++) expect(line[i]).not.toBe(line[i - 1]);
    const rounds = Array.from({ length: 30 }, (_, n) => line.slice(n * SECTION_COUNT, (n + 1) * SECTION_COUNT));
    for (const round of rounds) expect(new Set(round).size).toBe(SECTION_COUNT);
    expect(new Set(rounds.map((round) => round.join())).size).toBeGreaterThan(5);
  });
});

describe('the instruments', () => {
  it.each([...made])('%s is clean', (_, samples) => {
    expect(samples.every(Number.isFinite)).toBe(true);
    expect(Math.abs(samples[0] ?? 1), 'no click at the start').toBeLessThan(0.02);
    expect(Math.abs(samples.at(-1) ?? 1), 'no click at the end').toBeLessThan(0.002);
    expect(Math.abs(samples.reduce((sum, sample) => sum + sample, 0) / samples.length), 'no push on the speaker').toBeLessThan(0.02);
  });

  it('take little memory', () => {
    const bytes = [...made.values()].reduce((sum, { length }) => sum + length * 4, 0);
    expect(made.size).toBeLessThan(80);
    expect(bytes).toBeLessThan(8_000_000);
  });
});

describe.each(['calm', 'foe', 'hush'] as const)('the mood "%s"', (mood) => {
  const samples = mixed(mood);

  it('is about four times quieter than the sounds, on the speaker of a phone', () => {
    const sounds = SEA_SOUND_NAMES.map((name) => loudest(onPhone(synthesiseSea(name, 48_000), 48_000), 48_000));
    const usual = sounds.reduce((sum, loud) => sum + loud, 0) / sounds.length;
    const share = (loudest(onPhone(samples, RATE), RATE) * LEVEL) / usual;
    expect(share).toBeGreaterThan(1 / 6);
    expect(share).toBeLessThan(1 / 3);
  });

  it('does not distort and has next to nothing above 2.5 kHz', () => {
    expect(samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0) * LEVEL * GAIN.loud).toBeLessThan(0.5);
    expect(shrill(samples, RATE)).toBeLessThan(0.01);
  });
});

// --- The player, on a clock of our own ------------------------------------------------------------

class FakeParam {
  value = 1;
  goals: { value: number; at: number }[] = [];
  setTargetAtTime(value: number, at: number) {
    this.goals.push({ value, at });
  }
  cancelScheduledValues() {}
}
class FakeNode {
  gain = new FakeParam();
  to: FakeNode | undefined;
  buffer: { duration: number } | undefined;
  onended: (() => void) | undefined;
  constructor(private audio: FakeAudio) {}
  connect(to: FakeNode) {
    this.to = to;
    return to;
  }
  disconnect() {}
  start(at: number) {
    this.audio.started.push({ at, node: this });
  }
}
class FakeAudio extends EventTarget {
  sampleRate = 48_000;
  currentTime = 0;
  state = 'running';
  destination = new FakeNode(this);
  started: { at: number; node: FakeNode }[] = [];
  createGain = () => new FakeNode(this);
  createBufferSource = () => new FakeNode(this);
  createBuffer = (_: number, length: number, rate: number) => ({ duration: length / rate, copyToChannel: () => undefined });
}

describe('the player', () => {
  /** Lets the clock go on, with the glances of the player at it. */
  const pass = (audio: FakeAudio, seconds: number) => {
    for (let i = 0; i < seconds / 0.35; i++) {
      audio.currentTime += 0.35;
      vi.advanceTimersByTime(350);
    }
  };
  /** What the knobs on the way to the speaker have been turned to, all together. */
  const loudOf = (node: FakeNode): number => {
    let loud = 1;
    for (let at: FakeNode | undefined = node.to; at?.to; at = at.to) loud *= at.gain.goals.at(-1)?.value ?? at.gain.value;
    return loud;
  };
  const open = () => {
    const audio = new FakeAudio();
    return { audio, music: openMusic(audio as unknown as AudioContext, 1, seededRandom(3)) };
  };
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('puts every note on the clock once and in time', () => {
    const { audio, music } = open();
    music.feel('calm');
    pass(audio, 60);
    const times = audio.started.map(({ at, node }) => `${at.toFixed(3)} ${node.buffer?.duration}`);
    expect(times.length).toBeGreaterThan(200);
    expect(new Set(times).size).toBe(times.length);
    expect(audio.started.every(({ at }) => at > 0)).toBe(true);
    music.stop();
    const before = audio.started.length;
    pass(audio, 5);
    expect(audio.started.length).toBe(before);
  });

  it('lets the marimba in and out without beginning again, and nothing sounds twice', () => {
    const { audio, music } = open();
    music.feel('calm');
    pass(audio, 5);
    for (const mood of ['foe', 'calm', 'foe', 'calm', 'foe'] as const) {
      music.feel(mood);
      pass(audio, 0.7);
    }
    pass(audio, 20);
    const times = audio.started.map(({ at, node }) => `${at.toFixed(3)} ${node.buffer?.duration} ${node.gain.value}`);
    // Two mallets may fall together, on two notes; never three.
    const most = Math.max(...[...new Set(times)].map((time) => times.filter((other) => other === time).length));
    expect(most).toBeLessThanOrEqual(2);
  });

  it('falls silent but for the low reed and the drum when something is about to strike', () => {
    const { audio, music } = open();
    music.feel('foe');
    pass(audio, 10);
    const walking = audio.started.slice();
    music.feel('hush', 'kraken');
    expect(walking.every(({ node }) => loudOf(node) === 0)).toBe(true);
    pass(audio, 10);
    const hush = audio.started.slice(walking.length);
    expect(hush.length / 10, 'near silence').toBeLessThan(2);
    expect(hush.some(({ node }) => (node.buffer?.duration ?? 0) > 2), 'the motif').toBe(true);
    expect(hush.every(({ node }) => loudOf(node) > 0)).toBe(true);
    music.feel('calm');
    expect(hush.every(({ node }) => loudOf(node) === 0)).toBe(true);
  });

  it('leaves out what is late, and rests while the speaker sleeps', () => {
    const { audio, music } = open();
    music.feel('calm');
    pass(audio, 2);
    // The page was busy for ten seconds.
    audio.currentTime += 10;
    const before = audio.started.length;
    vi.advanceTimersByTime(350);
    expect(audio.started.slice(before).every(({ at }) => at > audio.currentTime)).toBe(true);
    expect(audio.started.length - before).toBeLessThan(20);
    audio.state = 'suspended';
    audio.dispatchEvent(new Event('statechange'));
    const asleep = audio.started.length;
    vi.advanceTimersByTime(20_000);
    expect(audio.started.length).toBe(asleep);
    audio.state = 'running';
    audio.dispatchEvent(new Event('statechange'));
    pass(audio, 3);
    expect(audio.started.length).toBeGreaterThan(asleep);
  });
});
