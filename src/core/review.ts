// The review of one game: a badge for every move of both sides, and the accuracy of each side.
// The rules and how they were measured: docs/PLAN.md, "M9". Pure functions; the engine and the
// opening book are passed in.
//
// The thresholds and the accuracy formula are the published ones of Lichess; the code is our own.

import { Chess, type Move, type Square } from 'chess.js';

export type Side = 'white' | 'black';

/** From the best to the worst, the order of the report. */
export const BADGES = [
  'brilliant',
  'only',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'blunder',
  'missedMate',
  'missedWin',
] as const;
export type Badge = (typeof BADGES)[number];

/** What the engine says about a position, from the side to move. Exactly one of cp and mate is set. */
export interface Evaluation {
  cp?: number;
  /** Mate in so many moves; negative when the side to move gets mated, 0 when it is mated. */
  mate?: number;
  /** The best move in UCI notation; empty when the game is over. */
  best: string;
  /** The expected moves in UCI notation, the best one first. */
  pv: string[];
}

export interface SearchOptions {
  nodes: number;
  /** Look only at these moves (UCI). */
  only?: string[];
}
export type Search = (fen: string, options: SearchOptions) => Promise<Evaluation>;

/** Engine nodes: every position; the best of the other moves; the answer to a taken sacrifice. */
export const REVIEW_NODES = { position: 200_000, others: 100_000, accepted: 200_000 };

/** Points of Win% a move may lose before it is the next worse kind. */
const LOSS = { good: 2, inaccuracy: 5, mistake: 10, blunder: 15 };
/** "Only move": the best of the others loses at least this much, and the player is not worse than this. */
const ONLY = { gap: 10, minWin: 45 };
/** A sacrifice: points of material, not worse than this after it, not won without it. */
const SACRIFICE = { points: 2, minWin: 50, wonAnyway: 90 };
/** From this evaluation on a position counts as won. */
const WON_CP = 300;
/** A missed win: a won position that is now about equal. */
const MISSED_WIN = { minWin: 45, maxWin: 60 };
const MISSED_MATE_IN = 3;

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;

export const uciOf = (move: Move): string => `${move.from}${move.to}${move.promotion ?? ''}`;

export function playUci(chess: Chess, uci: string): Move {
  return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
}

/** One move of the game with the positions around it. */
export interface GameMove {
  ply: number;
  side: Side;
  san: string;
  uci: string;
  from: Square;
  to: Square;
  /** The position before the move and the one after it. */
  before: string;
  after: string;
  /** There was no other legal move. */
  forced: boolean;
}

/** Replays a game from the usual starting position. */
export function readMoves(sans: string[]): GameMove[] {
  const chess = new Chess();
  return sans.map((san, ply) => {
    const before = chess.fen();
    const forced = chess.moves().length === 1;
    const move = chess.move(san);
    return {
      ply,
      side: ply % 2 === 0 ? 'white' : 'black',
      san: move.san,
      uci: uciOf(move),
      from: move.from,
      to: move.to,
      before,
      after: chess.fen(),
      forced,
    };
  });
}

/** The evaluation of a position where the game is over; undefined when there is something to search. */
export function finalEvaluation(chess: Chess): Evaluation | undefined {
  if (chess.isCheckmate()) return { mate: 0, best: '', pv: [] };
  if (chess.isStalemate() || chess.isInsufficientMaterial()) return { cp: 0, best: '', pv: [] };
  return undefined;
}

