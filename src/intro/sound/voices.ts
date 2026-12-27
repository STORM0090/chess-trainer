// The instruments of the intro. Everything that is meant to be felt as deep also has overtones between 200 and
// 900 Hz: the speaker of a phone plays hardly anything below.

import { add, arch, drive, fade, filter, noise, saw, slide, strike, wave, type Desk, type Mode, type Place } from './dsp.ts';

type Still = Place & { pan?: number };
const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/* Wood, iron, glass */

/** A piece is put on a board: the sound of a move in the app, only nearer. */
export function wood(desk: Desk, at: number, pitch: number, place: Still, long = 1): void {
  const { rate } = desk;
  strike(desk, at, [[pitch, 1, 0.036 * long], [pitch * 1.58, 0.5, 0.024 * long], [pitch * 2.41, 0.32, 0.015 * long], [pitch * 3.9, 0.16, 0.008], [pitch * 5.7, 0.09, 0.005]], place, 0.0006);
  const [random, touch] = [noise(Math.round(pitch * 7)), filter(rate)];
  add(desk, at, 0.03, { ...place, gain: place.gain * 0.9 }, (time) => {
    touch.run(random(), pitch * 3.2, 0.9);
    return touch.band * fade(time, 0.0035);
  });
}

/** A watch: a tick or a tock. */
export function watch(desk: Desk, at: number, high: boolean, place: Still): void {
  const k = high ? 1 : 0.84;
  strike(desk, at, [[1180 * k, 0.35, 0.012], [2140 * k, 0.8, 0.007], [3460 * k, 1, 0.005], [5230 * k, 0.7, 0.0035], [7400 * k, 0.4, 0.002]], place, 0.0002);
  strike(desk, at + 0.021, [[1580 * k, 0.2, 0.008], [2980 * k, 0.4, 0.004]], place, 0.0002);
}

/** Something thin and hard that rings: glass, a bell, a crown. */
export function glass(desk: Desk, at: number, pitch: number, long: number, place: Still): void {
  const modes: Mode[] = [[1, 1, 1], [2.003, 0.5, 0.7], [3.01, 0.3, 0.5], [4.17, 0.24, 0.34], [5.43, 0.16, 0.22], [6.79, 0.1, 0.15]].map(([ratio = 1, loud = 1, fall = 1], i) => [pitch * ratio, loud, long * fall, i % 2 === 0 ? -0.25 : 0.25]);
  strike(desk, at, modes, place, 0.001);
}

/** The strings of a grand piano: every overtone a little too high and shorter than the one below. */
export function piano(desk: Desk, at: number, pitch: number, long: number, place: Still, soft = 0.5): void {
  const modes: Mode[] = [];
  for (let n = 1; n <= 16 && n * pitch < 9000; n++) {
    const loud = (Math.abs(Math.sin(Math.PI * n * 0.13)) + 0.08) * Math.exp(-n * (0.1 + 0.28 * soft)) * 2;
    const own = n * pitch * Math.sqrt(1 + 0.00025 * n * n);
    const fall = long / (1 + 0.42 * (n - 1));
    // Two strings that are almost the same: the tone breathes.
    modes.push([own * 0.99985, loud * 0.55, fall, -0.2], [own * 1.00022, loud * 0.5, fall * 0.92, 0.2], [own, loud * 0.5, fall * 0.12]);
  }
  strike(desk, at, modes, place, 0.0015);
  strike(desk, at, [[pitch * 1.31, 0.3, 0.018], [310, 0.25, 0.02], [870, 0.12, 0.01]], { ...place, gain: place.gain * 0.5 });
}

/** A bar of hard wood over a pipe. */
export function marimba(desk: Desk, at: number, pitch: number, place: Still): void {
  strike(desk, at, [[pitch, 1, 0.34], [pitch * 1.002, 0.5, 0.5], [pitch * 3.93, 0.32, 0.09], [pitch * 9.6, 0.12, 0.025], [pitch * 2.0, 0.08, 0.2]], place, 0.0012);
}

/* Blows */

