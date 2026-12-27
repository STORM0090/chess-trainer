// The whole sound of the intro as one recording. It takes its times from score.ts, as the picture does, so a
// blow cannot be heard at another moment than it is seen. A first version: the rhythm and the characters.

import { HUSH, storyAt, type Score } from '../score.ts';
import { add, arch, deskOf, drive, fade, filter, hz, limited, mixed, noise, roomOf, silence, slide, strike, wave, type Desk, type Stereo } from './dsp.ts';
import { blow, bubble, drum, glass, hoof, horns, marimba, mutedHorn, piano, riser, scratch, splash, table, thunder, voice, watch, whistle, whoosh, wood } from './voices.ts';

const RATE = 48000;
/** The last chord may ring into the app. */
export const TAIL = 0.9;
/** The five notes of Storm Games: a bright way up, or a dark one. */
export const MOTIFS = {
  bright: ['D5', 'E5', 'F#5', 'B5', 'A5'],
  dark: ['D4', 'F4', 'A4', 'G4', 'D5'],
} as const;
export type MotifName = keyof typeof MOTIFS;

const ease = (share: number): number => {
  const s = Math.min(1, Math.max(0, share));
  return s * s * (3 - 2 * s);
};
const lot = noise(20261227);

/* The scenes */

function start(desk: Desk, { ticks, gather, whole }: Score): void {
  // Six pieces, six strokes of a small clock that climbs.
  ['D4', 'E4', 'F4', 'A4', 'C5', 'D5'].forEach((note, i) => {
    const at = ticks[i] as number;
    wood(desk, at, 330 + 55 * i, { gain: 0.3 + 0.02 * i, pan: 0.5 * Math.sin((i / 6) * 2 * Math.PI), room: 0.35, hall: 0.1 }, 1.2);
    glass(desk, at, hz(note) * 2, 0.42, { gain: 0.05 + 0.006 * i, pan: 0.5 * Math.sin((i / 6) * 2 * Math.PI), hall: 0.7 });
  });
  // They leave their places and turn faster and faster around the lathe.
  const long = whole - 0.86;
  let turns = 0;
  whoosh(desk, 0.86, long, { gain: 0.5, pan: (time) => 0.75 * Math.sin(2 * Math.PI * (1.2 * time + 5 * time * time)), hall: 0.1 }, { low: 260, high: 4200, near: (share) => {
    turns += ((3 + 22 * share) * long) / 1 / (long * RATE);
    return share ** 1.6 * (0.72 + 0.28 * Math.sin(2 * Math.PI * turns * 24));
  } });
  riser(desk, 0.7, whole - 0.7, { gain: 0.34, hall: 0.1 }, { from: hz('D3'), octaves: 2, grain: 5 });
  // The chisel.
  const [random, blade] = [noise(5), filter(RATE)];
  add(desk, gather, whole - gather, { gain: 0.16, room: 0.2 }, (time) => {
    blade.run(random(), 2300 + 2600 * time, 3);
    return blade.band * (0.55 + 0.45 * Math.sin(2 * Math.PI * (30 + 60 * time) * time)) * arch(time, whole - gather, 0.05, 0.01);
  });
}

function opening(desk: Desk, { open }: Score): void {
  blow(desk, open, { gain: 1, long: 0.5, crack: 0.75, hall: 0.3 });
  drum(desk, open, 84, { gain: 0.5, hall: 0.2 });
  horns(desk, open, 0.95, ['D2', 'D3', 'A3', 'D4'].map(hz), { gain: 0.42, rise: 0.012, fall: 0.6, open: (time) => 380 + 2600 * fade(time, 0.2), hall: 0.35 });
  ['D6', 'A6', 'D7'].forEach((note, i) => glass(desk, open + 0.004 * i, hz(note), 0.8 - 0.15 * i, { gain: 0.055 - 0.01 * i, pan: 0.4 * (i - 1), hall: 0.8 }));
  whoosh(desk, open, 0.42, { gain: 0.42, hall: 0.2 }, { low: 500, high: 3600, near: (share) => (1 - share) ** 1.3 * Math.min(1, share * 12) });
}

