// Plays the synthesised sounds through Web Audio. A sound that cannot be played now is
// dropped, never played later: a move heard a second after it was made is worse than silence.

import type { SoundVolume } from '../core/progress';
import { SOUND_NAMES, synthesise, type SoundName } from '../core/sound-synthesis';

/** A sound that starts later than this after its move is dropped. */
const LATEST_START_MS = 150;

/**
 * The sounds are made for "normal". "Loud" is as loud as the first sounds of M10 were; no sound
 * has a peak above 0.3, so it does not clip.
 */
export const GAIN: Record<SoundVolume, number> = { quiet: 0.45, normal: 1, loud: 2.7 };

let context: AudioContext | undefined;
let failed = false;
let isOn = (): boolean => false;
let gain = (): number => 1;
const buffers = new Map<SoundName, AudioBuffer>();
const playing = new Set<AudioBufferSourceNode>();

/** For the diagnostics page: is it the app or the phone that is silent? */
export const soundLog = { played: 0, dropped: 0 };

export function soundState(): string {
  if (failed) return 'failed';
  return context?.state ?? 'none';
}

/**
 * Browsers start audio only from a touch or a key. The context is made on the first one, and
 * woken again after a call or another app had the speaker (iOS leaves it "interrupted").
 */
async function wake(awake: () => void = () => undefined): Promise<void> {
  if (failed) return;
  try {
    // "interactive" asks for the shortest delay between the call and the speaker.
    context ??= new AudioContext({ latencyHint: 'interactive' });
  } catch {
    failed = true;
    return;
  }
  try {
    if (context.state !== 'running') await context.resume();
  } catch {
    return;
  }
  awake();
  prepare();
  // The page may have been left while the speaker was waking up.
  releaseSpeaker();
}

function bufferFor(audio: AudioContext, name: SoundName): AudioBuffer {
  let buffer = buffers.get(name);
  if (!buffer) {
    const samples = synthesise(name, audio.sampleRate);
    buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
    buffer.copyToChannel(samples, 0);
    buffers.set(name, buffer);
  }
  return buffer;
}

let preparing = false;

/** Computes the sounds ahead, one at a time between other work, so the first ones are not late. */
function prepare(): void {
  if (preparing) return;
  preparing = true;
  const step = () => {
    const next = SOUND_NAMES.find((name) => !buffers.has(name));
    if (!context || !next) return;
    bufferFor(context, next);
    setTimeout(step, 30);
  };
  setTimeout(step, 30);
}

/** Lets the speaker go when nobody needs it: the page is hidden, or sounds are off. */
export function releaseSpeaker(): void {
  if (context?.state !== 'running') return;
  if (document.hidden) {
    // Otherwise the rest of a long sound would be heard on coming back.
    for (const source of playing) source.stop();
    playing.clear();
  }
  if (document.hidden || (!isOn() && playing.size === 0)) context.suspend().catch(() => undefined);
}

/** Call once at start. Listens for as long as the page lives. */
export function initSound(soundOn: () => boolean, volume: () => SoundVolume): void {
  isOn = soundOn;
  gain = () => GAIN[volume()];
  const onGesture = () => {
    if (isOn()) void wake();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const) {
    window.addEventListener(type, onGesture, { capture: true, passive: true });
  }
  // In the background the speaker is let go; the next touch or move wakes it.
  document.addEventListener('visibilitychange', releaseSpeaker);
}

function start(name: SoundName): void {
  if (!context) return;
  const source = context.createBufferSource();
  source.buffer = bufferFor(context, name);
  const level = context.createGain();
  level.gain.value = gain();
  source.connect(level).connect(context.destination);
  source.onended = () => {
    playing.delete(source);
    releaseSpeaker();
  };
  playing.add(source);
  source.start();
  soundLog.played++;
}

/**
 * Plays a sound now or not at all. `latest` is how long it may wait for the speaker to wake up;
 * a sound the player asked for in the settings may wait longer.
 */
export function playSound(name: SoundName, latest = LATEST_START_MS): void {
  // A bot's answer after the phone was locked.
  if (document.hidden) {
    soundLog.dropped++;
    return;
  }
  if (context?.state === 'running') {
    start(name);
    return;
  }
  const asked = performance.now();
  let started = false;
  void wake(() => {
    started = !document.hidden && performance.now() - asked < latest;
    if (started) start(name);
  }).then(() => {
    if (!started) soundLog.dropped++;
  });
}
