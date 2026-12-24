// A battle on the big map at one moment. A state that was handed out is never changed: `play` in
// play.ts works on a copy.

import { CELLS, ICE_FLOE, ICE_WALL, SEA, SHALLOW, distance, kingCell, seaMap, type SeaMap } from './map.ts';
import { FRIGATE, KING, KINDS, SOLDIER, kindOf } from './kinds.ts';

/** 0 is the player, below; 1 is the bot, above. */
export type Side = 0 | 1;
/** 2: the pirates, enemies of both. */
export type Owner = Side | 2;
export const rivalOf = (side: Side): Side => (side === 0 ? 1 : 0);

/** Orders in a turn. */
export const ORDERS = 3;
/** The fog lifts at the start of this round. */
export const DAWN = 40;
/** After it the spoils are counted. */
export const LAST_ROUND = 60;
/** Ends of own turns in the castle of the enemy that take it. */
export const SIEGE = 3;
export const START_COINS = 4;

export interface Piece {
  id: number;
  owner: Owner;
  kind: number;
  /** The cell. A passenger is where its ship is. */
  at: number;
  /** The ship or turtle that carries it, 0 for none. */
  ship: number;
  /** Light blows the shield still holds. */
  shield: number;
  /** Own turns it will miss in the ice. */
  frozen: number;
  /** Own turns until the ability is ready. */
  rest: number;
  /** It has acted in this turn. */
  done: boolean;
  /** It was moved by the enemy in this turn: nobody touches it till the turn ends. */
  held: boolean;
}

export interface Shell {
  at: number;
  owner: Side;
  /** Starts of turns of its owner until it falls. */
  left: number;
}
export interface Ice {
  at: number;
  owner: Side;
  left: number;
  /** What was there before. */
  under: number;
}
export interface Mark {
  at: number;
  owner: Side;
}
export interface Mill {
  at: number;
  owner: Side | -1;
  /** Coins it still has. */
  left: number;
}

/** The next visit of the pirates. Everybody knows it: they beat their drums from afar. */
export interface Raid {
  /** Which visit it is, from 1. */
  number: number;
  /** The round at the end of which they appear. */
  round: number;
  target: Side;
  at: number;
  crew: number;
  /** Their ship has come. */
  out: boolean;
}

/** Where an enemy was seen last. */
export interface Memo {
  id: number;
  kind: number;
  at: number;
  round: number;
}

/** The kraken of the bot. While it is under water it is no piece on the board. */
export interface Beast {
  at: number;
  hits: number;
  /** Rounds until it looks for prey again. */
  rest: number;
  /** The cells it will strike at the end of the bot's next turn; empty while it is under water. */
  marks: number[];
  /** Its piece while the head is above the water. */
  id: number;
}

export type EndKind = 'mate' | 'castle' | 'bare' | 'count' | 'resign';
export interface End {
  kind: EndKind;
  winner: Side;
  round: number;
}

/** What happened in the last order, for the eyes and ears of the screen. */
export interface Happening {
  what:
    | 'go'
    | 'hit'
    | 'block'
    | 'sink'
    | 'board'
    | 'land'
    | 'shoot'
    | 'fall'
    | 'freeze'
    | 'melt'
    | 'pull'
    | 'swap'
    | 'march'
    | 'build'
    | 'gnaw'
    | 'throw'
    | 'mine'
    | 'boom'
    | 'lamp'
    | 'hire'
    | 'coins'
    | 'mill'
    | 'raid'
    | 'paid'
    | 'refused'
    | 'surface'
    | 'strike'
    | 'dive'
    | 'dawn';
  at: number;
  from?: number;
  /** The piece it is about. */
  id?: number;
  kind?: number;
  owner?: Owner;
  /** Coins, or the number of a raid. */
  n?: number;
}

