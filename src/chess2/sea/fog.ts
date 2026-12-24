// The fog: what a side sees, what it remembers, and the battle as it looks from its shore. The bot
// thinks about nothing but this view, and the screen of the player draws nothing but this view.

import { CELLS, DAM, HEIGHT, ICE_FLOE, ICE_WALL, ISLAND, LAND, ROCK, SHALLOW, UNKNOWN, WIDTH, cellOf, distance, xOf, yOf } from './map.ts';
import { DIVER, KRAKEN, LAMP_SIGHT, MINER, SCOUT, kindOf } from './kinds.ts';
import { DAWN, isWater, rivalOf, type Happening, type Mark, type Piece, type Side, type State } from './state.ts';

/** How close a scout or a miner must be to see a mine of the enemy, if its eyes reach that far. */
const MINE_SIGHT = 3;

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
  if (state.round >= DAWN) return seen.fill(1);
  for (const piece of state.pieces) {
    if (piece?.owner === side && piece.ship === 0) shine(seen, piece.at, kindOf(piece.kind).sight);
  }
  // The people of the own docks look around too, or nobody would know whether a new ship has room there.
  for (const dock of state.map.docks[side]) shine(seen, dock, 1);
  for (const lamp of state.lamps) if (lamp.owner === side) shine(seen, lamp.at, LAMP_SIGHT);
  // The kraken has eyes under water too.
  if (side === 1 && state.beast) shine(seen, state.beast.at, kindOf(KRAKEN).sight);
  return seen;
}

const near = (state: State, side: Side, cell: number, steps: number, test: (piece: Piece) => boolean): boolean =>
  state.pieces.some(
    (piece) => piece?.owner === side && piece.ship === 0 && distance(piece.at, cell) <= steps && test(piece),
  );

/** Under water a diver is seen only from the next cell. */
const isDived = (state: State, { kind, at }: Piece): boolean => kind === DIVER && isWater(state.terrain[at] as number);

/** A scout with an enemy before its eyes. That side sees the scout too, wherever it stands. */
export function isWatching(state: State, scout: Piece): boolean {
  if (scout.kind !== SCOUT || scout.owner === 2 || scout.ship !== 0) return false;
  const { sight } = kindOf(SCOUT);
  return near(state, rivalOf(scout.owner), scout.at, sight, (other) => !isDived(state, other) || distance(other.at, scout.at) <= 1);
}

/** Does this side see that piece of somebody else? */
export function isSeen(state: State, side: Side, piece: Piece): boolean {
  // Its head stands out of the water, the whole sea sees it.
  if (state.open[side].includes(piece.id) || piece.kind === KRAKEN) return true;
  if (isWatching(state, piece)) return true;
  if (!state.seen[side][piece.at] || piece.ship !== 0) return false;
  // Only who is next to it sees the bubbles.
  if (isDived(state, piece) && state.round < DAWN) {
    return near(state, side, piece.at, 1, () => true) || state.map.docks[side].some((dock) => distance(dock, piece.at) <= 1);
  }
  return true;
}

export const isMineSeen = (state: State, side: Side, mine: Mark): boolean =>
  mine.owner === side || near(state, side, mine.at, MINE_SIGHT, ({ kind, at }) => (kind === SCOUT || kind === MINER) && distance(at, mine.at) <= kindOf(kind).sight);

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
 * The battle as this side knows it. Everything else is gone from it, not just marked: pieces, mines
 * and shells in the fog, land it has never seen, the purse of the enemy, the next numbers of the lot.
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
    map: { terrain: known, mills: [], docks: [docks(0), docks(1)], chests: [], castles: state.map.castles },
    terrain: known.slice(),
    pieces,
    board,
    coins: own(state.coins[side], 0),
    spoils: [...state.spoils],
    siege: [...state.siege],
    shells: state.shells.filter(({ owner, at }) => owner === side || seen[at]).map((shell) => ({ ...shell })),
    ice: state.ice.filter(({ owner, at }) => owner === side || seen[at]).map((ice) => ({ ...ice })),
    mines: state.mines.filter((mine) => isMineSeen(state, side, mine)),
    lamps: state.lamps.filter(({ owner, at }) => owner === side || seen[at]),
    mills: state.mills.filter(({ at }) => known[at] !== UNKNOWN).map((mill) => ({ ...mill })),
    chests: {},
    shipless: own(state.shipless[side], 0),
    paid: own(state.paid[side], 0),
    known: own(known, NOBODY),
    seen: own(seen, NOBODY),
    open: own([...state.open[side]], []),
    memory: own([...state.memory[side]], []),
    beast: beast && (side === 1 || beast.marks.length > 0 || seen[beast.at]) ? { ...beast, marks: [...beast.marks] } : undefined,
    chance: 0,
    happened: [],
  };
}

/** What the land was before somebody built, froze or robbed there. */
const PLAIN: Record<number, number> = { [ROCK]: ISLAND, [DAM]: SHALLOW, [ICE_FLOE]: SHALLOW, [ICE_WALL]: LAND };

/**
 * The land as the bot takes it to be: where it has not been, it looks at the same place of its own
 * shore. Both halves of the map are alike, and the player knows that too.
 */
export function believed({ terrain }: State): Uint8Array {
  return terrain.map((ground, cell) => {
    if (ground !== UNKNOWN) return ground;
    const twin = terrain[cellOf(xOf(cell), HEIGHT - 1 - yOf(cell))] as number;
    return PLAIN[twin] ?? twin;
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
    if (owner === side || ['raid', 'paid', 'dawn', 'surface', 'strike', 'dive', 'refused'].includes(what)) return true;
    if (what === 'mine') return false;
    if (what === 'go' && id !== undefined) {
      const [was, is] = [before.pieces[id], after.pieces[id]];
      return (was !== undefined && isSeen(before, side, was)) || (is !== undefined ? isSeen(after, side, is) : sees(at));
    }
    return sees(at) || sees(from);
  });
}