export interface Blow extends Still {
  from?: number;
  to?: number;
  /** How long the deep tone needs to fall to a third. */
  long?: number;
  /** How sharp its beginning is. */
  crack?: number;
}
/** The deep blow with which a scene begins. */
export function blow(desk: Desk, at: number, { from = 190, to = 43, long = 0.42, crack = 0.6, gain, pan = 0, room = 0.1, hall = 0.12 }: Blow): void {
  const { rate } = desk;
  const deep = wave();
  add(desk, at, long * 5, { gain: gain * 0.56, pan, hall: hall * 0.4 }, (time) => {
    const pitch = to + (from - to) * fade(time, 0.028) + 18 * fade(time, 0.2);
    // The overtones go first, the deep tone rolls away alone.
    return drive(deep(pitch / rate), 0.6 + 3 * fade(time, 0.12)) * Math.min(1, time / 0.0012) * (0.5 * fade(time, long) + 0.5 * fade(time, 0.1));
  });
  // The body of the blow, which is what a phone plays.
  const [random, a, b] = [noise(Math.round(at * 1000)), filter(rate), filter(rate)];
  add(desk, at, 0.6, { gain: gain * 3.4, pan, room, hall }, (time) => {
    const value = random();
    a.run(value, 210 + 260 * fade(time, 0.03), 1.6);
    b.run(value, 520 + 900 * fade(time, 0.02), 1.1);
    return a.band * fade(time, 0.075) * 0.8 + b.band * fade(time, 0.035) * 0.55;
  });
  if (crack <= 0) return;
  const [spark, high] = [noise(Math.round(at * 977)), filter(rate)];
  add(desk, at, 0.7, { gain: gain * crack * 1.5, pan, room, hall }, (time) => {
    high.run(spark(), 700 + 7600 * fade(time, 0.09), 0.6);
    return high.low * (0.8 * fade(time, 0.012) + 0.22 * fade(time, 0.14));
  });
}

/** A large drum with a skin. */
export function drum(desk: Desk, at: number, pitch: number, place: Still): void {
  const { rate } = desk;
  const [tone, random, skin] = [wave(), noise(Math.round(at * 7919)), filter(rate)];
  add(desk, at, 0.5, place, (time) => drive(tone((pitch * (1 + 0.9 * fade(time, 0.02))) / rate) * fade(time, 0.13) * Math.min(1, time / 0.001), 2.4) * 0.8);
  add(desk, at, 0.12, { ...place, gain: place.gain * 1.3 }, (time) => {
    skin.run(random(), 460, 1.2);
    return skin.band * fade(time, 0.022);
  });
}

/** A hand on a table with everything that stands on it. */
export function table(desk: Desk, at: number, place: Still): void {
  strike(
    desk,
    at,
    [[74, 1, 0.16], [121, 0.9, 0.13], [178, 1, 0.1], [243, 0.9, 0.085], [334, 0.8, 0.07], [457, 0.6, 0.05], [612, 0.5, 0.036], [884, 0.4, 0.024], [1240, 0.3, 0.014], [2100, 0.2, 0.007]],
    place,
    0.0004,
  );
}

/** One foot of a horse. */
export function hoof(desk: Desk, at: number, seed: number, place: Still): void {
  const { rate } = desk;
  const random = noise(seed);
  const [tone, clop, dust] = [wave(), filter(rate), filter(rate)];
  const own = 640 + 420 * (random() * 0.5 + 0.5);
  add(desk, at, 0.11, place, (time) => {
    const value = random();
    clop.run(value, own, 2.4);
    dust.run(value, 2600, 0.6);
    return drive(tone((62 + 75 * fade(time, 0.012)) / rate) * fade(time, 0.03) * Math.min(1, time / 0.001), 2) * 0.75 + clop.band * fade(time, 0.014) * 1.1 + dust.low * fade(time, 0.02) * 0.16;
  });
}

/* Air */

