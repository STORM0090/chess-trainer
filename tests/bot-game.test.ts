import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { BOT_LEVELS, botLevel, nextBotLevel } from '../shared/bot/levels.ts';
import type { TrapFile } from '../shared/trap-types.ts';
import { bookMoves, gameEnd, insideTrapLines, resultFor, takeBackPlies, trapMove } from '../src/core/bot-game';
import { compileTrap } from '../src/core/trap-model';

// Files are read through Vite, as the app reads them: the app's tests have no Node types.
const trapFiles = import.meta.glob<TrapFile>('../content/traps/*.json', { eager: true, import: 'default' });
const trapOf = (id: string) => {
  const file = trapFiles[`../content/traps/${id}.json`];
  if (!file) throw new Error(`No trap ${id}`);
  return compileTrap(file);
};
const calibration = import.meta.glob<{ runs: { label: string; players: { strength: number | null; rating: number }[] }[] }>(
  '../content/bot/calibration.json',
  { eager: true, import: 'default' },
);

describe('bookMoves', () => {
  const fools = trapOf('fools-mate');

  it('gives the bot the opponent moves of every line that matches the game so far', () => {
    // The player is Black: the bot (White) opens with the first moves of the lines.
    expect(bookMoves(fools, [])).toEqual(['f3', 'g4']);
    expect(bookMoves(fools, ['f3', 'e5'])).toEqual(['g4', 'h3', 'e4', 'Nc3']);
    expect(bookMoves(fools, ['f3', 'e5', 'h3', 'Qh4+'])).toEqual(['g3']);
  });

  it('gives nothing on the player turn, after the lines end, or once the game left them', () => {
    expect(bookMoves(fools, ['f3'])).toEqual([]);
    expect(bookMoves(fools, ['f3', 'e5', 'g4', 'Qh4#'])).toEqual([]);
    expect(bookMoves(fools, ['f3', 'd5'])).toEqual([]);
    expect(insideTrapLines(fools, ['f3', 'e5'])).toBe(true);
    expect(insideTrapLines(fools, ['f3', 'd5'])).toBe(false);
  });

  it('punishes a mistake of the player along the trap file', () => {
    // Legal Trap, the player is White; the mistake line 5.Nxe5?? is answered with Nxe5.
    const legal = trapOf('legal-mate');
    expect(bookMoves(legal, ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'd6', 'Nc3', 'Bg4', 'Nxe5'])).toEqual(['Nxe5']);
  });
});

describe('trapMove', () => {
  it('gives the good move of the player from the lines, never the mistake', () => {
    const legal = trapOf('legal-mate');
    const history: string[] = [];
    for (const step of legal.main.steps) {
      expect(trapMove(legal, history)?.san).toBe(step.mover === 'white' ? step.san : undefined);
      history.push(step.san);
    }
    // After 4...Bg4 the file also has the mistake 5.Nxe5??; it is not a hint.
    const before = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'd6', 'Nc3', 'Bg4'];
    expect(bookMoves(legal, [...before, 'Nxe5'])).toEqual(['Nxe5']);
    expect(trapMove(legal, before)?.san).not.toBe('Nxe5');
    expect(trapMove(legal, ['a3'])).toBeUndefined();
  });
});

