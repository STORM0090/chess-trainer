// Words made of solid letters. Every letter is a copy of one shape; its face has the first colour, its edge
// and its sides have the second.

import { after, turned, type Spin } from '../chess2/flip/space.ts';
import type { Vec } from '../ui/piece3d/shape.ts';
import { lineOf } from './letters.ts';
import type { Body } from './stage.ts';

export interface Line {
  text: string;
  /** The middle of the foot of the line, and how high the letters are. */
  at: Vec;
  size: number;
  spin?: Readonly<Spin>;
  tone: Readonly<Vec>;
  side: Readonly<Vec>;
  glow?: number;
  /** Flat letters are painted on something, the others are solid. */
  flat?: boolean;
  cast?: boolean;
  /** Moves a letter of its own accord; undefined leaves it out. */
  each?: (index: number, count: number) => { by?: Vec; spin?: Readonly<Spin>; size?: number; glow?: number } | undefined;
}

export const wideOf = (text: string): number => lineOf(text).wide;
export const letterName = (sign: string, flat = false): string => `${flat ? 'flat' : 'solid'} ${sign}`;

export function lineBodies({ text, at, size, spin = [0, 0, 0, 1], tone, side, glow = 0, flat = false, cast = true, each }: Line): Body[] {
  const { letters } = lineOf(text);
  const bodies: Body[] = [];
  letters.forEach(({ sign, x }, i) => {
    const own = each ? each(i, letters.length) : {};
    if (!own) return;
    const by = own.by ?? [0, 0, 0];
    const p = turned(spin, [x * size + by[0], by[1], by[2]]);
    bodies.push({
      mesh: letterName(sign, flat),
      at: [at[0] + p[0], at[1] + p[1], at[2] + p[2]],
      size: size * (own.size ?? 1),
      spin: own.spin ? after(spin, own.spin) : spin,
      tone,
      side,
      glow: Math.max(glow, own.glow ?? 0),
      cast: cast && !flat,
    });
  });
  return bodies;
}