/** The chance to win in percent, as Lichess counts it from the evaluation. */
export function winPercent(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

/** Win% of the side to move. */
export function winOf({ cp, mate }: Evaluation): number {
  if (mate !== undefined) return mate > 0 ? 100 : 0;
  return winPercent(cp ?? 0);
}

/** What the move cost in points of Win%: `before` is the mover's view, `after` the opponent's. */
export function lossOf(before: Evaluation, after: Evaluation): number {
  return winOf(before) - (100 - winOf(after));
}

/** Material of one side minus the other's, in points. */
function balance(fen: string, side: Side): number {
  let points = 0;
  for (const char of fen.split(' ', 1)[0] ?? '') {
    const value = VALUE[char.toLowerCase() as keyof typeof VALUE];
    if (value !== undefined) points += (char === char.toUpperCase()) === (side === 'white') ? value : -value;
  }
  return points;
}

/** What a move wins at once: the taken piece and the promotion. */
const gainOf = (move: Move): number =>
  (move.captured ? VALUE[move.captured] : 0) + (move.promotion ? VALUE[move.promotion] - 1 : 0);

/** What the side to move wins by exchanges on one square when both sides take with the cheapest piece. */
function exchange(chess: Chess, square: Square): number {
  const [cheapest] = chess
    .moves({ verbose: true })
    .filter((move) => move.captured && move.to === square)
    .sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  if (!cheapest) return 0;
  chess.move(cheapest);
  const points = gainOf(cheapest) - exchange(chess, square);
  chess.undo();
  return Math.max(0, points);
}

/** The capture that wins the side to move the most, after the exchanges it starts. */
function bestCapture(chess: Chess): { points: number; move: Move } | undefined {
  let best: { points: number; move: Move } | undefined;
  for (const move of chess.moves({ verbose: true })) {
    if (!move.captured) continue;
    chess.move(move);
    const points = gainOf(move) - exchange(chess, move.to);
    chess.undo();
    if (points > (best?.points ?? 0)) best = { points, move };
  }
  return best;
}

/** What the opponent can win after the move, less what the move itself took. */
function offerOf(fen: string, uci: string): { points: number; capture: Move | undefined } {
  const chess = new Chess(fen);
  const move = playUci(chess, uci);
  const capture = bestCapture(chess);
  return { points: (capture?.points ?? 0) - gainOf(move), capture: capture?.move };
}

/** The end of the expected line that is looked at, in half-moves. */
const LINE_LIMIT = 8;

/**
 * Points of material the mover has lost at the last quiet position of the engine's line after
 * the move (nobody in check, no capture next); 0 when nothing is lost.
 */
export function materialLost(move: GameMove, line: string[], limit = LINE_LIMIT): number {
  const chess = new Chess(move.after);
  const start = balance(move.before, move.side);
  let quiet = start;
  let last: Move | undefined;
  for (let index = 0; ; index++) {
    const uci = line[index];
    let next: Move | undefined;
    if (uci) {
      try {
        next = playUci(chess, uci);
        chess.undo();
      } catch {
        // The line of the engine ends here.
      }
    }
    // Where the line ends after a capture, the piece may still be taken back.
    const pending = next ? next.captured || next.promotion : last?.captured && exchange(chess, last.to) > 0;
    if (!chess.isCheck() && !pending) quiet = balance(chess.fen(), move.side);
    // The move after the limit was only looked at, to know whether the position is quiet.
    if (!next || index >= limit) break;
    last = chess.move(next);
  }
  return Math.max(0, start - quiet);
}

/** The kind of mistake, or undefined when the move is none. Both evaluations are of the side to move. */
export function mistakeOf(move: GameMove, before: Evaluation, after: Evaluation): Badge | undefined {
  if (before.best === move.uci) return undefined;
  const hadMate = before.mate !== undefined;
  // Already being mated: no move is a mistake any more.
  if (before.mate !== undefined && before.mate <= 0) return undefined;
  const getsMated = after.mate !== undefined && after.mate > 0;
  const lostMate = hadMate && (after.mate === undefined || getsMated);
  if (lostMate && (before.mate ?? 0) <= MISSED_MATE_IN) return 'missedMate';
  const win = 100 - winOf(after);
  if (
    (hadMate || (before.cp ?? 0) >= WON_CP) &&
    win >= MISSED_WIN.minWin &&
    win <= MISSED_WIN.maxWin &&
    materialLost(move, after.pv) === 0
  ) {
    return 'missedWin';
  }
  if (lostMate) {
    if (getsMated) return 'blunder';
    const cp = -(after.cp ?? 0);
    return cp > 999 ? 'inaccuracy' : cp > 700 ? 'mistake' : 'blunder';
  }
  if (hadMate) return undefined;
  if (getsMated) {
    const cp = before.cp ?? 0;
    return cp < -999 ? 'inaccuracy' : cp < -700 ? 'mistake' : 'blunder';
  }
  if (after.mate !== undefined) return undefined;
  const loss = lossOf(before, after);
  if (loss >= LOSS.blunder) return 'blunder';
  if (loss >= LOSS.mistake) return 'mistake';
  return loss >= LOSS.inaccuracy ? 'inaccuracy' : undefined;
}

/** Whether another move is good enough for "Найди сам". */
export function isGoodAnswer(move: GameMove, before: Evaluation, after: Evaluation): boolean {
  return before.best === move.uci || (mistakeOf(move, before, after) === undefined && lossOf(before, after) < LOSS.inaccuracy);
}

/** The move takes back what the opponent has just taken. */
function isRecapture(move: GameMove, previous: GameMove | undefined): boolean {
  return (
    previous !== undefined &&
    previous.to === move.to &&
    balance(previous.before, move.side) > balance(move.before, move.side)
  );
}

/** The move simply takes something that is worth it. */
function isPlainWin(move: GameMove): boolean {
  const chess = new Chess(move.before);
  const gain = gainOf(playUci(chess, move.uci));
  return gain - exchange(chess, move.to) >= 1;
}

export interface Judgement {
  /** No badge for the only legal move. */
  badge: Badge | undefined;
  /** "!!": the piece the opponent may take. */
  sacrificed?: Move['piece'];
}

/** The badge of one move. Searches more only where "!!" or "!" is still possible. */
export async function judge(
  move: GameMove,
  previous: GameMove | undefined,
  before: Evaluation,
  after: Evaluation,
  isBook: (fen: string) => boolean,
  search: Search,
): Promise<Judgement> {
  if (move.forced) return { badge: undefined };
  const mistake = mistakeOf(move, before, after);
  if (mistake) return { badge: mistake };
  if (isBook(move.after)) return { badge: 'book' };
  if (before.best !== move.uci) return { badge: lossOf(before, after) < LOSS.good ? 'excellent' : 'good' };

  // The two searches may disagree: praise only what both of them find good.
  const win = Math.min(winOf(before), 100 - winOf(after));
  if (win < ONLY.minWin) return { badge: 'best' };
  const offer = offerOf(move.before, move.uci);
  const offers = offer.points >= SACRIFICE.points && win >= SACRIFICE.minWin;
  const obvious = isRecapture(move, previous) || isPlainWin(move);
  if (obvious && !offers) return { badge: 'best' };

  const others = new Chess(move.before)
    .moves({ verbose: true })
    .map(uciOf)
    .filter((uci) => uci !== move.uci);
  const second = await search(move.before, { nodes: REVIEW_NODES.others, only: others });
  const secondWin = winOf(second);
  if (
    offers &&
    offer.capture &&
    secondWin < SACRIFICE.wonAnyway &&
    offerOf(move.before, second.best).points < SACRIFICE.points &&
    (await isRealSacrifice(move, offer.capture, search))
  ) {
    return { badge: 'brilliant', sacrificed: offer.capture.captured };
  }
  // Where another move wins as well, it was not the only good one.
  const secondWins = second.mate !== undefined ? second.mate > 0 : (second.cp ?? 0) >= WON_CP;
  return { badge: !obvious && !secondWins && winOf(before) - secondWin >= ONLY.gap ? 'only' : 'best' };
}

/** After the capture and the best answer the material is still gone, or it is mate. */
async function isRealSacrifice(move: GameMove, capture: Move, search: Search): Promise<boolean> {
  const chess = new Chess(move.after);
  chess.move(capture);
  if (finalEvaluation(chess)) return false;
  const answer = await search(chess.fen(), { nodes: REVIEW_NODES.accepted });
  playUci(chess, answer.best);
  return chess.isCheckmate() || balance(move.before, move.side) - balance(chess.fen(), move.side) >= SACRIFICE.points;
}

const between = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));
const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Accuracy of one move from the mover's Win% before and after it. */
function moveAccuracy(before: number, after: number): number {
  if (after >= before) return 100;
  // One point is added because the analysis is not perfect.
  return between(103.1668100711649 * Math.exp(-0.04354415386753951 * (before - after)) - 3.166924740191411 + 1, 0, 100);
}