function grump(desk: Desk, { open, words, clock, cover }: Score): void {
  const [begin, stop] = clock;
  // The watch runs from the moment at which the pieces leave their places; it is heard when it is seen.
  for (let i = 0; begin + i * 0.2 < stop - 0.05; i++) {
    const at = begin + i * 0.2;
    const near = at < open ? 0.1 : 0.34 + 0.2 * ((at - open) / (stop - open));
    watch(desk, at, i % 2 === 0, { gain: near, pan: -0.25, room: 0.25 });
  }
  // Somebody large walks slowly through a large hall.
  [[1.86, 'D3'], [2.08, 'A2']].forEach(([at, note]) => horns(desk, at as number, 0.17, [hz(note as string), hz(note as string) * 2], { gain: 0.24, rise: 0.012, fall: 0.07, open: (time) => 500 + 900 * fade(time, 0.05), room: 0.3 }));
  // Through the title: it rushes past on both sides, and the first word follows at once.
  const gate = (words[0] ?? 0) - 0.41;
  for (const side of [-1, 1]) whoosh(desk, gate, 0.41, { gain: 0.55, pan: (time) => side * (0.15 + 2 * time), hall: 0.06 }, { low: 230, high: 2600, near: (share) => (share < 0.86 ? (share / 0.86) ** 2 : (1 - share) / 0.14), seed: 17 + side });
  // I. HATE. CHESS.
  const notes = ['A3', 'G#3', 'G3'];
  words.forEach((at, i) => {
    const last = i === words.length - 1;
    const pitch = hz(notes[i] as string);
    blow(desk, at, { gain: 0.34 + 0.1 * i, from: 230, to: 70, long: 0.12, crack: 0.35, room: 0.4, hall: 0.1 });
    if (last) {
      const long = stop - at - 0.02;
      mutedHorn(desk, at, long, (time) => slide(pitch, pitch * 0.72, ease((time - 0.12) / (long - 0.12))) * (1 + 0.022 * Math.sin(2 * Math.PI * 6.2 * time) * ease(time / 0.2)), (time) => (time < 0.09 ? time / 0.09 : 0.55 + 0.45 * Math.cos(2 * Math.PI * 4.6 * (time - 0.09))) * (1 - 0.35 * (time / long)), { gain: 0.5, room: 0.35, hall: 0.12, fall: 0.03 });
    } else mutedHorn(desk, at, 0.15, (time) => pitch * (1 - 0.02 * fade(time, 0.02)), (time) => Math.min(1, time / 0.05) * fade(Math.max(0, time - 0.06), 0.1), { gain: 0.46, room: 0.35, hall: 0.12 });
  });
  // 2.13: everything stops as if a hand had been laid on the record.
  scratch(desk, stop, 0.2, (share) => (share < 0.6 ? -4.6 * Math.sin((Math.PI * share) / 0.6) : 3 * Math.sin((Math.PI * (share - 0.6)) / 0.4)), { gain: 0.42, room: 0.15 });
  watch(desk, stop, false, { gain: 0.6, pan: -0.25, room: 0.3 });
  // Two pawns come from both sides.
  for (const side of [-1, 1]) {
    whoosh(desk, cover - 0.34 + 0.03 * side, 0.36, { gain: 1.5, pan: (time) => side * (0.9 - 2.2 * time), hall: 0.08 }, { low: 180, high: 1500, near: (share) => share ** 1.5, seed: 5 + side });
  }
}