describe('takeBackPlies', () => {
  it('returns the last move of the player with the answer, on the turn of the player only', () => {
    expect([0, 1, 2, 3, 4].map((ply) => takeBackPlies(ply, 'white'))).toEqual([0, 0, 2, 0, 2]);
    expect([0, 1, 2, 3, 4, 5].map((ply) => takeBackPlies(ply, 'black'))).toEqual([0, 0, 0, 2, 0, 2]);
  });

  it('chess.js forgets the moves taken back: captures, castling, promotion, repetition', () => {
    const undoTwo = (chess: Chess, moves: string[]) => {
      const before = chess.fen();
      for (const move of moves) chess.move(move);
      chess.undo();
      chess.undo();
      expect(chess.fen()).toBe(before);
    };
    undoTwo(new Chess('r3k2r/pppq1ppp/8/3p4/4P3/8/PPPQ1PPP/R3K2R w KQkq - 0 10'), ['exd5', 'O-O-O']);
    undoTwo(new Chess('r3k2r/pppq1ppp/8/3p4/4P3/8/PPPQ1PPP/R3K2R w KQkq - 0 10'), ['O-O', 'dxe4']);
    undoTwo(new Chess('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1'), ['axb8=Q+', 'Kf7']);
    const chess = new Chess();
    const round = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
    for (const move of round) chess.move(move);
    // The third time comes and is taken back; then it counts again.
    for (const move of round.slice(0, 3)) chess.move(move);
    for (let time = 0; time < 2; time++) {
      chess.move('Ng8');
      expect(gameEnd(chess)).toEqual({ kind: 'draw', reason: 'repetition' });
      chess.undo();
      expect(gameEnd(chess)).toBeUndefined();
    }
  });
});

describe('gameEnd and resultFor', () => {
  it('knows mate, stalemate and the draws', () => {
    const mate = new Chess();
    for (const san of ['f3', 'e5', 'g4', 'Qh4#']) mate.move(san);
    const end = gameEnd(mate);
    expect(end).toEqual({ kind: 'mate', winner: 'black' });
    expect(end && resultFor(end, 'black')).toBe('win');
    expect(end && resultFor(end, 'white')).toBe('loss');
    expect(gameEnd(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))).toEqual({ kind: 'draw', reason: 'stalemate' });
    expect(gameEnd(new Chess('7k/8/6K1/8/8/8/8/8 w - - 0 1'))).toEqual({ kind: 'draw', reason: 'material' });
    expect(gameEnd(new Chess())).toBeUndefined();
    expect(resultFor({ kind: 'draw', reason: 'repetition' }, 'white')).toBe('draw');
    expect(resultFor({ kind: 'resign', winner: 'black' }, 'white')).toBe('loss');
  });
});

describe('bot levels', () => {
  it('go up in strength and rating, from the weakest to the strongest bot', () => {
    expect(BOT_LEVELS[0]).toMatchObject({ number: 1, strength: 0 });
    BOT_LEVELS.forEach((level, index) => {
      expect(level.number).toBe(index + 1);
      const previous = BOT_LEVELS[index - 1];
      if (previous) {
        expect(level.strength).toBeGreaterThan(previous.strength);
        expect(level.rating).toBeGreaterThan(previous.rating);
      }
    });
    expect(botLevel(0).number).toBe(1);
    expect(botLevel(99).number).toBe(BOT_LEVELS.length);
  });

  it('offer the next level after a win and the one below after two losses', () => {
    expect(nextBotLevel(3, ['win'])).toBe(4);
    expect(nextBotLevel(3, ['loss'])).toBe(3);
    expect(nextBotLevel(3, ['loss', 'loss'])).toBe(2);
    expect(nextBotLevel(3, ['loss', 'draw'])).toBe(3);
    expect(nextBotLevel(1, ['loss', 'loss'])).toBe(1);
    expect(nextBotLevel(BOT_LEVELS.length, ['win'])).toBe(BOT_LEVELS.length);
  });

  it('match the calibration file they were taken from', () => {
    const file = Object.values(calibration)[0];
    const grid = file?.runs.find((run) => run.label === 'grid-v1');
    expect(grid).toBeDefined();
    const points = (grid?.players ?? []).filter((player) => player.strength !== null);
    // Interpolating the grid at a level's strength gives back its rating, within 15 points.
    for (const level of BOT_LEVELS) {
      const upper = points.findIndex((point) => (point.strength ?? 0) >= level.strength);
      const high = points[Math.max(upper, 0)];
      const low = points[Math.max(upper - 1, 0)];
      if (!high || !low) continue;
      const span = (high.strength ?? 0) - (low.strength ?? 0);
      const rating = span === 0 ? high.rating : low.rating + ((level.strength - (low.strength ?? 0)) / span) * (high.rating - low.rating);
      expect(Math.abs(rating - level.rating), `level ${level.number}`).toBeLessThan(15);
    }
  });
});
