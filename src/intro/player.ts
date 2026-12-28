// Plays the intro. The sound leads: every picture is drawn for the moment that is heard right now. If the
// phone is too slow, the picture becomes a little coarser and never slower.

import { createFilm, type Film } from './film.ts';
import { ease, mix, part } from './moves.ts';
import type { Score } from './score.ts';
import type { MotifName, Track } from './sound/track.ts';
import type { SoundOrder } from './sound/intro-sound.ts';

/** How the pictures came: all of them, how many in a second, and how many in the worst half second. */
export interface Pace {
  pictures: number;
  mean: number;
  least: number;
  /** How fine the scene was at the end: 1 is as fine as the screen. */
  share: number;
}

export interface Player {
  /** From a touch, or the speaker stays silent. */
  play(): void;
  /** Ends it at once; the sound fades in a moment. */
  stop(): void;
  free(): void;
}

export interface Wish {
  found: boolean;
  motif: MotifName;
  /** Whoever wants no movement gets the name and its notes, without the lightning. */
  calm: boolean;
}

/** More points than this no eye sees on a phone. */
const DENSEST = 3;
/** A picture may take so long; the rest is for the page and for a phone that gets warm. */
const GOAL_MS = 10.5;
const [COARSEST, FINEST] = [0.4, 1];
/** The heaviest moments, by the clock of the film. */
const HEAVY = [1.02, 2.9, 3.55, 4.7, 5.3, 6.9, 7.95, 9.2];
/** What no heavy moment has: the window, the rewind, the lightning, the name. */
const rareOf = ({ open, back, dark, bolt, end }: Score): number[] => [open + 0.1, mix(back, dark, 0.5), bolt + 0.02, end - 0.6];
/** With no movement it begins when the lightning is over. */
const CALM_FROM = 0.32;

function soundOf(order: SoundOrder): { track: Promise<Track | undefined>; stop: () => void } {
  let worker: Worker | undefined;
  const track = new Promise<Track | undefined>((resolve) => {
    try {
      worker = new Worker(new URL('./sound/intro-sound.ts', import.meta.url), { type: 'module', name: 'intro-sound' });
    } catch {
      return resolve(undefined);
    }
    worker.onmessage = ({ data }: MessageEvent<Track>) => resolve(data);
    // Without a sound the picture is still worth it.
    worker.onerror = () => resolve(undefined);
    worker.postMessage(order);
  });
  return { track: track.finally(() => worker?.terminate()), stop: () => worker?.terminate() };
}

/** Draws the heaviest pictures before anybody looks: the chip gets to know them, and we see how fast it is. */
async function fineness({ score, stage, draw }: Film, rest: () => Promise<void>): Promise<number> {
  const cost = (time: number, share: number): number => {
    const began = performance.now();
    draw(time, share);
    stage.finish();
    return performance.now() - began;
  };
  let [low, high] = [0, 0];
  for (const time of HEAVY) {
    // The first time is always slow.
    cost(time, 0.5);
    await rest();
    const small = cost(time, 0.5);
    // A machine without a graphics chip: nothing helps, so nobody waits for the rest.
    if (small > 60) return COARSEST;
    const large = cost(time, FINEST);
    if (large > high) [low, high] = [small, large];
    await rest();
  }
  for (const time of rareOf(score)) {
    cost(time, 0.5);
    await rest();
  }
  // A part of the time does not depend on the size, the rest grows with the number of points.
  const perPoint = Math.max(0.01, (high - low) / (FINEST ** 2 - 0.25));
  const fixed = Math.max(0, low - perPoint * 0.25);
  return Math.min(FINEST, Math.max(COARSEST, Math.sqrt(Math.max(0, GOAL_MS - fixed) / perPoint)));
}

