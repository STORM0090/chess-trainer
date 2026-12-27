// The letters of Storm Games: heavy, narrow, drawn by us, no font. A letter is a path as in an SVG file,
// 100 high, y down; here it becomes a solid body with slanted edges.

import type { Shape, Vec } from '../ui/piece3d/shape.ts';

type Flat = [number, number];

/** A stem, a bar, the round corners outside and inside. */
const [STEM, BAR, ROUND, INNER] = [21, 17, 21, 5];
const box = (x: number, y: number, wide: number, high: number, r: number): string =>
  `M${x + r} ${y}L${x + wide - r} ${y}Q${x + wide} ${y} ${x + wide} ${y + r}L${x + wide} ${y + high - r}Q${x + wide} ${y + high} ${x + wide - r} ${y + high}` +
  `L${x + r} ${y + high}Q${x} ${y + high} ${x} ${y + high - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const ring = (wide: number): string => box(0, 0, wide, 100, ROUND) + box(STEM, BAR, wide - 2 * STEM, 100 - 2 * BAR, INNER + 1);
const SIX =
  'M55 30L55 21Q55 0 34 0L21 0Q0 0 0 21L0 79Q0 100 21 100L34 100Q55 100 55 79L55 58Q55 38 36 38L28 38Q23 38 21 41L21 23Q21 17 27 17L28 17Q34 17 34 23L34 36Z' +
  'M21 60L21 77Q21 83 27 83L28 83Q34 83 34 77L34 60Q34 54 28 54L27 54Q21 54 21 60Z';
/** Turned half around: a 6 is a 9. */
const over = (path: string): string => path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${55 - Number(x)} ${100 - Number(y)}`);

