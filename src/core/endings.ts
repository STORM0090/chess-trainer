// Three basic endings: White has the king and a queen, a rook or a pawn, Black has the king only.
// They are small enough to be solved to the end on the device: for every position the tables below know
// whether White wins and in how many moves. So Black always defends as well as possible, and a move that
// lets the win go is noticed at once. No engine is needed.

import type { Chess, PieceSymbol, Square } from 'chess.js';
import type { Ending } from '../../shared/endings.ts';

/**
 * For each position 1 + the half-moves to the goal, or 0 when White does not win. The goal is mate; with the
 * pawn it is a promotion that wins. An index is made of the white king, the piece and the black king.
 */
export interface Table {
  white: Uint8Array;
  black: Uint8Array;
}
type Kind = 'q' | 'r' | 'p';
const KIND: Record<Ending, Kind> = { queen: 'q', rook: 'r', pawn: 'p' };
const SIZE = 64 ** 3;
/** Black has a way out: a capture or a stalemate. */
const SAFE = 255;

const at = (king: number, piece: number, black: number): number => (king << 12) | (piece << 6) | black;
const file = (square: number): number => square & 7;
const rank = (square: number): number => square >> 3;
const near = (a: number, b: number): boolean => Math.abs(file(a) - file(b)) <= 1 && Math.abs(rank(a) - rank(b)) <= 1;

const ALL = Array.from({ length: 64 }, (_, square) => square);
const KING_MOVES = ALL.map((from) => ALL.filter((to) => to !== from && near(from, to)));
const LINES = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], q: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] };
/** The squares a piece reaches in each direction on an empty board. */
const raysOf = (kind: 'q' | 'r'): number[][][] =>
  ALL.map((from) =>
    LINES[kind].map(([right = 0, up = 0]) => {
      const ray: number[] = [];
      for (let f = file(from) + right, r = rank(from) + up; f >= 0 && f < 8 && r >= 0 && r < 8; f += right, r += up) ray.push(r * 8 + f);
      return ray;
    }),
  );

function solve(kind: Kind, promoted: Table[]): Table {
  const white = new Uint8Array(SIZE);
  const black = new Uint8Array(SIZE);
  /** The piece attacks the black king. */
  const check = new Uint8Array(SIZE);
  /** The position can be on the board with Black to move; with White to move there must be no check as well. */
  const legal = new Uint8Array(SIZE);
  /** The moves of Black that are not yet known to lose. */
  const left = new Uint8Array(SIZE);
  const rays = kind === 'p' ? [] : raysOf(kind);
  const queue = new Int32Array(SIZE * 2);
  let end = 0;
  const [first, last] = kind === 'p' ? [8, 55] : [0, 63];

  for (let king = 0; king < 64; king++) {
    for (let piece = first; piece <= last; piece++) {
      if (piece === king) continue;
      for (let bare = 0; bare < 64; bare++) if (bare !== piece && !near(king, bare)) legal[at(king, piece, bare)] = 1;
      if (kind === 'p') {
        if (file(piece) > 0) check[at(king, piece, piece + 7)] = 1;
        if (file(piece) < 7) check[at(king, piece, piece + 9)] = 1;
      } else {
        for (const ray of rays[piece] ?? []) {
          for (const square of ray) {
            if (square === king) break;
            check[at(king, piece, square)] = 1;
          }
        }
      }
    }
  }
  const whiteMay = (index: number): boolean => legal[index] === 1 && check[index] === 0;

  for (let index = 0; index < SIZE; index++) {
    if (!legal[index]) continue;
    const [king, piece, bare] = [index >> 12, (index >> 6) & 63, index & 63];
    let moves = 0;
    for (const to of KING_MOVES[bare] ?? []) {
      if (to === piece) {
        if (!near(king, piece)) moves = SAFE;
      } else if (whiteMay(at(king, piece, to))) moves++;
      if (moves === SAFE) break;
    }
    if (moves === 0 && check[index]) {
      black[index] = 1;
      queue[end++] = index * 2;
    }
    left[index] = moves === 0 ? SAFE : moves;
    // The pawn goes in, and what it becomes wins.
    if (kind === 'p' && rank(piece) === 6 && piece + 8 !== king && piece + 8 !== bare && whiteMay(index)) {
      if (promoted.some((table) => table.black[at(king, piece + 8, bare)])) {
        white[index] = 2;
        queue[end++] = index * 2 + 1;
      }
    }
  }

  // Backwards from the goal, the nearest positions first.
  const reach = (index: number, value: number): void => {
    if (white[index] || !whiteMay(index)) return;
    white[index] = value;
    queue[end++] = index * 2 + 1;
  };
  for (let start = 0; start < end; start++) {
    const entry = queue[start] ?? 0;
    const index = entry >> 1;
    const [king, piece, bare] = [index >> 12, (index >> 6) & 63, index & 63];
    if (entry & 1) {
      // White wins here, so a move of Black to this position loses.
      const value = (white[index] ?? 0) + 1;
      for (const from of KING_MOVES[bare] ?? []) {
        const before = at(king, piece, from);
        const open = left[before] ?? SAFE;
        if (!legal[before] || open === SAFE) continue;
        left[before] = open - 1;
        if (open === 1) {
          black[before] = value;
          queue[end++] = before * 2;
        }
      }
    } else {
      const value = (black[index] ?? 0) + 1;
      for (const from of KING_MOVES[king] ?? []) if (from !== piece) reach(at(from, piece, bare), value);
      if (kind !== 'p') {
        for (const ray of rays[piece] ?? []) {
          for (const from of ray) {
            if (from === king || from === bare) break;
            reach(at(king, from, bare), value);
          }
        }
      } else if (rank(piece) > 1 && piece - 8 !== king && piece - 8 !== bare) {
        reach(at(king, piece - 8, bare), value);
        if (rank(piece) === 3 && piece - 16 !== king && piece - 16 !== bare) reach(at(king, piece - 16, bare), value);
      }
    }
  }
  return { white, black };
}