export async function createPlayer(canvas: HTMLCanvasElement, wish: Wish, onEnd: (pace: Pace) => void): Promise<Player | undefined> {
  const rest = (): Promise<void> => new Promise((done) => setTimeout(done, 0));
  // The phone may be turned and the window pulled at any time: the picture has the shape of its place.
  const fit = (): void => {
    const density = Math.min(DENSEST, window.devicePixelRatio || 1);
    const wide = Math.max(2, Math.round(canvas.clientWidth * density));
    const high = Math.max(2, Math.round(canvas.clientHeight * density));
    if (canvas.width !== wide) canvas.width = wide;
    if (canvas.height !== high) canvas.height = high;
  };
  fit();
  const sound = soundOf(wish);
  let film: Film | undefined;
  try {
    film = await createFilm(canvas, wish.found, rest);
  } catch {
    film = undefined;
  }
  if (!film) {
    sound.stop();
    return undefined;
  }
  const { score, stage } = film;
  window.addEventListener('resize', fit);
  const first = wish.calm ? score.bolt + CALM_FROM : 0;
  let share = wish.calm ? FINEST : await fineness(film, rest);
  const track = await sound.track;
  const show = (time: number): void => {
    film.draw(time, share);
    if (wish.calm) canvas.style.opacity = String(ease(part(time, first, first + 0.5)));
  };

  let context: AudioContext | undefined;
  let level: GainNode | undefined;
  let frame = 0;

  const quiet = (seconds: number): void => {
    const own = context;
    if (!own || !level) return;
    level.gain.setTargetAtTime(0, own.currentTime, seconds / 4);
    setTimeout(() => void own.close().catch(() => undefined), seconds * 1000 + 100);
    context = undefined;
  };

  return {
    play() {
      cancelAnimationFrame(frame);
      quiet(0.05);
      fit();
      let heardAt: (() => number) | undefined;
      if (track) {
        try {
          const own = new AudioContext({ latencyHint: 'interactive' });
          const buffer = own.createBuffer(2, track.left.length, track.rate);
          buffer.copyToChannel(track.left, 0);
          buffer.copyToChannel(track.right, 1);
          const source = own.createBufferSource();
          source.buffer = buffer;
          level = own.createGain();
          source.connect(level).connect(own.destination);
          const start = own.currentTime + 0.12;
          if (first > 0) {
            level.gain.setValueAtTime(0, start);
            level.gain.linearRampToValueAtTime(1, start + 0.25);
          }
          source.start(start, first);
          void own.resume().catch(() => undefined);
          context = own;
          // What the speaker plays now was given to it a moment ago.
          heardAt = () => (own.state === 'running' ? own.currentTime - start - (own.outputLatency || own.baseLatency || 0) : NaN);
        } catch {
          context = undefined;
        }
      }
      let [time, before, drawn] = [-0.12, performance.now(), 0];
      const pictures: number[] = [];
      const lately: number[] = [];
      const tick = (now: number): void => {
        const step = Math.min(0.25, Math.max(0, (now - before) / 1000));
        before = now;
        time += step;
        const heard = heardAt?.() ?? NaN;
        if (Number.isFinite(heard)) {
          // The clock of the speaker goes in small jumps; the eye would see them.
          const off = heard - time;
          time = Math.abs(off) > 0.09 ? heard : time + off * 0.06;
        }
        if (first + Math.max(0, time) >= score.end) {
          show(score.end);
          onEnd({ ...paceOf(pictures), share });
          return;
        }
        show(first + Math.max(0, time));
        if (drawn > 0) {
          pictures.push(now);
          lately.push(now - drawn);
          if (lately.length > 12) lately.shift();
          const mean = lately.reduce((sum, ms) => sum + ms, 0) / lately.length;
          if (lately.length === 12 && mean > 18.5 && share > COARSEST) {
            share = Math.max(COARSEST, share * 0.86);
            lately.length = 0;
          }
        }
        drawn = now;
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame((now) => {
        before = now;
        tick(now);
      });
    },
    stop() {
      cancelAnimationFrame(frame);
      quiet(0.12);
    },
    free() {
      window.removeEventListener('resize', fit);
      cancelAnimationFrame(frame);
      quiet(0.12);
      stage.free();
    },
  };
}

/** From the moments at which pictures were drawn. */
export function paceOf(moments: readonly number[]): Omit<Pace, 'share'> {
  const many = moments.length;
  const long = (moments[many - 1] ?? 0) - (moments[0] ?? 0);
  if (many < 2 || long <= 0) return { pictures: many, mean: 0, least: 0 };
  const HALF = 500;
  let least = Infinity;
  let last = 0;
  for (let i = 0; i < many; i++) {
    while (last < many && (moments[last] as number) < (moments[i] as number) + HALF) last++;
    if ((moments[i] as number) + HALF <= (moments[many - 1] as number)) least = Math.min(least, (last - i) * (1000 / HALF));
  }
  const mean = ((many - 1) * 1000) / long;
  return { pictures: many, mean, least: Number.isFinite(least) ? least : mean };
}