export const GLYPHS: Record<string, { wide: number; path: string }> = {
  A: { wide: 62, path: 'M18 0L44 0L62 100L41 100L38.5 82L23.5 82L21 100L0 100ZM31 26L25.8 66L36.2 66Z' },
  C: { wide: 57, path: 'M57 31L57 21Q57 0 36 0L21 0Q0 0 0 21L0 79Q0 100 21 100L36 100Q57 100 57 79L57 69L36 63L36 78Q36 83 31 83L26 83Q21 83 21 78L21 22Q21 17 26 17L31 17Q36 17 36 22L36 37Z' },
  D: { wide: 57, path: 'M0 0L36 0Q57 0 57 21L57 79Q57 100 36 100L0 100ZM21 17L21 83L30 83Q36 83 36 77L36 23Q36 17 30 17Z' },
  E: { wide: 46, path: 'M0 0L46 0L43 17L21 17L21 41L41 41L38.5 57L21 57L21 83L46 83L46 100L0 100Z' },
  F: { wide: 45, path: 'M0 0L45 0L42 17L21 17L21 43L40 43L37.5 59L21 59L21 100L0 100Z' },
  G: {
    wide: 57,
    path: 'M57 30L57 21Q57 0 36 0L21 0Q0 0 0 21L0 79Q0 100 21 100L30 100Q36 100 39 93L40 100L57 100L57 45L30 45L30 60L36 60L36 78Q36 83 31 83L26 83Q21 83 21 78L21 22Q21 17 26 17L31 17Q36 17 36 22L36 36Z',
  },
  H: { wide: 60, path: 'M0 0L21 0L21 41L39 41L39 0L60 0L60 100L39 100L39 58L21 58L21 100L0 100Z' },
  I: { wide: 21, path: 'M0 0L21 0L21 100L0 100Z' },
  K: { wide: 61, path: 'M0 0L21 0L21 37L36 0L59 0L40 46L61 100L38 100L26 66L21 77L21 100L0 100Z' },
  L: { wide: 45, path: 'M0 0L21 0L21 83L45 83L45 100L0 100Z' },
  M: { wide: 74, path: 'M0 0L26 0L37 48L48 0L74 0L74 100L54 100L54 42L43.5 86L30.5 86L20 42L20 100L0 100Z' },
  N: { wide: 62, path: 'M0 0L23 0L41 53L41 0L62 0L62 100L40 100L21 46L21 100L0 100Z' },
  O: { wide: 57, path: ring(57) },
  P: { wide: 57, path: 'M0 0L36 0Q57 0 57 21L57 43Q57 64 36 64L21 64L21 100L0 100ZM21 17L21 47L30 47Q36 47 36 41L36 23Q36 17 30 17Z' },
  R: {
    wide: 59,
    path: 'M0 0L37 0Q57 0 57 21L57 38Q57 50 47 53Q57 56 57 67L57 88Q57 96 59 100L37 100Q36 96 36 90L36 68Q36 62 30 62L21 62L21 100L0 100ZM21 17L21 46L30 46Q36 46 36 40L36 23Q36 17 30 17Z',
  },
  S: {
    wide: 56,
    path:
      'M56 32L56 21Q56 0 35 0L21 0Q0 0 0 21L0 33C0 52 35 49 35 66L35 78Q35 83 30 83L26 83Q21 83 21 78L21 62L0 68L0 79Q0 100 21 100L35 100Q56 100 56 79L56 64' +
      'C56 46 21 49 21 33L21 22Q21 17 26 17L30 17Q35 17 35 22L35 38Z',
  },
  T: { wide: 54, path: 'M0 0L54 0L54 18L37.5 18L37.5 100L16.5 100L16.5 18L0 18Z' },
  Y: { wide: 58, path: 'M0 0L22.5 0L29 36L35.5 0L58 0L39.5 61L39.5 100L18.5 100L18.5 61Z' },
  '0': { wide: 55, path: ring(55) },
  '1': { wide: 34, path: 'M12 0L34 0L34 100L13 100L13 24L0 28L0 9Z' },
  '2': {
    wide: 55,
    path: 'M0 36L0 21Q0 0 21 0L34 0Q55 0 55 21L55 32Q55 44 48 54L25 83L55 83L55 100L0 100L0 84L31 44Q34 39 34 33L34 23Q34 17 28 17L27 17Q21 17 21 23L21 30Z',
  },
  '3': {
    wide: 55,
    path:
      'M0 30L0 21Q0 0 21 0L34 0Q55 0 55 21L55 34Q55 46 46 49.5Q55 53 55 65L55 79Q55 100 34 100L21 100Q0 100 0 79L0 70L21 64L21 77Q21 83 27 83L28 83Q34 83 34 77' +
      'L34 64Q34 58 28 58L18 58L18 42L28 42Q34 42 34 36L34 23Q34 17 28 17L27 17Q21 17 21 23L21 36Z',
  },
  '4': { wide: 56, path: 'M22 0L46 0L46 62L56 62L56 79L46 79L46 100L26 100L26 79L0 79L0 62ZM26 30L16 62L26 62Z' },
  '5': {
    wide: 55,
    path: 'M3 0L52 0L50 17L22 17L21.5 35L34 35Q55 35 55 56L55 79Q55 100 34 100L21 100Q0 100 0 79L0 70L21 64L21 77Q21 83 27 83L28 83Q34 83 34 77L34 57Q34 51 28 51L20 51L1 54Z',
  },
  '6': { wide: 55, path: SIX },
  '7': { wide: 54, path: 'M0 0L54 0L54 17L33 100L11 100L32 18L0 18Z' },
  '8': {
    wide: 55,
    path:
      'M0 21Q0 0 21 0L34 0Q55 0 55 21L55 34Q55 46 47 49.5Q55 53 55 65L55 79Q55 100 34 100L21 100Q0 100 0 79L0 65Q0 53 8 49.5Q0 46 0 34Z' + box(21, 17, 13, 25, 5) + box(21, 58, 13, 25, 5),
  },
  '9': { wide: 55, path: over(SIX) },
  '!': { wide: 23, path: 'M0 0L23 0L19 66L4 66ZM1 78L22 78L22 100L1 100Z' },
  '.': { wide: 21, path: 'M0 79L21 79L21 100L0 100Z' },
};
/** Between two letters, and between two words. */
const GAP = 7;
const SPACE = 26;

export interface Placed {
  sign: string;
  /** The middle of the letter, in shares of the height, from the middle of the word. */
  x: number;
}
/** Where the letters of a word stand, and how wide it is; the letters are 1 high. */
export function lineOf(text: string): { letters: Placed[]; wide: number } {
  let x = 0;
  const letters: Placed[] = [];
  for (const sign of text) {
    const glyph = GLYPHS[sign];
    if (!glyph) {
      x += SPACE;
      continue;
    }
    letters.push({ sign, x: (x + glyph.wide / 2) / 100 });
    x += glyph.wide + GAP;
  }
  const wide = Math.max(0, x - GAP) / 100;
  return { letters: letters.map((letter) => ({ ...letter, x: letter.x - wide / 2 })), wide };
}

