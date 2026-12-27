// A battle on the big map at one moment. A state that was handed out is never changed: `play` in
// play.ts works on a copy.

import { BEYOND, CELLS, SEA, SHALLOW, UNKNOWN, distance, kingCell, turned, type SeaMap } from './map.ts';
import { FRIGATE, KING, kindOf } from './kinds.ts';
import type { Army } from './army.ts';
import { BIG, type Field, type Rules } from './field.ts';

/** 0 is the player, below; 1 is the bot, above. */
export type Side = 0 | 1;
/** 2: the pirates, enemies of both. */
export type Owner = Side | 2;
export const rivalOf = (side: Side): Side => (side === 0 ? 1 : 0);

/** Orders in a turn. */
export const ORDERS = 3;
/** Ends of own turns in the castle of the enemy that take it. */
export const SIEGE = 3;

export interface Piece {
  id: number;
  owner: Owner;
  kind: number;
  /** The cell. A passenger is where its ship is. */
  at: number;
  /** The ship that carries it, 0 for none. */
  ship: number;
  /** Own turns it will miss in the ice. */
  frozen: number;
  /** Own turns until the ability is ready; 0 when it can be used in the next one. */
  rest: number;
  /** It has acted in this turn. */
  done: boolean;
  /** It was moved by the enemy in this turn: nobody touches it till the turn ends. */
  held: boolean;
}

/** A shell in the air. It comes down when the next turn of its owner begins. */
export interface Shell {
  at: number;
  owner: Side;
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
    /** A long move ends early: somebody came into sight whom its side had not seen. `n` is who. */
    | 'halt'
    | 'hit'
    | 'block'
    | 'sink'
    | 'board'
    | 'land'
    | 'promote'
    | 'shoot'
    | 'fall'
    | 'freeze'
    | 'pull'
    | 'chest'
    | 'back'
    | 'ship'
    | 'raid'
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
  /** Blows on the head of the kraken, or the number of a raid; for "halt" and "refused" the id of who was met on the way. */
  n?: number;
}

export interface State {
  /** The map of this battle turned over or not; the terrain changes, so it is kept apart. */
  map: SeaMap;
  rules: Rules;
  terrain: Uint8Array;
  /** By id; those who are gone leave a hole. */
  pieces: (Piece | undefined)[];
  /** The id of who stands on a cell, 0 for nobody. */
  board: Int16Array;
  side: Side;
  round: number;
  /** Orders this side may still give. */
  left: number;
  spoils: [number, number];
  /** Pieces each side has lost, by kind: a chest gives one of them back. */
  lost: [number[], number[]];
  /** Ends of turns in a row with a piece in the castle of the enemy. */
  siege: [number, number];
  shells: Shell[];
  /** Rounds without a ship, for the new one. */
  shipless: [number, number];
  raid: Raid | undefined;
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
  armies: readonly [Army, Army];
  /** The pirates come now and then. */
  raids: boolean;
  beast: boolean;
  /** The big map, when nothing else is said. */
  field?: Field;
}

/** The lot turns the map over in every second battle. */
const isTurned = (seed: number): boolean => (seed & 1) === 1;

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
    spoils: [...state.spoils],
    lost: [[...state.lost[0]], [...state.lost[1]]],
    siege: [...state.siege],
    shells: [...state.shells],
    shipless: [...state.shipless],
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

/** Places left on a ship. */
export const roomOn = (state: State, ship: Piece): number => kindOf(ship.kind).room - passengersOf(state, ship).length;

export function addPiece(state: State, owner: Owner, kind: number, at: number): Piece {
  const piece: Piece = { id: Math.max(1, state.pieces.length), owner, kind, at, ship: 0, frozen: 0, rest: 0, done: false, held: false };
  state.pieces[piece.id] = piece;
  state.board[at] = piece.id;
  return piece;
}

/** The king of a side; nobody when it stands in the fog of a view. */
export const kingOf = (state: State, side: Side): Piece | undefined =>
  state.pieces.find((piece) => piece?.kind === KING && piece.owner === side);

/** Water as it is written on the map; bridges are both. */
export const isWater = (terrain: number): boolean => terrain === SEA || terrain === SHALLOW;

/** An empty battle: the map, the fog, and nobody in it. */
export function emptyState({ seed, beast, field = BIG }: Pick<Start, 'seed' | 'beast' | 'field'>): State {
  const map = field.maps[isTurned(seed) ? 1 : 0];
  // That there is nothing outside of the map is no secret.
  const nothing = () => map.terrain.map((ground) => (ground === BEYOND ? BEYOND : UNKNOWN));
  return {
    map,
    rules: field.rules,
    terrain: map.terrain.slice(),
    pieces: [undefined],
    board: new Int16Array(CELLS),
    side: 0,
    round: 1,
    left: ORDERS,
    spoils: [0, 0],
    lost: [[], []],
    siege: [0, 0],
    shells: [],
    shipless: [0, 0],
    raid: undefined,
    known: [nothing(), nothing()],
    seen: [new Uint8Array(CELLS), new Uint8Array(CELLS)],
    open: [[], []],
    memory: [[], []],
    beast: beast ? { at: map.lair, hits: 0, rest: 3, marks: [], id: 0 } : undefined,
    chance: seed >>> 0,
    happened: [],
    end: undefined,
  };
}

export function newState(start: Start): State {
  const state = emptyState(start);
  for (const { owner, kind, at } of (start.field ?? BIG).men(start.armies)) addPiece(state, owner, kind, isTurned(start.seed) ? turned(state.map, at) : at);
  return state;
}

/** True for the nine cells of the castle of this side. */
export const inCastle = (state: State, side: Side, cell: number): boolean => distance(cell, kingCell(state.map, side)) <= 1;

/** By the walls of the castle of this side, or inside: here a pawn of the enemy becomes somebody else. */
export const atCastle = (state: State, side: Side, cell: number): boolean => distance(cell, kingCell(state.map, side)) <= 2;

export const hasShip = (state: State, side: Side): boolean =>
  state.pieces.some((piece) => piece?.owner === side && piece.kind === FRIGATE);
