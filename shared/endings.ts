/** The three basic endings: White has the king and this piece, Black the king only. */
export const ENDINGS = ['queen', 'rook', 'pawn'] as const;
export type Ending = (typeof ENDINGS)[number];
export const isEnding = (value: unknown): value is Ending => (ENDINGS as readonly unknown[]).includes(value);
