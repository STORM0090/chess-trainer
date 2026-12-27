// The small parts of which the sound of the intro is made: filters, a string, a room, a limiter. Only numbers,
// no files and no Web Audio: the same samples come out in the app, in a worker and in Node.

import { noise } from '../../core/sound-synthesis.ts';

export { noise };

export interface Stereo {
  left: Float32Array<ArrayBuffer>;
  right: Float32Array<ArrayBuffer>;
}
export const silence = (samples: number): Stereo => ({ left: new Float32Array(samples), right: new Float32Array(samples) });

/** Where everything is put down: what is heard at once, what a small room and a large hall answer. */
export interface Desk {
  rate: number;
  dry: Stereo;
  room: Stereo;
  hall: Stereo;
}
export const deskOf = (seconds: number, rate: number): Desk => {
  const samples = Math.ceil(seconds * rate);
  return { rate, dry: silence(samples), room: silence(samples), hall: silence(samples) };
};

export interface Place {
  gain: number;
  /** -1 is left, 1 is right; it may move. */
  pan?: number | ((time: number) => number);
  room?: number;
  hall?: number;
}

const FALL = 0.005;
/** Every sound is made here first and then put down at once: that is several times faster. */
let sheet = [new Float32Array(0), new Float32Array(0)] as const;
const sheetOf = (many: number): readonly [Float32Array, Float32Array] => {
  if (sheet[0].length < many) sheet = [new Float32Array(many + 4096), new Float32Array(many + 4096)];
  return sheet;
};
function pour(to: Float32Array, from: Float32Array, start: number, many: number, gain: number): void {
  for (let i = start < 0 ? -start : 0; i < many; i++) to[start + i] = (to[start + i] as number) + (from[i] as number) * gain;
}
function putDown({ dry, room, hall }: Desk, start: number, many: number, left: Float32Array, right: Float32Array, small: number, large: number): void {
  pour(dry.left, left, start, many, 1);
  pour(dry.right, right, start, many, 1);
  if (small > 0) {
    pour(room.left, left, start, many, small);
    pour(room.right, right, start, many, small);
  }
  if (large > 0) {
    pour(hall.left, left, start, many, large);
    pour(hall.right, right, start, many, large);
  }
}

/** Puts a sound down; `make` gives its samples one after the other. The end never clicks. */
export function add(desk: Desk, at: number, seconds: number, { gain, pan = 0, room = 0, hall = 0 }: Place, make: (time: number) => number): void {
  const { rate } = desk;
  const start = Math.round(at * rate);
  const whole = Math.round(seconds * rate);
  const many = Math.min(whole, desk.dry.left.length - start);
  if (many <= 0) return;
  const [left, right] = sheetOf(many);
  const end = FALL * rate;
  for (let i = 0; i < many; i++) left[i] = make(i / rate) * (whole - i < end ? (whole - i) / end : 1) * gain;
  for (let i = 0; i < many; i += 32) {
    const [l, r] = sides(typeof pan === 'number' ? pan : pan(i / rate));
    for (let k = i; k < Math.min(many, i + 32); k++) {
      const value = left[k] as number;
      left[k] = value * l;
      right[k] = value * r;
    }
  }
  putDown(desk, start, many, left, right, room, hall);
}
/** As loud in the middle as at the sides. */
const sides = (pan: number): [number, number] => {
  const angle = ((Math.min(1, Math.max(-1, pan)) + 1) * Math.PI) / 4;
  return [Math.cos(angle) * Math.SQRT2, Math.sin(angle) * Math.SQRT2];
};

export interface Filter {
  low: number;
  /** As loud as the sound itself at the pitch it is set to. */
  band: number;
  high: number;
  /** `sharp`: 0.7 is flat, more rings at the pitch. */
  run(value: number, pitch: number, sharp?: number): void;
}
/** A filter whose pitch may be turned while it runs. */
export function filter(rate: number): Filter {
  let [a, b, g, last] = [0, 0, 0, -1];
  const out: Filter = {
    low: 0,
    band: 0,
    high: 0,
    run(value, pitch, sharp = 0.707) {
      if (pitch !== last) {
        g = Math.tan(Math.PI * Math.min(0.48, Math.max(pitch, 5) / rate));
        last = pitch;
      }
      const k = 1 / sharp;
      out.high = (value - (g + k) * a - b) / (1 + g * (g + k));
      const up = g * out.high;
      const band = up + a;
      a = up + band;
      const on = g * band;
      out.low = on + b;
      b = on + out.low;
      out.band = band * k;
    },
  };
  return out;
}

