import { look } from '../src/chess2/sea/fog.ts';
import { cellNamed } from '../src/chess2/sea/map.ts';
import { addPiece, clone, newState, pieceAt, type Owner, type Piece, type State } from '../src/chess2/sea/state.ts';
import { parseOrder, play } from '../src/chess2/sea/play.ts';

export interface Extra {
  coins?: [number, number];
  terrain?: Record<string, number>;
  trade?: boolean;
  round?: number;
  side?: 0 | 1;
  /** Keeps the armies from ending the battle at once: both sides can hire a soldier. */
  poor?: boolean;
}

/** The map (as it is drawn, not mirrored) with both kings at home and these pieces: "0:11 j9" is a frigate of the player. */
export function scene(pieces: readonly string[], extra: Extra = {}): State {
  const state = clone(newState({ seed: 0, armies: [[], []], raids: extra.trade ?? false, beast: false }));
  for (const text of pieces) {
    const [, owner, kind, name] = /^(\d):(\d+) (\w+)$/.exec(text) as unknown as [string, string, string, string];
    addPiece(state, Number(owner) as Owner, Number(kind), cellNamed(name));
  }
  for (const [name, terrain] of Object.entries(extra.terrain ?? {})) state.terrain[cellNamed(name)] = terrain;
  state.coins = extra.coins ?? (extra.poor ? [0, 0] : [9, 9]);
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

export const whats = (state: State): string[] => state.happened.map(({ what }) => what);
