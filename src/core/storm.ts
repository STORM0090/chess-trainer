// StormTrack: the player chooses one piece of the starting position, and it counts what it captures
// in finished games against the bot. Every piece keeps a number of its own.

import type { Square } from 'chess.js';
import type { Capture } from './track.ts';

/** The sixteen places where a piece can start, as White has them, from the player's left. */
export const STARTS = [
  'a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2',
  'a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1',
] as const;
export type Start = (typeof STARTS)[number];

/** What a piece can be made of on its screen. */
export const SKINS = ['wood', 'marble', 'gold', 'neon', 'malachite'] as const;
export type Skin = (typeof SKINS)[number];

/** What can be captured, in the order in which it is named. A king never is. */
export const CAPTURED = ['p', 'n', 'b', 'r', 'q'] as const;

export type Taken = Record<Capture, number>;

export interface StormPiece {
  taken: Taken;
  /** Most captures in one game. */
  best: number;
  skin: Skin;
}

export interface StormState {
  /** The piece that counts now, by its place as White; `null`: none. */
  active: Start | null;
  /** Only the pieces with which something was done. */
  pieces: Partial<Record<Start, StormPiece>>;
}

/** Nobody captures more in one game: all but the king. */
export const MOST_IN_A_GAME = 15;

export const emptyStorm = (): StormState => ({ active: null, pieces: {} });

const untouched = (): StormPiece => ({ taken: { p: 0, n: 0, b: 0, r: 0, q: 0 }, best: 0, skin: 'wood' });

export const stormPiece = ({ pieces }: StormState, start: Start): StormPiece => pieces[start] ?? untouched();

export const totalOf = ({ taken }: StormPiece): number => CAPTURED.reduce((sum, kind) => sum + taken[kind], 0);
/** What all the pieces took together. */
export const totalOfAll = ({ pieces }: StormState): number => Object.values(pieces).reduce((sum, piece) => sum + totalOf(piece), 0);

/** What was captured most often, at most two kinds; of equal numbers the more valuable comes first. */
export function favourites({ taken }: StormPiece): { kind: Capture; count: number }[] {
  return CAPTURED.map((kind) => ({ kind, count: taken[kind] }))
    .filter(({ count }) => count > 0)
    .reverse()
    .sort((a, b) => b.count - a.count)
    .slice(0, 2);
}

const KINDS: Record<string, 'r' | 'n' | 'b' | 'q' | 'k'> = { a: 'r', b: 'n', c: 'b', d: 'q', e: 'k', f: 'b', g: 'n', h: 'r' };

/** Which piece starts there. */
export const kindAt = (start: Start): 'p' | 'n' | 'b' | 'r' | 'q' | 'k' => (start[1] === '2' ? 'p' : (KINDS[start[0] ?? ''] ?? 'p'));

/** The same place for this side: g1 of White is g8 of Black. */
export const placeFor = (start: Start, side: 'white' | 'black'): Square =>
  side === 'white' ? start : (`${start[0]}${start[1] === '1' ? 8 : 7}` as Square);

export const chooseStorm = (state: StormState, active: Start | null): StormState => ({ ...state, active });

export const dressStorm = (state: StormState, start: Start, skin: Skin): StormState => ({
  ...state,
  pieces: { ...state.pieces, [start]: { ...stormPiece(state, start), skin } },
});

/** Adds the captures of one finished game to a piece. */
export function countStorm(state: StormState, start: Start, captures: readonly Capture[]): StormState {
  if (captures.length === 0) return state;
  const before = stormPiece(state, start);
  const taken = { ...before.taken };
  for (const kind of captures) taken[kind]++;
  return { ...state, pieces: { ...state.pieces, [start]: { ...before, taken, best: Math.max(before.best, captures.length) } } };
}
