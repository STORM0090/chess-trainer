// A game against the bot: the opening book of a trap, and how a game ends. Pure functions.

import { Chess } from 'chess.js';
import { learnQueue } from './learn';
import type { CompiledTrap, Step } from './trap-model';

/**
 * The bot's next moves from the lines of a trap, when the game so far is the start of one or
 * more lines: one entry per different move, in the order of the lines. Empty when the game
 * has left every line, or no line has a move of the bot here. The lines with the player's
 * mistakes are included: the bot then punishes the mistake as the trap file shows.
 */
export function bookMoves(trap: CompiledTrap, history: string[]): string[] {
  const moves: string[] = [];
  for (const line of trap.lines) {
    if (line.steps.length <= history.length) continue;
    if (!history.every((san, index) => line.steps[index]?.san === san)) continue;
    const next = line.steps[history.length];
    if (next && next.mover !== trap.side && !moves.includes(next.san)) moves.push(next.san);
  }
  return moves;
}

/** Whether the game so far is still inside some line of the trap. */
export function insideTrapLines(trap: CompiledTrap, history: string[]): boolean {
  return trap.lines.some(
    (line) => line.steps.length >= history.length && history.every((san, index) => line.steps[index]?.san === san),
  );
}

/**
 * The player's move from the lines of a trap in which the player plays well, the main line first.
 * Undefined when the game has left them: the engine has to answer then.
 */
export function trapMove(trap: CompiledTrap, history: string[]): Step | undefined {
  for (const { line } of learnQueue(trap)) {
    const next = line.steps[history.length];
    if (next?.mover === trap.side && history.every((san, index) => line.steps[index]?.san === san)) return next;
  }
  return undefined;
}

/**
 * How many moves (of either side) a take-back removes: the player's last one and the bot's answer.
 * 0 when it is not the player's turn, or the player has not moved yet.
 */
export function takeBackPlies(ply: number, player: 'white' | 'black'): 0 | 2 {
  const first = player === 'white' ? 0 : 1;
  return ply % 2 === first && ply - 2 >= first ? 2 : 0;
}

export type GameEnd =
  | { kind: 'mate'; winner: 'white' | 'black' }
  | { kind: 'draw'; reason: 'stalemate' | 'repetition' | 'material' | 'fifty' | 'time' }
  | { kind: 'time'; winner: 'white' | 'black' }
  | { kind: 'resign'; winner: 'white' | 'black' };

export function gameEnd(chess: Chess): GameEnd | undefined {
  if (chess.isCheckmate()) return { kind: 'mate', winner: chess.turn() === 'w' ? 'black' : 'white' };
  if (chess.isStalemate()) return { kind: 'draw', reason: 'stalemate' };
  if (chess.isThreefoldRepetition()) return { kind: 'draw', reason: 'repetition' };
  if (chess.isInsufficientMaterial()) return { kind: 'draw', reason: 'material' };
  if (chess.isDraw()) return { kind: 'draw', reason: 'fifty' };
  return undefined;
}

export type GameResult = 'win' | 'draw' | 'loss';

export function resultFor(end: GameEnd, player: 'white' | 'black'): GameResult {
  if (end.kind === 'draw') return 'draw';
  return end.winner === player ? 'win' : 'loss';
}