/** The closed lines of a path, curves in short steps. The y axis goes up, 0 is the foot of the letter. */
export function linesOf(path: string, steps = 5): Flat[][] {
  const lines: Flat[][] = [];
  let line: Flat[] = [];
  let last: Flat = [0, 0];
  const add = (x: number, y: number): void => {
    const before = line[line.length - 1];
    if (!before || Math.hypot(before[0] - x, before[1] - y) > 1e-6) line.push([x, y]);
  };
  for (const [, kind = '', text = ''] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = text.trim().split(/\s+/).map(Number);
    if (kind === 'Z') {
      const [first, end] = [line[0], line[line.length - 1]];
      if (first && end && Math.hypot(first[0] - end[0], first[1] - end[1]) < 1e-6) line.pop();
      lines.push(line);
      line = [];
      continue;
    }
    const points: Flat[] = [last];
    for (let i = 0; i + 1 < n.length; i += 2) points.push([n[i] ?? 0, n[i + 1] ?? 0]);
    last = points[points.length - 1] as Flat;
    if (kind === 'M' || kind === 'L') {
      add(...last);
      continue;
    }
    for (let i = 1; i <= steps; i++) {
      let level = points;
      const t = i / steps;
      while (level.length > 1) level = level.slice(1).map((p, k): Flat => [(level[k] as Flat)[0] * (1 - t) + p[0] * t, (level[k] as Flat)[1] * (1 - t) + p[1] * t]);
      add(...(level[0] as Flat));
    }
  }
  return lines.map((points) => points.map(([x, y]): Flat => [x, 100 - y]));
}

const areaOf = (line: Flat[]): number => line.reduce((sum, [x, y], i) => {
  const [u, v] = line[(i + 1) % line.length] as Flat;
  return sum + (x * v - u * y) / 2;
}, 0);
const holds = (line: Flat[], [x, y]: Flat): boolean => {
  let isIn = false;
  line.forEach(([ax, ay], i) => {
    const [bx, by] = line[(i + 1) % line.length] as Flat;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) isIn = !isIn;
  });
  return isIn;
};
const side = (a: Flat, b: Flat, c: Flat): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Triangles that fill a line with holes in it, by cutting off its ears. Numbers count through all lines. */
export function filled(lines: Flat[][]): number[] {
  const all = lines.flat();
  let first = 0;
  const numbered = lines.map((line) => line.map(() => first++));
  const outer = lines.map((line, i) => ({ line, ids: numbered[i] ?? [], area: areaOf(line) })).filter(({ area }) => area > 0);
  const triangles: number[] = [];
  const at = (id: number): Flat => all[id] as Flat;
  for (const { line, ids } of outer) {
    let round = [...ids];
    // Every hole is joined to the outside by a cut, the one that lies furthest to the right first.
    const holes = lines
      .map((hole, i) => ({ hole, ids: numbered[i] ?? [] }))
      .filter(({ hole }) => areaOf(hole) < 0 && holds(line, hole[0] as Flat))
      .sort((a, b) => Math.max(...b.hole.map(([x]) => x)) - Math.max(...a.hole.map(([x]) => x)));
    for (const { ids: inner } of holes) {
      const start = inner.reduce((best, id, i) => (at(id)[0] > at(inner[best] as number)[0] ? i : best), 0);
      const from = at(inner[start] as number);
      const isFree = (to: number): boolean => {
        const b = at(to);
        return round.every((id, i) => {
          const [c, d] = [at(id), at(round[(i + 1) % round.length] as number)];
          if ([c, d].some((p) => (p[0] === b[0] && p[1] === b[1]) || (p[0] === from[0] && p[1] === from[1]))) return true;
          return !(side(from, b, c) > 0 !== side(from, b, d) > 0 && side(c, d, from) > 0 !== side(c, d, b) > 0);
        });
      };
      const near = round
        .map((id, i) => ({ id, i, far: Math.hypot(at(id)[0] - from[0], at(id)[1] - from[1]) }))
        .filter(({ id }) => at(id)[0] >= from[0])
        .sort((a, b) => a.far - b.far)
        .find(({ id }) => isFree(id));
      if (!near) continue;
      round = [...round.slice(0, near.i + 1), ...inner.slice(start), ...inner.slice(0, start + 1), ...round.slice(near.i)];
    }
    let idle = 0;
    for (let i = 0; round.length > 3 && idle < round.length; ) {
      const n = round.length;
      const [a, b, c] = [round[(i + n - 1) % n], round[i % n], round[(i + 1) % n]] as [number, number, number];
      const [p, q, r] = [at(a), at(b), at(c)];
      const isEar =
        side(p, q, r) > 1e-9 &&
        round.every((id) => {
          const s = at(id);
          if ([p, q, r].some((corner) => corner[0] === s[0] && corner[1] === s[1])) return true;
          return side(p, q, s) < -1e-9 || side(q, r, s) < -1e-9 || side(r, p, s) < -1e-9;
        });
      if (isEar || Math.abs(side(p, q, r)) < 1e-9) {
        if (isEar) triangles.push(a, b, c);
        round.splice(i % n, 1);
        idle = 0;
        i = i % n === 0 ? 0 : (i % n) - 1;
      } else {
        i = (i + 1) % n;
        idle++;
      }
    }
    if (round.length === 3) triangles.push(...round);
  }
  return triangles;
}

