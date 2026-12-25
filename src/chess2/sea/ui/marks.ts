// What the screen marks on the map. Both boards, the flat one and the one in 3D, draw these.

/**
 * What a cell is marked with: where a piece can go, whom it hits, where an ability works, where a pawn becomes
 * somebody else, where the enemy reaches. `walls` is a frame around the castle in whose middle the cell is.
 * `spot` is a touched cell where nobody stands; the flat board does without it.
 */
export type MarkKind = 'go' | 'maybe' | 'hit' | 'use' | 'crown' | 'walls' | 'foe' | 'chosen' | 'last' | 'spot';
export interface Marked {
  cell: number;
  kind: MarkKind;
}
