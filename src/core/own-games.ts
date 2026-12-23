// Exercises from the player's own games. A PGN text is read on the device, the engine looks
// at the player's moves, and positions where one move was clearly best and the player chose
// another become exercises. Pure functions; the engine is passed in.
//
// Privacy: nothing about a game is kept except positions and moves. No names, no dates, no
// links: the names and dates in the PGN are used only on the import screen, to ask which side
// the player had and to take the newest games first, and are gone when the run starts.

import { Chess } from 'chess.js';
import type { PuzzleEntry } from '../../shared/puzzle-types.ts';
import type { Analyse, Candidate } from '../../shared/bot/policy.ts';
import { fnv1a } from '../../shared/position-key.ts';
import { isOwnId } from './tactics';

export { isOwnId };

/** An exercise made from a game of the player. It is solved like a puzzle. */
export interface OwnExercise {
  /** "own" and eight hex digits: a hash of the position and the best move. */
  id: string;
  /** The position before the opponent's last move, so the exercise starts with that move. */
  fen: string;
  /** Two moves in UCI notation: the opponent's move, then the best move. */
  moves: string;
  /** What the player played in the game, in SAN, to show after the exercise. */
  played: string;
  /** Centipawns the played move gave up against the best one (capped). */
  loss: number;
  addedAt: number;
}

export type Side = 'white' | 'black';

export interface ReadGame {
  white: string;
  black: string;
  /** Moves in SAN. */
  moves: string[];
  /** "YYYY.MM.DD HH:MM:SS" when the tags have it, else empty. Only to take the newest games first. */
  date: string;
}

/** A larger text than this is not a month of games, and reading it would take minutes. */
export const MAX_PGN_CHARS = 10_000_000;

const TAG_LINE = /^\s*\[(\w+)\s+"/;
/** The next tag. A quote inside the value is allowed unless it closes the tag. */
const TAG = /\s*\[(\w+)\s+"((?:[^"\\\n]|\\.|"(?!\s*\]))*)"\s*\]/y;

/**
 * Splits a text with several PGN games into single games, line by line. A game ends where
 * the tags of the next one start, with or without a blank line between, or where move 1
 * comes again when there are no tags. Comments may hold brackets and blank lines.
 */
export function splitPgn(text: string): string[] {
  const games: string[] = [];
  let lines: string[] = [];
  let tags = new Set<string>();
  let hasMoves = false;
  let inComment = false;
  let depth = 0;
  const flush = () => {
    const game = lines.join('\n').trim();
    if (game !== '') games.push(game);
    lines = [];
    tags = new Set();
    hasMoves = false;
    inComment = false;
    depth = 0;
  };
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const tag = TAG_LINE.exec(line)?.[1];
    // "Event" opens a game even when a broken one before it never closed its comment.
    if (tag !== undefined && (!inComment || tag === 'Event')) {
      if (hasMoves || tags.has(tag)) flush();
      tags.add(tag);
      lines.push(line);
      continue;
    }
    if (hasMoves && !inComment && depth === 0 && /^\s*1\.(?!\.)/.test(line)) flush();
    lines.push(line);
    for (const char of line) {
      if (inComment) inComment = char !== '}';
      else if (char === '{') inComment = true;
      else if (char === ';') break;
      else if (char !== ' ' && char !== '\t') hasMoves = true;
      if (inComment) continue;
      if (char === '(') depth++;
      else if (char === ')') depth = Math.max(0, depth - 1);
    }
  }
  flush();
  return games;
}

/** The tags at the top of a game and the move text after them. */
function readTags(pgn: string): { tags: Map<string, string>; moveText: string } {
  const tags = new Map<string, string>();
  let rest = pgn.trimStart();
  while (TAG_LINE.test(rest)) {
    TAG.lastIndex = 0;
    const tag = TAG.exec(rest);
    if (tag) tags.set(tag[1] ?? '', (tag[2] ?? '').replace(/\\(.)/g, '$1'));
    // A broken tag costs its line, not the game.
    rest = rest.slice(tag ? tag[0].length : /^.*/.exec(rest)?.[0].length).trimStart();
  }
  return { tags, moveText: rest };
}

const START_FEN = new Chess().fen();

/**
 * Reads one game. Returns `undefined` for anything that is not a standard game from the
 * usual starting position (variants, set-up positions, broken move text, no moves).
 */