export interface State {
  /** The map of this battle turned over or not; the terrain changes, so it is kept apart. */
  map: SeaMap;
  terrain: Uint8Array;
  /** By id; those who are gone leave a hole. */
  pieces: (Piece | undefined)[];
  /** The id of who stands on a cell, 0 for nobody. */
  board: Int16Array;
  side: Side;
  round: number;
  /** Orders this side may still give. */
  left: number;
  coins: [number, number];
  spoils: [number, number];
  /** Ends of turns in a row with a piece in the castle of the enemy. */
  siege: [number, number];
  shells: Shell[];
  ice: Ice[];
  mines: Mark[];
  lamps: Mark[];
  mills: Mill[];
  /** Coins, mills and pirates are in this battle. */
  trade: boolean;
  /** Coins in the chests, by cell. */
  chests: Record<number, number>;
  /** Rounds without a ship, for the free one. */
  shipless: [number, number];
  raid: Raid | undefined;
  /** How often a side has paid the pirates. */
  paid: [number, number];
  /** The map as a side has seen it: UNKNOWN where it has never looked. */
  known: [Uint8Array, Uint8Array];
  /** The cells a side sees now. */
  seen: [Uint8Array, Uint8Array];
  /** Enemies that are seen although they stand in the fog: who took a piece, who threatens the king. */
  open: [number[], number[]];
  memory: [Memo[], Memo[]];
  beast: Beast | undefined;
  /** All chance of the battle comes from here. */
  chance: number;
  happened: Happening[];
  end: End | undefined;
}

export interface Start {
  seed: number;
  armies: readonly [readonly number[], readonly number[]];
  /** Pirates, coins from chests and mills. */
  raids: boolean;
  beast: boolean;
}

/** The next number of the lot, in [0, 1). */
export function lot(state: State): number {
  state.chance = (state.chance + 0x6d2b79f5) >>> 0;
  let mixed = Math.imul(state.chance ^ (state.chance >>> 15), 1 | state.chance);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
}

const copyPiece = (piece: Piece | undefined): Piece | undefined => piece && { ...piece };

export function clone(state: State): State {
  return {
    ...state,
    terrain: state.terrain.slice(),
    pieces: state.pieces.map(copyPiece),
    board: state.board.slice(),
    coins: [...state.coins],
    spoils: [...state.spoils],
    siege: [...state.siege],
    shells: state.shells.map((shell) => ({ ...shell })),
    ice: state.ice.map((ice) => ({ ...ice })),
    mines: [...state.mines],
    lamps: [...state.lamps],
    mills: state.mills.map((mill) => ({ ...mill })),
    chests: { ...state.chests },
    shipless: [...state.shipless],
    paid: [...state.paid],
    // The arrays inside are never written into, only put in place of each other.
    known: [...state.known],
    seen: [...state.seen],
    memory: [...state.memory],
    open: [[...state.open[0]], [...state.open[1]]],
    raid: state.raid && { ...state.raid },
    beast: state.beast && { ...state.beast, marks: [...state.beast.marks] },
    happened: [],
  };
}

export const pieceAt = (state: State, cell: number): Piece | undefined => {
  const id = state.board[cell] as number;
  return id === 0 ? undefined : state.pieces[id];
};

export const passengersOf = (state: State, ship: Piece): Piece[] =>
  state.pieces.filter((piece): piece is Piece => piece !== undefined && piece.ship === ship.id);

/** Places left on a ship: a heavy piece takes two. */
export const roomOn = (state: State, ship: Piece): number =>
  kindOf(ship.kind).room -
  passengersOf(state, ship).reduce((sum, { kind }) => sum + (kindOf(kind).heavy ? 2 : 1), 0);

export function addPiece(state: State, owner: Owner, kind: number, at: number): Piece {
  const piece: Piece = {
    id: Math.max(1, state.pieces.length),
    owner,
    kind,
    at,
    ship: 0,
    shield: kindOf(kind).shield,
    frozen: 0,
    rest: 0,
    done: false,
    held: false,
  };
  state.pieces[piece.id] = piece;
  state.board[at] = piece.id;
  return piece;
}

/** The king of a side; nobody when it stands in the fog of a view. */
export const kingOf = (state: State, side: Side): Piece | undefined =>
  state.pieces.find((piece) => piece?.kind === KING && piece.owner === side);

