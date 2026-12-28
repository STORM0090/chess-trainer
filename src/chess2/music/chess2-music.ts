// Plays the music of a battle. It is loaded when a battle begins (its name begins with "chess2", or it would be installed
// with the trainer).
//
// No long recordings: every note is a short sample of its own, computed once, and they are put on the clock of the speaker
// a second ahead. So a mood can change in the middle of a bar, the tune never repeats itself in the same way, and the
// memory holds some fifty short sounds and not minutes of music.

import { BARS, BEAT, HUSH_BARS, hushOf, notesOf, orderOf, ALL_NOTES, type Layer, type Motif, type Note } from './score.ts';
import { nameOf, samplesOf } from './voices.ts';

/**
 * How loud it is next to the sounds, which are made for 1. By this the loudest moments of the music are about a quarter
 * of those of the sounds, as far as the speaker of a phone plays them (tests/chess2-music.test.ts measures it).
 */
export const LEVEL = 0.08;
/** What is left of it while something is announced. */
const DUCKED = 0.3;
/** Notes are put on the clock so far ahead, in seconds, and looked after so often. */
const AHEAD = 1.3;
const LOOK_MS = 350;
/** How fast one mood gives way to another: after three times this it is done. */
const FADE = 0.28;

export type Mood = 'calm' | 'foe' | 'hush';

/** What is heard in a mood. In the calm there is a whistle in every other section. */
export const HEARD: Record<Mood, readonly Layer[]> = { calm: ['walk', 'whistle'], foe: ['walk', 'marimba'], hush: ['hush'] };

export interface Music {
  /** The mood of the battle now, and whose motif is heard when it is about to strike. */
  feel(mood: Mood, motif?: Motif): void;
  /** Makes room for a sound of the battle. */
  duck(seconds: number): void;
  /** Dies away. */
  stop(): void;
}

/** A stretch of music with a beginning of its own: a walk, or a near silence. */
interface Phase {
  isHush: boolean;
  gain: GainNode;
  /** When its first bar begins, on the clock of the speaker. */
  origin: number;
  layers: Map<Layer, { gain: GainNode; until: number }>;
  /** The notes of the stretch that begins at that beat, and where the next one begins. */
  parts: { from: number; notes: (layer: Layer) => readonly Note[] }[];
  end: number;
}

