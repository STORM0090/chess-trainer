// Every shape of the intro, and what it is made of. They are made one after the other, so that the page
// can breathe in between: a player looks at the button "Start" meanwhile.

import { spinOf } from '../chess2/flip/space.ts';
import { coarser } from '../chess2/sea3d/coarse.ts';
import { krakenArm } from '../chess2/sea3d/models.ts';
import { loadProps, type Prop as Model } from '../chess2/world/props.ts';
import { STUFF } from '../chess2/world/stuff.ts';
import { PIECES, shapeOf } from '../ui/piece3d/pieces.ts';
import { join, lathe, type Shape, type Vec } from '../ui/piece3d/shape.ts';
import { cloud, orb, shaded, shaped, sheet, slab, stuffed, tube } from './forms.ts';
import { FACE_STUFF, faceShapes, KING_STUFF, kingShape } from './king.ts';
import { EDGE, FACE, filled, GLYPHS, letterShape, SIDE } from './letters.ts';
import { LOGO, LOGO_KING } from './logo.ts';
import { lotOf } from './moves.ts';
import { BOLTS } from './scenes/finale.ts';
import { heartLine } from './scenes/horde.ts';
import type { Stuff } from './stage.ts';
import { tone } from './tones.ts';
import { letterName } from './words.ts';

export interface Prop {
  name: string;
  make: () => Shape | Promise<Shape>;
  stuff: Stuff[];
}

const IVORY_STUFF: Stuff[] = [{ tint: [1, 1, 1], gloss: 0.9, skin: 0.5 }];
const LETTER_STUFF: Stuff[] = [];
LETTER_STUFF[FACE] = { tint: [1, 1, 1], gloss: 0.8, rough: 0.12 };
LETTER_STUFF[EDGE] = { tint: [1, 1, 1], gloss: 1, second: true };
LETTER_STUFF[SIDE] = { tint: [0.34, 0.3, 0.3], gloss: 0.4, second: true };

const HALF = Math.PI / 2;
const [X, Z]: [Vec, Vec] = [[1, 0, 0], [0, 0, 1]];

/** The room of the grump. Its numbers are also used for the light that falls through its windows. */
export const ROOM = {
  wide: 6.2,
  back: -8,
  front: 14,
  high: 18,
  panes: { z: -7.2, y: 1.35, wide: 1.9, high: 5.4, step: 3.3, rows: 5 },
  windows: 6,
};
const WALL = { plaster: 0, wood: 1, frame: 2, light: 3, brass: 4 };

/** A wall in the plane of the picture, its front at z = 0: plaster above, panels of wood below. */
function panelled(wide: number, high: number): Shape {
  const step = 1.24;
  const many = Math.round(wide / step);
  const parts: Shape[] = [
    stuffed(WALL.plaster, shaded(sheet([-wide / 2, 1.3, 0], [wide, 0, 0], [0, high - 1.3, 0], 12, 12), ([, y]) => 1 - 0.9 * Math.min(1, Math.max(0, (y - 3.2) / 8.5)))),
    stuffed(WALL.wood, shaped(slab([wide, 0.1, 0.16], 0.03), [0, 1.33, 0.06])),
    stuffed(WALL.wood, shaped(slab([wide, 0.22, 0.12], 0.03), [0, 0.11, 0.05])),
    stuffed(WALL.wood, sheet([-wide / 2, 0, 0.005], [wide, 0, 0], [0, 1.3, 0])),
  ];
  for (let i = 0; i < many; i++) {
    const x = ((i + 0.5) / many - 0.5) * wide;
    parts.push(stuffed(WALL.wood, shaped(slab([(wide / many) * 0.78, 0.86, 0.08], 0.035), [x, 0.76, 0.03])));
  }
  return join(...parts);
}

