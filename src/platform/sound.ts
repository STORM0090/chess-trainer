// Plays the synthesised sounds through Web Audio. A sound that cannot be played now is
// dropped, never played later: a move heard a second after it was made is worse than silence.

import type { SoundVolume } from '../core/progress';
import { BADGE_SOUND_NAMES, SOUND_NAMES, synthesise, type SoundName } from '../core/sound-synthesis';

/** A sound that starts later than this after its move is dropped. */
const LATEST_START_MS = 150;

/**
 * The sounds are made for "normal". "Loud" is as loud as the first sounds of M10 were; no sound
 * has a peak above 0.3, so it does not clip.
 */
export const GAIN: Record<SoundVolume, number> = { quiet: 0.45, normal: 1, loud: 2.7 };

/** A sound that a part of the app brings with it, so its recipe is not loaded at the start. */
export interface OwnSound {
  name: string;
  make: (rate: number) => Float32Array<ArrayBuffer>;
}
type Sound = SoundName | OwnSound;
const nameOf = (sound: Sound): string => (typeof sound === 'string' ? sound : sound.name);

let context: AudioContext | undefined;
let failed = false;
let isOn = (): boolean => false;
let gain = (): number => 1;
const buffers = new Map<string, AudioBuffer>();
const playing = new Set<AudioBufferSourceNode>();
/** The badge that sounds now: the next one cuts it off, so fast stepping is no jumble. */
let badge: { source: AudioBufferSourceNode; level: GainNode } | undefined;
const isBadge = (sound: Sound): boolean => (BADGE_SOUND_NAMES as readonly Sound[]).includes(sound);

/** Something that goes on for long, like the music of a battle. */
let company: ((audio: AudioContext, volume: number) => void) | undefined;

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
  if (!document.hidden) company?.(context, gain());
  // The page may have been left while the speaker was waking up.
  releaseSpeaker();
}

function bufferFor(audio: AudioContext, sound: Sound): AudioBuffer {
  let buffer = buffers.get(nameOf(sound));
  if (!buffer) {
    const samples = typeof sound === 'string' ? synthesise(sound, audio.sampleRate) : sound.make(audio.sampleRate);
    buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
    buffer.copyToChannel(samples, 0);
    buffers.set(nameOf(sound), buffer);
  }
  return buffer;
}

let preparing = false;

/** Computes the sounds ahead, one at a time between other work, so the first ones are not late. */
function prepare(): void {
  if (preparing) return;
  preparing = true;
  const step = () => {
    const next = [...SOUND_NAMES, ...BADGE_SOUND_NAMES].find((name) => !buffers.has(name));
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

/**
 * For something that goes on for long: `begin` is called whenever the speaker has woken up, so more than once. The speaker
 * sleeps as before while the page is hidden, and wakes by itself when it is seen again. Returns how to end it.
 */
export function accompany(begin: (audio: AudioContext, volume: number) => void): () => void {
  company = begin;
  // Before the first touch no browser lets it: then the touch wakes it, see `initSound`.
  if (context || navigator.userActivation?.hasBeenActive) seen();
  return () => {
    if (company === begin) company = undefined;
  };
}

const seen = (): void => {
  if (company && isOn() && !document.hidden) void wake();
};

let isAside = false;

/**
 * For something that has a sound of its own and needs every picture, like the launch intro: until the returned function
 * is called, no touch wakes the speaker of the app, so its sounds are not computed beside those pictures.
 */
export function stepAside(): () => void {
  isAside = true;
  return () => void (isAside = false);
}

/** Call once at start. Listens for as long as the page lives. */
export function initSound(soundOn: () => boolean, volume: () => SoundVolume): void {
  isOn = soundOn;
  gain = () => GAIN[volume()];
  const onGesture = () => {
    if (isOn() && !isAside) void wake();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const) {
    window.addEventListener(type, onGesture, { capture: true, passive: true });
  }
  // In the background the speaker is let go; the next touch or move wakes it.
  document.addEventListener('visibilitychange', () => {
    releaseSpeaker();
    seen();
  });
}

/** Ends the sound of a badge without a click. */
export function stopBadgeSound(): void {
  if (!badge || !context) return;
  const { source, level } = badge;
  badge = undefined;
  const now = context.currentTime;
  level.gain.setValueAtTime(level.gain.value, now);
  level.gain.linearRampToValueAtTime(0, now + 0.04);
  source.stop(now + 0.05);
}

function start(sound: Sound): void {
  if (!context) return;
  const source = context.createBufferSource();
  source.buffer = bufferFor(context, sound);
  const level = context.createGain();
  level.gain.value = gain();
  source.connect(level).connect(context.destination);
  source.onended = () => {
    playing.delete(source);
    if (badge?.source === source) badge = undefined;
    releaseSpeaker();
  };
  playing.add(source);
  if (isBadge(sound)) {
    stopBadgeSound();
    badge = { source, level };
  }
  source.start();
  soundLog.played++;
}

/**
 * Plays a sound now or not at all. `latest` is how long it may wait for the speaker to wake up;
 * a sound the player asked for in the settings may wait longer.
 */
export function playSound(sound: Sound, latest = LATEST_START_MS): void {
  // A bot's answer after the phone was locked.
  if (document.hidden) {
    soundLog.dropped++;
    return;
  }
  if (context?.state === 'running') {
    start(sound);
    return;
  }
  const asked = performance.now();
  let started = false;
  void wake(() => {
    started = !document.hidden && performance.now() - asked < latest;
    if (started) start(sound);
  }).then(() => {
    if (!started) soundLog.dropped++;
  });
}