function horde(desk: Desk, { cover, heart }: Score): void {
  blow(desk, cover, { gain: 0.9, long: 0.36, crack: 0.45, hall: 0.25 });
  horns(desk, cover, 1.35, ['D2', 'A2', 'D3'].map(hz), { gain: 0.3, rise: 0.05, fall: 0.6, growl: 0.35, open: (time) => 520 + 1500 * ease(time / 0.35) * fade(Math.max(0, time - 0.4), 0.5), hall: 0.4 });
  // Sixteen horses. Every one has its own step, comes from far away and runs past.
  for (let k = 0; k < 16; k++) {
    const step = 0.33 + 0.07 * (lot() * 0.5 + 0.5);
    const near = cover + 0.15 + (heart - cover - 0.35) * ((k + 0.5) / 16);
    const side = k % 2 === 0 ? -1 : 1;
    for (let at = cover - 0.1 + step * (lot() * 0.5 + 0.5); at < heart - 0.16; at += step) {
      [0, 0.24, 0.47].forEach((part, foot) => {
        const time = at + part * step + 0.006 * lot();
        const far = Math.abs(time - near);
        const loud = 0.27 / (1 + (far / 0.16) ** 2) + 0.035;
        hoof(desk, time, k * 17 + foot, { gain: loud * (foot === 2 ? 1.25 : 0.9), pan: side * Math.min(0.95, 0.15 + 0.8 / (1 + (far / 0.25) ** 2)), room: 0.12, hall: 0.06 });
      });
    }
  }
  const [random, low, middle] = [noise(88), filter(RATE), filter(RATE)];
  add(desk, cover, heart - cover - 0.1, { gain: 0.26 }, (time) => {
    const value = random();
    low.run(value, 130, 0.9);
    middle.run(value, 420, 1);
    return (low.low * 1.5 + middle.band * 0.35 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 8.4 * time))) * arch(time, heart - cover - 0.1, 0.2, 0.5);
  });
  // The three words fall from the sky.
  [0.18, 0.27, 0.36].forEach((late, i) => drum(desk, cover + late, 96 - 10 * i, { gain: 0.5 + 0.06 * i, hall: 0.25, room: 0.2 }));
  [0.6, 0.72, 0.84, 1.08].forEach((late) => drum(desk, cover + late, 78, { gain: 0.36, hall: 0.2, room: 0.2 }));
  // He sees them.
  whistle(desk, cover + 0.74, 0.17, (share) => slide(620, 1500, share), { gain: 0.13, room: 0.4 });
  // Two horses put their heads together.
  const met = heart - 0.36;
  for (const side of [-1, 1]) whoosh(desk, met - 0.34, 0.4, { gain: 0.3, pan: (time) => side * (1 - 2.2 * time) }, { low: 300, high: 1800, near: (share) => share ** 1.5, seed: 9 + side });
  ['D4', 'F#4', 'A4', 'C#5', 'E5', 'F#5', 'A5', 'C#6'].forEach((note, i) => piano(desk, met - 0.17 + 0.024 * i, hz(note), 0.7, { gain: 0.085, pan: -0.5 + i / 8, hall: 0.6 }, 0.7));
  bubble(desk, met + 0.02, 760, { gain: 0.34, room: 0.4 });
  glass(desk, met + 0.03, hz('F#6'), 0.6, { gain: 0.05, hall: 0.9 });
  riser(desk, met - 0.05, heart - met + 0.05, { gain: 0.3 }, { from: hz('A2'), octaves: 1.6, grain: 9, seed: 6 });
}