function room(): Shape {
  const { wide, back, front, high, panes, windows } = ROOM;
  const long = front - back;
  const right = shaped(panelled(long, high), [wide, 0, (front + back) / 2], 1, spinOf([0, 1, 0], -HALF));
  const parts: Shape[] = [shaped(panelled(wide * 2, high), [0, 0, back]), right];
  // The left wall is full of windows: only the piers between them are left.
  const wall = (z0: number, z1: number, y0: number, y1: number): Shape => stuffed(WALL.plaster, sheet([-wide, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0]));
  parts.push(wall(back, front, 0, panes.y), wall(back, front, panes.y + panes.high, high));
  for (let i = -1; i < windows; i++) {
    const z = panes.z + i * panes.step;
    parts.push(wall(Math.max(back, z + panes.wide), Math.min(front, z + panes.step), panes.y, panes.y + panes.high));
    if (i < 0) continue;
    parts.push(stuffed(WALL.light, sheet([-wide - 0.18, panes.y, z + panes.wide], [0, 0, -panes.wide], [0, panes.high, 0])));
    const beam = (dz: number, y: number, deep: number, tall: number): Shape => stuffed(WALL.frame, shaped(slab([0.12, tall, deep], 0.015), [-wide - 0.02, y, z + dz]));
    parts.push(beam(0, panes.y + panes.high / 2, 0.12, panes.high), beam(panes.wide, panes.y + panes.high / 2, 0.12, panes.high), beam(panes.wide / 2, panes.y + panes.high / 2, 0.07, panes.high));
    for (let k = 0; k <= panes.rows; k++) parts.push(beam(panes.wide / 2, panes.y + (panes.high * k) / panes.rows, panes.wide, k % panes.rows === 0 ? 0.12 : 0.06));
  }
  return join(...parts);
}

/** Square stones; each is a little different. */
function floor(): Shape {
  const parts: Shape[] = [];
  const size = 1.24;
  for (let i = -6; i < 6; i++) {
    for (let j = -8; j < 14; j++) {
      const own = 0.86 + 0.14 * lotOf(i, j);
      parts.push(stuffed((i + j) & 1, sheet([i * size, 0, (j + 1) * size], [size, 0, 0], [0, 0, -size], 1, 1, () => own)));
    }
  }
  return join(...parts);
}

const table = (): Shape =>
  join(
    shaped(slab([2.5, 0.09, 1.9], 0.025), [0, -0.045, 0]),
    shaped(slab([2.3, 0.16, 1.7], 0.01), [0, -0.17, 0]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x = 0, z = 0]) => shaped(lathe('M0 0L.05 0L.07 .1L.05 .2L.085 .62L.06 .7L.1 .78L.1 1L0 1', 16, 0.2), [x * 1.05, -1.25, z * 0.76], [1, 1.05, 1])),
  );

/** A board of 8 by 8 with its middle at 0, its fields 1 wide. */
function board(): Shape {
  const parts: Shape[] = [stuffed(2, shaped(slab([9, 0.42, 9], 0.1), [0, -0.215, 0]))];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) parts.push(stuffed((i + j) & 1 ? 0 : 1, sheet([i - 4, 0.004, 4 - j], [1, 0, 0], [0, 0, -1])));
  return join(...parts);
}

const WATCH = { metal: 0, dial: 1, mark: 2, red: 3 };
/** A big stopwatch, 2 wide, its face at z = 0.2; the hand and the digits are added by the scene. */
function watch(): Shape {
  const flat = spinOf(X, HALF);
  const marks: Shape[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 2 * Math.PI;
    const big = i % 5 === 0;
    marks.push(shaped(slab([big ? 0.035 : 0.014, big ? 0.13 : 0.065, 0.01], 0), [Math.sin(a) * 0.77, Math.cos(a) * 0.77, 0.165], 1, spinOf(Z, -a)));
  }
  const crown = 'M0 0L.1 0L.1 .1L.17 .1Q.2 .1 .2 .13L.2 .3Q.2 .33 .17 .33L0 .33';
  return join(
    stuffed(WATCH.metal, shaped(lathe('M0 -.2L.8 -.2Q1 -.18 1 0Q1 .2 .9 .24Q.86 .25 .85 .2L.85 .15L.84 .15', 64, 0.1), [0, 0, 0], 1, flat)),
    stuffed(WATCH.dial, shaped(lathe('M.86 .15L0 .15', 64, 1), [0, 0, 0], [1, 1, 1], spinOf(X, HALF))),
    stuffed(WATCH.mark, join(...marks)),
    stuffed(WATCH.metal, shaped(lathe(crown, 24, 0.1), [0, 0.98, 0])),
    stuffed(WATCH.metal, shaped(lathe(crown, 20, 0.1), [-0.7, 0.7, 0], 0.62, spinOf(Z, 0.79))),
    stuffed(WATCH.metal, shaped(lathe(crown, 20, 0.1), [0.7, 0.7, 0], 0.62, spinOf(Z, -0.79))),
    stuffed(WATCH.metal, tube(Array.from({ length: 21 }, (_, i): Vec => [0.24 * Math.sin((i / 20) * 2 * Math.PI), 1.45 + 0.24 * Math.cos((i / 20) * 2 * Math.PI), 0]), 0.045, 10)),
  );
}

