// Counts how often players of 800 to 1200 make the mistakes of our traps, in the open Lichess
// database (CC0). This is how the 16 traps of docs/PLAN.md were chosen.
//
//   npm run count:traps -- --fetch 900              download the first 900 MB of the month
//   npm run count:traps                             every trap file, over those games: about two minutes
//   npm run count:traps -- --trap italian-ng5       one trap, with every mistake
//   npm run count:traps -- --lines lines.txt        other lines, one per row: "1.e4 e5 2.d4 Nc6 3.d5 Nd4?"
//
// Of every game only the two ratings, the speed, the result and the first 24 half-moves are kept,
// in the git-ignored cache folder: no names, no links. Bullet games are left out.

import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createZstdDecompress } from 'node:zlib';
import { Chess } from 'chess.js';
import { compareLadder } from '../shared/ladder.ts';
import { parseMovetext } from '../shared/movetext.ts';
import type { TrapFile } from '../shared/trap-types.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MONTH = '2026-11';
const URL_OF_MONTH = `https://database.lichess.org/standard/lichess_db_standard_rated_${MONTH}.pgn.zst`;
const GAMES_FILE = join(ROOT, '.cache', 'lichess', `openings-${MONTH}.txt`);
const RATING = { min: 800, max: 1200 };
const HALF_MOVES = 24;

const { values } = parseArgs({
  options: {
    fetch: { type: 'string' },
    trap: { type: 'string' },
    lines: { type: 'string' },
    games: { type: 'string', default: GAMES_FILE },
  },
});

const rated = (rating: number) => rating >= RATING.min && rating <= RATING.max;

async function fetchGames(megabytes: number): Promise<void> {
  if (!(megabytes > 0)) throw new Error('--fetch needs a number of megabytes');
  mkdirSync(dirname(GAMES_FILE), { recursive: true });
  const response = await fetch(URL_OF_MONTH, { headers: { Range: `bytes=0-${megabytes * 1_000_000 - 1}` } });
  if (response.status !== 206 || !response.body) throw new Error(`Lichess answered ${response.status}`);
  const text = Readable.fromWeb(response.body).pipe(createZstdDecompress());
  const out = createWriteStream(GAMES_FILE);
  let white = 0;
  let black = 0;
  let speed = '';
  let result = '';
  let kept = 0;
  const rows = createInterface({ input: text, crlfDelay: Infinity });
  const closed = new Promise<void>((resolve) => rows.on('close', resolve));
  // A part of the archive ends in the middle of a frame; what came before it is good.
  text.on('error', () => rows.close());
  rows.on('line', (row) => {
    if (row.startsWith('[WhiteElo ')) white = Number(row.slice(11, -2));
    else if (row.startsWith('[BlackElo ')) black = Number(row.slice(11, -2));
    else if (row.startsWith('[Event ')) speed = /Blitz|Rapid|Classical/.exec(row)?.[0]?.charAt(0).toLowerCase() ?? '';
    else if (row.startsWith('[Result ')) result = row.slice(9, -2);
    else if (row.startsWith('1') && speed && (rated(white) || rated(black))) {
      const moves = row
        .slice(0, 3500)
        .replace(/\{[^}]*\}|\{[^}]*$/g, '')
        .replace(/\d+\.+|[?!]/g, '')
        .trim()
        .split(/\s+/)
        .filter((move) => !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(move))
        .slice(0, HALF_MOVES);
      if (moves.length < 4) return;
      kept++;
      out.write(`${white} ${black} ${speed} ${result} ${moves.join(' ')}\n`);
    }
  });
  rows.on('error', () => rows.close());
  await closed;
  await new Promise<void>((resolve) => out.end(resolve));
  console.log(`${kept} games written to ${GAMES_FILE}`);
}

interface Mistake {
  owner: string;
  text: string;
  /** The position before the mistake, without the move counters. */
  position: string;
  san: string;
  reached: number;
  made: number;
}

const positionOf = (chess: Chess) => chess.fen().split(' ', 4).join(' ');

/** The pawns that never moved, the castling rights and the number of pieces: none of them can grow in a game. */
function shapeOf(position: string): { home: boolean[]; rights: string; pieces: number } {
  const [board = '', , rights = '-'] = position.split(' ');
  const rows = board.split('/').map((row) => row.replace(/\d/g, (empty) => '.'.repeat(Number(empty))));
  const home = [...(rows[1] ?? '')].map((piece) => piece === 'p').concat([...(rows[6] ?? '')].map((piece) => piece === 'P'));
  return { home, rights: rights.replace('-', ''), pieces: board.replace(/[^a-z]/gi, '').length };
}