/** What the parts of a letter are made of: the face and its slanted edge, the sides. */
export const FACE = 0;
export const EDGE = 1;
export const SIDE = 2;

export interface Cut {
  /** How deep the letter is, in shares of its height. */
  deep: number;
  bevel: number;
}

/** A body with the outline of a path: 1 high, its foot at 0, its middle at x = 0, its face at z = 0, the rest behind. */
export function solidOf(path: string, wide: number, { deep, bevel }: Cut, steps = 5): Shape {
  const lines = linesOf(path, steps).map((line) => line.map(([x, y]): Flat => [(x - wide / 2) / 100, y / 100]));
  // Outside against the clock, holes with it: so the right hand always points out of the letter.
  const depth = lines.map((line, i) => lines.filter((other, k) => k !== i && holds(other, line[0] as Flat)).length);
  const turned = lines.map((line, i) => (areaOf(line) > 0 === ((depth[i] ?? 0) % 2 === 0) ? line : line.slice().reverse()));
  const shape: Shape = { vertices: [], triangles: [] };
  const outOf = (a: Flat, b: Flat): Flat => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
  };
  const inner: Flat[][] = [];
  for (const line of turned) {
    const count = line.length;
    const outs = line.map((point, i) => outOf(point, line[(i + 1) % count] as Flat));
    /** The direction at both ends of a side: one for both sides of a bend, two at a corner. */
    const ends = line.map((_, i): { here: Flat; next: Flat; inside: Flat } => {
      const [a, b] = [outs[(i + count - 1) % count] as Flat, outs[i] as Flat];
      const straight = a[0] * b[0] + a[1] * b[1];
      const sum: Flat = [a[0] + b[0], a[1] + b[1]];
      const long = Math.hypot(...sum) || 1;
      const middle: Flat = [sum[0] / long, sum[1] / long];
      const isBend = straight > 0.82;
      const share = Math.min(2.2, 1 / Math.max(0.2, Math.sqrt((1 + straight) / 2)));
      const [x, y] = line[i] as Flat;
      return { here: isBend ? middle : a, next: isBend ? middle : b, inside: [x - middle[0] * bevel * share, y - middle[1] * bevel * share] };
    });
    inner.push(ends.map(({ inside }) => inside));
    line.forEach((a, i) => {
      const k = (i + 1) % count;
      const [b, from, to] = [line[k] as Flat, ends[i] as (typeof ends)[number], ends[k] as (typeof ends)[number]];
      const [upA, upB] = [from.next, to.here];
      const wall = (corners: Vec[], ups: Vec[], light: number[], stuff: number): void => {
        const first = shape.vertices.length;
        corners.forEach((at, j) => {
          const up = ups[j] as Vec;
          const long = Math.hypot(...up);
          shape.vertices.push({ at, up: [up[0] / long, up[1] / long, up[2] / long], light: light[j] ?? 1, stuff });
        });
        shape.triangles.push(first, first + 1, first + 2, first, first + 2, first + 3);
      };
      wall([[...a, -deep], [...b, -deep], [...b, -bevel], [...a, -bevel]], [[...upA, 0], [...upB, 0], [...upB, 0], [...upA, 0]], [0.5, 0.5, 1, 1], SIDE);
      if (bevel > 0) {
        const [slantA, slantB]: [Vec, Vec] = [[...upA, 1], [...upB, 1]];
        wall([[...a, -bevel], [...b, -bevel], [...to.inside, 0], [...from.inside, 0]], [slantA, slantB, slantB, slantA], [1, 1, 1, 1], EDGE);
      }
    });
  }
  const first = shape.vertices.length;
  for (const [x, y] of inner.flat()) shape.vertices.push({ at: [x, y, 0], up: [0, 0, 1], light: 1, stuff: FACE });
  for (const id of filled(inner)) shape.triangles.push(first + id);
  return shape;
}

export function letterShape(sign: string, cut: Cut): Shape {
  const glyph = GLYPHS[sign];
  if (!glyph) throw new Error(`No letter ${sign}`);
  return solidOf(glyph.path, glyph.wide, cut);
}