const lampshade = (): Shape =>
  join(
    stuffed(0, lathe('M.02 .5L.07 .5L.08 .4C.2 .36 .44 .2 .5 0L.52 0C.46 .24 .22 .42 .1 .45L.09 .56L0 .56', 40, 0.08)),
    stuffed(1, shaped(orb(20, 10), [0, 0.1, 0], 0.13)),
    stuffed(0, tube([[0, 0.5, 0], [0, 9, 0]], 0.014, 6)),
  );

/** A sheet of paper, bent a little, with the lines of the moves on it. */
function paper(): Shape {
  const shape = sheet([-0.5, -0.7, 0], [1, 0, 0], [0, 1.4, 0], 8, 10);
  const bow = (x: number, y: number): number => 0.18 * Math.sin(x * 2.4 + y * 1.3) + 0.1 * Math.cos(y * 3.1);
  shape.vertices.forEach((vertex) => {
    const [x, y] = vertex.at;
    vertex.at = [x, y, bow(x, y)];
    const [dx, dy] = [(bow(x + 0.01, y) - bow(x - 0.01, y)) / 0.02, (bow(x, y + 0.01) - bow(x, y - 0.01)) / 0.02];
    const long = Math.hypot(dx, dy, 1);
    vertex.up = [-dx / long, -dy / long, 1 / long];
  });
  const back: Shape = { vertices: shape.vertices.map((vertex) => ({ ...vertex, up: [-vertex.up[0], -vertex.up[1], -vertex.up[2]] as Vec })), triangles: shape.triangles.slice().reverse() };
  const lines: Shape[] = [];
  for (let k = 0; k < 11; k++) {
    for (const x of [-0.34, 0.08]) {
      const y = 0.5 - k * 0.1;
      const long = 0.2 + 0.1 * lotOf(k, x);
      lines.push(stuffed(1, sheet([x, y, bow(x + long / 2, y) + 0.012], [long, 0, 0], [0, 0.028, 0])));
    }
  }
  return join(shape, back, ...lines);
}

/** Paper pressed into a ball: a ball with random dents and flat sides. */
function crumple(): Shape {
  const smooth = orb(9, 6);
  const points = smooth.vertices.map(({ at }) => {
    const r = 0.72 + 0.4 * lotOf(Math.round(at[0] * 50) + 90, Math.round(at[1] * 50) * 3 + Math.round(at[2] * 50) * 7);
    return [at[0] * r, at[1] * r, at[2] * r] as Vec;
  });
  const shape: Shape = { vertices: [], triangles: [] };
  for (let i = 0; i < smooth.triangles.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => points[smooth.triangles[i + k] ?? 0] as Vec) as [Vec, Vec, Vec];
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]] as Vec, [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as Vec];
    const n: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...n);
    if (long < 1e-6) continue;
    for (const at of [a, b, c]) {
      shape.triangles.push(shape.vertices.length);
      shape.vertices.push({ at, up: [n[0] / long, n[1] / long, n[2] / long], light: 1 });
    }
  }
  return shape;
}