/** The tone of a bow or of lips: all overtones, without the ones that a computer cannot play. */
export function saw(start = 0): (step: number) => number {
  let phase = start;
  return (step) => {
    phase += step;
    if (phase >= 1) phase -= 1;
    let value = 2 * phase - 1;
    if (phase < step) {
      const t = phase / step;
      value -= t + t - t * t - 1;
    } else if (phase > 1 - step) {
      const t = (phase - 1) / step;
      value -= t * t + t + t + 1;
    }
    return value;
  };
}
export function wave(start = 0): (step: number) => number {
  let phase = start;
  return (step) => {
    phase = (phase + step) % 1;
    return Math.sin(2 * Math.PI * phase);
  };
}

/** A tone of a struck thing: its pitch, how loud it is, in how many seconds it falls to a third, to which side it leans. */
export type Mode = readonly [pitch: number, gain: number, fall: number, pan?: number];
/** Something is struck and rings: all its tones start together and fade each in its own time. */
export function strike(desk: Desk, at: number, modes: readonly Mode[], { gain, pan = 0, room = 0, hall = 0 }: Place & { pan?: number }, rise = 0.0008): void {
  const { rate } = desk;
  const start = Math.round(at * rate);
  const space = desk.dry.left.length - start;
  if (space <= 0) return;
  // A tone ends when it is a thousandth of what the loudest tones are.
  const longs = modes.map(([pitch, loud, fall]) => (pitch > rate * 0.42 ? 0 : Math.min(space, Math.round(fall * Math.max(1, Math.log(1200 * Math.abs(loud))) * rate))));
  const many = Math.max(0, ...longs);
  const [left, right] = sheetOf(many);
  left.fill(0, 0, many);
  right.fill(0, 0, many);
  modes.forEach(([pitch, loud, fall, lean = 0], k) => {
    const long = longs[k] as number;
    if (long === 0) return;
    const w = (2 * Math.PI * pitch) / rate;
    const r = Math.exp(-1 / (fall * rate));
    const [l, h] = sides(pan + lean);
    ring(left, right, long, 2 * r * Math.cos(w), r * r, -Math.sin(w) / r, gain * loud * l, gain * loud * h);
  });
  const soft = Math.min(many, Math.ceil(rise * rate));
  for (let i = 0; i < soft; i++) {
    left[i] = (left[i] as number) * (i / soft);
    right[i] = (right[i] as number) * (i / soft);
  }
  putDown(desk, start, many, left, right, room, hall);
}
/** One tone that fades: every sample follows from the two before it. */
function ring(left: Float32Array, right: Float32Array, long: number, c: number, d: number, before: number, l: number, r: number): void {
  let y1 = 0;
  let y2 = before;
  const end = Math.min(long, 240);
  for (let i = 0; i < long; i++) {
    const y = c * y1 - d * y2;
    y2 = y1;
    y1 = y;
    const now = long - i < end ? (y * (long - i)) / end : y;
    left[i] = (left[i] as number) + now * l;
    right[i] = (right[i] as number) + now * r;
  }
}

/* Curves */

export const fade = (time: number, fall: number): number => Math.exp(-time / fall);
/** Up in `rise`, down in the last `fall` of `long`. */
export const arch = (time: number, long: number, rise: number, fall: number): number => Math.max(0, Math.min(1, time / rise, (long - time) / fall));
export const slide = (from: number, to: number, share: number): number => from * (to / from) ** Math.min(1, Math.max(0, share));
/** Overdriven: louder tones get overtones, which even a phone can play. */
export const drive = (value: number, much: number): number => Math.tanh(value * much) / Math.tanh(much);

const TONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** The pitch of a note such as D3, F#4 or Bb2. */
export function hz(name: string): number {
  const [, letter = 'A', sign = '', octave = '4'] = /^([A-G])([#b]?)(\d)$/.exec(name) ?? [];
  const tone = (TONES[letter] ?? 9) + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + (Number(octave) + 1) * 12;
  return 440 * 2 ** ((tone - 69) / 12);
}

/* The room */

export interface Room {
  /** In how many seconds it becomes silent. */
  long: number;
  /** 1 is a hall, 0.3 a small room. */
  size: number;
  /** Above this pitch the walls swallow the sound. */
  bright: number;
  /** Before the first echo. */
  wait: number;
}
const LINES = [0.0373, 0.0431, 0.0497, 0.0571, 0.0637, 0.0719, 0.0793, 0.0881];
const DOORS = [0.0048, 0.0036, 0.0127, 0.0093];

/** What a room makes of a sound: eight echoes that feed one another. */
export function roomOf(input: Stereo, { long, size, bright, wait }: Room, rate: number): Stereo {
  const many = input.left.length;
  const out = silence(many);
  const lines = LINES.map((seconds) => new Float32Array(Math.max(8, Math.round(seconds * size * rate))));
  const places = new Int32Array(8);
  const keep = LINES.map((seconds) => 10 ** ((-3 * seconds * size) / long));
  const damp = 1 - Math.exp((-2 * Math.PI * bright) / rate);
  const dull = new Float64Array(8);
  const x = new Float64Array(8);
  // Every side goes through four doors first, so that single echoes are not heard.
  const doors = [0, 1].map((side) => DOORS.map((seconds) => new Float32Array(Math.round(seconds * (1 + 0.07 * side) * rate * Math.min(1, size + 0.25)))));
  const at = [new Int32Array(4), new Int32Array(4)];
  const smear = (side: 0 | 1, value: number): number => {
    const own = doors[side] as Float32Array[];
    const spots = at[side] as Int32Array;
    for (let k = 0; k < 4; k++) {
      const line = own[k] as Float32Array;
      const spot = spots[k] as number;
      const old = line[spot] as number;
      const now = value - 0.62 * old;
      line[spot] = now;
      value = old + 0.62 * now;
      spots[k] = spot + 1 === line.length ? 0 : spot + 1;
    }
    return value;
  };
  const late = Math.round(wait * rate);
  for (let i = 0; i < many; i++) {
    const from = i - late;
    const l = from < 0 ? 0 : smear(0, input.left[from] as number);
    const r = from < 0 ? 0 : smear(1, input.right[from] as number);
    for (let k = 0; k < 8; k++) {
      const value = (lines[k] as Float32Array)[places[k] as number] as number;
      dull[k] = (dull[k] as number) + damp * (value - (dull[k] as number));
      x[k] = (dull[k] as number) * (keep[k] as number);
    }
    out.left[i] = 0.4 * ((x[0] as number) - (x[2] as number) + (x[4] as number) - (x[6] as number));
    out.right[i] = 0.4 * ((x[1] as number) - (x[3] as number) + (x[5] as number) - (x[7] as number));
    // Everything into everything, with nothing lost and nothing added.
    for (let step = 1; step < 8; step *= 2) {
      for (let k = 0; k < 8; k++) {
        if (k & step) continue;
        const [a, b] = [x[k] as number, x[k + step] as number];
        x[k] = (a + b) * Math.SQRT1_2;
        x[k + step] = (a - b) * Math.SQRT1_2;
      }
    }
    for (let k = 0; k < 8; k++) {
      const line = lines[k] as Float32Array;
      const spot = places[k] as number;
      line[spot] = (x[k] as number) + (k % 2 === 0 ? l : r) * 0.7;
      places[k] = spot + 1 === line.length ? 0 : spot + 1;
    }
  }
  return out;
}

export function mixed(to: Stereo, from: Stereo, gain = 1): void {
  for (const side of ['left', 'right'] as const) {
    const [a, b] = [to[side], from[side]];
    for (let i = 0; i < a.length; i++) a[i] = (a[i] as number) + (b[i] ?? 0) * gain;
  }
}

/** No peak goes over `top`: the sound is turned down a moment before it and comes back slowly. */
export function limited(sound: Stereo, top: number, rate: number, ahead = 0.004, back = 0.12): Stereo {
  const { left, right } = sound;
  const many = left.length;
  const span = Math.max(1, Math.round(ahead * rate));
  const need = new Float32Array(many);
  const between = (side: Float32Array, i: number): number => {
    // The speaker draws a curve through the samples, and the curve may be higher than they are.
    const [a, b, c, d] = [side[i - 1] ?? 0, side[i] ?? 0, side[i + 1] ?? 0, side[i + 2] ?? 0];
    return Math.max(Math.abs(b), Math.abs(-0.0625 * a + 0.5625 * b + 0.5625 * c - 0.0625 * d) * 1.02);
  };
  const slow = 1 - Math.exp(-1 / (back * rate));
  for (let i = 0; i < many; i++) need[i] = Math.min(1, top / Math.max(1e-9, between(left, i), between(right, i)));
  // The lowest that is needed within the next moment.
  const queue = new Int32Array(many);
  let [first, last] = [0, 0];
  const low = new Float32Array(many + span);
  for (let i = 0; i < many + span; i++) {
    if (i < many) {
      while (last > first && (need[queue[last - 1] as number] as number) >= (need[i] as number)) last--;
      queue[last++] = i;
    }
    while (last > first && (queue[first] as number) <= i - span) first++;
    low[i] = last > first ? (need[queue[first] as number] as number) : 1;
  }
  const out = silence(many);
  let [now, sum] = [1, span];
  const held = new Float32Array(span).fill(1);
  for (let i = 0; i < many + span - 1; i++) {
    const want = low[i] as number;
    now = want < now ? want : now + slow * (want - now);
    sum += now - (held[i % span] as number);
    held[i % span] = now;
    const k = i - span + 1;
    if (k < 0) continue;
    const gain = Math.min(1, sum / span);
    out.left[k] = (left[k] as number) * gain;
    out.right[k] = (right[k] as number) * gain;
  }
  return out;
}