/** Something flies past: `near` says how near it is at a time from 0 to 1. */
export function whoosh(desk: Desk, at: number, seconds: number, place: Place, { low = 300, high = 2600, sharp = 0.9, near = (share: number) => Math.sin(Math.PI * share) ** 2, seed = 1 }: { low?: number; high?: number; sharp?: number; near?: (share: number) => number; seed?: number } = {}): void {
  const [random, air, body] = [noise(seed * 101 + Math.round(at * 1000)), filter(desk.rate), filter(desk.rate)];
  add(desk, at, seconds, place, (time) => {
    const close = clamp(near(time / seconds));
    const value = random();
    air.run(value, slide(low, high, close), sharp);
    body.run(value, slide(low, high, close) * 0.45, 0.8);
    return (air.band + body.band * 0.7) * close;
  });
}

/** Everything rises and ends at once. */
export function riser(desk: Desk, at: number, seconds: number, place: Place, { from = 110, octaves = 2, grain = 6, seed = 3 }: { from?: number; octaves?: number; grain?: number; seed?: number } = {}): void {
  const { rate } = desk;
  const [random, air] = [noise(seed * 331), filter(rate)];
  const tones = [saw(0.1), saw(0.43), saw(0.77)];
  const lid = filter(rate);
  let beat = 0;
  add(desk, at, seconds, place, (time) => {
    const share = time / seconds;
    const pitch = from * 2 ** (octaves * share * share);
    // It trembles faster and faster.
    beat += (grain * (1 + 3 * share * share)) / rate;
    const shake = 1 - 0.55 * (0.5 + 0.5 * Math.cos(2 * Math.PI * beat));
    air.run(random(), slide(500, 7000, share), 1.4);
    lid.run(tones.reduce((sum, tone, k) => sum + tone((pitch * [1, 1.006, 1.4983][k]!) / rate), 0) / 3, slide(300, 3600, share), 1.1);
    return (air.band * 0.55 + lid.low * 0.6) * share ** 1.7 * shake;
  });
}

/* Pipes and voices */

export interface Horn extends Place {
  /** In parts of a second. */
  rise?: number;
  fall?: number;
  /** How open it is: the highest pitch that comes through. */
  open?: (time: number) => number;
  growl?: number;
}
/** Several horns at once, one for each note. */
export function horns(desk: Desk, at: number, seconds: number, notes: readonly number[], { rise = 0.03, fall = 0.2, open = () => 1200, growl = 0, ...place }: Horn): void {
  const { rate } = desk;
  notes.forEach((note, i) => {
    const lips = [saw(0.13 * i), saw(0.37 + 0.11 * i), saw(0.71)];
    const [lid, second] = [filter(rate), filter(rate)];
    const lean = notes.length > 1 ? (i / (notes.length - 1) - 0.5) * 0.7 : 0;
    add(desk, at, seconds, { ...place, gain: place.gain / Math.sqrt(notes.length), pan: typeof place.pan === 'function' ? place.pan : (place.pan ?? 0) + lean }, (time) => {
      const bend = 1 - 0.03 * fade(time, 0.03) + 0.004 * Math.sin(2 * Math.PI * 5.3 * time) * clamp(time / 0.5);
      let value = 0;
      lips.forEach((lip, k) => (value += lip((note * bend * [0.9968, 1, 1.0035][k]!) / rate)));
      const loud = arch(time, seconds, rise, fall);
      const throat = growl > 0 ? 1 - growl * (0.5 + 0.5 * Math.sin(2 * Math.PI * 27 * time)) : 1;
      const lidded = open(time) * (0.35 + 0.65 * loud);
      lid.run((value / 3) * throat, lidded, 0.8);
      second.run(lid.low, lidded * 1.3, 0.7);
      return drive(second.low * loud, 1.6);
    });
  });
}