/** What the ready-made models are made of; sails, flags and roofs have the colour of their side. */
const MODEL_STUFF: Stuff[] = [];
MODEL_STUFF[STUFF.piece] = { tint: tone('#a06a3a'), gloss: 0.6 };
MODEL_STUFF[STUFF.lightWood] = { tint: tone('#d2a066'), rough: 0.4, wood: true };
MODEL_STUFF[STUFF.wood] = { tint: tone('#a3683a'), rough: 0.5, wood: true };
MODEL_STUFF[STUFF.darkWood] = { tint: tone('#6b3d22'), rough: 0.5, wood: true };
MODEL_STUFF[STUFF.cloth] = { tint: tone('#fff6e6'), skin: 0.8 };
MODEL_STUFF[STUFF.stone] = { tint: tone('#e6d6b4'), rough: 0.5 };
MODEL_STUFF[STUFF.rock] = { tint: tone('#9a8f86'), rough: 0.6 };
MODEL_STUFF[STUFF.iron] = { tint: tone('#5b616c'), gloss: 0.9 };
MODEL_STUFF[STUFF.leaf] = { tint: tone('#58a044') };
MODEL_STUFF[STUFF.darkLeaf] = { tint: tone('#2f7440') };
MODEL_STUFF[STUFF.roof] = { tint: tone('#d3432f'), gloss: 0.3 };
MODEL_STUFF[STUFF.bark] = { tint: tone('#7a5233') };
MODEL_STUFF[STUFF.blackCloth] = { tint: tone('#23242c'), skin: 0.4 };
MODEL_STUFF[STUFF.gold] = { tint: tone('#f0b43c'), gloss: 1 };
MODEL_STUFF[STUFF.flesh] = { tint: [1, 1, 1], gloss: 1, skin: 0.8 };
MODEL_STUFF[STUFF.pale] = { tint: tone('#ffd9c4'), gloss: 0.6, skin: 0.8 };
MODEL_STUFF[STUFF.coal] = { tint: tone('#1d1d22') };
/** Sails and flags take the colour that the scene gives them. */
const TINTED: Stuff[] = MODEL_STUFF.map((stuff, k) => (k === STUFF.cloth || k === STUFF.roof || k === STUFF.blackCloth ? { ...stuff, tint: [1, 1, 1] } : { ...stuff, second: true }));

/** Points of the plane, filled, looking at the viewer. */
const flatOf = (line: [number, number][]): Shape => ({ vertices: line.map(([x, y]) => ({ at: [x, y, 0], up: [0, 0, 1], light: 1 })), triangles: filled([line]) });

/** Lightning from above to the point 0: a jagged line that gets thinner, with branches. */
function lightning(seed: number): Shape {
  const parts: Shape[] = [];
  const line = (from: [number, number], to: [number, number], thick: number, own: number, branches: number): void => {
    const steps = 9;
    const points = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const t = i / steps;
      const off = i === 0 || i === steps ? 0 : (lotOf(own, i) - 0.5) * 0.36 * Math.abs(to[1] - from[1]) ** 0.7 * (1 - 0.6 * t);
      return [from[0] + (to[0] - from[0]) * t + off, from[1] + (to[1] - from[1]) * (t + (i === 0 || i === steps ? 0 : 0.05 * (lotOf(own, i + 20) - 0.5)))];
    });
    points.slice(1).forEach(([x1, y1], i) => {
      const [x0, y0] = points[i] as [number, number];
      const [r0, r1] = [thick * (1 - (0.75 * i) / steps), thick * (1 - (0.75 * (i + 1)) / steps)];
      const long = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [nx, ny] = [-(y1 - y0) / long, (x1 - x0) / long];
      parts.push(flatOf([[x0 - nx * r0, y0 - ny * r0], [x1 - nx * r1, y1 - ny * r1], [x1 + nx * r1, y1 + ny * r1], [x0 + nx * r0, y0 + ny * r0]].reverse() as [number, number][]));
      if (branches > 0 && lotOf(own, i + 40) > 0.45) {
        const way = lotOf(own, i + 50) < 0.5 ? -1 : 1;
        line([x1, y1], [x1 + way * (0.25 + 0.5 * lotOf(own, i + 60)), y1 - 0.35 - 0.5 * lotOf(own, i + 70)], r1 * 0.55, own * 7 + i, branches - 1);
      }
    });
  };
  line([0.5 * (lotOf(seed, 3) - 0.5), 3], [0, 0], 0.035, seed + 1, 2);
  return join(...parts.map(({ vertices, triangles }) => ({ vertices, triangles: triangles.length ? triangles : [0, 2, 1, 0, 3, 2] })));
}