function night(desk: Desk, { heart, slam, turn, dive }: Score): void {
  blow(desk, heart, { gain: 0.85, long: 0.3, crack: 0.6, hall: 0.3 });
  // The town hums.
  const beat = 0.119;
  ['D2', 'D2', 'D3', 'D2', 'F2', 'D2', 'C3', 'D2'].forEach((note, i) => {
    const at = heart + i * beat;
    if (at < slam - 0.15) horns(desk, at, 0.11, [hz(note), hz(note) * 2], { gain: 0.26, rise: 0.004, fall: 0.05, open: (time) => 300 + 2400 * fade(time, 0.04), room: 0.1 });
  });
  // THE ROOOOK! His voice climbs while he jumps.
  const [the, rook, stop] = [heart + 0.08, heart + 0.21, slam - 0.17];
  [[0, 1, 0], [0.014, 1.011, -0.55], [0.023, 0.988, 0.55]].forEach(([late = 0, off = 1, pan = 0], i) => {
    const gain = i === 0 ? 0.52 : 0.25;
    voice(desk, the + late, 0.11, () => 178 * off, [[0, 380, 1500, 2550, 0.7], [0.03, 500, 1450, 2450, 0.05], [0.11, 420, 1250, 2100, 0]], { gain, pan, room: 0.4, hall: 0.14, rise: 0.015, fall: 0.03 }, i + 1);
    voice(desk, rook + late, stop - rook, (time) => off * slide(slide(176, 262, ease(time / 0.14)), 392, ease((time - 0.36) / 0.2)) * (1 + 0.018 * Math.sin(2 * Math.PI * 6 * time) * ease(time / 0.25)), [[0, 330, 1050, 1560, 0], [0.05, 350, 1080, 1620, 0], [0.12, 440, 1020, 2240, 0], [0.5, 470, 980, 2300, 0], [stop - rook, 520, 1080, 2350, 0]], { gain, pan, room: 0.4, hall: 0.14, rise: 0.025, fall: 0.02 }, i + 1);
  });
  strike(desk, stop + 0.022, [[1750, 1, 0.006], [2600, 0.7, 0.004], [1180, 0.5, 0.006]], { gain: 0.3, room: 0.5 });
  whistle(desk, slam - 0.36, 0.23, (share) => slide(560, 2100, share ** 1.2), { gain: 0.1, room: 0.3 });
  // The table.
  blow(desk, slam, { gain: 1, from: 240, to: 41, long: 0.5, crack: 0.8, room: 0.2, hall: 0.25 });
  table(desk, slam, { gain: 0.5, room: 0.35, hall: 0.12 });
  horns(desk, slam, 1.05, ['D2', 'F2', 'D3', 'G#3'].map(hz), { gain: 0.3, rise: 0.02, fall: 0.8, open: (time) => 300 + 1500 * fade(time, 0.3), hall: 0.4 });
  // Everything on it flies: a hail of wood, thinner and thinner.
  for (let i = 0; i < 34; i++) {
    const late = 0.03 + 0.95 * (i / 34) ** 1.5 + 0.012 * lot();
    wood(desk, slam + late, 420 + 620 * (lot() * 0.5 + 0.5), { gain: 0.26 * fade(late, 0.55) * (0.7 + 0.3 * lot()), pan: 0.85 * lot(), room: 0.35, hall: 0.15 }, 1.1);
  }
  whoosh(desk, slam + 0.55, 0.62, { gain: 0.42, pan: (time) => slide(0.2, 1, time / 0.62), hall: 0.1 }, { low: 170, high: 1100, near: (share) => Math.sin(Math.PI * share ** 1.6) ** 2, seed: 12 });
  // The board turns over: old wood, then the wind from the other side.
  const creak = noise(31);
  let last = 0;
  for (let time = 0; time < 0.36; time += last) {
    last = 0.026 - 0.04 * time + 0.004 * creak();
    strike(desk, turn - 0.04 + time, [[240 + 420 * time, 1, 0.012], [610 + 900 * time, 0.8, 0.009], [1330 + 1500 * time, 0.4, 0.005]], { gain: 0.17 * arch(time, 0.36, 0.05, 0.1), pan: 0.3 * creak(), room: 0.4 });
  }
  riser(desk, turn - 0.05, dive - turn + 0.05, { gain: 0.85, hall: 0.12 }, { from: hz('D3'), octaves: 2.2, grain: 7, seed: 8 });
  whoosh(desk, turn - 0.05, dive - turn, { gain: 1, pan: (time) => -0.6 + 1.6 * time }, { low: 200, high: 3000, near: (share) => share ** 1.8, seed: 14 });
}

