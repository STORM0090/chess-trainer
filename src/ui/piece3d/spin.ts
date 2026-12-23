// How a piece turns under the finger and after it. Only numbers, so it can be tested.

import type { View } from './renderer.ts';

export interface Spin extends View {
  /** Radians in a second. */
  yawSpeed: number;
  pitchSpeed: number;
  /** After this many seconds about a third of the speed is left. */
  glide: number;
}

export interface Touch {
  x: number;
  y: number;
  /** Milliseconds. */
  at: number;
}

/** A finger that crosses the picture turns the piece once around. */
const ACROSS = 2 * Math.PI;
const UP_AND_DOWN = 2.4;
/** From a little below the foot to nearly straight above. */
const LOWEST = -0.45;
const HIGHEST = 1.4;
const FASTEST = 20;
/** A key that is held turns the piece about once in a second. */
const FASTEST_KEY = 6;
/** With less motion a key turns the piece by this part of what it adds to the speed. */
const STEP = 0.1;
/** A swipe to the side is never quite level. Without the finger the tilt goes on with this part of its speed. */
const TILT_ON = 0.25;
/** The speed of the finger is taken from its last moves. */
const LAST_MS = 90;

const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** The piece as it stands when nobody touches it. */
export const STILL: Spin = { yaw: -0.75, pitch: 0.24, yawSpeed: 0, pitchSpeed: 0, glide: 0.35 };

/** A slow turn into place when the screen opens: it shows that the piece can be turned. */
export const greeting = (): Spin => ({ ...STILL, yaw: STILL.yaw - 1.7, yawSpeed: 1.7 / 0.6, glide: 0.6 });

/** The piece follows the finger. `width` is the width of the picture in the same units as the way. */
export function follow(spin: Spin, dx: number, dy: number, width: number): Spin {
  return {
    ...STILL,
    yaw: spin.yaw + (dx / width) * ACROSS,
    pitch: within(spin.pitch + (dy / width) * UP_AND_DOWN, LOWEST, HIGHEST),
  };
}

/** The finger is lifted: the piece goes on at its speed, or stays when the finger had stopped. */
export function release(spin: Spin, touches: Touch[], now: number, width: number): Spin {
  const recent = touches.filter(({ at }) => now - at <= LAST_MS);
  const [first, last] = [recent[0], recent[recent.length - 1]];
  if (!first || !last || last.at - first.at < 8) return { ...spin, yawSpeed: 0, pitchSpeed: 0 };
  const perSecond = 1000 / (now - first.at) / width;
  return {
    ...spin,
    yawSpeed: within((last.x - first.x) * perSecond * ACROSS, -FASTEST, FASTEST),
    pitchSpeed: within((last.y - first.y) * perSecond * UP_AND_DOWN, -FASTEST, FASTEST) * TILT_ON,
  };
}

/** A key gives the piece a push, or, with less motion, turns it by a step. */
export function pushed(spin: Spin, yaw: number, pitch: number, calm: boolean): Spin {
  if (calm) return { ...STILL, yaw: spin.yaw + yaw * STEP, pitch: within(spin.pitch + pitch * STEP, LOWEST, HIGHEST) };
  return {
    ...spin,
    yawSpeed: within(spin.yawSpeed + yaw, -FASTEST_KEY, FASTEST_KEY),
    pitchSpeed: within(spin.pitchSpeed + pitch, -FASTEST_KEY, FASTEST_KEY),
    glide: STILL.glide,
  };
}

/** Where the piece is `seconds` later. The result does not depend on how the time is cut into frames. */
export function glide(spin: Spin, seconds: number): Spin {
  const left = Math.exp(-seconds / spin.glide);
  const pitch = spin.pitch + spin.pitchSpeed * spin.glide * (1 - left);
  return {
    ...spin,
    yaw: spin.yaw + spin.yawSpeed * spin.glide * (1 - left),
    pitch: within(pitch, LOWEST, HIGHEST),
    yawSpeed: spin.yawSpeed * left,
    pitchSpeed: pitch < LOWEST || pitch > HIGHEST ? 0 : spin.pitchSpeed * left,
  };
}

export const isStill = ({ yawSpeed, pitchSpeed }: Spin): boolean => Math.hypot(yawSpeed, pitchSpeed) < 0.02;
