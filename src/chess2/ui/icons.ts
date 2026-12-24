// Simple flat signs for the pieces of the prototype: a shape and a few details, drawn by hand for
// this project. A sign must be known at 48 pixels, so every one has an outline of its own.

import { EAGLE, HEDGEHOG, JOKER, KING, KNIGHT, BISHOP, PAWN, QUEEN, ROOK, type Side } from '../rules';

/** The names chessground and the style sheet know. */
export const ROLES: Record<number, string> = {
  [PAWN]: 'pawn',
  [KNIGHT]: 'knight',
  [BISHOP]: 'bishop',
  [ROOK]: 'rook',
  [QUEEN]: 'queen',
  [KING]: 'king',
  [JOKER]: 'joker',
  [EAGLE]: 'eagle',
  [HEDGEHOG]: 'hedgehog',
};

export interface Colors {
  fill: string;
  line: string;
  /** Bells, a beak, a snout: only the new pieces have it, so they are told apart at once. */
  bright: string;
}

const COLORS: readonly [Colors, Colors] = [
  { fill: '#fffaf0', line: '#2a2018', bright: '#e8a317' },
  { fill: '#2f2a33', line: '#f4ead8', bright: '#ffc83d' },
];

const base = '<path d="M14 50h36v7H14z"/>';

/** The big map draws the same signs, so a piece known from the duel is known there. */
export const SHAPES: Record<number, (colors: Colors) => string> = {
  [PAWN]: () => `<path d="M23 50c1-9 3-14 5-18h8c2 4 4 9 5 18z"/><circle cx="32" cy="23" r="9"/><path d="M18 50h28v7H18z"/>`,
  [KNIGHT]: () => `<path d="M20 50c0-14 8-16 8-22l-10 6-4-7 14-15 4-5 3 6c10 4 14 18 11 37z"/>${base}`,
  [BISHOP]: () => `<path d="M24 50c-8-14-1-24 8-33 9 9 16 19 8 33z"/><circle cx="32" cy="12" r="4"/><path d="M32 26v12M26 32h12"/>${base}`,
  [ROOK]: () => `<path d="M15 9h9v6h4V9h8v6h4V9h9v14l-6 5v22H21V28l-6-5z"/>${base}`,
  [QUEEN]: () =>
    `<path d="M16 50 9 20l12 12 3-19 8 17 8-17 3 19 12-12-7 30z"/>${base}` +
    [[9, 18], [24, 11], [40, 11], [55, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5"/>`).join(''),
  [KING]: () => `<path d="M17 50C2 32 20 20 32 32 44 20 62 32 47 50z"/><path d="M29 5h6v6h6v6h-6v12h-6V17h-6v-6h6z"/>${base}`,
  [JOKER]: ({ bright, line }) =>
    `<path d="M14 46c2-6 2-10 0-13-3-3-6-1-7 3C4 24 12 16 20 18c4 1 6 4 7 6 0-6 2-11 5-15 3 4 5 9 5 15 1-2 3-5 7-6 8-2 16 6 13 18-1-4-4-6-7-3-2 3-2 7 0 13z"/><path d="M12 45h40v10H12z" fill="${bright}"/>` +
    [[7, 38], [32, 9], [57, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${bright}"/>`).join('') +
    `<path d="M22 50h0M32 50h0M42 50h0" stroke="${line === '#2a2018' ? line : '#2f2a33'}" stroke-width="4"/>`,
  [EAGLE]: ({ bright }) =>
    `<path d="M32 26C25 14 14 11 3 13c1 7 4 12 9 15-3 0-5 0-7-1 2 7 7 11 14 12-2 1-4 1-6 1 4 5 10 6 15 5l-5 12 9-4 9 4-5-12c5 1 11 0 15-5-2 0-4 0-6-1 7-1 12-5 14-12-2 1-4 1-7 1 5-3 8-8 9-15-11-2-22 1-29 13z"/>` +
    `<circle cx="32" cy="18" r="8"/><path d="M28 19h8l-4 9z" fill="${bright}"/>`,
  [HEDGEHOG]: ({ bright, fill }) =>
    `<g transform="translate(1 4) scale(.92)"><path d="M10 50 5 42l7-2-6-8 9 0-3-10 9 3 1-11 8 7 5-10 5 10 8-7 0 11 7 0-2 8c6 3 8 8 9 13-3 4-8 4-12 4z"/>` +
    `<path d="M40 50c-3-9 1-17 12-18 6 3 9 8 10 13-3 5-8 5-12 5z" fill="${bright}"/><circle cx="61" cy="45" r="3" fill="${fill}"/><path d="M50 40h0" stroke-width="5"/></g>`,
};

function svg(kind: number, side: Side): string {
  const colors = COLORS[side];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="${colors.fill}" stroke="${colors.line}" ` +
    `stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${SHAPES[kind]?.(colors) ?? ''}</g></svg>`
  );
}

/** For `background-image`. */
export const pieceImage = (kind: number, side: Side): string => `url("data:image/svg+xml,${encodeURIComponent(svg(kind, side))}")`;

/** The rules that give every piece on the board its picture. */
export const pieceStyles = (): string =>
  Object.entries(ROLES)
    .flatMap(([kind, role]) =>
      (['white', 'black'] as const).map(
        (color, side) => `.duel-board piece.${role}.${color}{background-image:${pieceImage(Number(kind), side as Side)}}`,
      ),
    )
    .join('\n');