/** The comic horn: one with a hat before its mouth, which opens and closes. */
export function mutedHorn(desk: Desk, at: number, seconds: number, pitch: (time: number) => number, open: (time: number) => number, { rise = 0.018, fall = 0.05, ...place }: Horn): void {
  const { rate } = desk;
  const [lips, hat, nose, floor] = [saw(), filter(rate), filter(rate), filter(rate)];
  add(desk, at, seconds, place, (time) => {
    const value = lips(pitch(time) / rate);
    const wide = clamp(open(time));
    hat.run(value, slide(330, 900, wide), 3.2);
    nose.run(value, slide(1150, 1750, wide), 4.5);
    floor.run(value, 420, 0.7);
    return drive((hat.band * 0.9 + nose.band * (0.25 + 0.55 * wide) + floor.low * 0.28) * arch(time, seconds, rise, fall), 2.2);
  });
}

/** A whistle with a slide. */
export function whistle(desk: Desk, at: number, seconds: number, pitch: (share: number) => number, { rise = 0.02, fall = 0.03, ...place }: Horn): void {
  const { rate } = desk;
  const [first, second, random, breath] = [wave(), wave(), noise(77), filter(rate)];
  add(desk, at, seconds, place, (time) => {
    const own = pitch(time / seconds) * (1 + 0.007 * Math.sin(2 * Math.PI * 7 * time));
    breath.run(random(), own, 6);
    return (first(own / rate) + 0.13 * second((own * 2) / rate) + 0.35 * breath.band) * arch(time, seconds, rise, fall);
  });
}

