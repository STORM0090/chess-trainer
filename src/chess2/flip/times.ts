// How the board turns over, second by second. Only numbers: the picture and the tests ask for them.

import type { Vec } from '../../ui/piece3d/shape.ts';
import { BOARD } from './bodies.ts';
import { after, ease, mix, placed, spinOf, times, within, type Spin } from './space.ts';

/** Half of the board: the chessboard is above, the sea below. */
export const HALF = 0.15;

/** The turns that a screw needs; one of them was never tightened. As the owner liked it on the cover of the old door. */
export const TURNS = [1.25, 0.45, 1.25, 1.25] as const;
/** So far a screw comes out with one turn. */
export const PITCH = 0.3;
/** The middle of the corners, from the middle of the board. */
export const CORNER = 4.22;
export const SCREWS: readonly (readonly [x: number, z: number])[] = [
  [-CORNER, CORNER],
  [CORNER, CORNER],
  [CORNER, -CORNER],
  [-CORNER, -CORNER],
];

/** The blade under the king is so long. */
export const BLADE = 2.7;

/** Where the king is when the finger has gone this share of its way: stuck at first, then he comes in small jerks. */
export function drawn(pulled: number): number {
  const p = within(pulled);
  if (p < 0.12) return p * 0.28;
  const free = (p - 0.12) / 0.88;
  return mix(0.0336, 1, free) - 0.012 * Math.sin(free * 2 * Math.PI * 9);
}

/* From here on seconds since the blade is out. */

/** The board goes up, turns, and comes down. */
export const RISES = 0.12;
export const SLAMS = 1.24;
const HIGHEST = 5.15;

/** How much of a second of the story goes by in one real second: it holds its breath twice. */
export function pace(seconds: number): number {
  const start = mix(0.3, 1, ease((seconds - 0.03) / 0.16));
  // The sea stands before the eye like a picture on a wall.
  const wall = 1 - 0.62 * Math.exp(-(((seconds - 0.66) / 0.11) ** 2));
  return start * wall;
}

export interface BoardPose {
  /** How far it has turned over: 0 is the chessboard, π the sea. */
  angle: number;
  lift: number;
  /** A little askew, in radians. */
  roll: number;
}

export const LIES: BoardPose = { angle: 0, lift: 0, roll: 0 };

export function boardAt(seconds: number): BoardPose {
  if (seconds <= RISES) return LIES;
  const share = within((seconds - RISES) / (SLAMS - RISES));
  if (share < 1) {
    const angle = Math.PI * mix(ease(share), share, 0.35);
    const roll = 0.12 * Math.sin(share * 3 * Math.PI) * (1 - share);
    // Always so high that its lower edge does not touch the table.
    const clear = BOARD * (Math.abs(Math.sin(angle)) + Math.abs(Math.sin(roll) * Math.cos(angle)));
    return { angle, lift: Math.max(clear, HIGHEST * 4 * share * (1 - share)), roll };
  }
  // It jumps once when it is down.
  const past = seconds - SLAMS;
  const jump = past < 0.2 ? 0.16 * Math.sin((Math.PI * past) / 0.2) : past < 0.31 ? 0.035 * Math.sin((Math.PI * (past - 0.2)) / 0.11) : 0;
  return { angle: Math.PI, lift: jump, roll: jump * 0.12 };
}

/** The near edge goes up and over. */
export const spinOfBoard = ({ angle, roll }: BoardPose): Spin => after(spinOf([1, 0, 0], -angle), spinOf([0, 0, 1], roll));

/** From the board, whose upper side is at 0, to the room. */
export const placeOfBoard = (pose: BoardPose): number[] => times(placed(spinOfBoard(pose), [0, pose.lift - HALF, 0]), placed([0, 0, 0, 1], [0, HALF, 0]));

/** The sea is on the back: its own surface is at 0 too, and it looks down. */
const BACK = placed(spinOf([1, 0, 0], Math.PI), [0, -2 * HALF, 0]);
export const placeOfSea = (pose: BoardPose): number[] => times(placeOfBoard(pose), BACK);

/* The sword */

/** It falls back from the sky, sticks in the castle, trembles, and sinks in. */
export const RETURNS = 1.98;
export const STICKS = 2.3;
const SINKS = [2.75, 3.25] as const;
const SKY = 15;

export interface SwordPose {
  /** The foot of the king. */
  at: Vec;
  spin: Spin;
}

/** `from` is where he stood, `to` the middle of his cell on the sea map. */
export function swordAt(seconds: number, from: readonly [number, number], to: readonly [number, number]): SwordPose {
  if (seconds < RETURNS) {
    // Up and away, turning around itself faster and faster.
    const up = BLADE + 1.1 * ease(seconds / 0.12) + (seconds > 0.1 ? 30 * (seconds - 0.1) ** 2 + 2.4 * (seconds - 0.1) : 0);
    return { at: [from[0], up, from[1]], spin: spinOf([0, 1, 0], 2 * Math.PI * (seconds * 1.1 + 1.9 * seconds ** 2)) };
  }
  if (seconds < STICKS) {
    const share = (seconds - RETURNS) / (STICKS - RETURNS);
    return { at: [to[0], mix(SKY, BLADE * 0.62, share * (0.7 + 0.3 * share)), to[1]], spin: spinOf([0, 1, 0], 9 * (1 - share)) };
  }
  const past = seconds - STICKS;
  const sway = 0.16 * Math.exp(-past * 6.5) * Math.cos(past * 46);
  const deep = ease((seconds - SINKS[0]) / (SINKS[1] - SINKS[0]));
  return { at: [to[0], mix(BLADE * 0.62, 0, deep), to[1]], spin: spinOf([0, 0, 1], sway) };
}

/* The sea wakes up */

/** Things come out of the ground in a ring that spreads from the castle, `far` cells away. */
export const growsAt = (far: number): number => STICKS + 0.12 + far * 0.085;
/** From 0 to 1, a little too far and back. */
export function grown(share: number): number {
  const t = within(share);
  return t === 1 ? 1 : 1 - Math.exp(-5.4 * t) * Math.cos(7.2 * t);
}
export const GROWS = 0.62;

/** The pieces jump onto the map one after the other. */
export const JUMPS = 3.05;
export const JUMP_GAP = 0.13;
export const JUMP = 0.62;

/** How high the sea goes: it slops about after the landing. */
export const slosh = (seconds: number): number => 1 + (seconds > SLAMS ? 3.2 * Math.exp(-(seconds - SLAMS) * 1.7) : 0) + (seconds > STICKS ? 1.6 * Math.exp(-(seconds - STICKS) * 2.4) : 0);
