// The piece of the sea map that the showcase has: what the land is, what stands on it, which moves the
// demonstration plays, and where a piece may go when it is touched. Only data and rules, no graphics.

import type { Piece } from '../../ui/piece3d/pieces.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import type { Thing } from './picture.ts';
import { BASE, type Variation } from './variations.ts';
import { GROUND, isWet, landOf, middleOf, noise, WATER, type Post } from './terrain.ts';

/** From the far side to the near one. ~ sea, . meadow, t wood, ^ mountain, # castle, i island, = bridge. */
export const LAND = landOf([
  '^^t..##.', //
  '^....##.',
  '~.t.....',
  '~~~=~~~~',
  '~i~.~~~~',
  '..t..~i~',
  '##...~~~',
  '##t.....',
]);
const { width, height, kinds } = LAND;

export type Sort = Piece | Variation | 'ship';

/** The chess piece that says how it goes. */
export const baseOf = (sort: Sort): Piece | 'ship' => (sort in BASE ? BASE[sort as Variation] : (sort as Piece | 'ship'));

export interface Man {
  id: number;
  sort: Sort;
  white: boolean;
  cell: number;
}

/** A cell by its name: `a1` is at the near left. */
export const cellOf = (name: string): number => (height - Number(name[1])) * width + name.charCodeAt(0) - 97;

const man = (id: number, white: boolean, sort: Sort, name: string): Man => ({ id, white, sort, cell: cellOf(name) });

/** What stands on the map: the chess pieces, or every variation beside the officer it stands for. */
export type TroopName = 'chess' | 'variations';

const CHESS: readonly Man[] = [
  man(1, true, 'k', 'a1'),
  man(2, true, 'q', 'd2'),
  man(3, true, 'r', 'b2'),
  man(4, true, 'b', 'd1'),
  man(5, true, 'n', 'e2'),
  man(6, true, 'p', 'b3'),
  man(7, true, 'p', 'd4'),
  man(8, true, 'ship', 'f2'),
  man(11, false, 'k', 'g8'),
  man(12, false, 'q', 'f7'),
  man(13, false, 'r', 'd8'),
  man(14, false, 'b', 'e6'),
  man(15, false, 'n', 'b7'),
  man(16, false, 'p', 'e7'),
  man(17, false, 'p', 'c7'),
  man(18, false, 'ship', 'g4'),
];

/** The officer on the left, then its two variations. */
const row = (id: number, white: boolean, sorts: readonly Sort[], names: readonly string[]): Man[] => sorts.map((sort, i) => man(id + i, white, sort, names[i] as string));
const [ROOKS, KNIGHTS, BISHOPS]: Sort[][] = [['r', 'bastion', 'thunderer'], ['n', 'petrel', 'siren'], ['b', 'mockingbird', 'frost']];

const PARADE: readonly Man[] = [
  man(1, true, 'k', 'a1'),
  ...row(20, true, BISHOPS ?? [], ['c3', 'd3', 'e3']),
  ...row(23, true, KNIGHTS ?? [], ['c2', 'd2', 'e2']),
  ...row(26, true, ROOKS ?? [], ['d1', 'e1', 'f1']),
  man(8, true, 'ship', 'f2'),
  man(11, false, 'k', 'g8'),
  ...row(30, false, BISHOPS ?? [], ['c6', 'd6', 'e6']),
  ...row(33, false, KNIGHTS ?? [], ['c7', 'd7', 'e7']),
  ...row(36, false, ROOKS ?? [], ['c8', 'd8', 'e8']),
  man(18, false, 'ship', 'g4'),
];

export const TROOPS: Record<TroopName, readonly Man[]> = { chess: CHESS, variations: PARADE };

/** The cells that nobody has seen yet at the beginning. */
export const FOG: readonly string[] = ['f8', 'g8', 'h8', 'f7', 'g7', 'h7', 'g6', 'h6', 'h5'];

