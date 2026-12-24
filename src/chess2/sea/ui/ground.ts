// The land of the big map, drawn once into a picture: only the cells that changed are drawn again.
// The water is not in it: what is water stays see-through, and the living sea is seen there.

import {
  BRIDGE,
  BUSH,
  CASTLE,
  CELLS,
  DAM,
  HEIGHT,
  ICE_FLOE,
  ICE_WALL,
  ISLAND,
  MOUNTAIN,
  NEAR,
  ROCK,
  SEA,
  SHALLOW,
  UNKNOWN,
  WIDTH,
  xOf,
  yOf,
} from '../map';
import type { State } from '../state';

/** Pixels of one cell in the picture. */
const T = 80;

const isWet = (terrain: number): boolean => terrain === SEA || terrain === SHALLOW || terrain === BRIDGE || terrain === ICE_FLOE || terrain === DAM;

/** The same small irregularities on every start. */
const chance = (cell: number, salt: number): number => {
  const value = Math.sin(cell * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

export class Ground {
  readonly picture = document.createElement('canvas');
  /** The line between land and water, in cells. */
  shore = new Path2D();
  private readonly drawn = new Uint8Array(CELLS).fill(255);
  private readonly pen: CanvasRenderingContext2D;

  constructor() {
    this.picture.width = WIDTH * T;
    this.picture.height = HEIGHT * T;
    this.pen = this.picture.getContext('2d') as CanvasRenderingContext2D;
  }

  /** Brings the picture in step with what the player knows. */
  update({ terrain, map }: Pick<State, 'terrain' | 'map'>): void {
    const stale = new Set<number>();
    for (let cell = 0; cell < CELLS; cell++) {
      if (this.drawn[cell] === terrain[cell]) continue;
      this.drawn[cell] = terrain[cell] as number;
      stale.add(cell);
      for (const beside of NEAR[cell] as readonly number[]) if (beside >= 0) stale.add(beside);
    }
    if (stale.size === 0) return;
    const { pen } = this;
    for (const cell of stale) {
      pen.save();
      pen.translate(xOf(cell) * T, yOf(cell) * T);
      pen.clearRect(0, 0, T, T);
      pen.scale(T, T);
      this.cell(cell, terrain, map.castles);
      pen.restore();
    }
    // Mountains stand up into the cell above them, so they come last.
    for (const cell of [...stale].sort((a, b) => a - b)) if (terrain[cell] === MOUNTAIN) this.mountain(cell);
    this.shore = shoreOf(terrain);
  }

  private cell(cell: number, terrain: Uint8Array, castles: State['map']['castles']): void {
    const { pen } = this;
    const ground = terrain[cell] as number;
    if (ground === UNKNOWN || ground === SEA || ground === SHALLOW) return;
    if (ground === BRIDGE) return this.planks(cell, terrain);
    if (ground === DAM) return this.logs();
    if (ground === ICE_FLOE) return this.ice(0.04, 0.85);
    if (ground === ISLAND || ground === ROCK) return this.island(cell, ground === ISLAND);

    // Sand to the edge of the water, grass a little behind it.
    const around = (NEAR[cell] as readonly number[]).map((beside) => (beside < 0 ? SEA : (terrain[beside] as number)));
    const wet = around.map(isWet);
    const corner = (a: number, b: number, c: number) => (wet[a] && wet[b] && wet[c] ? 0.34 : 0);
    const corners = [corner(0, 3, 7), corner(0, 1, 4), corner(2, 1, 5), corner(2, 3, 6)];
    pen.fillStyle = '#ead9a4';
    pen.beginPath();
    pen.roundRect(0, 0, 1, 1, corners);
    pen.fill();
    const dark = (xOf(cell) + yOf(cell)) % 2 === 0;
    pen.fillStyle = dark ? '#a9c67c' : '#b7d18b';
    const rim = (direction: number) => (wet[direction] ? 0.15 : 0);
    const [top, right, bottom, left] = [rim(0), rim(1), rim(2), rim(3)];
    pen.beginPath();
    pen.roundRect(left, top, 1 - left - right, 1 - top - bottom, corners.map((radius) => Math.max(0, radius - 0.1)));
    pen.fill();
    for (let blade = 0; blade < 3; blade++) {
      pen.fillStyle = dark ? 'rgb(120 156 78 / 0.55)' : 'rgb(140 172 95 / 0.55)';
      pen.fillRect(0.2 + 0.6 * chance(cell, blade), 0.2 + 0.6 * chance(cell, blade + 9), 0.05, 0.05);
    }
    if (ground === BUSH) this.bush(cell);
    if (ground === CASTLE) this.floor(cell, castles);
    if (ground === ICE_WALL) this.ice(0.06, 1);
  }

  private bush(cell: number): void {
    const { pen } = this;
    const leaves = [
      [0.3, 0.36, 0.24, '#3f7a34'],
      [0.7, 0.33, 0.23, '#478a3a'],
      [0.27, 0.68, 0.23, '#4c9040'],
      [0.72, 0.7, 0.25, '#3f7f35'],
      [0.5, 0.52, 0.27, '#5aa34a'],
    ] as const;
    pen.fillStyle = 'rgb(30 60 24 / 0.35)';
    pen.beginPath();
    pen.ellipse(0.52, 0.62, 0.46, 0.4, 0, 0, 7);
    pen.fill();
    for (const [x, y, radius, color] of leaves) {
      const shift = 0.05 * (chance(cell, x * 10) - 0.5);
      pen.fillStyle = color;
      pen.beginPath();
      pen.arc(x + shift, y - shift, radius, 0, 7);
      pen.fill();
      pen.fillStyle = 'rgb(255 255 220 / 0.2)';
      pen.beginPath();
      pen.arc(x + shift - 0.05, y - shift - 0.07, radius * 0.45, 0, 7);
      pen.fill();
    }
  }

  private floor(cell: number, castles: State['map']['castles']): void {
    const { pen } = this;
    const side = castles[0].includes(cell) ? 0 : 1;
    const place = castles[side].indexOf(cell);
    pen.fillStyle = place % 2 === 0 ? '#d9d2c3' : '#cbc2b0';
    pen.fillRect(0, 0, 1, 1);
    pen.strokeStyle = 'rgb(110 98 80 / 0.35)';
    pen.lineWidth = 0.025;
    pen.strokeRect(0.08, 0.08, 0.84, 0.84);
    // The wall runs around the nine cells, in the colour of its king.
    pen.strokeStyle = side === 0 ? '#2f62c4' : '#b63a2b';
    pen.lineWidth = 0.12;
    pen.setLineDash([0.16, 0.09]);
    pen.beginPath();
    const [row, column] = [Math.floor(place / 3), place % 3];
    if (row === 0) line(pen, 0, 0.06, 1, 0.06);
    if (row === 2) line(pen, 0, 0.94, 1, 0.94);
    if (column === 0) line(pen, 0.06, 0, 0.06, 1);
    if (column === 2) line(pen, 0.94, 0, 0.94, 1);
    pen.stroke();
    pen.setLineDash([]);
  }

  private planks(cell: number, terrain: Uint8Array): void {
    const { pen } = this;
    pen.fillStyle = 'rgb(10 30 50 / 0.35)';
    pen.fillRect(0.12, 0, 0.86, 1);
    for (let plank = 0; plank < 5; plank++) {
      pen.fillStyle = plank % 2 ? '#b98a54' : '#a97a45';
      pen.fillRect(0.04, plank / 5 + 0.012, 0.92, 0.176);
    }
    pen.fillStyle = '#6f4c26';
    if (cell % WIDTH === 0 || terrain[cell - 1] !== BRIDGE) pen.fillRect(0, 0, 0.08, 1);
    if (cell % WIDTH === WIDTH - 1 || terrain[cell + 1] !== BRIDGE) pen.fillRect(0.92, 0, 0.08, 1);
  }

  private logs(): void {
    const { pen } = this;
    for (let log = 0; log < 4; log++) {
      pen.fillStyle = log % 2 ? '#8a6236' : '#9b7142';
      pen.beginPath();
      pen.roundRect(0.02, 0.04 + log * 0.24, 0.96, 0.2, 0.1);
      pen.fill();
      pen.fillStyle = '#d9b27c';
      pen.beginPath();
      pen.arc(0.1, 0.14 + log * 0.24, 0.06, 0, 7);
      pen.fill();
    }
  }

  private ice(rim: number, alpha: number): void {
    const { pen } = this;
    pen.globalAlpha = alpha;
    pen.fillStyle = '#cfeefb';
    pen.strokeStyle = '#7cc3e6';
    pen.lineWidth = 0.05;
    pen.beginPath();
    pen.roundRect(rim, rim, 1 - 2 * rim, 1 - 2 * rim, 0.14);
    pen.fill();
    pen.stroke();
    pen.beginPath();
    line(pen, 0.25, 0.7, 0.45, 0.3);
    line(pen, 0.45, 0.3, 0.75, 0.55);
    pen.stroke();
    pen.globalAlpha = 1;
  }

  private island(cell: number, full: boolean): void {
    const { pen } = this;
    pen.fillStyle = '#8d8577';
    pen.beginPath();
    for (let corner = 0; corner < 9; corner++) {
      const angle = (corner / 9) * Math.PI * 2;
      const far = 0.4 + 0.09 * chance(cell, corner);
      pen.lineTo(0.5 + far * Math.cos(angle), 0.52 + far * Math.sin(angle));
    }
    pen.closePath();
    pen.fill();
    pen.fillStyle = '#b1a897';
    pen.beginPath();
    pen.ellipse(0.48, 0.45, 0.3, 0.25, 0, 0, 7);
    pen.fill();
    pen.fillStyle = '#7a4a1c';
    pen.strokeStyle = '#ffd35a';
    pen.lineWidth = 0.035;
    pen.beginPath();
    pen.roundRect(0.3, 0.42, 0.4, 0.26, 0.04);
    pen.fill();
    pen.stroke();
    pen.beginPath();
    if (full) pen.roundRect(0.3, 0.28, 0.4, 0.16, [0.1, 0.1, 0, 0]);
    else pen.roundRect(0.3, 0.16, 0.4, 0.09, [0.06, 0.06, 0, 0]);
    pen.fill();
    pen.stroke();
    pen.fillStyle = full ? '#ffd35a' : '#2c1a08';
    if (full) pen.fillRect(0.46, 0.4, 0.08, 0.12);
    else pen.fillRect(0.33, 0.42, 0.34, 0.07);
  }

  private mountain(cell: number): void {
    const { pen } = this;
    pen.save();
    pen.translate(xOf(cell) * T, yOf(cell) * T);
    pen.scale(T, T);
    const lean = 0.1 * (chance(cell, 1) - 0.5);
    const top = -0.12 - 0.08 * chance(cell, 2);
    const peak = 0.5 + lean;
    const shape = (points: readonly (readonly [number, number])[], color: string) => {
      pen.fillStyle = color;
      pen.beginPath();
      for (const [x, y] of points) pen.lineTo(x, y);
      pen.closePath();
      pen.fill();
    };
    shape([[0.02, 0.96], [peak, top], [0.98, 0.96]], '#8a8f9c');
    shape([[peak, top], [0.98, 0.96], [peak + 0.08, 0.96], [peak - 0.05, 0.5]], '#666b79');
    shape([[0.02, 0.96], [0.3, 0.52], [0.42, 0.7], [0.36, 0.96]], '#7a7f8c');
    shape([[peak, top], [peak - 0.16, top + 0.34], [peak - 0.05, top + 0.27], [peak + 0.03, top + 0.38], [peak + 0.15, top + 0.32]], '#f4f7fb');
    pen.restore();
  }
}

function line(pen: CanvasRenderingContext2D | Path2D, x: number, y: number, toX: number, toY: number): void {
  pen.moveTo(x, y);
  pen.lineTo(toX, toY);
}

/** Every edge between land and water that the player knows. */
function shoreOf(terrain: Uint8Array): Path2D {
  const path = new Path2D();
  for (let cell = 0; cell < CELLS; cell++) {
    const ground = terrain[cell] as number;
    if (ground === UNKNOWN || isWet(ground) || ground === ISLAND || ground === ROCK) continue;
    const [x, y] = [xOf(cell), yOf(cell)];
    const [up, right, down, left] = NEAR[cell] as readonly number[];
    const open = (beside: number | undefined) => beside !== undefined && beside >= 0 && isWet(terrain[beside] as number);
    if (open(up)) line(path, x + 0.1, y, x + 0.9, y);
    if (open(right)) line(path, x + 1, y + 0.1, x + 1, y + 0.9);
    if (open(down)) line(path, x + 0.1, y + 1, x + 0.9, y + 1);
    if (open(left)) line(path, x, y + 0.1, x, y + 0.9);
  }
  return path;
}

/** Lighter water where it is shallow and near the land: one pixel for a cell, the screen makes it soft. */
export function shoalPicture(terrain: Uint8Array): HTMLCanvasElement {
  const picture = document.createElement('canvas');
  picture.width = WIDTH;
  picture.height = HEIGHT;
  const pen = picture.getContext('2d') as CanvasRenderingContext2D;
  const pixels = pen.createImageData(WIDTH, HEIGHT);
  for (let cell = 0; cell < CELLS; cell++) {
    const ground = terrain[cell] as number;
    const near = (NEAR[cell] as readonly number[]).some((beside) => beside >= 0 && ![SEA, SHALLOW, UNKNOWN, BRIDGE].includes(terrain[beside] as number));
    const light = ground === SHALLOW || ground === ICE_FLOE || ground === DAM ? 190 : ground === UNKNOWN ? 0 : near ? 95 : 0;
    pixels.data.set([104, 205, 205, light], cell * 4);
  }
  pen.putImageData(pixels, 0, 0);
  return picture;
}