/** Water as it is written on the map; bridges are both. */
export const isWater = (terrain: number): boolean => terrain === SEA || terrain === SHALLOW;
export const isIce = (terrain: number): boolean => terrain === ICE_WALL || terrain === ICE_FLOE;

/** The cells where an army lines up for the side below: soldiers in front, the rest around the castle. */
const FRONT = [8, 9, 10, 11, 12, 7, 13, 5];
const BEHIND: readonly (readonly [number, number])[] = [
  [8, 18], [12, 18], [8, 19], [12, 19], [8, 20], [12, 20], [10, 18], [9, 18], [11, 18],
  [9, 21], [11, 21], [10, 21], [7, 18], [13, 18], [7, 20], [13, 20], [7, 21], [13, 19],
  [7, 19], [12, 21], [8, 21], [9, 20], [11, 20], [10, 20], [6, 20], [14, 20],
];
const AFLOAT: readonly (readonly [number, number])[] = [[2, 20], [17, 20], [2, 19], [17, 19], [2, 21], [17, 21]];

/** The largest army that finds a place: soldiers, other land pieces, ships. */
export const PLACES = { soldiers: FRONT.length, land: BEHIND.length, ships: AFLOAT.length };

/** Where the pieces of an army stand at the start, for the side below on the map as it is drawn. */
export function lineUp(army: readonly number[]): { kind: number; x: number; y: number }[] {
  const places = {
    soldiers: FRONT.map((x) => [x, 17] as const).values(),
    land: BEHIND.values(),
    ships: AFLOAT.values(),
  };
  return army.map((kind) => {
    const from = kind === SOLDIER ? places.soldiers : KINDS[kind]?.home === 'water' ? places.ships : places.land;
    const place = from.next().value;
    if (!place) throw new Error('The army is too large for its half of the map');
    return { kind, x: place[0], y: place[1] };
  });
}

export function newState({ seed, armies, raids, beast }: Start): State {
  const mirrored = (seed & 1) === 1;
  const map = seaMap(mirrored);
  const state: State = {
    map,
    terrain: map.terrain.slice(),
    pieces: [undefined],
    board: new Int16Array(CELLS),
    side: 0,
    round: 1,
    left: ORDERS,
    coins: raids ? [START_COINS, START_COINS] : [0, 0],
    spoils: [0, 0],
    siege: [0, 0],
    shells: [],
    ice: [],
    mines: [],
    lamps: [],
    mills: raids ? map.mills.map((at) => ({ at, owner: -1, left: 10 })) : [],
    trade: raids,
    chests: {},
    shipless: [0, 0],
    raid: undefined,
    paid: [0, 0],
    known: [new Uint8Array(CELLS), new Uint8Array(CELLS)],
    seen: [new Uint8Array(CELLS), new Uint8Array(CELLS)],
    open: [[], []],
    memory: [[], []],
    beast: undefined,
    chance: seed >>> 0,
    happened: [],
    end: undefined,
  };
  for (const at of map.chests) state.chests[at] = 5 + Math.floor(lot(state) * 5);
  for (const side of [0, 1] as const) {
    addPiece(state, side, KING, kingCell(map, side));
    for (const { kind, x, y } of lineUp(armies[side])) {
      const column = mirrored ? 19 - x : x;
      const row = side === 0 ? y : 24 - y;
      addPiece(state, side, kind, row * 20 + column);
    }
  }
  if (beast) {
    // It waits in the sea behind the castle of the bot.
    const at = (mirrored ? 9 : 10) + 20;
    state.beast = { at, hits: 0, rest: 3, marks: [], id: 0 };
  }
  return state;
}

/** True for the nine cells of the castle of this side. */
export const inCastle = (state: State, side: Side, cell: number): boolean =>
  distance(cell, kingCell(state.map, side)) <= 1;

export const hasShip = (state: State, side: Side): boolean =>
  state.pieces.some((piece) => piece?.owner === side && piece.kind === FRIGATE);
