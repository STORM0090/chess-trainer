// The logo STORM GAMES: two lines, and the king stands through both of them. Above he is the T of STORM,
// below his robe is the A of GAMES, with a bolt of lightning instead of its bar. Flat, without colours.

import { join, type Shape, type Vec } from '../ui/piece3d/shape.ts';
import { shaped } from './forms.ts';
import { CROSS } from './king.ts';
import { GLYPHS, solidOf } from './letters.ts';

type Command = readonly [kind: 'M' | 'L' | 'Q' | 'C', ...numbers: number[]];
type Flat = [number, number];

const write = (list: readonly Command[]): string => list.map(([kind, ...n]) => kind + n.map((value, i) => (i % 2 ? -value : value)).join(' ')).join('');
/** A closed outline from its right half; y goes up from the foot, the middle is at 0. */
function both(right: readonly Command[]): string {
  const spots: { kind: Command[0]; from: Flat; points: Flat[] }[] = [];
  let at: Flat = [0, 0];
  for (const [kind, ...n] of right) {
    const points: Flat[] = [];
    for (let i = 0; i < n.length; i += 2) points.push([n[i] ?? 0, n[i + 1] ?? 0]);
    spots.push({ kind, from: at, points });
    at = points[points.length - 1] ?? at;
  }
  const left = spots
    .slice(1)
    .reverse()
    .map(({ kind, from, points }): Command => [kind, ...[...points.slice(0, -1).reverse(), from].flatMap(([x, y]) => [-x, y])]);
  return `${write([...right, ['L', -at[0], at[1]], ...left])}Z`;
}
const straight = (points: readonly Flat[]): string => `${write(points.map(([x, y], i): Command => [i === 0 ? 'M' : 'L', x, y]))}Z`;

/** The upper line stands so high above the lower one. */
const LIFT = 112;
const TOP = LIFT + 100;
/** Half of the room that the king takes in a line, and the room between two letters. */
const [HALF, SPACE] = [37, 7];
const CROSS_HIGH = 47;

/** Crown, collar and stem: the T. */
const CROWN = both([
  ['M', 10.5, 105], ['L', 10.5, 153], ['L', 17, 154], ['Q', 21.5, 158.5, 17, 163], ['L', 11.5, 164],
  ['C', 12, TOP - 34, 16.5, TOP - 24, 31, TOP - 21], ['L', 34, TOP - 6.5], ['C', 24, TOP - 1.5, 14, TOP + 0.5, 7, TOP + 1],
]);
/** The robe: two legs that open to a sharp point. */
const ROBE = both([
  ['M', 0, 86], ['L', 16.2, 11], ['L', 15, 11], ['L', 15, 0], ['L', 37, 0], ['L', 37, 11], ['L', 35, 11],
  ['C', 38, 14, 37, 21.5, 30.5, 23], ['C', 23.9, 45, 13.4, 70, 11, 100],
]);
/** The bolt that lies across them. */
const BOLT = ((): string => {
  const [high, half, slope, thick, over, step] = [33.5, 16, 0.4, 12, 6.2, 7.6];
  const up: Flat[] = [[-half, slope * half + thick / 2 + step / 2], [over, -slope * over + thick / 2 + step / 2], [over - step * 0.42, -slope * (over - step * 0.42) + thick / 2 - step / 2]];
  const all: Flat[] = [...up, [half, -slope * half + thick / 2 - step / 2], ...up.map(([x, y]): Flat => [-x, -y]), [-half, slope * half - thick / 2 + step / 2]];
  return straight(all.map(([x, y]): Flat => [x, y + high]).reverse());
})();

/** Half as thick as nothing: the logo is flat. */
const THIN = { deep: 0.004, bevel: 0 };
const sign = (path: string): Shape => shaped(solidOf(path, 0, THIN, 10), [0, -1, 0]);
const letter = (name: string, wide: number): Shape => {
  const { path, wide: own } = GLYPHS[name] as { path: string; wide: number };
  return shaped(solidOf(path, own, THIN, 10), [0, 0, 0], [wide / own, 1, 1]);
};

export interface Part {
  name: string;
  make: () => Shape;
  /** Its foot, from the middle of the whole logo; a letter is 1 high. */
  at: Vec;
}
const UPPER = [['S', 56], ['', 2 * HALF], ['O', 57], ['R', 58], ['M', 74]] as const;
const WIDE = UPPER.reduce((sum, [, wide]) => sum + wide, 0) + (UPPER.length - 1) * SPACE;
const LOWER = [['G', 57], ['', 2 * HALF], ['M', 77], ['E', 50], ['S', WIDE - 57 - 2 * HALF - 77 - 50 - 4 * SPACE]] as const;
/** The size of the whole: from the left edge to the right one, from the foot to the tip of the cross. */
export const LOGO_SIZE: Flat = [WIDE / 100, (TOP + CROSS_HIGH) / 100];

export const LOGO: Part[] = ([[UPPER, LIFT], [LOWER, 0]] as const).flatMap(([line, y], row) => {
  let x = -WIDE / 2;
  return line.flatMap(([name, wide], i): Part[] => {
    const middle = x + wide / 2;
    x += wide + SPACE;
    return name === '' ? [] : [{ name: `logo ${row}${i}`, make: () => letter(name, wide), at: [middle / 100, y / 100 - LOGO_SIZE[1] / 2, 0] }];
  });
});
const KING_X = (-WIDE / 2 + 57 + SPACE + HALF) / 100;
const cross = (): Shape => shaped(solidOf(CROSS, 100, THIN, 10), [0, TOP / 100, 0], CROSS_HIGH / 100);
/** The king as he stands through both lines. */
export const LOGO_KING: Part = { name: 'logo king', make: () => join(sign(CROWN), cross(), sign(ROBE), sign(BOLT)), at: [KING_X, -LOGO_SIZE[1] / 2, 0] };