function sea(desk: Desk, { dive, back, found }: Score): void {
  blow(desk, dive, { gain: 0.95, from: 150, to: 38, long: 0.55, crack: 0.35, hall: 0.25 });
  splash(desk, dive, 1.1, { gain: 0.6, hall: 0.2 }, 3);
  for (let i = 0; i < 16; i++) bubble(desk, dive + 0.06 + 0.5 * (i / 16) ** 1.4, 380 + 700 * (lot() * 0.5 + 0.5), { gain: 0.13, pan: 0.8 * lot(), hall: 0.2 });
  const long = back - dive;
  const [random, lid, other, calm] = [noise(61), filter(RATE), filter(RATE), noise(62)];
  for (const side of [-1, 1]) {
    add(desk, dive + 0.1, long - 0.1, { gain: 0.26, pan: side * 0.8 }, (time) => {
      const swell = 0.6 + 0.4 * Math.sin(2 * Math.PI * (0.62 * time + 0.2 * side));
      (side < 0 ? lid : other).run(side < 0 ? random() : calm(), 420 + 900 * swell, 0.6);
      return (side < 0 ? lid : other).low * swell * Math.min(1, time / 0.4);
    });
  }
  // The kraken wakes.
  const [deep, rough] = [wave(), wave(0.3)];
  const mouth = filter(RATE);
  add(desk, dive + 0.12, Math.min(long - 0.14, 1), { gain: 0.34, hall: 0.35 }, (time) => {
    const pitch = 74 + 34 * Math.sin(Math.PI * Math.min(1, time / 0.9));
    mouth.run(drive(deep((pitch + 38 * rough(31 / RATE)) / RATE), 4), 300 + 500 * Math.sin(Math.PI * Math.min(1, time / 0.8)), 1.6);
    return mouth.band * arch(time, Math.min(long - 0.14, 1), 0.12, 0.3);
  });
  if (!found) {
    horns(desk, dive + 0.1, long - 0.12, ['D3', 'A3', 'E4'].map(hz), { gain: 0.2, rise: 0.25, fall: 0.2, open: () => 1100, hall: 0.5 });
    return;
  }
  // CHESS 2 comes out of the water letter by letter, and with it the notes of Storm Games for the first time.
  for (let i = 0; i < 7; i++) if (i !== 5) splash(desk, dive + 0.34 + 0.05 * i, 0.28, { gain: 0.15, pan: -0.6 + 0.2 * i, hall: 0.1 }, 20 + i);
  const chords = [['D3', 'A3', 'D4'], ['A2', 'A3', 'E4'], ['B2', 'B3', 'F#4'], ['G2', 'D4', 'B4'], ['D3', 'F#4', 'A4']];
  [0.36, 0.53, 0.7, 0.87, 1.12].forEach((late, i) => {
    const end = [0.16, 0.16, 0.16, 0.24, long - 1.12][i] as number;
    horns(desk, dive + late, end, (chords[i] as string[]).map(hz), { gain: 0.33, rise: 0.014, fall: i === 4 ? 0.2 : 0.06, open: (time) => 900 + 2200 * fade(time, 0.16), hall: 0.4 });
    drum(desk, dive + late, i === 4 ? 73 : 92, { gain: i === 4 ? 0.6 : 0.26, hall: 0.25 });
  });
  glass(desk, dive + 1.12, hz('D6'), 0.8, { gain: 0.06, hall: 0.8 });
}

