// Plays the synthesised sounds through Web Audio. A sound that cannot be played now is
// dropped, never played later: a move heard a second after it was made is worse than silence.

import { SOUND_NAMES, synthesise, type SoundName } from '../core/sound-synthesis';

/** A sound that starts later than this after its move is dropped. */
const LATEST_START_MS = 150;

let context: AudioContext | undefined;
let failed = false;
const buffers = new Map<SoundName, AudioBuffer>();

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
function wake(): Promise<void> {
  if (failed) return Promise.resolve();
  try {
    // "interactive" asks for the shortest delay between the call and the speaker.
    context ??= new AudioContext({ latencyHint: 'interactive' });
    if (context.state === 'running') prepare();
    else return context.resume().then(prepare, () => undefined);
    return Promise.resolve();
  } catch {
    failed = true;
    return Promise.resolve();
  }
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

/** Computes the sounds ahead, one at a time between other work, so the first ones are not late. */
let preparing = false;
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

/** Call once at start. Listens for as long as the page lives; costs nothing when sound is off. */
export function initSound(isOn: () => boolean): void {
  const onGesture = () => {
    if (isOn()) void wake();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const) {
    window.addEventListener(type, onGesture, { capture: true, passive: true });
  }
  // In the background the speaker is let go; the next touch or move wakes it.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && context?.state === 'running') context.suspend().catch(() => undefined);
  });
}

function start(name: SoundName): void {
  if (!context) return;
  const source = context.createBufferSource();
  source.buffer = bufferFor(context, name);
  source.connect(context.destination);
  source.start();
  soundLog.played++;
}

export function playSound(name: SoundName): void {
  if (context?.state === 'running') {
    start(name);
    return;
  }
  // The very first sound comes with the touch that wakes the speaker: a few milliseconds.
  const asked = performance.now();
  void wake().then(() => {
    if (context?.state === 'running' && performance.now() - asked < LATEST_START_MS) start(name);
    else soundLog.dropped++;
  });
}
