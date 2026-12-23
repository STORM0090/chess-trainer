import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { BOT_LEVELS, botLevel, nextBotLevel } from '../shared/bot/levels.ts';
import type { TrapFile } from '../shared/trap-types.ts';
import { bookMoves, gameEnd, insideTrapLines, resultFor } from '../src/core/bot-game';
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