/** The king is alone, lightning strikes, and in the quiet after it stands the name. */
function finale(desk: Desk, score: Score, name: MotifName): void {
  const { dark, bolt, knock, motif, end } = score;
  whistle(desk, dark + 0.05, 0.11, (share) => slide(330, 520, share), { gain: 0.07, room: 0.6 });
  blow(desk, bolt, { gain: 0.9, from: 260, to: 40, long: 0.34, crack: 0.9, hall: 0.3 });
  thunder(desk, bolt, 1.5, { gain: 0.6, hall: 0.3 });
  // One clean chord: the pure overtones of one deep D, and only the fifth where the motif is to say more.
  const root = hz('D2');
  [2, 3, 4, 6, 8].forEach((k, i) => piano(desk, bolt + 0.012 * i, root * k, 0.62 - 0.05 * i, { gain: 0.21 - 0.02 * i, pan: 0.2 * (i % 2 ? 1 : -1), hall: 0.5 }, 0.35));
  [2, 3, 4, 6].forEach((k, i) => {
    const [tone, over, third] = [wave(), wave(0.2), wave(0.5)];
    const long = end + 0.5 - bolt;
    add(desk, bolt, long, { gain: 0.034 - 0.004 * i, pan: i % 2 ? 0.55 : -0.55, hall: 0.6 }, (time) => {
      const pitch = (root * k * (1 + 0.0009 * Math.sin(2 * Math.PI * (0.7 + 0.13 * i) * time))) / RATE;
      return (tone(pitch) + 0.34 * over(pitch * 2) + 0.12 * third(pitch * 3)) * ease(time / 0.35) * Math.min(1, (long - time) / 1.1);
    });
  });
  // He puts his foot down.
  wood(desk, knock, 214, { gain: 0.72, room: 0.4, hall: 0.12 }, 1.3);
  wood(desk, knock, 418, { gain: 0.5, room: 0.45, hall: 0.12 }, 1.1);
  blow(desk, knock, { gain: 0.36, from: 200, to: 78, long: 0.07, crack: 0.3, room: 0.3 });
  // The five notes.
  const deep = name === 'dark';
  MOTIFS[name].forEach((note, i) => {
    const at = motif[i] as number;
    const last = i === 4;
    const place = { gain: last ? 0.19 : 0.155, pan: -0.24 + 0.12 * i, room: 0.12, hall: 0.45 };
    if (deep) {
      piano(desk, at, hz(note), last ? 1.7 : 0.9, { ...place, gain: place.gain * 1.25 }, 0.25);
      piano(desk, at, hz(note) / 2, last ? 1.7 : 0.8, { ...place, gain: place.gain * 0.75 }, 0.4);
      marimba(desk, at, hz(note) * 2, { ...place, gain: place.gain * 0.24 });
    } else {
      marimba(desk, at, hz(note), place);
      piano(desk, at, hz(note), last ? 1.5 : 0.8, { ...place, gain: place.gain * 0.75 }, 0.35);
      glass(desk, at, hz(note) * 2, last ? 0.9 : 0.4, { ...place, gain: place.gain * 0.12 });
    }
  });
  // The last note says which chord it was all the time.
  (deep ? ['D3', 'A3', 'F4'] : ['D3', 'A3', 'F#4']).forEach((note, i) => piano(desk, (motif[4] as number) + 0.006 * i, hz(note), 1.6, { gain: 0.075, pan: 0.3 * (i - 1), hall: 0.5 }, 0.45));
}

/* All together */

/** The dry sounds and what the rooms make of them. */
function heard(desk: Desk): Stereo {
  const all = desk.dry;
  mixed(all, roomOf(desk.room, { long: 0.45, size: 0.32, bright: 6500, wait: 0.004 }, desk.rate), 0.8);
  mixed(all, roomOf(desk.hall, { long: 2.1, size: 1, bright: 4800, wait: 0.016 }, desk.rate), 0.75);
  return all;
}

/** It is quiet for a moment before every blow, also in the rooms: that is why the blow is strong. */
function hushed(sound: Stereo, moments: readonly number[], rate: number): void {
  const DOWN = 0.03;
  for (const moment of moments) {
    const [from, to] = [Math.round((moment - HUSH - DOWN / 2) * rate), Math.round(moment * rate)];
    for (let i = Math.max(0, from); i < to; i++) {
      const gain = Math.max(0.012, 1 - (i - from) / (DOWN * rate));
      sound.left[i] = (sound.left[i] as number) * gain;
      sound.right[i] = (sound.right[i] as number) * gain;
    }
  }
}

/**
 * The moves are taken back: the recording itself runs backwards, as fast as the picture does. Many of its
 * samples fall on one of the new ones, so their mean is taken.
 */