/** White's evaluation in centipawns between -1000 and 1000; a mate counts as the limit. */
function whiteCp({ cp, mate }: Evaluation, ply: number): number {
  const own = mate !== undefined ? (mate > 0 ? 1000 : -1000) : between(cp ?? 0, -1000, 1000);
  return ply % 2 === 0 ? own : -own;
}

/**
 * Accuracy of both sides in percent by the formula of Lichess: moves in a sharp phase weigh
 * more, and one bad move is felt. Undefined when a side has made no move.
 */
export function gameAccuracy(evaluations: Evaluation[]): Record<Side, number> | undefined {
  if (evaluations.length < 3) return undefined;
  const wins = evaluations.map((evaluation, ply) => winPercent(whiteCp(evaluation, ply)));
  const size = between(Math.floor((wins.length - 1) / 10), 2, 8);
  const accuracyOf = (side: Side): number => {
    let weighted = 0;
    let weights = 0;
    let inverse = 0;
    let moves = 0;
    for (let ply = side === 'white' ? 0 : 1; ply + 1 < wins.length; ply += 2) {
      const from = wins[ply] ?? 50;
      const to = wins[ply + 1] ?? 50;
      const accuracy = side === 'white' ? moveAccuracy(from, to) : moveAccuracy(100 - from, 100 - to);
      // The window ends with the position after the move; the first ones share the first window.
      const start = Math.max(0, ply + 2 - size);
      const window = wins.slice(start, start + size);
      const average = mean(window);
      const spread = Math.sqrt(mean(window.map((win) => (win - average) ** 2)));
      const weight = between(spread, 0.5, 12);
      weighted += accuracy * weight;
      weights += weight;
      inverse += 1 / Math.max(1, accuracy);
      moves++;
    }
    return (weighted / weights + moves / inverse) / 2;
  };
  return { white: accuracyOf('white'), black: accuracyOf('black') };
}

