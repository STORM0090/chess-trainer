// The lathe on which the six pieces become one king: outlines that flow into each other. The knight has no
// outline of this kind; he brings his mane as shavings.

import { outline, type Shape } from '../ui/piece3d/shape.ts';
import { PROFILE } from './king.ts';

type Flat = [number, number];

const POINTS = 56;
const TURNS = 40;

/** Rough outlines are enough: they are seen for a tenth of a second and spin. */
const ROUGH: string[] = [
  // The blank in the chuck, then pawn, bishop, rook and queen.
  'M0 0L.3 0L.31 .04L.31 .5L.31 .96L.3 1L0 1',
  'M0 0L.42 0L.42 .1C.44 .2 .2 .3 .15 .62L.22 .65L.22 .7L.13 .73C.26 .8 .24 1.05 0 1.06',
  'M0 0L.5 0L.5 .1C.5 .22 .2 .4 .18 .7L.3 .74L.3 .78L.17 .82C.36 .98 .2 1.3 .06 1.45C.1 1.52 .06 1.6 0 1.6',
  'M0 0L.5 0L.5 .1C.5 .24 .26 .4 .24 .78L.34 .86L.35 1.15L.24 1.16L.23 1.02L0 1',
  'M0 0L.56 0L.56 .1C.56 .24 .26 .42 .23 .84L.36 .88L.36 .92L.22 .96C.24 1.1 .34 1.3 .44 1.4L.3 1.4C.2 1.46 .1 1.48 .09 1.5C.12 1.6 .08 1.68 0 1.69',
  PROFILE,
];

/** The same number of points on every outline, evenly along it. */
function even(path: string): Flat[] {
  const line = outline(path, 0.05, 0.2).map(({ at }) => at);
  const long = [0];
  for (let i = 1; i < line.length; i++) long.push((long[i - 1] ?? 0) + Math.hypot((line[i] as Flat)[0] - (line[i - 1] as Flat)[0], (line[i] as Flat)[1] - (line[i - 1] as Flat)[1]));
  const all = long[long.length - 1] ?? 1;
  let k = 1;
  return Array.from({ length: POINTS }, (_, i): Flat => {
    const want = (all * i) / (POINTS - 1);
    while (k < line.length - 1 && (long[k] ?? 0) < want) k++;
    const [a, b, from, to] = [line[k - 1] as Flat, line[k] as Flat, long[k - 1] ?? 0, long[k] ?? 1];
    const share = to > from ? (want - from) / (to - from) : 0;
    return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
  });
}
let lines: Flat[][] | undefined;

/** What spins on the lathe: 0 is the blank, `STAGES` the king without his cross. */
export const STAGES = ROUGH.length - 1;
export function turnedAt(stage: number): Shape {
  lines ??= ROUGH.map(even);
  const k = Math.min(STAGES - 1, Math.max(0, Math.floor(stage)));
  const share = Math.min(1, Math.max(0, stage - k));
  // Each outline rests for a moment, then the next one is cut out of it.
  const cut = share * share * (3 - 2 * share);
  const [a, b] = [lines[k] as Flat[], lines[k + 1] as Flat[]];
  const line = a.map(([x, y], i): Flat => [x + ((b[i] as Flat)[0] - x) * cut, y + ((b[i] as Flat)[1] - y) * cut]);
  const shape: Shape = { vertices: [], triangles: [] };
  line.forEach(([r, y], i) => {
    const [from, to] = [line[Math.max(0, i - 1)] as Flat, line[Math.min(POINTS - 1, i + 1)] as Flat];
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const [out, up] = [(to[1] - from[1]) / long, (from[0] - to[0]) / long];
    for (let j = 0; j < TURNS; j++) {
      const [c, s] = [Math.cos((j / TURNS) * 2 * Math.PI), Math.sin((j / TURNS) * 2 * Math.PI)];
      shape.vertices.push({ at: [r * c, y, r * s], up: [out * c, up, out * s], light: 1 });
      if (i === POINTS - 1) continue;
      const [p, q] = [i * TURNS + j, i * TURNS + ((j + 1) % TURNS)];
      shape.triangles.push(p, p + TURNS, q, q, p + TURNS, q + TURNS);
    }
  });
  return shape;
}