function rewound(story: Stereo, score: Score, rate: number): Stereo {
  const { back, dark, whole } = score;
  const many = Math.round((dark - back) * rate);
  const out = silence(many);
  const lids = [filter(rate), filter(rate)];
  const floors = [filter(rate), filter(rate)];
  let spot = back * rate;
  for (let i = 0; i < many; i++) {
    const next = storyAt(score, back + (i + 1) / rate) * rate;
    const [low, high] = [Math.max(0, Math.floor(next)), Math.max(Math.floor(next) + 1, Math.ceil(spot))];
    const share = i / many;
    // The slow beginning is no sound yet but a pull.
    const loud = Math.min(1, share * 9) * Math.min(1, (many - i) / (0.012 * rate)) * 1.25;
    (['left', 'right'] as const).forEach((side, k) => {
      let sum = 0;
      for (let j = low; j < high; j++) sum += story[side][j] ?? 0;
      const [lid, floor] = [lids[k] as ReturnType<typeof filter>, floors[k] as ReturnType<typeof filter>];
      lid.run((sum / (high - low)) * Math.sqrt(high - low), 7500, 0.6);
      floor.run(lid.low, 160, 0.7);
      out[side][i] = drive(floor.high * loud, 1.8) * 0.2;
    });
    spot = next;
  }
  void whole;
  return out;
}
/** When a moment of the story comes by once more while everything runs backwards. */
const againAt = ({ back, dark, whole }: Score, moment: number): number => back + (dark - back) * ((back - moment) / (back - whole)) ** (1 / 1.5);

function clicks(desk: Desk, score: Score): void {
  const { back, dark, whole, open, words, cover, heart, slam, turn, dive } = score;
  // The button of the recorder.
  strike(desk, 0, [[310, 1, 0.012], [940, 0.7, 0.007], [2200, 0.5, 0.004]], { gain: 0.5, room: 0.3 });
  const moves = [dive, turn, slam + 0.5, slam, heart + 0.3, heart, cover + 0.8, cover, ...[...words].reverse(), open, whole + 0.04];
  moves.forEach((moment, i) => wood(desk, againAt(score, moment) - back, 760 - 26 * i, { gain: 0.34, pan: i % 2 ? 0.45 : -0.45, room: 0.3 }, 0.8));
  riser(desk, 0.1, dark - back - 0.1, { gain: 0.2 }, { from: hz('D3'), octaves: 2.5, grain: 12, seed: 21 });
}

export interface Track extends Stereo {
  rate: number;
}

/** How loud the whole is before the limiter. */
const LOUD = 0.72;

export function trackOf(score: Score, name: MotifName): Track {
  const { open, cover, heart, slam, dive, back, dark, end } = score;
  const story = deskOf(back + 0.02, RATE);
  start(story, score);
  opening(story, score);
  grump(story, score);
  horde(story, score);
  night(story, score);
  sea(story, score);
  const first = heard(story);
  hushed(first, [open, cover, heart, slam, dive], RATE);

  const middle = deskOf(dark - back, RATE);
  clicks(middle, score);
  const second = heard(middle);
  mixed(second, rewound(first, score, RATE));

  const last = deskOf(end + TAIL - dark, RATE);
  finale(last, shifted(score, -dark), name);
  const third = heard(last);

  const all = silence(Math.round((end + TAIL) * RATE));
  for (const [part, at] of [[first, 0], [second, back], [third, dark]] as const) {
    const [from, to] = [Math.round(at * RATE), at === 0 ? Math.round(back * RATE) : Math.min(all.left.length, Math.round(at * RATE) + part.left.length)];
    for (const side of ['left', 'right'] as const) for (let i = from; i < to; i++) all[side][i] = (all[side][i] as number) + (part[side][i - from] ?? 0);
  }
  // Nothing below the hearing, a warm edge, and no peak above the limit.
  const floors = [filter(RATE), filter(RATE)];
  (['left', 'right'] as const).forEach((side, k) => {
    const floor = floors[k] as ReturnType<typeof filter>;
    const samples = all[side];
    for (let i = 0; i < samples.length; i++) {
      floor.run((samples[i] as number) * LOUD, 28, 0.7);
      const left = (samples.length - i) / RATE;
      samples[i] = Math.tanh(floor.high * 1.1) * ease(left / 0.8);
    }
  });
  return { ...limited(all, 0.89, RATE), rate: RATE };
}

/** The same score with all its times moved. */
function shifted(score: Score, by: number): Score {
  const move = <T>(value: T): T => (typeof value === 'number' ? value + by : Array.isArray(value) ? value.map(move) : value) as T;
  return Object.fromEntries(Object.entries(score).map(([key, value]) => [key, move(value)])) as unknown as Score;
}
