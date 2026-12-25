import { look } from '../src/chess2/sea/fog.ts';
import { KING, PAWN, isFighter } from '../src/chess2/sea/kinds.ts';
import { cellNamed, kingCell } from '../src/chess2/sea/map.ts';
import { addPiece, emptyState, pieceAt, type Owner, type Piece, type Side, type State } from '../src/chess2/sea/state.ts';
import { parseOrder, play } from '../src/chess2/sea/play.ts';

export interface Extra {
  terrain?: Record<string, number>;
  round?: number;
  side?: Side;
  /** Nobody is added: a side without a fighter has lost at the end of the turn. */
  bare?: boolean;
}

/**
 * The map (as it is drawn, not mirrored) with both kings at home and these pieces: "0:11 j9" is a frigate of
 * the player. A side without a fighter gets a pawn far away from everything, at e4 or e22.
 */
export function scene(pieces: readonly string[], extra: Extra = {}): State {
  const state = emptyState({ seed: 0, beast: false });
  for (const side of [0, 1] as const) addPiece(state, side, KING, kingCell(state.map, side));
  for (const text of pieces) {
    const [, owner, kind, name] = /^(\d):(\d+) (\w+)$/.exec(text) as unknown as [string, string, string, string];
    addPiece(state, Number(owner) as Owner, Number(kind), cellNamed(name));
  }
  for (const side of [0, 1] as const) {
    if (!extra.bare && !state.pieces.some((piece) => piece?.owner === side && isFighter(piece.kind))) addPiece(state, side, PAWN, cellNamed(side === 0 ? 'e4' : 'e22'));
  }
  for (const [name, terrain] of Object.entries(extra.terrain ?? {})) state.terrain[cellNamed(name)] = terrain;
  state.round = extra.round ?? 1;
  state.side = extra.side ?? 0;
  look(state);
  return state;
}

export const at = (state: State, name: string): Piece | undefined => pieceAt(state, cellNamed(name));

/** Gives these orders one after the other. */
export const give = (state: State, ...orders: string[]): State =>
  orders.reduce((now, text) => {
    const order = parseOrder(text);
    if (!order) throw new Error(`Not an order: ${text}`);
    return play(now, order);
  }, state);

/** So many turns go by without an order. */
export const pass = (state: State, turns: number): State => give(state, ...Array.from({ length: turns }, () => 'end'));

export const whats = (state: State): string[] => state.happened.map(({ what }) => what);