export function readGame(pgn: string): ReadGame | undefined {
  const { tags, moveText } = readTags(pgn.replace(/^\uFEFF/, ''));
  const fen = tags.get('FEN');
  if (fen === undefined ? tags.get('SetUp') === '1' : fen !== START_FEN) return undefined;
  const variant = tags.get('Variant');
  if (variant !== undefined && !/^(standard|chess)$/i.test(variant)) return undefined;
  const chess = new Chess();
  try {
    chess.loadPgn(moveText);
  } catch {
    return undefined;
  }
  // Tags this reader did not take (a tag after the moves, say) must not move the start.
  if (chess.getHeaders().FEN !== undefined) return undefined;
  const moves = chess.history();
  if (moves.length < 2) return undefined;
  const day = [tags.get('UTCDate'), tags.get('EndDate'), tags.get('Date')].find((value) => /^\d{4}\.\d\d\.\d\d$/.test(value ?? ''));
  const time = [tags.get('UTCTime'), tags.get('EndTime')].find((value) => /^\d\d:\d\d:\d\d/.test(value ?? ''));
  return {
    white: (tags.get('White') ?? '').trim(),
    black: (tags.get('Black') ?? '').trim(),
    moves,
    date: day === undefined ? '' : `${day} ${time?.slice(0, 8) ?? ''}`.trim(),
  };
}

export interface ReadOptions {
  onProgress?: (done: number, total: number) => void;
  isAlive?: () => boolean;
}

/** Long work gives the screen a turn this often. */
const SLICE_MS = 30;

/**
 * Reads a whole text, the newest games first (games without a date keep the order of the
 * text, after the others). A month can be hundreds of games, so the screen gets a turn in
 * between. Resolves to `undefined` when it is no longer wanted.
 */
export async function readGames(
  text: string,
  { onProgress, isAlive = () => true }: ReadOptions = {},
): Promise<{ games: ReadGame[]; skipped: number } | undefined> {
  const parts = splitPgn(text);
  const games: ReadGame[] = [];
  let since = performance.now();
  for (const [index, part] of parts.entries()) {
    const game = readGame(part);
    if (game) games.push(game);
    if (performance.now() - since > SLICE_MS) {
      onProgress?.(index + 1, parts.length);
      await new Promise((resolve) => setTimeout(resolve));
      if (!isAlive()) return undefined;
      since = performance.now();
    }
  }
  const skipped = parts.length - games.length;
  games.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
  return { games, skipped };
}

/** chess.com names are the same in any case ("Me_X" and "me_x" are one account). */
export function playerKey(name: string): string {
  return name.toLowerCase();
}

export interface PlayerName {
  key: string;
  /** As written in the newest game. */
  name: string;
  /** In how many games. */
  games: number;
}

/** Who plays in these games, the most frequent first. Games without names add nobody. */
export function playerNames(games: ReadGame[]): PlayerName[] {
  const names = new Map<string, PlayerName>();
  for (const game of games) {
    for (const name of new Set([game.white, game.black].filter((name) => name !== '' && name !== '?'))) {
      const key = playerKey(name);
      const known = names.get(key);
      if (known) known.games++;
      else names.set(key, { key, name, games: 1 });
    }
  }
  return [...names.values()].sort((a, b) => b.games - a.games);
}

/**
 * The name that is surely the player: in more than half of several games and more often than
 * anybody else. Otherwise `undefined`: a wrong guess would show the opponent's mistakes as
 * the player's own, so the player has to say.
 */
export function likelyPlayer(names: PlayerName[], games: number): string | undefined {
  const [first, second] = names;
  if (!first || games < 2 || first.games * 2 <= games || first.games === second?.games) return undefined;
  return first.key;
}

/** A game as the analysis needs it: the names are gone. */
export interface PlayerGame {
  moves: string[];
  side: Side;
}

/** The games of one player with the side they had. Games without that name are left out. */
export function gamesOf(games: ReadGame[], key: string): PlayerGame[] {
  return games.flatMap(({ white, black, moves }): PlayerGame[] =>
    playerKey(white) === key ? [{ moves, side: 'white' }] : playerKey(black) === key ? [{ moves, side: 'black' }] : [],
  );
}

/** A game in the list to choose one for the review. The opponent is shown there and nowhere else. */
export interface GameChoice extends PlayerGame {
  opponent: string;
  /** "DD.MM.YYYY", or empty. */
  date: string;
}

/** The games of the chosen player (a name key, or a colour when the games have no names). */
export function gameChoices(games: ReadGame[], who: string, byColour: boolean): GameChoice[] {
  return games.flatMap(({ white, black, moves, date }): GameChoice[] => {
    const side = byColour ? (who as Side) : playerKey(white) === who ? 'white' : playerKey(black) === who ? 'black' : undefined;
    if (side === undefined) return [];
    const name = side === 'white' ? black : white;
    return [{ moves, side, opponent: name === '?' ? '' : name, date: date.slice(0, 10).split('.').reverse().join('.') }];
  });
}

/** Eight hex digits. */
const hash = (text: string): string => fnv1a(text).toString(16).padStart(8, '0');

