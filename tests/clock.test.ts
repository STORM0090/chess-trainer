import { Chess, type Square } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import {
  botMoment,
  botThinkingTime,
  canMate,
  clockText,
  newClocks,
  switchClocks,
  timeLeft,
  timeOut,
  type Clocks,
} from '../src/core/clock';

const clocks = (control: 'ten' | 'bullet'): Clocks => {
  const made = newClocks(control);
  if (!made) throw new Error('no clocks');
  return made;
};

describe('the clocks', () => {
  it('exist only with a time control and stand still at first', () => {
    expect(newClocks('none')).toBeUndefined();
    expect(timeLeft(clocks('ten'), 'white', 1e12)).toBe(600_000);
    expect(timeLeft(clocks('bullet'), 'black', 1e12)).toBe(60_000);
  });

  it('take the time off the side that runs, also after a long sleep of the page', () => {
    let game = switchClocks(clocks('bullet'), 'white', 1000);
    expect(timeLeft(game, 'white', 4000)).toBe(57_000);
    expect(timeLeft(game, 'black', 4000)).toBe(60_000);
    game = switchClocks(game, 'black', 4000);
    game = switchClocks(game, 'white', 4500);
    expect(game.left).toEqual({ white: 57_000, black: 59_500 });
    // Twenty seconds without a single tick.
    expect(timeLeft(game, 'white', 24_500)).toBe(37_000);
    expect(timeLeft(game, 'white', 10_000_000)).toBe(0);
    const stopped = switchClocks(game, undefined, 5500);
    expect(timeLeft(stopped, 'white', 10_000_000)).toBe(56_000);
  });

  it('give no time when the clock of the device is set back', () => {
    expect(timeLeft(switchClocks(clocks('bullet'), 'white', 5000), 'white', 1000)).toBe(60_000);
  });

  it('are shown in whole seconds, and in tenths below ten seconds', () => {
    expect([600_000, 599_999, 599_000, 60_000, 10_000, 9_999, 940, 0].map(clockText)).toEqual([
      '10:00',
      '10:00',
      '9:59',
      '1:00',
      '0:10',
      '0:09.9',
      '0:00.9',
      '0:00.0',
    ]);
  });
});

describe('a fallen flag', () => {
  it('is a loss, or a draw when the winner has a king alone or with one knight or bishop', () => {
    const at = (pieces: string) => new Chess(`4k3/8/8/8/8/8/8/${pieces} w - - 0 1`);
    expect(['4K3', '4KN2', '4KB2'].map((pieces) => canMate(at(pieces), 'white'))).toEqual([false, false, false]);
    expect(['4KP2', '4KR2', '4KQ2', '4KNN1', '4KBN1'].map((pieces) => pieces !== '4KP2' && canMate(at(pieces), 'white'))).toEqual([
      false,
      true,
      true,
      true,
      true,
    ]);
    expect(canMate(new Chess('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), 'white')).toBe(true);
    expect(canMate(new Chess('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), 'black')).toBe(false);
    const chess = new Chess('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    expect(timeOut(chess, 'black')).toEqual({ kind: 'time', winner: 'white' });
    expect(timeOut(chess, 'white')).toEqual({ kind: 'draw', reason: 'time' });
  });
});

/** The bot's times over games of random moves in which it is Black and always has `left`. */
function meanTime(control: 'ten' | 'bullet', left: number): number {
  const random = seededRandom(7);
  let sum = 0;
  let count = 0;
  for (let game = 0; game < 10; game++) {
    const chess = new Chess();
    let takenOn: Square | undefined;
    for (let ply = 0; ply < 80 && !chess.isGameOver(); ply++) {
      const moves = chess.moves();
      const san = moves[Math.floor(random() * moves.length)] ?? '';
      const to = /[a-h][1-8]/.exec(san.replace(/=.*/, '').slice(-4))?.[0];
      if (chess.turn() === 'b') {
        sum += botThinkingTime({ chess, ply, to, takenOn }, control, left, random);
        count++;
      }
      const move = chess.move(san);
      takenOn = move.captured ? move.to : undefined;
    }
  }
  return sum / count;
}

describe('the time the bot takes', () => {
  it('is about 5 seconds at ten minutes and about 1.2 in bullet', { timeout: 30_000 }, () => {
    expect(meanTime('ten', 600_000)).toBeGreaterThan(4000);
    expect(meanTime('ten', 600_000)).toBeLessThan(6000);
    expect(meanTime('bullet', 60_000)).toBeGreaterThan(1000);
    expect(meanTime('bullet', 60_000)).toBeLessThan(1450);
  });

  it('is shorter for a recapture and for the only move, longer when there is much to take', () => {
    const time = (fen: string, to: Square, takenOn?: Square) =>
      botThinkingTime({ chess: new Chess(fen), ply: 40, to, takenOn }, 'ten', 600_000, () => 0.5);
    const quiet = '4k3/pppp4/8/8/8/8/PPPP4/4K3 b - - 0 20';
    expect(time(quiet, 'a6', 'a6')).toBeLessThan(time(quiet, 'a6', 'b5') / 2);
    const sharp = 'r3k3/8/8/1P1P1P2/2q1n3/1P1P4/8/4K3 b - - 0 20';
    expect(time(sharp, 'a1')).toBeGreaterThan(time(quiet, 'a6'));
    const only = '7k/8/8/8/8/8/1R6/K5R1 b - - 0 40';
    expect(new Chess(only).moves()).toEqual(['Kh7']);
    expect(time(only, 'h7')).toBeLessThan(2000);
  });

  it('gets short when the time runs out, and the bot can still lose on time', () => {
    expect(meanTime('bullet', 6000)).toBeLessThan(500);
    let left = 60_000;
    let moves = 0;
    const random = seededRandom(3);
    const quiet = new Chess('4k3/pppp4/8/8/8/8/PPPP4/4K3 b - - 0 30');
    while (left > 0 && moves < 500) {
      left -= botThinkingTime({ chess: quiet, ply: 40, to: 'a6', takenOn: undefined }, 'bullet', left, random);
      moves++;
    }
    expect(moves).toBeGreaterThan(50);
    expect(moves).toBeLessThan(110);
  });
});

describe('the moment of the bot’s move', () => {
  const turn = { since: 1000, left: 10_000, plan: 1200, searched: 100, wasHidden: false, searchLimit: 1500 };

  it('is the planned one, or later when the search took longer', () => {
    expect(botMoment(turn)).toEqual({ at: 2200, flag: false });
    expect(botMoment({ ...turn, searched: 3000 })).toEqual({ at: 4000, flag: false });
  });

  it('is the fall of the flag when the time is up first', () => {
    expect(botMoment({ ...turn, left: 1200 })).toEqual({ at: 2200, flag: true });
    expect(botMoment({ ...turn, left: 900, searched: 5000 })).toEqual({ at: 1900, flag: true });
    // Its clock does not run before the second move.
    expect(botMoment({ ...turn, left: undefined, searched: 99_000 })).toEqual({ at: 100_000, flag: false });
  });

  it('does not charge the bot for a page that slept', () => {
    expect(botMoment({ ...turn, searched: 25_000, wasHidden: true })).toEqual({ at: 2500, flag: false });
  });
});