const plain = (san: string) => san.replace(/[+#?!]/g, '');

/** The mistake of a line: the first move of the opponent marked "?" or "??", or else its last move. */
function mistakeOf(owner: string, moves: string, player?: 'white' | 'black'): Mistake {
  const parsed = parseMovetext(moves);
  const marked = parsed.findIndex(
    (move, index) => /^\?+$/.test(move.mark ?? '') && (index % 2 === 0 ? 'white' : 'black') !== player,
  );
  const at = marked >= 0 ? marked : parsed.length - 1;
  const chess = new Chess();
  for (const move of parsed.slice(0, at)) chess.move(move.san);
  const san = parsed[at]?.san ?? '';
  const position = positionOf(chess);
  chess.move(san);
  return { owner, text: `${moves.split(/(?<=\?)\s/)[0] ?? moves}`, position, san: plain(san), reached: 0, made: 0 };
}

function readMistakes(): Mistake[] {
  if (values.lines) {
    return readFileSync(values.lines, 'utf8')
      .split(/\r?\n/)
      .filter((row) => row.trim())
      .map((row) => mistakeOf(row.trim(), row.trim()));
  }
  const folder = join(ROOT, 'content', 'traps');
  const traps = readdirSync(folder)
    .map((file) => JSON.parse(readFileSync(join(folder, file), 'utf8')) as TrapFile)
    .filter((trap) => trap.kind === 'trap' && (!values.trap || trap.id === values.trap))
    .sort(compareLadder);
  if (traps.length === 0) throw new Error(`No trap "${values.trap}"`);
  const found = new Map<string, Mistake>();
  for (const trap of traps) {
    for (const line of trap.lines) {
      if (line.tag !== 'trap') continue;
      const mistake = mistakeOf(trap.id, line.moves, trap.side);
      const key = `${trap.id}|${mistake.position}|${mistake.san}`;
      if (!found.has(key)) found.set(key, mistake);
    }
  }
  return [...found.values()];
}

async function count(): Promise<void> {
  const file = values.games;
  if (!existsSync(file)) throw new Error(`No games in ${file}: run with --fetch 900 first`);
  const mistakes = readMistakes();
  const wanted = new Map<string, Mistake[]>();
  for (const mistake of mistakes) wanted.set(mistake.position, [...(wanted.get(mistake.position) ?? []), mistake]);

  // A game is left as soon as none of the wanted positions can come any more.
  const shapes = [...wanted.keys()].map(shapeOf);
  const alive = (position: string): boolean => {
    const { home, rights, pieces } = shapeOf(position);
    return shapes.some(
      (shape) =>
        shape.pieces <= pieces &&
        shape.home.every((pawn, file) => !pawn || home[file]) &&
        [...shape.rights].every((right) => rights.includes(right)),
    );
  };

  // Openings repeat: every position and move is played once.
  const start = positionOf(new Chess());
  const next = new Map<string, string | null>();
  const after = (position: string, san: string): string | null => {
    const key = `${position}|${san}`;
    let result = next.get(key);
    if (result === undefined) {
      try {
        const chess = new Chess(`${position} 0 1`);
        chess.move(san);
        const reached = positionOf(chess);
        result = alive(reached) ? reached : null;
      } catch {
        result = null;
      }
      next.set(key, result);
    }
    return result;
  };

  let games = 0;
  const plies = 20;
  for await (const row of createInterface({ input: createReadStream(file), crlfDelay: Infinity })) {
    const parts = row.split(' ');
    if (parts.length < 8) continue;
    games++;
    const ratings = [Number(parts[0]), Number(parts[1])];
    let position: string | null = start;
    for (let ply = 0; ply < plies && position; ply++) {
      const san: string | undefined = parts[4 + ply];
      if (!san) break;
      if (rated(ratings[ply % 2] ?? 0)) {
        for (const mistake of wanted.get(position) ?? []) {
          mistake.reached++;
          if (plain(san) === mistake.san) mistake.made++;
        }
      }
      position = after(position, san);
    }
  }

  console.log(`${games} games with a player rated ${RATING.min} to ${RATING.max}; moves of these players only\n`);
  const per10k = (made: number) => ((made * 10_000) / games).toFixed(1).padStart(6);
  if (values.trap || values.lines) {
    for (const { text, made, reached } of mistakes) {
      const share = reached > 0 ? Math.round((100 * made) / reached) : 0;
      console.log(`${per10k(made)} per 10,000  ${String(made).padStart(5)} of ${String(reached).padStart(6)} (${share}%)  ${text}`);
    }
    return;
  }
  const totals = new Map<string, number>();
  for (const { owner, made } of mistakes) totals.set(owner, (totals.get(owner) ?? 0) + made);
  for (const [owner, made] of [...totals].sort((a, b) => b[1] - a[1])) {
    console.log(`${per10k(made)} per 10,000  ${String(made).padStart(5)}  ${owner}`);
  }
}

if (values.fetch) await fetchGames(Number(values.fetch));
else await count();
