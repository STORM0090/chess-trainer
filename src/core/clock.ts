// The clocks of a game against the bot: what each time control allows, how time is counted, when
// a flag falls and how long the bot takes for a move. Pure functions: the time comes from outside.

import type { Chess, Square } from 'chess.js';
import type { GameEnd } from './bot-game';
import type { Color } from './chess-helpers';
import type { TimeControl } from './progress';

export interface TimeRules {
  /** Time of each side for the whole game; undefined without clocks. */
  start: number | undefined;
  /** Take-back and hints. */
  help: boolean;
  /** One move made ahead, while the bot thinks. */
  premove: boolean;
  /** The ШВУ checklist may be shown, if the player has it switched on. */
  checklist: boolean;
  /** The result moves the bot level. The levels were calibrated without a clock. */
  rated: boolean;
}

export const TIME_RULES: Record<TimeControl, TimeRules> = {
  none: { start: undefined, help: true, premove: false, checklist: true, rated: true },
  ten: { start: 600_000, help: false, premove: false, checklist: true, rated: true },
  bullet: { start: 60_000, help: false, premove: true, checklist: false, rated: false },
};

/**
 * Two clocks. The time of the running side is counted from a moment, not in ticks: a page that
 * was asleep in the background shows the right time when it wakes up.
 */
export interface Clocks {
  left: Record<Color, number>;
  running: Color | undefined;
  /** When `running` started to run, by the clock of the device. */
  since: number;
}

export function newClocks(control: TimeControl): Clocks | undefined {
  const { start } = TIME_RULES[control];
  return start === undefined ? undefined : { left: { white: start, black: start }, running: undefined, since: 0 };
}

/** Milliseconds a side has at the moment `now`; never below 0. */
export function timeLeft(clocks: Clocks, side: Color, now: number): number {
  // The clock of the device may be set back during a game.
  const used = clocks.running === side ? Math.max(0, now - clocks.since) : 0;
  return Math.max(0, clocks.left[side] - used);
}

/** The time used so far is taken off, and from `at` on the clock of `side` runs, or none. */
export function switchClocks(clocks: Clocks, side: Color | undefined, at: number): Clocks {
  return { left: { white: timeLeft(clocks, 'white', at), black: timeLeft(clocks, 'black', at) }, running: side, since: at };
}

/** The clocks run from the second move of White: the first move of each side is free. */
export const FREE_PLIES = 2;

/** A king alone, or with one knight or one bishop, cannot mate. */
export function canMate(chess: Chess, side: Color): boolean {
  const own = chess
    .board()
    .flat()
    .filter((piece) => piece && piece.type !== 'k' && piece.color === (side === 'white' ? 'w' : 'b'));
  return own.length > 1 || (own.length === 1 && own[0]?.type !== 'n' && own[0]?.type !== 'b');
}

/** The end of the game when the time of `loser` is up. */
export function timeOut(chess: Chess, loser: Color): GameEnd {
  const winner = loser === 'white' ? 'black' : 'white';
  return canMate(chess, winner) ? { kind: 'time', winner } : { kind: 'draw', reason: 'time' };
}

/** "9:59"; in the last ten seconds with tenths: "0:09.4". */
export function clockText(ms: number): string {
  if (ms < 10_000) {
    const tenths = Math.floor(ms / 100);
    return `0:0${Math.floor(tenths / 10)}.${tenths % 10}`;
  }
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** What the bot takes for an ordinary move, and the least for any. */
const BOT_PACE: Record<Exclude<TimeControl, 'none'>, { usual: number; least: number }> = {
  ten: { usual: 5000, least: 650 },
  bullet: { usual: 1200, least: 250 },
};
/** The bot reckons with so many more moves: with little time left it hurries. */
const MOVES_AHEAD = 12;
/** The first moves of a game come faster. */
const OPENING_PLIES = 10;

export interface BotMove {
  /** The position before the move. */
  chess: Chess;
  /** Moves of both sides so far. */
  ply: number;
  /** Where the bot's move goes. */
  to: string | undefined;
  /** Where the player has just taken something. */
  takenOn: Square | undefined;
}

/**
 * How long the bot thinks about a move: less for a recapture, for the only legal move and in the
 * opening, more when there is much to take, hurried when its time runs out.
 */
export function botThinkingTime(
  { chess, ply, to, takenOn }: BotMove,
  control: Exclude<TimeControl, 'none'>,
  left: number,
  random: () => number,
): number {
  const { usual, least } = BOT_PACE[control];
  const legal = chess.moves();
  const captures = legal.filter((san) => san.includes('x')).length;
  const factor =
    legal.length === 1
      ? 0.3
      : takenOn !== undefined && takenOn === to
        ? 0.35
        : ply < OPENING_PLIES
          ? 0.6
          : captures >= 4
            ? 1.3
            : 1;
  // Most moves come faster than usual, a few take much longer; the mean is 1.
  const spread = 0.4 + 1.8 * random() ** 2;
  return Math.max(least, Math.min(usual * factor * spread, left / MOVES_AHEAD));
}

export interface BotTurn {
  /** When the bot's turn began. */
  since: number;
  /** The bot's time then; undefined while its clock does not run. */
  left: number | undefined;
  /** How long it means to think. */
  plan: number;
  /** How long the search took by the clock of the device. */
  searched: number;
  /** The page was in the background during the search. */
  wasHidden: boolean;
  /** The longest time one search may take. */
  searchLimit: number;
}

/**
 * When the bot moves, or when its flag falls. Never sooner than the search really took. A page in the
 * background stands still, and the search with it: then the bot is charged the limit of a search at
 * most, and the rest of that time is the player's.
 */
export function botMoment({ since, left, plan, searched, wasHidden, searchLimit }: BotTurn): { at: number; flag: boolean } {
  const spent = Math.max(plan, wasHidden ? Math.min(searched, searchLimit) : searched);
  return left !== undefined && spent >= left ? { at: since + left, flag: true } : { at: since + spent, flag: false };
}