const solved = new Map<Kind, Table>();

/** Takes a moment at the first call; the answer is kept. */
export function tableOf(kind: Kind): Table {
  let table = solved.get(kind);
  if (!table) {
    table = solve(kind, kind === 'p' ? [tableOf('q'), tableOf('r')] : []);
    solved.set(kind, table);
  }
  return table;
}

export const prepareEnding = (ending: Ending): Table => tableOf(KIND[ending]);

const numberOf = (square: string): number => (square.charCodeAt(1) - 49) * 8 + square.charCodeAt(0) - 97;
const nameOf = (square: number): string => String.fromCharCode(97 + file(square), 49 + rank(square));

/** 1 + the half-moves to the goal in this position of a game; 0 when White does not win it (any more). */
export function distance(chess: Chess): number {
  let [king, black, piece] = [0, 0, -1];
  let kind: PieceSymbol = 'k';
  for (const found of chess.board().flat()) {
    if (!found) continue;
    if (found.type !== 'k') [piece, kind] = [numberOf(found.square), found.type];
    else if (found.color === 'w') king = numberOf(found.square);
    else black = numberOf(found.square);
  }
  if (kind !== 'q' && kind !== 'r' && kind !== 'p') return 0;
  const table = tableOf(kind);
  return (chess.turn() === 'w' ? table.white : table.black)[at(king, piece, black)] ?? 0;
}

export interface EndingMove {
  from: Square;
  to: Square;
  promotion?: 'q' | 'r';
}

/** What each legal move leads to. A promotion that wins is the goal. */
function outcomes(chess: Chess, ending: Ending): { move: EndingMove; value: number }[] {
  return chess.moves({ verbose: true }).map(({ from, to, promotion }) => {
    const move: EndingMove = promotion === 'q' || promotion === 'r' ? { from, to, promotion } : { from, to };
    chess.move({ from, to, promotion });
    const value = chess.isCheckmate() ? 1 : distance(chess);
    chess.undo();
    return { move, value: ending === 'pawn' && promotion && value ? 1 : value };
  });
}

/** The shortest way for White; undefined when White does not win. A queen before a rook. */
export function bestMove(chess: Chess, ending: Ending): EndingMove | undefined {
  const winning = outcomes(chess, ending).filter(({ value }) => value > 0);
  const least = Math.min(...winning.map(({ value }) => value));
  return winning.find(({ value }) => value === least)?.move;
}

