// The instruments, computed like all the sounds of the app (core/sound-synthesis.ts), one sample for every note that is
// played. The old rules hold: everything swells instead of clicking, and has next to nothing above 2.5 kHz. The speaker
// of a phone plays little below 200 Hz, so what is low is heard by its overtones.

import { cook, noise, swell, type Strike } from '../../core/sound-synthesis.ts';
import { tone, wash } from '../tones.ts';
import { BEAT, MOTIFS, MOTIF_NAMES, pitchOf, type Note, type Voice } from './score.ts';

const { sin, exp, min, max, PI, floor } = Math;

/** Adds a sound that is a function of the time. */
const drawn = (seconds: number, wave: (time: number, i: number, rate: number) => number): Strike => (out, rate) => {
  const end = min(out.length, floor(seconds * rate));
  for (let i = 0; i < end; i++) out[i] = (out[i] ?? 0) + wave(i / rate, i, rate);
};

/** A double bass, plucked: the finger bends the string a little, and the high overtones are gone first. */
function plucked(pitch: number): Strike {
  // How loud every overtone still is; it loses the same share with every sample.
  const partials = Array.from({ length: 9 }, (_, i) => ({ k: i + 1, loud: i === 0 ? 0.8 : 1 / (i + 1) ** 0.75 })).filter(({ k }) => k * pitch < 1300);
  let fading: number[] | undefined;
  return drawn(0.95, (time, _, rate) => {
    fading ??= partials.map(({ k }) => exp(-(k ** 0.7) / 0.42 / rate));
    const phase = 2 * PI * pitch * (time + 0.0006 * (1 - exp(-time / 0.03)));
    let sum = 0;
    for (let i = 0; i < partials.length; i++) {
      const partial = partials[i] as { k: number; loud: number };
      sum += partial.loud * sin(partial.k * phase + partial.k);
      partial.loud *= fading[i] as number;
    }
    return swell(time, 0.007) * sum;
  });
}

/** A bar of rosewood under a soft mallet. */
const struck = (pitch: number): Strike =>
  drawn(0.75, (time) => {
    const phase = 2 * PI * pitch * time;
    const high = pitch * 3.93 < 2200 ? 0.12 : 0.03;
    return swell(time, 0.006) * (exp(-time / 0.15) * sin(phase) + high * exp(-time / 0.035) * sin(3.93 * phase));
  });

/** Somebody whistles to himself: slides into the note from below and trembles when it is long. */
function whistled(pitch: number, seconds: number): Strike {
  const random = noise(Math.round(pitch));
  let [phase, breath] = [0, 0];
  return drawn(seconds + 0.08, (time, _, rate) => {
    const slide = 1 - 0.05 * exp(-time / 0.035);
    const tremble = 1 + 0.009 * min(1, max(0, time - 0.18) * 5) * sin(2 * PI * 5.2 * time);
    phase += (2 * PI * pitch * slide * tremble) / rate;
    breath += 0.12 * (random() - breath);
    return swell(time, 0.05) * swell(max(0, seconds + 0.08 - time), 0.09) * (sin(phase) * (1 + 0.5 * breath) + 0.05 * sin(2 * phase));
  });
}

/** Something like a bassoon in the cellar. */
const PARTIALS = [0.6, 0.75, 1, 0.9, 0.7, 0.45, 0.28, 0.16];
function blown(seconds: number, pitchAt: (time: number) => number, wobble: number): Strike {
  let phase = 0;
  return drawn(seconds, (time, _, rate) => {
    const pitch = pitchAt(time);
    phase += (2 * PI * pitch) / rate;
    let sum = 0;
    for (let k = 0; k < PARTIALS.length && (k + 1) * pitch < 1250; k++) sum += (PARTIALS[k] as number) * sin((k + 1) * phase + k * k);
    return swell(time, 0.09) * swell(max(0, seconds - time), 0.22) * (1 + wobble * sin(2 * PI * 4.3 * time)) * sum;
  });
}

/** The notes of a motif run into one another. */
function crept(names: readonly string[], seconds: number): Strike {
  const pitches = names.map(pitchOf);
  // The last note is held for as long as two of the others.
  const each = seconds / (pitches.length + 1);
  return blown(
    seconds,
    (time) => {
      const n = min(pitches.length - 1, floor(time / each));
      const [from, to] = [pitches[max(0, n - 1)] as number, pitches[n] as number];
      return from + (to - from) * swell(time - n * each, each * 0.6);
    },
    0.2,
  );
}

/** How loud the instruments are to one another. */
const LEVELS: Record<Voice, number> = { bass: 0.62, swish: 0.21, tap: 0.14, marimba: 0.25, whistle: 0.14, reed: 0.26, heart: 0.42, motif: 0.27 };

/** Notes that sound the same have the same name. */
export const nameOf = ({ voice, pitch, held }: Note): string => `${voice} ${pitch.toFixed(1)}${voice === 'whistle' || voice === 'reed' ? ` ${held.toFixed(2)}` : ''}`;

function recipeOf({ voice, pitch, held }: Note): [seconds: number, strikes: Strike[]] {
  const long = held * BEAT;
  switch (voice) {
    case 'bass':
      return [0.97, [plucked(pitch)]];
    case 'marimba':
      return [0.77, [struck(pitch)]];
    case 'whistle':
      return [long + 0.1, [whistled(pitch, long)]];
    case 'reed':
      return [long + 0.02, [blown(long, () => pitch, 0.06)]];
    case 'motif':
      return [long + 0.02, [crept(MOTIFS[MOTIF_NAMES[pitch] ?? 'kraken'], long)]];
    case 'swish':
      return [0.36, [wash(0, 0.34, 1, 1250, 71)]];
    case 'tap':
      return [0.12, [wash(0, 0.1, 1, 950, 83), tone(0, 300, 0.05, 0.02)]];
    case 'heart':
      return [0.5, [tone(0, 190, 1, 0.09, { to: 118, rise: 0.012, overtone: 0.45 })]];
  }
}

/** The samples of a note at its own loudness among the others. */
export function samplesOf(note: Note, rate: number): Float32Array<ArrayBuffer> {
  const [seconds, strikes] = recipeOf(note);
  return cook({ seconds, peak: LEVELS[note.voice], strikes }, rate);
}
