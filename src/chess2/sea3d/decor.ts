// What never moves on a sea map in 3D: walls, woods, mountains, islands, docks, bridges. Every thing
// belongs to a cell, so nothing of a cell that nobody has seen is ever handed to the picture.

import type { Thing } from '../world/picture.ts';
import { GROUND, isWet, noise, WATER, type Land, type Post } from '../world/terrain.ts';
import { BRIDGE, BUSH, CASTLE, ISLAND, LAND, MOUNTAIN, ROCK, SEA, SHALLOW, WIDTH, cellOf, cellsOf, kingCell, topOf, xOf, yOf, type SeaMap } from '../sea/map.ts';
import { cameraFor, type Camera } from './camera.ts';

const GROUNDS: Readonly<Record<number, number>> = {
  [SEA]: GROUND.sea,
  [SHALLOW]: GROUND.sea,
  [LAND]: GROUND.land,
  [BUSH]: GROUND.wood,
  [MOUNTAIN]: GROUND.mountain,
  [CASTLE]: GROUND.castle,
  [BRIDGE]: GROUND.bridge,
  [ISLAND]: GROUND.island,
  [ROCK]: GROUND.island,
};

const groundAt = ({ terrain }: SeaMap, cell: number): number => GROUNDS[terrain[cell] as number] ?? GROUND.sea;

export const landOfMap = (map: SeaMap): Land => ({ width: map.width, height: map.height, kinds: cellsOf(map).map((cell) => groundAt(map, cell)) });

/** A wood stands until a shell burns it; a chest is closed, then open. */
export type Phase = 'wood' | 'coal' | 'full' | 'empty';
export interface Fixture {
  cell: number;
  thing: Thing;
  /** Only in this state of the cell. */
  phase?: Phase;
  /** Grass and pebbles: from far away nobody misses them. */
  small?: boolean;
}

export interface Decor {
  land: Land;
  fixtures: Fixture[];
  posts: Post[];
}

/** A number from 0 to 1, always the same for the same arguments. */
export const luck = (a: number, b = 0): number => {
  const n = Math.sin(a * 91.7 + b * 47.3 + 3.1) * 24634.6345;
  return n - Math.floor(n);
};

/** Where a chest stands on its island: whoever comes for it needs the middle. */
export const CHEST = { x: 0.05, z: -0.27, turn: 0.25, size: 0.86 };
/** The floor of a bridge, and how deep its feet stand. */
export const DECK = { top: 0.02, foot: -0.33 };

/** Rocks far out in the sea of the big map, at the corners of these cells: column, row, which one, how large. */
type Crag = readonly [column: number, row: number, shape: 'crag' | 'crag2', size: number];
const CRAGS: readonly Crag[] = [
  [2, 8, 'crag', 0.7],
  [18, 9, 'crag2', 0.8],
  [1, 16, 'crag2', 0.76],
  [18, 17, 'crag', 0.68],
  [7, 24, 'crag2', 0.7],
  [13, 1, 'crag', 0.7],
  [6, 2, 'crag2', 0.64],
  [14, 23, 'crag', 0.64],
];
/** On the other maps the lot says where they are, never two of them close together. */
function cragsOf({ width, height }: SeaMap): Crag[] {
  const crags: Crag[] = [];
  for (let row = 1; row < height; row++) {
    for (let column = 1; column < width; column++) {
      if (luck(column, row) < 0.72 || crags.some(([x, y]) => Math.hypot(x - column, y - row) < 4)) continue;
      crags.push([column, row, luck(row, column) < 0.5 ? 'crag' : 'crag2', 0.6 + 0.16 * luck(column + 7, row)]);
    }
  }
  return crags;
}

const TREES = ['pine', 'tree', 'pine2', 'tree2'] as const;

