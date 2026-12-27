// The fog: what a side sees, what it remembers, and the battle as it looks from its shore. The bot
// thinks about nothing but this view, and the screen of the player draws nothing but this view.

import { CELLS, HEIGHT, ISLAND, ROCK, UNKNOWN, WIDTH, cellOf, landOf, xOf, yOf } from './map.ts';
import { KRAKEN, kindOf } from './kinds.ts';
import { type Happening, type Piece, type Side, type State } from './state.ts';

function shine(seen: Uint8Array, cell: number, sight: number): void {
  const x = xOf(cell);
  const y = yOf(cell);
  const right = Math.min(WIDTH - 1, x + sight);
  const bottom = Math.min(HEIGHT - 1, y + sight);
  for (let row = Math.max(0, y - sight); row <= bottom; row++) {
    seen.fill(1, row * WIDTH + Math.max(0, x - sight), row * WIDTH + right + 1);
  }
}

function seenBy(state: State, side: Side): Uint8Array {
  const seen = new Uint8Array(CELLS);
  if (state.round >= state.rules.dawn) return seen.fill(1);
  for (const piece of state.pieces) {
    if (piece?.owner === side && piece.ship === 0) shine(seen, piece.at, kindOf(piece.kind).sight);
  }
  // The people of the own docks look around too, or nobody would know whether a new ship has room there.
  for (const dock of state.map.docks[side]) shine(seen, dock, 1);
  // The kraken has eyes under water too.
  if (side === 1 && state.beast) shine(seen, state.beast.at, kindOf(KRAKEN).sight);
  return seen;
}

/** Does this side see that piece of somebody else? */
export const isSeen = (state: State, side: Side, piece: Piece): boolean =>
  // The head of the kraken stands out of the water, the whole sea sees it.
  state.open[side].includes(piece.id) || piece.kind === KRAKEN || (state.seen[side][piece.at] === 1 && piece.ship === 0);

/** Both sides look around: the map they know grows, and what they remember of the enemy is put right. */
export function look(state: State): void {
  const known: [Uint8Array, Uint8Array] = [state.known[0].slice(), state.known[1].slice()];
  state.seen = [seenBy(state, 0), seenBy(state, 1)];
  for (const side of [0, 1] as const) {
    const seen = state.seen[side];
    for (let cell = 0; cell < CELLS; cell++) if (seen[cell]) known[side][cell] = state.terrain[cell] as number;
    const now = new Map(
      state.pieces.flatMap((piece) =>
        piece && piece.owner !== side && isSeen(state, side, piece)
          ? [[piece.id, { id: piece.id, kind: piece.kind, at: piece.at, round: state.round }] as const]
          : [],
      ),
    );
    // Somebody who was there and is not any more has gone, who knows where.
    const kept = state.memory[side].filter(({ id, at }) => !now.has(id) && !seen[at]);
    state.memory[side] = [...now.values(), ...kept];
  }
  state.known = known;
}

const NOBODY = new Uint8Array(CELLS);

/**
 * The battle as this side knows it. Everything else is gone from it, not just marked: pieces
 * and shells in the fog, land it has never seen, what the enemy has lost, the next numbers of the lot.
 */
export function viewFor(state: State, side: Side): State {
  const board = state.board.slice();
  const pieces = state.pieces.map((piece) => {
    if (!piece) return undefined;
    if (piece.owner === side) return { ...piece };
    if (piece.ship !== 0) return undefined;
    if (isSeen(state, side, piece)) return { ...piece };
    if (board[piece.at] === piece.id) board[piece.at] = 0;
    return undefined;
  });
  while (pieces.length > 1 && pieces.at(-1) === undefined) pieces.pop();
  const seen = state.seen[side];
  const known = state.known[side];
  const own = <Value>(mine: Value, other: Value): [Value, Value] => (side === 0 ? [mine, other] : [other, mine]);
  const { beast } = state;
  const docks = (of: Side) => state.map.docks[of].filter((at) => known[at] !== UNKNOWN);
  return {
    ...state,
    // The castle of the enemy lies opposite the own one, everybody knows that. The rest of the map is to be found.
    map: { ...state.map, terrain: known, docks: [docks(0), docks(1)], chests: [], whole: landOf(state.map) },
    terrain: known.slice(),
    pieces,
    board,
    spoils: [...state.spoils],
    lost: own([...state.lost[side]], []),
    siege: [...state.siege],
    shells: state.shells.filter(({ owner, at }) => owner === side || seen[at]),
    shipless: own(state.shipless[side], 0),
    known: own(known, NOBODY),
    seen: own(seen, NOBODY),
    open: own([...state.open[side]], []),
    memory: own([...state.memory[side]], []),
    beast: beast && (side === 1 || beast.marks.length > 0 || seen[beast.at]) ? { ...beast, marks: [...beast.marks] } : undefined,
    chance: 0,
    happened: [],
  };
}

/**
 * The land as the bot takes it to be. Of the big map it knows that both halves are alike, as the player does: where it
 * has not been, it looks at the same place of its own shore. The map of a level it knows, as whoever looks through the haze.
 */
export function believed({ terrain, map }: State): Uint8Array {
  if (!map.alike) return terrain.map((ground, cell) => (ground === UNKNOWN ? (landOf(map).terrain[cell] as number) : ground));
  return terrain.map((ground, cell) => {
    if (ground !== UNKNOWN) return ground;
    const twin = terrain[cellOf(xOf(cell), HEIGHT - 1 - yOf(cell))] as number;
    // An empty chest here says nothing about the one over there.
    return twin === ROCK ? ISLAND : twin;
  });
}

/** Is this cell in the fog of a side that knows it, or has never seen it? */
export const inFog = (state: State, side: Side, cell: number): boolean => state.seen[side][cell] === 0;

export const rivalPieces = (state: State, side: Side): Piece[] =>
  state.pieces.filter((piece): piece is Piece => piece !== undefined && piece.owner === (side === 0 ? 1 : 0));

/** What this side may notice of the last order: its own deeds, and what happened before its eyes. */
export function shown(before: State, after: State, side: Side): Happening[] {
  const sees = (cell: number | undefined) => cell !== undefined && (before.seen[side][cell] === 1 || after.seen[side][cell] === 1);
  return after.happened.filter(({ what, at, from, id, owner }) => {
    // Why somebody stopped, and which order was not carried out, is known to its own side only: it would tell where
    // that piece stands and whom it has seen.
    if (what === 'halt' || what === 'refused') return owner === side;
    if (owner === side || ['raid', 'dawn', 'surface', 'strike', 'dive'].includes(what)) return true;
    if (what === 'go' && id !== undefined) {
      const [was, is] = [before.pieces[id], after.pieces[id]];
      return (was !== undefined && isSeen(before, side, was)) || (is !== undefined ? isSeen(after, side, is) : sees(at));
    }
    return sees(at) || sees(from);
  });
}