/** The move of Black that holds out longest; one of them when there are several. */
export function defence(chess: Chess, ending: Ending, random: () => number): EndingMove | undefined {
  const all = outcomes(chess, ending);
  // 0 is a draw, which is better than any loss.
  const most = Math.max(...all.map(({ value }) => value || Infinity));
  const longest = all.filter(({ value }) => (value || Infinity) === most);
  return longest[Math.floor(random() * longest.length)]?.move;
}

/** Why the game is over, or that it goes on. */
export type EndingState =
  | 'playing'
  | 'won'
  | 'stalemate'
  /** The king takes the piece that was just moved, or left alone. */
  | 'taken'
  /** Promoted to a bishop or a knight. */
  | 'minor'
  /** The pawn does not get through any more. */
  | 'stopped'
  | 'repetition'
  | 'fifty';

/** To be asked after every move. */
export function endingState(chess: Chess, ending: Ending): EndingState {
  if (chess.isCheckmate()) return 'won';
  if (chess.isStalemate()) return 'stalemate';
  const last = chess.history({ verbose: true }).at(-1);
  if (last?.promotion === 'b' || last?.promotion === 'n') return 'minor';
  if (last && distance(chess) === 0) return chess.turn() === 'b' && chess.moves({ verbose: true }).some(({ captured }) => captured) ? 'taken' : 'stopped';
  if (ending === 'pawn' && last?.promotion) return 'won';
  if (chess.isThreefoldRepetition()) return 'repetition';
  if (chess.isDraw()) return 'fifty';
  return 'playing';
}

/** How many moves White needs in a position with White to move. */
export const movesToGoal = (value: number): number => value >> 1;

/**
 * Positions to begin with, White to move. Queen and rook: the black king stands in the middle and the mate is
 * far away. Pawn: the king has to lead it (so no pawn on the edge), and no more than two moves win.
 */
export function startPositions(ending: Ending): number[] {
  const kind = KIND[ending];
  const { white, black } = tableOf(kind);
  const middle = (square: number): boolean => file(square) > 1 && file(square) < 6 && rank(square) > 1 && rank(square) < 6;
  const found: number[] = [];
  for (let index = 0; index < SIZE; index++) {
    const moves = movesToGoal(white[index] ?? 0);
    if (moves === 0) continue;
    const [king, piece, bare] = [index >> 12, (index >> 6) & 63, index & 63];
    if (kind !== 'p') {
      if (middle(bare) && rank(king) === 0 && moves >= (kind === 'q' ? 8 : 14)) found.push(index);
      continue;
    }
    if (file(piece) === 0 || file(piece) === 7 || rank(piece) > 3 || moves < 7 || rank(bare) <= rank(piece)) continue;
    let winning = (KING_MOVES[king] ?? []).filter((to) => to !== piece && black[at(to, piece, bare)]).length;
    const free = (square: number): boolean => square !== king && square !== bare;
    if (free(piece + 8)) {
      if (black[at(king, piece + 8, bare)]) winning++;
      if (rank(piece) === 1 && free(piece + 16) && black[at(king, piece + 16, bare)]) winning++;
    }
    if (winning <= 2) found.push(index);
  }
  return found;
}

const starts = new Map<Ending, number[]>();

/** A position to begin with, as FEN. */
export function newEnding(ending: Ending, random: () => number): string {
  let list = starts.get(ending);
  if (!list) starts.set(ending, (list = startPositions(ending)));
  const index = list[Math.floor(random() * list.length)] ?? 0;
  const men = new Map([[nameOf(index >> 12), 'K'], [nameOf((index >> 6) & 63), KIND[ending].toUpperCase()], [nameOf(index & 63), 'k']]);
  const rows = [8, 7, 6, 5, 4, 3, 2, 1].map((row) =>
    [...'abcdefgh'].map((letter) => men.get(`${letter}${row}`) ?? '1').join('').replace(/1+/g, (gap) => String(gap.length)),
  );
  return `${rows.join('/')} w - - 0 1`;
}