/** What the mouth does: at which time which three pitches it lets through, and how much breath is in it. */
export type Vowel = readonly [time: number, first: number, second: number, third: number, breath?: number];
/** Somebody who does not exist calls something. */
export function voice(desk: Desk, at: number, seconds: number, pitch: (time: number) => number, mouth: readonly Vowel[], { rise = 0.03, fall = 0.04, ...place }: Horn, seed = 1): void {
  const { rate } = desk;
  const random = noise(seed * 57 + 5);
  const [cords, soft, throat] = [saw(0.2 * seed), filter(rate), [filter(rate), filter(rate), filter(rate), filter(rate)]];
  const spot = (time: number, k: 1 | 2 | 3 | 4): number => {
    let i = 0;
    while (i < mouth.length - 1 && (mouth[i + 1] as Vowel)[0] <= time) i++;
    const [a, b] = [mouth[i] as Vowel, (mouth[i + 1] ?? mouth[i]) as Vowel];
    const share = b[0] > a[0] ? clamp((time - a[0]) / (b[0] - a[0])) : 0;
    const smooth = share * share * (3 - 2 * share);
    return (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * smooth;
  };
  let [own, count] = [[500, 1500, 2500, 0], 0];
  let shiver = 0;
  add(desk, at, seconds, place, (time) => {
    if (count++ % 24 === 0) own = [spot(time, 1), spot(time, 2), spot(time, 3), spot(time, 4)];
    shiver += 0.002 * (random() - shiver);
    const breath = own[3] ?? 0;
    const step = (pitch(time) * (1 + 0.25 * shiver)) / rate;
    soft.run(cords(step), 1700, 0.7);
    const value = soft.low * (1 - 0.7 * breath) + random() * (0.03 + 0.5 * breath);
    let out = 0;
    [1, 0.5, 0.26, 0.12].forEach((loud, k) => {
      const f = k === 3 ? 3400 : (own[k] as number);
      (throat[k] as ReturnType<typeof filter>).run(value, f, f / [75, 95, 130, 180][k]!);
      out += loud * (throat[k] as ReturnType<typeof filter>).band;
    });
    return drive(out * arch(time, seconds, rise, fall), 1.8);
  });
}

/* The record and the thunder */

/** A hand stops the record: the needle runs back and forth. `speed` is how fast, 1 is as usual. */
export function scratch(desk: Desk, at: number, seconds: number, speed: (share: number) => number, place: Still): void {
  const { rate } = desk;
  // One groove of the record, a second long: a chord with much noise in it.
  const [random, dark] = [noise(4242), filter(rate)];
  const tones = [saw(), saw(0.3), saw(0.6)];
  const groove = new Float32Array(rate);
  for (let i = 0; i < rate; i++) {
    dark.run(random(), 2400, 0.5);
    groove[i] = 0.5 * dark.low + tones.reduce((sum, tone, k) => sum + 0.22 * tone([196, 246.9, 311.1][k]! / rate), 0);
  }
  let spot = rate / 2;
  const [lid, needle] = [filter(rate), filter(rate)];
  add(desk, at, seconds, place, (time) => {
    const now = speed(time / seconds);
    spot = (spot + now + 4 * rate) % rate;
    const i = Math.floor(spot);
    const value = (groove[i] as number) + ((groove[(i + 1) % rate] as number) - (groove[i] as number)) * (spot - i);
    const fast = Math.min(1, Math.abs(now) / 3);
    lid.run(value, 400 + 5600 * fast, 0.8);
    needle.run(value, 900 + 2300 * fast, 2.2);
    return drive((lid.low * 0.7 + needle.band * 0.9) * Math.sqrt(fast), 2.4);
  });
}

/** Lightning strikes near by: the air tears, then everything rolls away. */
export function thunder(desk: Desk, at: number, seconds: number, place: Still): void {
  const { rate } = desk;
  const random = noise(1311);
  // The tear: many small cracks, less and less.
  for (let i = 0; i < 26; i++) {
    const late = i === 0 ? 0 : 0.004 + 0.24 * (i / 26) ** 1.6 + 0.008 * random();
    const [spark, high, middle] = [noise(900 + i), filter(rate), filter(rate)];
    const loud = (i === 0 ? 1.25 : 0.75 * fade(late, 0.11)) * (0.7 + 0.3 * random());
    const short = i === 0 ? 0.02 : 0.006 + 0.01 * Math.abs(random());
    add(desk, at + late, short * 7, { ...place, gain: place.gain * loud, pan: 0.6 * random() * (i === 0 ? 0 : 1) }, (time) => {
      const value = spark();
      high.run(value, 1500, 0.7);
      middle.run(value, 520, 0.9);
      return (high.high * 0.55 + middle.band * 0.9) * fade(time, short);
    });
  }
  for (const side of [-1, 1]) {
    const [rough, slow, low, body] = [noise(77 + side), noise(31 + side), filter(rate), filter(rate)];
    let roll = 0.6;
    let want = 0.6;
    let count = 0;
    add(desk, at, seconds, { ...place, gain: place.gain * 1.9, pan: side * 0.75 }, (time) => {
      if (count++ % Math.round(rate * 0.07) === 0) want = 0.25 + 0.75 * Math.abs(slow());
      roll += (want - roll) * (22 / rate);
      const value = rough();
      low.run(value, 70 + 260 * fade(time, 0.25), 0.9);
      body.run(value, 260 + 620 * fade(time, 0.16), 0.8);
      const loud = Math.min(1, time / 0.006) * (0.55 * fade(time, 0.2) + 0.45 * fade(time, seconds * 0.3) * roll * 1.6) * Math.min(1, (seconds - time) / (seconds * 0.4));
      return drive((low.low * 1.6 + body.band * 0.5 * fade(time, 0.45)) * loud, 1.5);
    });
  }
}

/** Something falls into the sea. */
export function splash(desk: Desk, at: number, seconds: number, place: Still, seed = 1): void {
  const { rate } = desk;
  for (const side of [-1, 1]) {
    const [random, lid, low] = [noise(seed * 19 + side), filter(rate), filter(rate)];
    add(desk, at, seconds, { ...place, pan: (place.pan ?? 0) + side * 0.6 }, (time) => {
      const value = random();
      lid.run(value, 500 + 7500 * fade(time, seconds * 0.16), 0.6);
      low.run(value, 340, 0.8);
      return (lid.low * 0.8 * fade(time, seconds * 0.2) + low.band * 0.8 * fade(time, seconds * 0.12)) * Math.min(1, time / 0.002);
    });
  }
}
/** One bubble: a small tone that goes up. */
export function bubble(desk: Desk, at: number, pitch: number, place: Still): void {
  const tone = wave();
  add(desk, at, 0.09, place, (time) => tone((pitch * (1 + 9 * time)) / desk.rate) * fade(time, 0.022) * Math.min(1, time / 0.004));
}