export interface MiningRules {
  /** Engine nodes per search. */
  nodes: number;
  /** The played move must give up at least this much. */
  minLoss: number;
  /** The best move must be better than the second best by at least this much. */
  minGap: number;
  /** Positions where the player is already lost by more than this are skipped. */
  lostBelow: number;
  /** Positions where even the second-best move wins by more than this are skipped. */
  wonAbove: number;
  /** A position that passed is searched again with this many nodes and must pass again. */
  verifyNodes: number;
  /** The longest time for that second search, for a slow or hot phone. */
  verifyMs: number;
}

export const MINING_RULES: MiningRules = {
  nodes: 30_000,
  minLoss: 150,
  minGap: 120,
  lostBelow: -300,
  wonAbove: 500,
  verifyNodes: 400_000,
  verifyMs: 6_000,
};

/** More exercises than this are not kept; a progress file with more is refused. */
export const MAX_OWN = 5000;
const CAP = 2000;
const cap = (cp: number) => Math.max(-CAP, Math.min(CAP, cp));

/**
 * One move is clearly best, and the game is neither lost already nor won by any reasonable
 * move. With one legal move there is no second line, and nothing to learn either.
 */
function hasOneAnswer([best, second]: Candidate[], rules: MiningRules): boolean {
  if (!best || !second) return false;
  if (cap(best.cp) < rules.lostBelow || cap(second.cp) > rules.wonAbove) return false;
  return cap(best.cp) - cap(second.cp) >= rules.minGap;
}

/**
 * The positions of one game worth an exercise: the player's move gave up at least
 * `minLoss`, one move was clearly best, and the game was neither lost already nor won by
 * any reasonable move. The short search finds the candidates; a longer one has to agree, or
 * the exercise would teach a move that only looked best. The first move of a game is never an exercise (it has no opponent
 * move before it).
 */
export async function mineGame(
  moves: string[],
  player: Side,
  analyse: Analyse,
  now: number,
  rules: MiningRules = MINING_RULES,
  onProgress?: (done: number, total: number) => void,
  isAlive: () => boolean = () => true,
): Promise<OwnExercise[]> {
  const chess = new Chess();
  const own = player === 'white' ? 0 : 1;
  const total = moves.filter((_, ply) => ply % 2 === own && ply > 0).length;
  const found: OwnExercise[] = [];
  let done = 0;
  let previousFen = chess.fen();
  let previousUci = '';
  for (let ply = 0; ply < moves.length; ply++) {
    const san = moves[ply] ?? '';
    if (ply % 2 !== own || ply === 0) {
      previousFen = chess.fen();
      const move = chess.move(san);
      previousUci = `${move.from}${move.to}${move.promotion ?? ''}`;
      continue;
    }
    if (!isAlive()) throw new Error('The analysis was stopped');
    const fen = chess.fen();
    const lines = await analyse(fen, { nodes: rules.nodes, multipv: 2 });
    const [best] = lines;
    const played = chess.move(san);
    const playedUci = `${played.from}${played.to}${played.promotion ?? ''}`;
    done++;
    onProgress?.(done, total);
    if (!best || best.uci === playedUci || !hasOneAnswer(lines, rules)) continue;
    let after = CAP;
    if (!chess.isCheckmate()) {
      if (chess.isDraw() || chess.isStalemate()) after = 0;
      else {
        if (!isAlive()) throw new Error('The analysis was stopped');
        const [reply] = await analyse(chess.fen(), { nodes: rules.nodes, multipv: 1 });
        after = -cap(reply?.cp ?? 0);
      }
    }
    const loss = cap(best.cp) - after;
    if (loss < rules.minLoss) continue;
    if (!isAlive()) throw new Error('The analysis was stopped');
    const deep = await analyse(fen, { nodes: rules.verifyNodes, multipv: 2, movetime: rules.verifyMs });
    if (deep[0]?.uci !== best.uci || !hasOneAnswer(deep, rules)) continue;
    found.push({
      id: `own${hash(`${fen.split(' ').slice(0, 4).join(' ')}|${best.uci}`)}`,
      fen: previousFen,
      moves: `${previousUci} ${best.uci}`,
      played: played.san,
      loss,
      addedAt: now,
    });
  }
  return found;
}

/** The exercise in the shape the puzzle drill takes. It belongs to no theme and has no rating. */
export function ownEntry(exercise: OwnExercise): PuzzleEntry {
  return { id: exercise.id, fen: exercise.fen, moves: exercise.moves, rating: 0, themes: [] };
}

/**
 * Checks a stored or imported exercise by playing it: a legal position and two legal moves.
 * The position after each move is checked too: chess.js lets a king be taken.
 */
export function isValidExercise(value: OwnExercise): boolean {
  if (!isOwnId(value.id)) return false;
  const moves = value.moves.split(' ');
  if (moves.length !== 2) return false;
  try {
    const chess = new Chess(value.fen);
    for (const uci of moves) {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return false;
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      new Chess(chess.fen());
    }
    return true;
  } catch {
    return false;
  }
}
