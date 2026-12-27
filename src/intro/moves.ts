// How things move: small functions of the time, nothing is remembered from picture to picture.

import { ease, mix, within } from '../chess2/flip/space.ts';

export { ease, mix, within };

/** The share of the way from one time to another, 0 before and 1 after. */
export const part = (time: number, from: number, to: number): number => within((time - from) / (to - from));
/** Slowly, then fast. */
export const speedUp = (share: number, power = 2): number => within(share) ** power;
/** Fast, then slowly. */
export const slowDown = (share: number, power = 3): number => 1 - (1 - within(share)) ** power;
/** From 0 to 1, a little too far and back, as something with weight. */
export function landed(share: number, swing = 7, stop = 5): number {
  const t = Math.max(0, share);
  return t === 0 ? 0 : 1 - Math.exp(-stop * t) * Math.cos(swing * t);
}
/** A blow that dies away: 1 at its moment, 0 before. */
export const after = (time: number, moment: number, long: number): number => (time < moment ? 0 : Math.exp(-(time - moment) / long));
/** A tremble after a blow, between -1 and 1. */
export const tremble = (time: number, moment: number, long: number, pace: number, seed = 0): number => after(time, moment, long) * Math.sin((time - moment) * pace + seed * 1.7) * Math.cos((time - moment) * pace * 0.37 + seed);

/**
 * A smooth way through values at given times. It never turns back between two of them, so a camera that is
 * told to go forward goes forward.
 */
export function along(time: number, keys: readonly (readonly [time: number, value: number])[]): number {
  const last = keys.length - 1;
  const at = (i: number): readonly [number, number] => keys[Math.min(last, Math.max(0, i))] ?? [0, 0];
  if (time <= at(0)[0]) return at(0)[1];
  if (time >= at(last)[0]) return at(last)[1];
  let k = 0;
  while (time > at(k + 1)[0]) k++;
  const slope = (i: number): number => (i < 0 || i >= last ? 0 : (at(i + 1)[1] - at(i)[1]) / (at(i + 1)[0] - at(i)[0]));
  const own = slope(k);
  const at0 = k === 0 ? own : slope(k - 1);
  const at1 = k + 1 === last ? own : slope(k + 1);
  // The harmonic mean: 0 where the way turns.
  const lean = (a: number, b: number): number => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  const [from, to] = [k === 0 ? own : lean(at0, own), k + 1 === last ? own : lean(own, at1)];
  const long = at(k + 1)[0] - at(k)[0];
  const t = (time - at(k)[0]) / long;
  const [t2, t3] = [t * t, t * t * t];
  return (2 * t3 - 3 * t2 + 1) * at(k)[1] + (t3 - 2 * t2 + t) * long * from + (3 * t2 - 2 * t3) * at(k + 1)[1] + (t3 - t2) * long * to;
}

/** Numbers from 0 to 1 that belong to a thing and never change. */
export const lotOf = (a: number, b = 0): number => {
  const value = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453;
  return value - Math.floor(value);
};