export function decorOf(map: SeaMap): Decor {
  const land = landOfMap(map);
  const { width, height, kinds } = land;
  const { middleOf } = cameraFor(map);
  const fixtures: Fixture[] = [];
  const posts: Post[] = [];
  const put = (cell: number, shape: string, x: number, z: number, more: Partial<Thing> = {}, rest: Omit<Fixture, 'cell' | 'thing'> = {}): void => {
    fixtures.push({ cell, thing: { shape, x, y: 0, z, size: 1, turn: 0, white: true, seed: luck(x, z), wide: 0.9, ...more }, ...rest });
  };
  const post = (x: number, z: number, radius: number, shade: number, foam = false): void => void posts.push({ x, z, radius, shade, foam });
  const kindAt = (column: number, row: number): number => (column < 0 || row < 0 || column >= width || row >= height ? GROUND.sea : (kinds[row * width + column] ?? 0));
  /** Nothing grows so near to the water. */
  const isByWater = (x: number, z: number): boolean => {
    for (let i = 0; i < 8; i++) {
      const [px, pz] = [x + 0.3 * Math.cos(i * 0.785), z + 0.3 * Math.sin(i * 0.785)];
      if (isWet(kindAt(Math.floor(px + width / 2), Math.floor(pz + height / 2)))) return true;
    }
    return noise(x * 3, z * 3) > 0.85;
  };

  /* Castles: three by three cells, a wall with a gate on every side, a tower at every corner */

  for (const side of [0, 1] as const) {
    const white = side === 0;
    const [cx, cz] = middleOf(kingCell(map, side));
    const column = xOf(kingCell(map, side));
    const row = yOf(kingCell(map, side));
    for (let turn = 0; turn < 4; turn++) {
      const [nx, nz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][turn] as [number, number];
      for (const i of [-1, 0, 1]) {
        const [x, z] = [cx + nx * 1.5 + (nz === 0 ? 0 : i), cz + nz * 1.5 + (nx === 0 ? 0 : i)];
        const cell = (row + nz + (nx === 0 ? 0 : i)) * WIDTH + column + nx + (nz === 0 ? 0 : i);
        put(cell, i === 0 ? 'gate' : 'wall', x, z, { white, turn: nx === 0 ? (nz < 0 ? 0 : Math.PI) : Math.PI / 2, size: 1 });
        for (let k = 0; k < 4; k++) {
          const along = (k + 0.5) / 4 - 0.5;
          post(x + (nz === 0 ? 0 : along), z + (nx === 0 ? 0 : along), 0.07, 0.4);
        }
      }
      // The corner after this side, going round.
      const [mx, mz] = [[1, -1], [1, 1], [-1, 1], [-1, -1]][turn] as [number, number];
      const isFront = mz === (white ? -1 : 1);
      const [x, z] = [cx + mx * 1.5, cz + mz * 1.5];
      const cell = (row + mz) * WIDTH + column + mx;
      put(cell, isFront ? 'spire' : 'turret', x, z, { white, turn: 0.4 + turn, size: isFront ? 0.92 : 1 });
      if (!isFront) put(cell, 'flag', x, z, { white, y: 0.42, size: 0.85, turn: 0.5 });
      post(x, z, 0.22, 0.5);
    }
  }

  cellsOf(map).forEach((cell, i) => {
    const kind = kinds[i];
    const [x, z] = middleOf(cell);
    if (kind === GROUND.wood) {
      // Trees stand around the middle, where a piece may stand.
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * 6.283 + luck(cell, 1) * 6;
        const [px, pz] = [x + 0.41 * Math.cos(angle) + 0.05 * (luck(cell, i) - 0.5), z + 0.41 * Math.sin(angle) + 0.05 * (luck(i, cell) - 0.5)];
        const size = 0.55 + 0.28 * luck(cell, i + 9);
        put(cell, TREES[Math.floor(luck(cell + i, 7) * 4)] ?? 'pine', px, pz, { size, turn: 6.28 * luck(i, cell + 3), bend: 1, wide: 0.6 }, { phase: 'wood' });
        put(cell, 'stump', px, pz, { size: 0.9 + 0.8 * luck(cell, i + 9), turn: 6.28 * luck(i, cell + 3) }, { phase: 'coal' });
        post(px, pz, 0.04, 0.42);
      }
      put(cell, 'bush', x + 0.12, z - 0.42, { size: 0.7, bend: 0.6, wide: 0.5 }, { phase: 'wood' });
    }
    if (kind === GROUND.land) {
      // Grass, flowers and stones along the edges of the cells.
      for (let i = 0; i < 4; i++) {
        const [px, pz] = [x - 0.46 + 0.92 * luck(cell, i + 20), z - 0.46 + 0.92 * luck(cell, i + 40)];
        if (Math.hypot(px - x, pz - z) < 0.38 || isByWater(px, pz)) continue;
        const what = luck(cell, i + 60);
        if (what < 0.66) put(cell, 'tuft', px, pz, { size: 0.42 + 0.3 * luck(i, cell), turn: 6 * what, bend: 2, wide: 0.2 }, { small: true });
        else if (what < 0.8) put(cell, 'flowers', px, pz, { size: 0.5, turn: 9 * what, bend: 1.5, wide: 0.2 }, { small: true });
        else {
          put(cell, what < 0.9 ? 'stone2' : 'stone', px, pz, { size: 0.3 + 0.3 * luck(i, cell + 5), turn: 20 * what, wide: 0.2 }, { small: true });
          post(px, pz, 0.05, 0.3);
        }
      }
    }
    if (kind === GROUND.mountain) put(cell, `mountain ${cell}`, x, z, { wide: 1.3 });
    if (kind === GROUND.bridge) return;
    if (kind === GROUND.island) {
      const flip = luck(cell, 5) < 0.5 ? 1 : -1;
      const chest = { x: x + CHEST.x * flip, z: z + CHEST.z };
      const box = { turn: CHEST.turn * flip, size: CHEST.size, wide: 0.4 };
      put(cell, 'chest', chest.x, chest.z, box, { phase: 'full' });
      put(cell, 'box', chest.x, chest.z, box, { phase: 'empty' });
      post(chest.x, chest.z, 0.13, 0.45);
      for (const [shape, dx, dz, size, turn, wide] of [
        ['palm', -0.31, -0.24, 0.86, 2.2, 0],
        ['palm2', 0.34, -0.1, 0.78, 0.4, 0],
        ['plant', -0.33, 0.2, 0.5, 1, 0.3],
        ['stone3', 0.31, 0.26, 0.4, 1, 0.2],
      ] as const) {
        put(cell, shape, x + dx * flip, z + dz, { size, turn: turn + cell, bend: shape === 'stone3' ? 0 : 1.3, ...(wide ? { wide } : {}) });
        post(x + dx * flip, z + dz, 0.05, 0.4);
      }
    }
  });

  /* A landing stage at every dock, and what waits there for a ship */

  for (const side of [0, 1] as const) {
    for (const dock of map.docks[side]) {
      const [x, z] = middleOf(dock);
      const out = isWet(kindAt(xOf(dock) - 1, yOf(dock) - topOf(map))) ? -1 : 1;
      const white = side === 0;
      put(dock, 'dock', x + out * 0.6, z, { y: -0.27, size: 0.78, white });
      put(dock, 'flag', x + out * 0.4, z - 0.42, { size: 0.95, turn: 0.4, white });
      put(dock, 'crate', x + out * 0.36, z + 0.4, { turn: 0.3, size: 0.9, wide: 0.3 });
      put(dock, 'barrel', x - out * 0.02, z + 0.42, { turn: 1, size: 0.85, wide: 0.3 });
      for (const [px, pz] of [[x + out * 0.4, z - 0.42], [x + out * 0.36, z + 0.4], [x - out * 0.02, z + 0.42]] as const) post(px, pz, 0.07, 0.45);
    }
  }

  /* Rocks far out in the sea, at the corners of the cells, so that they are in nobody's way */

  const crags = map.alike ? CRAGS : cragsOf(map);
  for (const [column, row, shape, size] of crags) {
    const isSea = [[-1, -1], [0, -1], [-1, 0], [0, 0]].every(([dx = 0, dy = 0]) => kindAt(column + dx, row + dy) === GROUND.sea);
    if (!isSea || row >= height) continue;
    const [x, z] = [column - width / 2, row - height / 2];
    put(cellOf(column - 1, topOf(map) + row - 1), shape, x, z, { y: WATER - 0.05, size, turn: 5 * luck(column, row) });
    post(x, z, 0.09 * size, 0.3, true);
  }
  return { land, fixtures, posts };
}

/** The height on which somebody stands. */
export const floorOf = (map: SeaMap, cell: number): number => {
  const kind = groundAt(map, cell);
  return kind === GROUND.sea ? WATER : kind === GROUND.bridge ? DECK.top : 0;
};

/** The two halves of the bridge over a cell, open by so much from 0 to 1: a ship passes between them. */
export function leavesOf({ middleOf }: Pick<Camera, 'middleOf'>, cell: number, open: number): Thing[] {
  const [x, z] = middleOf(cell);
  return [-1, 1].map((end): Thing => ({
    shape: 'leaf',
    x,
    y: DECK.top,
    z: z + end * 0.5,
    size: 1,
    turn: end < 0 ? 0 : Math.PI,
    white: true,
    seed: luck(cell, 3),
    tip: [0, end * 1.25 * open],
    wide: 1,
    deck: true,
  }));
}