/** `volume` is that of the settings. */
export function openMusic(audio: AudioContext, volume: number, random: () => number = Math.random): Music {
  // Nothing is above a tenth of this rate, and half of it is half the memory.
  const rate = audio.sampleRate / 2;
  const buffers = new Map<string, AudioBuffer>();
  const bufferOf = (note: Note): AudioBuffer => {
    const name = nameOf(note);
    let buffer = buffers.get(name);
    if (!buffer) {
      const samples = samplesOf(note, rate);
      buffer = audio.createBuffer(1, samples.length, rate);
      buffer.copyToChannel(samples, 0);
      buffers.set(name, buffer);
    }
    return buffer;
  };
  // Computed ahead one at a time between other work, so neither the map nor the music has to wait.
  let coming = 0;
  let cooking: ReturnType<typeof setTimeout> | undefined;
  const cook = () => {
    while (coming < ALL_NOTES.length && buffers.has(nameOf(ALL_NOTES[coming] as Note))) coming++;
    const note = ALL_NOTES[coming];
    if (!note) return;
    bufferOf(note);
    cooking = setTimeout(cook, 25);
  };
  cook();

  const knob = (value: number, to: AudioNode): GainNode => {
    const gain = audio.createGain();
    gain.gain.value = value;
    gain.connect(to);
    return gain;
  };
  const turn = ({ gain }: GainNode, value: number, at = audio.currentTime, speed = FADE) => gain.setTargetAtTime(value, at, speed);
  const main = knob(LEVEL * volume, audio.destination);
  const room = knob(1, main);

  const order = orderOf(random);
  let sections = 0;
  let mood: Mood | undefined;
  let motif: Motif | undefined;
  let phase: Phase | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;

  const heard = (layer: Layer): boolean => mood !== undefined && HEARD[mood].includes(layer);

  const more = (now: Phase): void => {
    if (now.isHush) {
      now.parts.push({ from: now.end, notes: () => hushOf(motif) });
      now.end += HUSH_BARS * 4;
      return;
    }
    const section = order.next().value;
    const whistles = sections++ % 2 === 1;
    now.parts.push({ from: now.end, notes: (layer) => (layer === 'hush' || (layer === 'whistle' && !whistles) ? [] : notesOf(layer, section)) });
    now.end += BARS * 4;
  };

  const play = (note: Note, at: number, to: AudioNode): void => {
    const source = audio.createBufferSource();
    source.buffer = bufferOf(note);
    const loud = knob(note.loud, to);
    source.connect(loud);
    source.onended = () => loud.disconnect();
    source.start(at);
  };

  /** Puts the notes of the next second on the clock. */
  const look = (): void => {
    if (!phase || audio.state !== 'running') return;
    const now = audio.currentTime;
    const horizon = now + AHEAD;
    const { origin } = phase;
    while (origin + phase.end * BEAT < horizon) more(phase);
    // What is over is let go.
    while (phase.parts[1] && origin + phase.parts[1].from * BEAT < now - BEAT) phase.parts.shift();
    for (const [layer, line] of phase.layers) {
      if (!heard(layer)) continue;
      // When the page was busy for long, what is late is left out and not caught up with.
      const from = Math.max(line.until, now + 0.03);
      for (const part of phase.parts) {
        for (const note of part.notes(layer)) {
          const at = origin + (part.from + note.at) * BEAT;
          if (at >= from && at < horizon) play(note, at, line.gain);
        }
      }
      line.until = horizon;
    }
  };

  /** The next beat, so a new stretch falls into the step of the old one. */
  const nextBeat = (): number => {
    const now = audio.currentTime + 0.12;
    return phase && now > phase.origin ? phase.origin + Math.ceil((now - phase.origin) / BEAT) * BEAT : now;
  };

  const enter = (isHush: boolean): void => {
    const origin = nextBeat();
    if (phase) {
      const { gain } = phase;
      turn(gain, 0);
      setTimeout(() => gain.disconnect(), 4000);
    }
    const gain = knob(1, room);
    const layers: Layer[] = isHush ? ['hush'] : ['walk', 'marimba', 'whistle'];
    phase = { isHush, gain, origin, layers: new Map(layers.map((layer) => [layer, { gain: knob(heard(layer) ? 1 : 0, gain), until: 0 }])), parts: [], end: 0 };
  };

  const tend = () => {
    clearInterval(timer);
    timer = undefined;
    if (audio.state !== 'running') return;
    timer = setInterval(look, LOOK_MS);
    look();
  };
  audio.addEventListener('statechange', tend);

  return {
    feel(next, whose) {
      if (next === mood && whose === motif) return;
      const was = mood;
      [mood, motif] = [next, whose];
      const isHush = next === 'hush';
      if (!phase || phase.isHush !== isHush) enter(isHush);
      else if (was !== next) for (const [layer, { gain }] of phase.layers) turn(gain, heard(layer) ? 1 : 0);
      if (timer === undefined) tend();
      else look();
    },
    duck(seconds) {
      const now = audio.currentTime;
      room.gain.cancelScheduledValues(now);
      turn(room, DUCKED, now, 0.05);
      turn(room, 1, now + seconds, 0.35);
    },
    stop() {
      clearTimeout(cooking);
      clearInterval(timer);
      audio.removeEventListener('statechange', tend);
      phase = undefined;
      turn(main, 0, audio.currentTime, 0.15);
      setTimeout(() => main.disconnect(), 1500);
    },
  };
}
