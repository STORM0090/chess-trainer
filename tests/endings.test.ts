import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { ENDINGS, type Ending } from '../shared/endings.ts';
import { bestMove, defence, distance, endingState, movesToGoal, newEnding, startPositions, tableOf } from '../src/core/endings';
import { parseRoute, routeHref } from '../src/router';

/** Random numbers that are the same in every run. */
function seeded(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const count = (list: Uint8Array) => list.reduce((sum, value) => sum + (value ? 1 : 0), 0);
const longest = (list: Uint8Array) => movesToGoal(list.reduce((most, value) => Math.max(most, value), 0));
const after = (fen: string, ...moves: string[]) => {
  const chess = new Chess(fen);
  for (const move of moves) chess.move(move);
  return chess;
};

describe('the solved endings', () => {
  it('have the known lengths and numbers', () => {
    // Mate in at most 10 and 16 moves; the numbers of won positions with a pawn are those of the published tables.
    expect(longest(tableOf('q').white)).toBe(10);
    expect(longest(tableOf('r').white)).toBe(16);
    expect(count(tableOf('p').white)).toBe(124_960);
    expect(count(tableOf('p').black)).toBe(97_604);
  });

  it.each(ENDINGS)('%s: agree with the rules of chess.js, position by position', { timeout: 30_000 }, (ending) => {
    const random = seeded(7);
    const letter = { queen: 'Q', rook: 'R', pawn: 'P' }[ending];
    let compared = 0;
    while (compared < 250) {
      const [king, piece, black] = [0, 0, 0].map(() => 'abcdefgh'[Math.floor(random() * 8)]! + (1 + Math.floor(random() * 8)));
      const chess = new Chess();
      chess.clear();
      const placed = [
        chess.put({ type: 'k', color: 'w' }, king as 'a1'),
        chess.put({ type: 'k', color: 'b' }, black as 'a1'),
        chess.put({ type: letter.toLowerCase() as 'q', color: 'w' }, piece as 'a1'),
      ];
      if (placed.includes(false) || new Set([king, piece, black]).size < 3 || (ending === 'pawn' && /[18]/.test(piece!))) continue;
      const rows = chess.fen().split(' ')[0];
      for (const turn of ['w', 'b'] as const) {
        const game = new Chess(`${rows} ${turn} - - 0 1`, { skipValidation: true });
        const other = new Chess(`${rows} ${turn === 'w' ? 'b' : 'w'} - - 0 1`, { skipValidation: true });
        // The side that has just moved may not stand in check.
        if (other.isCheck()) continue;
        compared++;
        const value = distance(game);
        const next = game.moves({ verbose: true }).map((move) => {
          const then = after(game.fen(), move.san);
          const wins = then.isCheckmate() ? 1 : distance(then);
          return ending === 'pawn' && move.promotion && wins ? 1 : wins;
        });
        const won = next.filter((result) => result > 0);
        const expected =
          turn === 'w' ? (won.length ? Math.min(...won) + 1 : 0) : game.isCheckmate() ? 1 : next.length && won.length === next.length ? Math.max(...next) + 1 : 0;
        expect(value, `${game.fen()}`).toBe(expected);
      }
    }
  });

  it('with a queen or a rook only a stalemate or a lost piece lets the win go', () => {
    const random = seeded(11);
    for (const ending of ['queen', 'rook'] as const) {
      for (let game = 0; game < 40; game++) {
        const chess = new Chess(newEnding(ending, random));
        for (const san of chess.moves()) {
          const then = after(chess.fen(), san);
          if (distance(then) === 0) expect(['stalemate', 'taken'], `${chess.fen()} ${san}`).toContain(endingState(then, ending));
        }
      }
    }
  });
});

describe('an exercise', () => {
  it.each(ENDINGS)('%s: every start is won, and the hints lead to the goal in the promised number of moves', { timeout: 30_000 }, (ending: Ending) => {
    const random = seeded(3);
    expect(startPositions(ending).length).toBeGreaterThan(1000);
    for (let run = 0; run < 12; run++) {
      const chess = new Chess(newEnding(ending, random));
      expect(chess.turn()).toBe('w');
      expect(chess.isCheck()).toBe(false);
      const promised = movesToGoal(distance(chess));
      expect(promised).toBeGreaterThanOrEqual(7);
      let moves = 0;
      while (endingState(chess, ending) === 'playing') {
        const move = chess.turn() === 'w' ? bestMove(chess, ending) : defence(chess, ending, random);
        if (chess.turn() === 'w') moves++;
        chess.move(move!);
      }
      expect(endingState(chess, ending), chess.fen()).toBe('won');
      expect(moves).toBe(promised);
    }
  });

  it('says why a win is gone', () => {
    const tell = (ending: Ending, fen: string, ...moves: string[]) => endingState(after(fen, ...moves), ending);
    expect(tell('queen', '7k/8/8/4K1Q1/8/8/8/8 w - - 0 1', 'Qg6')).toBe('stalemate');
    expect(tell('queen', '8/8/8/3k4/8/8/8/KQ6 w - - 0 1', 'Qb5+')).toBe('playing');
    expect(tell('queen', '8/8/8/3k4/8/8/8/KQ6 w - - 0 1', 'Qe4+')).toBe('taken');
    expect(tell('rook', '8/8/8/3k4/8/8/8/KR6 w - - 0 1', 'Rb5+')).toBe('playing');
    expect(tell('rook', '8/8/8/2k5/8/8/8/KR6 w - - 0 1', 'Rb5+')).toBe('taken');
    // The kings face each other: with the pawn move Black has to give way, with the king's it is a draw.
    expect(tell('pawn', '8/8/8/4k3/8/4K3/3P4/8 w - - 0 1', 'd3')).toBe('stopped');
    expect(tell('pawn', '8/3k4/8/3K4/8/3P4/8/8 w - - 0 1', 'd4')).toBe('playing');
    expect(tell('pawn', '8/3k4/8/3K4/8/3P4/8/8 w - - 0 1', 'Ke5')).toBe('playing');
    // Promotions: a queen, a rook, a bishop, a stalemate.
    const last = '8/4P3/8/8/8/k7/8/4K3 w - - 0 1';
    expect(tell('pawn', last, 'e8=Q')).toBe('won');
    expect(tell('pawn', last, 'e8=R')).toBe('won');
    expect(tell('pawn', last, 'e8=B')).toBe('minor');
    expect(tell('pawn', '8/5P1k/8/6K1/8/8/8/8 w - - 0 1', 'f8=Q')).toBe('stalemate');
    expect(tell('pawn', '8/5P1k/8/6K1/8/8/8/8 w - - 0 1', 'f8=R')).toBe('won');
  });

  it('the advice about the king on the sixth rank holds for the pawns b to g, not for a and h', () => {
    const drawn = (file: string) => {
      let count = 0;
      for (const black of [...'abcdefgh'].flatMap((letter) => [1, 2, 3, 4, 5, 6, 7, 8].map((row) => `${letter}${row}`))) {
        const chess = new Chess();
        chess.clear();
        chess.put({ type: 'k', color: 'w' }, `${file}6` as 'a6');
        chess.put({ type: 'p', color: 'w' }, `${file}5` as 'a5');
        if (chess.get(black as 'a1') || chess.isAttacked(black as 'a1', 'w')) continue;
        chess.put({ type: 'k', color: 'b' }, black as 'a1');
        for (const turn of ['w', 'b']) if (distance(new Chess(`${chess.fen().split(' ')[0]} ${turn} - - 0 1`)) === 0) count++;
      }
      return count;
    };
    for (const file of 'bcdefg') expect(drawn(file), file).toBe(0);
    for (const file of 'ah') expect(drawn(file), file).toBeGreaterThan(0);
    // The owner's example.
    for (const turn of ['w', 'b']) expect(distance(new Chess(`2k5/8/K7/P7/8/8/8/8 ${turn} - - 0 1`))).toBe(0);
  });

  it('ends when a position comes three times', () => {
    const chess = new Chess('8/8/8/3k4/8/8/8/KR6 w - - 0 1');
    for (const move of ['Rb2', 'Kc5', 'Rb1', 'Kd5', 'Rb2', 'Kc5', 'Rb1', 'Kd5']) {
      expect(endingState(chess, 'rook')).toBe('playing');
      chess.move(move);
    }
    expect(endingState(chess, 'rook')).toBe('repetition');
  });

  it('has an address', () => {
    for (const ending of ENDINGS) expect(parseRoute(routeHref({ name: 'ending', ending }))).toEqual({ name: 'ending', ending });
    expect(parseRoute('#/endings')).toEqual({ name: 'endings' });
    expect(parseRoute('#/endings/knight').name).toBe('notFound');
  });
});