/** Why a move is a mistake. Each kind is confirmed by playing it on the board. */
export type Explanation =
  | { kind: 'missedMate'; moves: number }
  | { kind: 'allowsMate'; moves: number }
  | { kind: 'hanging'; piece: Move['piece']; square: Square }
  | { kind: 'material'; points: number }
  | { kind: 'better' };

/** The line of the engine really ends in mate after so many moves of the side to move. */
function endsInMate(fen: string, line: string[], moves: number): boolean {
  const chess = new Chess(fen);
  try {
    for (const uci of line.slice(0, moves * 2 - 1)) playUci(chess, uci);
  } catch {
    // Not a line that can be shown.
    return false;
  }
  return chess.isCheckmate();
}

export function explain(move: GameMove, before: Evaluation, after: Evaluation): Explanation {
  const stillMates = after.mate !== undefined && after.mate <= 0;
  // A longer mate is nothing to reproach a beginner with.
  if (before.mate !== undefined && before.mate > 0 && before.mate <= MISSED_MATE_IN && !stillMates) {
    if (endsInMate(move.before, before.pv, before.mate)) return { kind: 'missedMate', moves: before.mate };
  }
  if (after.mate !== undefined && after.mate > 0 && endsInMate(move.after, after.pv, after.mate)) {
    return { kind: 'allowsMate', moves: after.mate };
  }
  const chess = new Chess(move.after);
  if (after.best) {
    const gain = gainOf(playUci(new Chess(move.before), move.uci));
    const reply = playUci(chess, after.best);
    // A pinned defender is seen on the board: then nothing is said about a missing defence.
    const undefended = chess.attackers(reply.to, chess.turn()).length === 0;
    if (reply.captured && reply.captured !== 'p' && undefended && VALUE[reply.captured] - gain >= 2) {
      return { kind: 'hanging', piece: reply.captured, square: reply.to };
    }
  }
  // Not when the longer line wins it back.
  const points = Math.min(materialLost(move, after.pv), materialLost(move, after.pv, Infinity));
  return points > 0 ? { kind: 'material', points } : { kind: 'better' };
}