/** The arm of the kraken. The skin of the ready-made one is wound the other way round, which matters only here. */
function arm(): Shape {
  const { vertices, triangles } = krakenArm();
  return { vertices, triangles: triangles.map((_, i) => triangles[vertices[triangles[i] as number]?.stuff === STUFF.flesh && i % 3 > 0 ? i + (i % 3 === 1 ? 1 : -1) : i] as number) };
}

export async function propsOfAll(): Promise<Prop[]> {
  const models = await loadProps();
  // As fine as on the 3D board of the game; the rook that hits the lens is finer.
  const props: Prop[] = PIECES.map((piece) => ({ name: `near ${piece}`, make: () => shapeOf(piece, 'board'), stuff: IVORY_STUFF }));
  props.push({ name: 'r', make: () => shapeOf('r', 'near'), stuff: IVORY_STUFF });
  // On a board that is a part of a scene they are as high as a finger.
  props.push(...PIECES.map((piece) => ({ name: `small ${piece}`, make: async () => coarser(await shapeOf(piece, 'board'), 0.085), stuff: IVORY_STUFF })));
  props.push({ name: 'horse', make: async () => coarser(await shapeOf('n', 'board'), 0.05), stuff: IVORY_STUFF });
  props.push({ name: 'far n', make: async () => coarser(await shapeOf('n', 'board'), 0.15), stuff: IVORY_STUFF });
  props.push({ name: 'king', make: () => kingShape(), stuff: KING_STUFF });
  let face: Record<string, Shape> | undefined;
  for (const name of ['eye', 'lid', 'brow', 'mouth', 'shout', 'bag']) props.push({ name, make: () => (face ??= faceShapes())[name] as Shape, stuff: FACE_STUFF });
  for (const sign of Object.keys(GLYPHS)) {
    props.push({ name: letterName(sign), make: () => letterShape(sign, { deep: 0.26, bevel: 0.035 }), stuff: LETTER_STUFF });
    props.push({ name: letterName(sign, true), make: () => letterShape(sign, { deep: 0.03, bevel: 0 }), stuff: LETTER_STUFF });
  }
  props.push(
    { name: 'mark', make: () => slab([0.16, 1, 0.12], 0.03), stuff: [{ tint: [1, 1, 1], glow: 1 }] },
    { name: 'orb', make: () => orb(20, 10), stuff: [{ tint: [1, 1, 1], gloss: 0.6 }] },
    { name: 'plate', make: () => slab([1, 1, 0.1], 0.03), stuff: [{ tint: [1, 1, 1], gloss: 1 }] },
    {
      name: 'room',
      make: room,
      stuff: [
        { tint: tone('#8f9fb2'), rough: 0.35 },
        { tint: tone('#4a5566'), gloss: 0.5, rough: 0.3, wood: true },
        { tint: tone('#aab4c2'), gloss: 0.3 },
        { tint: tone('#e4efff'), glow: 0.9 },
        { tint: tone('#c9a45a'), gloss: 1 },
      ],
    },
    { name: 'floor', make: floor, stuff: [{ tint: tone('#a9b4c4'), gloss: 1, rough: 0.35 }, { tint: tone('#2b3442'), gloss: 1, rough: 0.35 }] },
    { name: 'table', make: table, stuff: [{ tint: tone('#7a4a2b'), gloss: 0.7, rough: 0.75, wood: true }] },
    { name: 'board', make: board, stuff: [{ tint: tone('#e8cfa2'), gloss: 0.6, rough: 0.3, wood: true }, { tint: tone('#7b4a2c'), gloss: 0.6, rough: 0.4, wood: true }, { tint: tone('#4c2a19'), gloss: 0.8, rough: 0.6, wood: true }] },
    { name: 'cloud', make: () => cloud([[0, 0, 0, 0.5], [0.45, -0.05, 0.1, 0.36], [-0.46, -0.06, 0.05, 0.38], [0.2, -0.08, 0.42, 0.33], [-0.2, -0.08, 0.4, 0.34], [0.22, -0.06, -0.36, 0.33], [-0.22, -0.06, -0.36, 0.32]], 14), stuff: [{ tint: [1, 1, 1], skin: 1 }] },
    { name: 'watch', make: watch, stuff: [{ tint: tone('#c9ced8'), gloss: 1 }, { tint: tone('#fbf7ea'), gloss: 0.5 }, { tint: tone('#22242a') }, { tint: tone('#d8261c'), gloss: 0.8 }] },
    { name: 'hand', make: () => join(shaped(slab([0.035, 0.98, 0.02], 0), [0, 0.29, 0]), shaped(orb(14, 8), [0, 0, 0], [0.07, 0.07, 0.03])), stuff: [{ tint: tone('#d8261c'), gloss: 0.8 }] },
    { name: 'lamp', make: lampshade, stuff: [{ tint: tone('#2c3a36'), gloss: 0.8 }, { tint: tone('#ffd9a0'), glow: 1 }] },
    { name: 'paper', make: paper, stuff: [{ tint: tone('#f4f0e4'), skin: 0.8 }, { tint: tone('#4a4e60') }] },
    { name: 'crumple', make: crumple, stuff: [{ tint: tone('#f0ece0'), skin: 0.6 }] },
    { name: 'steppe', make: () => sheet([-70, 0, 14], [140, 0, 0], [0, 0, -90], 24, 24), stuff: [{ tint: [1, 1, 1], rough: 0.5 }] },
    { name: 'heart', make: () => flatOf(heartLine()), stuff: [{ tint: [1, 1, 1] }] },
    { name: 'heart rim', make: () => tube([...heartLine(), ...heartLine().slice(0, 2)].map(([x, y]): Vec => [x, y, 0]), 0.05, 8), stuff: [{ tint: [1, 1, 1], gloss: 0.8 }] },
    // The back of the board, seen from below.
    { name: 'field', make: () => sheet([-4.05, -0.43, -4.05], [8.1, 0, 0], [0, 0, 8.1]), stuff: [{ tint: [1, 1, 1] }] },
    { name: 'neon', make: () => tube([[-1.3, -0.52], [-1.3, 0.42], [-1.2, 0.5], [1.2, 0.5], [1.3, 0.42], [1.3, -0.52], [1.2, -0.6], [-1.2, -0.6], [-1.3, -0.52], [-1.3, 0]].map(([x = 0, y = 0]): Vec => [x, y, 0]), 0.022, 8), stuff: [{ tint: [1, 1, 1], glow: 1 }] },
    { name: 'water', make: () => sheet([-40, 0, 16], [80, 0, 0], [0, 0, -70], 84, 74), stuff: [{ tint: [1, 1, 1], gloss: 1 }] },
    { name: 'arm', make: arm, stuff: MODEL_STUFF },
  );
  for (const name of ['ship', 'pirate', 'gate', 'flag'] satisfies Model[]) props.push({ name, make: () => models.get(name) as Shape, stuff: TINTED });
  for (const { name, make } of [...LOGO, LOGO_KING]) props.push({ name, make, stuff: [{ tint: [1, 1, 1], glow: 1 }] });
  for (let i = 0; i < BOLTS; i++) props.push({ name: `bolt ${i}`, make: () => lightning(i * 13 + 5), stuff: [{ tint: [1, 1, 1], glow: 1 }] });
  return props;
}