/** What the demonstration does, one after the other. */
export type Step = { move: string; to: string } | { clear: string[] } | { wait: number };

export const SCRIPT: readonly Step[] = [
  { wait: 500 },
  { move: 'd4', to: 'd5' },
  { move: 'e6', to: 'd5' },
  { wait: 500 },
  { move: 'e2', to: 'd4' },
  { move: 'c7', to: 'c6' },
  { move: 'd4', to: 'e6' },
  // The knight sees what was hidden: the queen beside the castle.
  { clear: ['f8', 'f7', 'g7', 'g6', 'h5'] },
  { move: 'f7', to: 'e6' },
  { wait: 400 },
  { move: 'd2', to: 'd5' },
  { wait: 400 },
  { move: 'd8', to: 'd5' },
  { wait: 400 },
  { move: 'f2', to: 'f4' },
  { move: 'b7', to: 'd8' },
  { move: 'f4', to: 'g4' },
  { wait: 2200 },
];

export const nameOf = (cell: number): string => String.fromCharCode(97 + (cell % width)) + String(height - Math.floor(cell / width));

/** The way of a piece goes over land only; ships keep to the water. Mountains are for nobody. */
const isOpen = (cell: number, sort: Sort): boolean => {
  const kind = kinds[cell] ?? GROUND.mountain;
  if (sort === 'ship') return kind === GROUND.sea;
  return kind !== GROUND.sea && kind !== GROUND.mountain;
};

const LINES: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];
const JUMPS: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];

/** Where a piece may go: as in chess, as far as the land lets it. */
export function movesOf(men: readonly Man[], { sort, white, cell }: Man): number[] {
  const base = baseOf(sort);
  const [column, row] = [cell % width, Math.floor(cell / width)];
  const at = (c: number, r: number): number => (c < 0 || r < 0 || c >= width || r >= height ? -1 : r * width + c);
  const standing = (place: number): Man | undefined => men.find((one) => one.cell === place);
  const out: number[] = [];
  const go = (steps: readonly (readonly [number, number])[], far: number): void => {
    for (const [dx, dy] of steps) {
      for (let i = 1; i <= far; i++) {
        const place = at(column + dx * i, row + dy * i);
        if (place < 0 || !isOpen(place, sort)) break;
        const other = standing(place);
        if (!other || other.white !== white) out.push(place);
        if (other) break;
      }
    }
  };
  if (base === 'n') go(JUMPS, 1);
  else if (base === 'k') go(LINES, 1);
  else if (base === 'r') go(LINES.slice(0, 4), 8);
  else if (base === 'b') go(LINES.slice(4), 8);
  else if (base === 'q') go(LINES, 8);
  else if (base === 'ship') go(LINES, 4);
  else {
    const ahead = white ? -1 : 1;
    const next = at(column, row + ahead);
    if (next >= 0 && isOpen(next, sort) && !standing(next)) out.push(next);
    for (const side of [-1, 1]) {
      const place = at(column + side, row + ahead);
      const other = place < 0 ? undefined : standing(place);
      if (other && other.white !== white && isOpen(place, sort)) out.push(place);
    }
  }
  return out;
}

/* What decorates the land */

/** A number from 0 to 1, always the same for the same arguments. */
const luck = (a: number, b = 0): number => {
  const n = Math.sin(a * 91.7 + b * 47.3 + 3.1) * 24634.6345;
  return n - Math.floor(n);
};

interface Decor {
  things: Thing[];
  posts: Post[];
  /** Where lanterns hang. */
  lamps: Vec[];
}

