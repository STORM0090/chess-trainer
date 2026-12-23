// The pieces of the 3D board as they are seen: which piece goes from where to where when the position
// changes, and where it is at every moment of its way. Only numbers and names, no graphics.

import type { Square } from 'chess.js';
import type { Piece } from '../piece3d/pieces.ts';

export interface Man {
  kind: Piece;
  white: boolean;
  /** The piece of StormTrack: it stands on its counter. */
  storm: boolean;
  square: Square;
  /** The square it comes from; its own when it only stands there. */
  from: Square;
  /** How high it goes on its way, in squares. */
  hop: number;
  /** Taken by the move that is shown now. */
  taken: boolean;
}

/** Knights jump, a rook that castles goes over its king, the others hardly leave the board. */
const HOP = { knight: 0.7, castle: 1.15, slide: 0.1 };

export const isBlackSquare = (square: Square): boolean => (square.charCodeAt(0) + Number(square[1])) % 2 === 0;

/** The middle of a square as the player sees it who sits at the white or at the black side. */
export function spotOf(square: Square, black: boolean): [x: number, z: number] {
  const x = square.charCodeAt(0) - 97 - 3.5;
  const z = 4.5 - Number(square[1]);
  return black ? [-x, -z] : [x, z];
}

/** The square at a place of the board, if it is not beside it. */
export function squareAt(x: number, z: number, black: boolean): Square | undefined {
  const [column, row] = (black ? [-x, -z] : [x, z]).map((value) => Math.floor(value + 4)) as [number, number];
  if (column < 0 || column > 7 || row < 0 || row > 7) return undefined;
  return `${String.fromCharCode(97 + column)}${8 - row}` as Square;
}

/** Everything that stands on the board, by its square. `storm` is the square of the StormTrack piece. */
export function menOf(fen: string, storm?: Square): Man[] {
  const men: Man[] = [];
  (fen.split(' ')[0] ?? '').split('/').forEach((row, down) => {
    let column = 0;
    for (const letter of row) {
      if (/\d/.test(letter)) {
        column += Number(letter);
        continue;
      }
      const square = `${String.fromCharCode(97 + column)}${8 - down}` as Square;
      const kind = letter.toLowerCase() as Piece;
      men.push({ kind, white: letter !== kind, storm: square === storm, square, from: square, hop: 0, taken: false });
      column++;
    }
  });
  return men;
}

/** The same position after a piece went from one square to another and took what stood there. */
export const gone = (men: readonly Man[], from: Square, to: Square): Man[] =>
  men.filter(({ square }) => square !== to).map((man) => (man.square === from ? { ...man, square: to, from: to } : man));

const way = (a: Square, b: Square): number => Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), Number(a[1]) - Number(b[1]));
const alike = (a: Man, b: Man): boolean => a.kind === b.kind && a.white === b.white && a.storm === b.storm;

/**
 * How the pieces of one position become those of the next. The piece of the last move goes its way;
 * for every other change, also a step back, a piece comes from the nearest place that its like has left.
 */
export function changed(before: readonly Man[], after: readonly Man[], lastMove?: readonly [Square, Square]): Man[] {
  const old = before.filter(({ taken }) => !taken);
  const stays = new Set<Man>();
  const next = after.map((man): Man => {
    const same = old.find((other) => other.square === man.square && alike(other, man));
    if (same) stays.add(same);
    return same ? { ...man } : { ...man, from: '' as Square };
  });
  const left = new Set(old.filter((man) => !stays.has(man)));
  const comes = (man: Man, other: Man | undefined): void => {
    if (other) left.delete(other);
    man.from = other?.square ?? man.square;
  };
  const arriving = next.filter(({ from }) => (from as string) === '');
  // A pawn that becomes a queen is not like her, so the last move is looked at first.
  const mover = lastMove && arriving.find(({ square }) => square === lastMove[1]);
  if (mover) {
    const started = [...left].find(({ square, white }) => square === lastMove[0] && white === mover.white);
    if (started) comes(mover, started);
  }
  // The nearest pairs first.
  const pairs = arriving
    .filter(({ from }) => (from as string) === '')
    .flatMap((man) => [...left].filter((other) => alike(man, other)).map((other) => ({ man, other, far: way(man.square, other.square) })))
    .sort((a, b) => a.far - b.far);
  for (const { man, other } of pairs) if ((man.from as string) === '' && left.has(other)) comes(man, other);
  const king = arriving.find(({ kind, from, square }) => kind === 'k' && (from as string) !== '' && way(from, square) === 2);
  for (const man of arriving) {
    if ((man.from as string) === '') man.from = man.square;
    if (man.from === man.square) continue;
    man.hop = man.kind === 'n' ? HOP.knight : king && man.kind === 'r' && man.white === king.white ? HOP.castle : HOP.slide;
  }
  // A pawn that has already gone to the last rank becomes another piece on the spot: it is not taken.
  const spots = new Set(next.filter(({ from, square }) => from === square).map(({ square }) => square));
  const taken = [...left].filter(({ square }) => !spots.has(square)).map((man): Man => ({ ...man, from: man.square, hop: 0, taken: true }));
  return [...next, ...taken];
}

/** Whether both lists have the same pieces on the same squares, whatever way they are still on. */
export function sameMen(a: readonly Man[], b: readonly Man[]): boolean {
  const names = (men: readonly Man[]): string =>
    men
      .filter(({ taken }) => !taken)
      .map(({ square, kind, white, storm }) => [square, kind, white, storm].join())
      .sort()
      .join(' ');
  return names(a) === names(b);
}

/** The same pieces after their way. */
export const settled = (men: readonly Man[]): Man[] =>
  men.filter(({ taken }) => !taken).map((man) => ({ ...man, from: man.square, hop: 0 }));

export const isMoving = (men: readonly Man[]): boolean => men.some(({ taken, from, square }) => taken || from !== square);

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** 1 is the usual size. */
  size: number;
}

/** Where a piece is, `share` of its way from 0 to 1. A taken one goes when the other comes. */
export function poseOf({ square, from, hop, taken }: Man, share: number, black: boolean): Pose {
  const [ax, az] = spotOf(from, black);
  const [bx, bz] = spotOf(square, black);
  const t = Math.min(1, Math.max(0, share));
  const eased = t * t * (3 - 2 * t);
  const size = taken ? Math.min(1, Math.max(0, (0.95 - t) / 0.4)) : 1;
  return { x: ax + (bx - ax) * eased, y: hop * Math.sin(Math.PI * eased), z: az + (bz - az) * eased, size };
}
