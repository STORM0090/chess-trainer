// The big map of Chess 2 (docs/CHESS2.md, section 11): a sea around the whole land, straits across the
// middle, three ways over them. Pure data and geometry.
//
// Node runs this file too (scripts/chess2-sea.ts), so imports have extensions.

export const WIDTH = 20;
export const HEIGHT = 25;
export const CELLS = WIDTH * HEIGHT;

/** What a cell is. The numbers are written into the arrays of a battle, never into a saved record. */
export const UNKNOWN = 0;
export const SEA = 1;
/** Water by the shores of the straits. To everybody it is the same sea, only lighter. */
export const SHALLOW = 2;
export const LAND = 3;
export const BUSH = 4;
export const MOUNTAIN = 5;
export const CASTLE = 6;
/** A wooden bridge: feet above, ships below, but only one of them at a time. */
export const BRIDGE = 7;
/** A rocky island with a chest, and one whose chest is empty. */
export const ISLAND = 8;
export const ROCK = 9;

export const cellOf = (x: number, y: number): number => y * WIDTH + x;
export const xOf = (cell: number): number => cell % WIDTH;
export const yOf = (cell: number): number => (cell / WIDTH) | 0;
export const onMap = (x: number, y: number): boolean => x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;

/** "j6": the files go from the left, the ranks from the player's side. */
export const nameOf = (cell: number): string => String.fromCharCode(97 + xOf(cell)) + String(HEIGHT - yOf(cell));
export const cellNamed = (name: string): number => cellOf(name.charCodeAt(0) - 97, HEIGHT - Number(name.slice(1)));

/** The steps a king would need on an empty board. */
export const distance = (a: number, b: number): number =>
  Math.max(Math.abs(xOf(a) - xOf(b)), Math.abs(yOf(a) - yOf(b)));

/** Straight steps first, so a path looks natural: up, right, down, left, then the slanting ones. */
export const DX: readonly number[] = [0, 1, 0, -1, 1, 1, -1, -1];
export const DY: readonly number[] = [-1, 0, 1, 0, -1, 1, 1, -1];

/** The cell next to this one, or -1 beyond the edge. */
export function next(cell: number, dx: number, dy: number): number {
  const x = xOf(cell) + dx;
  const y = yOf(cell) + dy;
  return onMap(x, y) ? cellOf(x, y) : -1;
}

/** NEAR[cell]: the neighbours in the order of DX and DY; -1 beyond the edge. */
export const NEAR: readonly (readonly number[])[] = Array.from({ length: CELLS }, (_, cell) =>
  DX.map((dx, i) => next(cell, dx, DY[i] as number)),
);

/**
 * The middle row and the player's half; the other half is its reflection, so both sides have the same
 * way to everything. Three ways cross the straits: a bridge one cell wide, an isthmus of three with a
 * rock in it, and a double bridge. Ships pass under the bridges into the straits.
 *
 *   ~ sea   - shallow   . land   * bush   ^ mountain   : castle   = bridge
 *   $ island with a chest   D dock
 */
const HALF = [
  '~$~~=~~~.^.~~~==~~$~',
  '~~~~=---..*---==~~~~',
  '~~~~..-......-..~~~~',
  '~~~.*..^...*^....~~~',
  '~~~..^^^..*..^^..~~~',
  '~~~...*.......*..~~~',
  '~~~......:::....*~~~',
  '~~~.^*...:::..*^.~~~',
  '~~~D.....:::....D~~~',
  '~~~...*......*...~~~',
  '~~~~~~~~~~~~~~~~~~~~',
  '~~~~$~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~',
];

const TERRAIN_OF: Record<string, number> = {
  '~': SEA,
  '-': SHALLOW,
  '.': LAND,
  '*': BUSH,
  '^': MOUNTAIN,
  ':': CASTLE,
  '=': BRIDGE,
  $: ISLAND,
  D: LAND,
};

export interface SeaMap {
  terrain: Uint8Array;
  /** The docks of the player, who is below, and of the bot. */
  docks: readonly [readonly number[], readonly number[]];
  chests: readonly number[];
  /** The nine cells of a castle; its king stands on the fifth. */
  castles: readonly [readonly number[], readonly number[]];
}

function build(mirrored: boolean): SeaMap {
  const rows = [...HALF.slice(1).reverse(), ...HALF].map((row) => (mirrored ? [...row].reverse().join('') : row));
  if (rows.length !== HEIGHT || rows.some((row) => row.length !== WIDTH)) throw new Error('The map has a wrong size');
  const signs = rows.join('');
  const find = (sign: string) => [...signs].flatMap((found, cell) => (found === sign ? [cell] : []));
  const half = (cells: number[], below: boolean) => cells.filter((cell) => yOf(cell) > HEIGHT / 2 === below);
  return {
    terrain: Uint8Array.from(signs, (sign) => TERRAIN_OF[sign] as number),
    docks: [half(find('D'), true), half(find('D'), false)],
    chests: find('$'),
    castles: [half(find(':'), true), half(find(':'), false)],
  };
}

const MAPS = [build(false), build(true)] as const;

/** The lot turns the map over, left to right, so it is not always the same way that is narrow. */
export const seaMap = (mirrored: boolean): SeaMap => MAPS[mirrored ? 1 : 0];

export const kingCell = (map: Pick<SeaMap, 'castles'>, side: 0 | 1): number => map.castles[side][4] as number;

/** The land of a battle as it was at the start, also in the view of a side that has not been there. The castles say which map it is. */
export const landOf = (map: Pick<SeaMap, 'castles'>): SeaMap => MAPS.find((one) => kingCell(one, 0) === kingCell(map, 0)) ?? MAPS[0];

/** For tests: the signs of the map as they are written above. */
export const mapRows = (): string[] => [...HALF.slice(1).reverse(), ...HALF];