/** Walls, trees, rocks and what else never moves. */
export function decorOf(): Decor {
  const things: Thing[] = [];
  const posts: Post[] = [];
  const lamps: Vec[] = [];
  const put = (shape: string, x: number, z: number, more: Partial<Thing> = {}): void => {
    things.push({ shape, x, y: 0, z, size: 1, turn: 0, white: true, seed: luck(x, z), ...more });
  };
  const post = (x: number, z: number, radius: number, shade: number, foam = false): void => void posts.push({ x, z, radius, shade, foam });
  const middle = (name: string): [number, number] => middleOf(LAND, cellOf(name));

  const castle = (left: number, far: number, white: boolean): void => {
    // Two by two cells between the sea of the board and the enemy: walls on the two open sides.
    const [right, near] = [left + 2, far + 2];
    const front = white ? far : near;
    const side = white ? right : left;
    const back = white ? near : far;
    for (const i of [0, 1]) {
      const open = i === (white ? 1 : 0);
      put(open ? 'gate' : 'wall', left + 0.5 + i, front, { white, turn: white ? 0 : Math.PI });
      put(i === 1 ? 'wall' : 'wall', side, far + 0.5 + i, { white, turn: Math.PI / 2 });
      for (let k = 0; k < 4; k++) post(left + i + (k + 0.5) / 4, front, 0.07, 0.4);
      for (let k = 0; k < 4; k++) post(side, far + i + (k + 0.5) / 4, 0.07, 0.4);
    }
    // Beside the gate, on the side of the enemy, and on the corner tower.
    const gate = left + (white ? 1.5 : 0.5);
    for (const dx of [-0.3, 0.3]) lamps.push([gate + dx, 0.36, front + (white ? -0.14 : 0.14)]);
    put('spire', side, front, { white, turn: 0.4 });
    put('turret', white ? left + 0.1 : right - 0.1, front, { white });
    put('turret', side, white ? back - 0.12 : back + 0.12, { white });
    post(side, front, 0.24, 0.5);
    post(white ? left + 0.1 : right - 0.1, front, 0.2, 0.5);
    post(side, white ? back - 0.12 : back + 0.12, 0.2, 0.5);
    put('flag', white ? left + 0.1 : right - 0.1, front, { white, y: 0.42, size: 0.8, turn: 0.5 });
  };
  castle(-4, 2, true);
  castle(1, -4, false);

  // Woods: trees stand around the middle of the cell, where a piece may stand.
  const trees = ['pine', 'tree', 'pine2', 'tree2'];
  kinds.forEach((kind, cell) => {
    const [x, z] = middleOf(LAND, cell);
    if (kind === GROUND.wood) {
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * 6.283 + luck(cell, 1) * 6;
        const [px, pz] = [x + 0.41 * Math.cos(angle) + 0.05 * (luck(cell, i) - 0.5), z + 0.41 * Math.sin(angle) + 0.05 * (luck(i, cell) - 0.5)];
        put(trees[Math.floor(luck(cell + i, 7) * 4)] ?? 'pine', px, pz, { size: 0.58 + 0.3 * luck(cell, i + 9), turn: 6.28 * luck(i, cell + 3), bend: 1 });
        post(px, pz, 0.04, 0.42);
      }
      put('bush', x + 0.12, z - 0.42, { size: 0.7, bend: 0.6 });
    }
    if (kind === GROUND.land) {
      // Grass, flowers and stones along the edges of the cells.
      for (let i = 0; i < 5; i++) {
        const [px, pz] = [x - 0.46 + 0.92 * luck(cell, i + 20), z - 0.46 + 0.92 * luck(cell, i + 40)];
        if (Math.hypot(px - x, pz - z) < 0.36 || isNearCoast(px, pz)) continue;
        const what = luck(cell, i + 60);
        if (what < 0.62) put('tuft', px, pz, { size: 0.42 + 0.3 * luck(i, cell), turn: 6 * what, bend: 2 });
        else if (what < 0.8) put('flowers', px, pz, { size: 0.5, turn: 9 * what, bend: 1.5 });
        else {
          put(what < 0.9 ? 'stone2' : 'stone', px, pz, { size: 0.3 + 0.3 * luck(i, cell + 5), turn: 20 * what });
          post(px, pz, 0.05, 0.3);
        }
      }
    }
  });
  const [ix, iz] = middle('b4');
  put('palm', ix - 0.27, iz - 0.2, { size: 0.86, turn: 2.2, bend: 1.3 });
  put('palm2', ix + 0.25, iz - 0.27, { size: 0.8, turn: 0.4, bend: 1.3 });
  put('plant', ix - 0.3, iz + 0.14, { size: 0.55, bend: 1.5 });
  put('barrel', ix + 0.3, iz + 0.2, { turn: 1 });
  put('chest', ix + 0.02, iz + 0.05, { turn: 0.5, size: 0.8 });
  for (const [x, z] of [[ix - 0.27, iz - 0.2], [ix + 0.25, iz - 0.27], [ix + 0.3, iz + 0.2]] as const) post(x, z, 0.05, 0.4);
  post(ix + 0.02, iz + 0.05, 0.13, 0.45);
  const [jx, jz] = middle('g3');
  put('palm2', jx + 0.12, jz - 0.16, { size: 0.9, turn: 2.8, bend: 1.3 });
  put('palm', jx - 0.2, jz + 0.02, { size: 0.7, turn: 5, bend: 1.3 });
  put('stone3', jx + 0.24, jz + 0.2, { size: 0.5, turn: 1 });
  put('plant', jx, jz + 0.25, { size: 0.5, bend: 1.5 });
  for (const [x, z] of [[jx + 0.12, jz - 0.16], [jx - 0.2, jz + 0.02], [jx + 0.24, jz + 0.2]] as const) post(x, z, 0.05, 0.4);

  // Rocks in the sea, with foam around them.
  for (const [name, dx, dz, shape, size] of [
    ['c5', 0.1, 0.22, 'crag', 0.75],
    ['h4', 0.2, 0.1, 'crag2', 0.9],
    ['a5', -0.2, -0.1, 'crag2', 0.7],
    ['f5', 0.3, -0.25, 'crag', 0.5],
    ['e4', 0.28, 0.3, 'crag2', 0.45],
  ] as const) {
    const [x, z] = middle(name);
    put(shape, x + dx, z + dz, { y: WATER - 0.05, size, turn: 5 * luck(x, z) });
    post(x + dx, z + dz, 0.3 * size, 0.3, true);
  }

  // The bridge over the strait, and a landing stage.
  const [bx, bz] = middle('d5');
  for (const dz of [-0.36, 0.36]) put('bridge', bx, bz + dz, { y: -0.33, size: 1, turn: 0 });
  const [dx, dz] = middle('g1');
  put('dock', dx, dz - 0.62, { y: -0.24, turn: Math.PI / 2, size: 0.8 });
  put('crate', dx + 0.36, dz - 0.05, { turn: 0.3 });
  put('barrel', dx + 0.32, dz + 0.22, { turn: 1 });
  put('cannon', middle('h1')[0], middle('h1')[1] - 0.2, { turn: Math.PI, white: true });
  post(dx + 0.36, dz - 0.05, 0.08, 0.5);
  post(middle('h1')[0], middle('h1')[1] - 0.2, 0.14, 0.5);
  return { things, posts, lamps };
}

/** Whether a place is so near to the water that nothing grows there. */
function isNearCoast(x: number, z: number): boolean {
  for (let i = 0; i < 8; i++) {
    const [px, pz] = [x + 0.3 * Math.cos(i * 0.785), z + 0.3 * Math.sin(i * 0.785)];
    const [column, row] = [Math.floor(px + width / 2), Math.floor(pz + height / 2)];
    if (column < 0 || row < 0 || column >= width || row >= height) continue;
    if (isWet(kinds[row * width + column] ?? 0)) return true;
  }
  return noise(x * 3, z * 3) > 0.85;
}

/** The height on which a piece stands. */
export const floorOf = (cell: number): number => {
  const kind = kinds[cell] ?? 0;
  return kind === GROUND.sea ? WATER : kind === GROUND.bridge ? 0.02 : 0;
};