/** The first moves of a line in SAN. */
export function lineSan(fen: string, line: string[], limit: number): string[] {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (const uci of line.slice(0, limit)) {
    try {
      sans.push(playUci(chess, uci).san);
    } catch {
      break;
    }
  }
  return sans;
}

/** One game under review: what is known so far. It lives in memory and has no names. */
export interface Review {
  moves: GameMove[];
  /** One per position, the starting position first. */
  evaluations: Evaluation[];
  /** One per move, in order. */
  judgements: Judgement[];
}

export function newReview(sans: string[]): Review {
  return { moves: readMoves(sans), evaluations: [], judgements: [] };
}

export const isComplete = ({ moves, judgements }: Review): boolean => judgements.length === moves.length;

/**
 * Goes on with a review where it stopped, position by position, so the badges come in the order
 * of the game. Ends early when `isWanted` says no; what is found stays.
 */
export async function continueReview(
  review: Review,
  search: Search,
  isBook: (fen: string) => boolean,
  isWanted: () => boolean,
  onProgress: () => void,
): Promise<void> {
  const { moves, evaluations, judgements } = review;
  // The rules of draw by repetition need the whole game; only its last position ends by them.
  const whole = new Chess();
  for (const move of moves) whole.move(move.san);
  while (!isComplete(review)) {
    if (!isWanted()) return;
    const ply = evaluations.length;
    const move = moves[judgements.length];
    const before = evaluations[judgements.length];
    const after = evaluations[judgements.length + 1];
    if (move && before && after) {
      judgements.push(await judge(move, moves[move.ply - 1], before, after, isBook, search));
    } else {
      const fen = moves[ply]?.before ?? moves[ply - 1]?.after ?? '';
      const drawn = ply === moves.length && whole.isDraw();
      const over = finalEvaluation(new Chess(fen)) ?? (drawn ? { cp: 0, best: '', pv: [] } : undefined);
      evaluations.push(over ?? (await search(fen, { nodes: REVIEW_NODES.position })));
    }
    onProgress();
  }
}

/** How many moves of each side have each badge. */
export function countBadges({ moves, judgements }: Review): Record<Badge, Record<Side, number>> {
  const counts = Object.fromEntries(BADGES.map((badge) => [badge, { white: 0, black: 0 }])) as Record<Badge, Record<Side, number>>;
  judgements.forEach(({ badge }, ply) => {
    const side = moves[ply]?.side;
    if (badge && side) counts[badge][side]++;
  });
  return counts;
}

/** The first move of a side with this badge; undefined when there is none yet. */
export function firstWith({ moves, judgements }: Review, side: Side, badge: Badge): GameMove | undefined {
  return moves.find((move) => move.side === side && judgements[move.ply]?.badge === badge);
}

const SERIOUS: readonly (Badge | undefined)[] = ['mistake', 'blunder', 'missedMate', 'missedWin'];
export const isMistake = (badge: Badge | undefined): boolean => badge === 'inaccuracy' || SERIOUS.includes(badge);

/** The side's next serious mistake after the ply, from the start again after the last one. */
export function nextMistake({ moves, judgements }: Review, side: Side, after: number): GameMove | undefined {
  const serious = moves.filter((move) => move.side === side && SERIOUS.includes(judgements[move.ply]?.badge));
  return serious.find((move) => move.ply > after) ?? serious[0];
}
