import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Analyse, Candidate } from '../shared/bot/policy.ts';
import {
  gamesOf,
  isOwnId,
  isValidExercise,
  likelyPlayer,
  mineGame,
  ownEntry,
  playerNames,
  readGame,
  readGames,
  splitPgn,
} from '../src/core/own-games';
import { compilePuzzle } from '../src/core/puzzle-model';
import { chesscomFile, chesscomGame, MATED, MISSED_MATE } from './fixtures/chesscom.ts';

// Made-up names: nothing here comes from a real game.
const GAME_A = `[Event "Live Chess"]
[Site "Chess.com"]
[White "alpha"]
[Black "beta"]
[Result "1-0"]

1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57.1]} 2. Qh5 {[%clk 0:09:50]} 2... Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`;
const GAME_B = `[Event "Live Chess"]
[White "gamma"]
[Black "alpha"]
[Result "0-1"]

1. f3 e5 2. g4 Qh4# 0-1`;

const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const position = (moves: string[]) => {
  const chess = new Chess();
  for (const san of moves) chess.move(san);
  return key(chess.fen());
};
function engine(table: Record<string, Candidate[]>): Analyse {
  return async (fen, { multipv }) => (table[key(fen)] ?? [{ uci: 'a2a3', cp: 0 }, { uci: 'a2a4', cp: 0 }]).slice(0, multipv);
}

describe('reading PGN', () => {
  it('splits a text into games and reads moves through clock comments', () => {
    const games = splitPgn(`${GAME_A}\n\n${GAME_B}\n`);
    expect(games).toHaveLength(2);
    expect(readGame(games[0] ?? '')).toEqual({
      white: 'alpha',
      black: 'beta',
      moves: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'],
      date: '',
    });
    expect(readGame(games[1] ?? '')?.moves).toEqual(['f3', 'e5', 'g4', 'Qh4#']);
    expect(splitPgn('')).toEqual([]);
    expect(splitPgn(GAME_A.replace(/\n/g, '\r\n'))).toHaveLength(1);
  });

  it('reads move text without tags', () => {
    expect(readGame('1. e4 e5 2. Nf3 Nc6')?.moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
  });

  it('refuses broken games, variants and set-up positions', () => {
    expect(readGame('1. e4 e5 2. Ke3')).toBeUndefined();
    expect(readGame('hello')).toBeUndefined();
    expect(readGame('[Variant "Chess960"]\n\n1. e4 e5')).toBeUndefined();
    expect(readGame('[SetUp "1"]\n[FEN "8/8/8/8/8/8/4K3/4k3 w - - 0 1"]\n\n1. Kd3')).toBeUndefined();
    expect(readGame('1. e4')).toBeUndefined();
  });

});

describe('files from chess.com', () => {
  const mine = (day: number, change = {}) => chesscomGame({ white: 'alpha', black: `rival${day}`, moves: MATED, day, ...change });

  it('reads the whole tag block, clocks and black move numbers', () => {
    expect(readGame(mine(7))).toEqual({ white: 'alpha', black: 'rival7', moves: MATED, date: '2026.11.07 18:03:11' });
  });

  it.each([
    ['Windows line ends and a byte order mark', (text: string) => `\uFEFF${text.replace(/\n/g, '\r\n')}`],
    ['no blank line between the games', (text: string) => text.replace(/\n\n\[/g, '\n[')],
    ['three blank lines between the games', (text: string) => text.replace(/\n\n\[/g, '\n\n\n\n[')],
    ['a comment with a blank line and a bracket', (text: string) => text.replace('{[%clk 0:09:50.3]}', '{a note\n\n[White "nobody"]\n}')],
    ['every game on one line, as some apps paste it', (text: string) => text.replace(/\n(?!\n?\[Event)/g, ' ')],
    ['a tag that is never closed', (text: string) => text.replace('[ECO "C20"]', '[ECO "C20]')],
    ['a comment before the first move', (text: string) => text.replace(/\n\n1\. /g, '\n\n{A comment}\n1. ')],
    ['quotes in a tag', (text: string) => text.replace('Live Chess', 'The "Big" \\"Cup\\"')],
  ])('reads a file with %s', async (_, change) => {
    const read = await readGames(change(chesscomFile([mine(1), mine(2), mine(3)])));
    expect(read?.skipped).toBe(0);
    expect(read?.games.map((game) => [game.white, game.black, game.moves.length])).toEqual([
      ['alpha', 'rival3', 7],
      ['alpha', 'rival2', 7],
      ['alpha', 'rival1', 7],
    ]);
  });

  it('skips what is not a standard game and keeps its neighbours', async () => {
    const broken = mine(2).replace('Bc4', 'Bc9');
    const unclosed = mine(3).replace(/\}/g, '');
    const read = await readGames(
      chesscomFile([
        mine(1),
        broken,
        unclosed,
        mine(4, { moves: [], result: '0-1' }),
        mine(5, { moves: ['e4'] }),
        mine(6, { tags: { Variant: 'Chess960', SetUp: '1', FEN: 'bnrqkrnb/pppppppp/8/8/8/8/PPPPPPPP/BNRQKRNB w KQkq - 0 1' } }),
        mine(7, { tags: { Variant: 'Crazyhouse' } }),
        mine(8, { tags: { Variant: 'King of the Hill' } }),
        mine(9, { tags: { SetUp: '1', FEN: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1' } }),
        mine(10),
      ]),
    );
    expect(read?.games.map((game) => game.black)).toEqual(['rival10', 'rival1']);
    expect(read?.skipped).toBe(8);
  });

  it('reads several games without tags, also when a line starts with "1..."', async () => {
    const read = await readGames('1. e4 {a}\n1... e5 2. Nf3 (2. f4\n1. d4) 2... Nc6 *\n1. d4 d5 2. c4 *\n\n1. c4 c5');
    expect(read?.games.map((game) => game.moves)).toEqual([
      ['e4', 'e5', 'Nf3', 'Nc6'],
      ['d4', 'd5', 'c4'],
      ['c4', 'c5'],
    ]);
  });

  it('gives the newest games first, whatever the order of the file', async () => {
    const days = [12, 3, 28, 1];
    const read = await readGames(chesscomFile(days.map((day) => mine(day))));
    expect(read?.games.map((game) => game.black)).toEqual(['rival28', 'rival12', 'rival3', 'rival1']);
    const undated = days.map((day) => mine(day).replace(/\[(UTC|End)?(Date|Time) .*\n/g, ''));
    expect((await readGames(chesscomFile(undated)))?.games.map((game) => game.black)).toEqual(['rival12', 'rival3', 'rival28', 'rival1']);
  });

  it('reads hundreds of games with pauses, and stops when it is not wanted', async () => {
    const month = chesscomFile(Array.from({ length: 300 }, (_, index) => mine((index % 28) + 1)));
    const progress: number[] = [];
    const read = await readGames(month, { onProgress: (done) => progress.push(done) });
    expect(read?.games).toHaveLength(300);
    expect(progress.length).toBeGreaterThan(2);
    expect(await readGames(month, { isAlive: () => false })).toBeUndefined();
  });

  it('splits long runs of blank lines quickly', () => {
    const started = performance.now();
    expect(splitPgn(`${mine(1)}${'\n'.repeat(500_000)}${mine(2)}`)).toHaveLength(2);
    expect(performance.now() - started).toBeLessThan(2000);
  });
});

describe('who the player is', () => {
  const read = async (...games: [string, string][]) =>
    (await readGames(chesscomFile(games.map(([white, black]) => chesscomGame({ white, black, moves: MATED })))))?.games ?? [];

  it('is the most frequent name, in any case, with the right side in every game', async () => {
    const games = await read(['Alpha', 'b1'], ['b2', 'alpha'], ['ALPHA', 'b2'], ['x', 'y']);
    const names = playerNames(games);
    expect(names[0]).toEqual({ key: 'alpha', name: 'Alpha', games: 3 });
    expect(likelyPlayer(names, games.length)).toBe('alpha');
    // The game of two other people is left out.
    expect(gamesOf(games, 'alpha').map((game) => game.side)).toEqual(['white', 'black', 'white']);
    expect(Object.keys(gamesOf(games, 'alpha')[0] ?? {}).sort()).toEqual(['moves', 'side']);
  });

  it('is not guessed for one game, one opponent or a mixed file', async () => {
    for (const games of [
      await read(['alpha', 'beta']),
      await read(['alpha', 'beta'], ['beta', 'alpha']),
      await read(['alpha', 'b1'], ['alpha', 'b2'], ['c1', 'c2'], ['c3', 'c4']),
    ]) {
      expect(likelyPlayer(playerNames(games), games.length)).toBeUndefined();
    }
  });

  it('offers nobody when there are no names', () => {
    const games = [readGame('1. e4 e5'), readGame('[White "?"]\n[Black "?"]\n\n1. d4 d5')].filter((game) => game !== undefined);
    expect(games).toHaveLength(2);
    expect(playerNames(games)).toEqual([]);
  });
});

describe('mineGame', () => {
  // 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6?? 4.Qxf7#: Black (the player) had 3...Qe7.
  const moves = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
  const table: Record<string, Candidate[]> = {
    [position(moves.slice(0, 5))]: [
      { uci: 'd8e7', cp: -20 },
      { uci: 'g7g6', cp: -180 },
    ],
    [position(moves.slice(0, 6))]: [{ uci: 'h5f7', cp: 29_900 }],
  };

  it('makes an exercise where one move was clearly best and another was played', async () => {
    const progress: number[] = [];
    const found = await mineGame(moves, 'black', engine(table), 123, undefined, (done) => progress.push(done));
    expect(found).toHaveLength(1);
    const [exercise] = found;
    expect(exercise).toMatchObject({ moves: 'f1c4 d8e7', played: 'Nf6', addedAt: 123 });
    expect(exercise && isOwnId(exercise.id)).toBe(true);
    expect(exercise?.loss).toBeGreaterThan(1000);
    // The exercise starts with the opponent's move, like a puzzle, and holds no names.
    expect(key(exercise?.fen ?? '')).toBe(position(moves.slice(0, 4)));
    expect(Object.keys(exercise ?? {}).sort()).toEqual(['addedAt', 'fen', 'id', 'loss', 'moves', 'played']);
    expect(progress).toEqual([1, 2, 3]);
    const puzzle = compilePuzzle(ownEntry(exercise as never));
    expect(puzzle.side).toBe('black');
    expect(puzzle.line.steps.map((step) => step.san)).toEqual(['Bc4', 'Qe7']);
    expect(isValidExercise(exercise as never)).toBe(true);
  });

  it('is the same exercise when the same position comes up again', async () => {
    const first = await mineGame(moves, 'black', engine(table), 1);
    const again = await mineGame(moves, 'black', engine(table), 2);
    expect(again[0]?.id).toBe(first[0]?.id);
  });

  it('skips a position without a clearly best move, a lost one, a won one and a small slip', async () => {
    const before = position(moves.slice(0, 5));
    const after = position(moves.slice(0, 6));
    const cases: Record<string, Candidate[]>[] = [
      // Two moves about as good.
      { [before]: [{ uci: 'd8e7', cp: -20 }, { uci: 'g7g6', cp: -60 }], [after]: [{ uci: 'h5f7', cp: 29_900 }] },
      // Lost anyway.
      { [before]: [{ uci: 'd8e7', cp: -700 }, { uci: 'g7g6', cp: -1200 }], [after]: [{ uci: 'h5f7', cp: 29_900 }] },
      // Won by anything.
      { [before]: [{ uci: 'd8e7', cp: 900 }, { uci: 'g7g6', cp: 700 }], [after]: [{ uci: 'h5f7', cp: -650 }] },
      // The played move was not much worse.
      { [before]: [{ uci: 'd8e7', cp: 150 }, { uci: 'g7g6', cp: 10 }], [after]: [{ uci: 'h5f7', cp: -60 }] },
    ];
    for (const fake of cases) expect(await mineGame(moves.slice(0, 6), 'black', engine(fake), 1)).toEqual([]);
  });

  it('does not count the best move as a mistake, and never the first move of the game', async () => {
    const good = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Qe7'];
    expect(await mineGame(good, 'black', engine(table), 1)).toEqual([]);
    const first: Record<string, Candidate[]> = {
      [position([])]: [{ uci: 'e2e4', cp: 300 }, { uci: 'd2d4', cp: 0 }],
      [position(['a3'])]: [{ uci: 'e7e5', cp: 400 }],
    };
    expect(await mineGame(['a3', 'e5'], 'white', engine(first), 1)).toEqual([]);
  });

  it('drops a position when the longer search does not agree', async () => {
    const before = position(moves.slice(0, 5));
    const run = (deep: Candidate[]) => {
      const seen: (number | undefined)[] = [];
      const short = engine(table);
      const analyse: Analyse = async (fen, options) => {
        seen.push(options.movetime);
        return options.movetime !== undefined && key(fen) === before ? deep : short(fen, options);
      };
      return mineGame(moves, 'black', analyse, 1).then((found) => ({ found: found.length, deepSearches: seen.filter((ms) => ms !== undefined).length }));
    };
    const [best, second] = table[before] ?? [];
    expect(await run([best as Candidate, second as Candidate])).toEqual({ found: 1, deepSearches: 1 });
    // Another move is best after all (the played one, say); or two are about as good.
    expect((await run([{ uci: 'g8f6', cp: 30 }, { uci: 'd8e7', cp: -20 }])).found).toBe(0);
    expect((await run([{ uci: 'd8e7', cp: -20 }, { uci: 'g7g6', cp: -60 }])).found).toBe(0);
  });

  it('finds the missed mate for White through a chess.com file', async () => {
    const game = readGame(chesscomGame({ white: 'alpha', black: 'beta', moves: MISSED_MATE, result: '*' }));
    const missed: Record<string, Candidate[]> = {
      [position(MISSED_MATE.slice(0, 8))]: [{ uci: 'f3f7', cp: 29_900 }, { uci: 'f3d3', cp: 50 }],
      [position(MISSED_MATE)]: [{ uci: 'd4f3', cp: 400 }],
    };
    const found = await mineGame(game?.moves ?? [], 'white', engine(missed), 1);
    expect(found).toMatchObject([{ moves: 'c6d4 f3f7', played: 'a3' }]);
  });

  it('stops when it is no longer wanted', async () => {
    let alive = true;
    const run = mineGame(moves, 'black', engine(table), 1, undefined, () => (alive = false), () => alive);
    await expect(run).rejects.toThrow(/stopped/);
  });
});

describe('isValidExercise', () => {
  const good = { id: 'own0123abcd', fen: new Chess().fen(), moves: 'e2e4 e7e5', played: 'd5', loss: 200, addedAt: 1 };
  it('plays the exercise to check it', () => {
    expect(isValidExercise(good)).toBe(true);
    expect(isValidExercise({ ...good, id: 'abc' })).toBe(false);
    expect(isValidExercise({ ...good, moves: 'e2e5 e7e5' })).toBe(false);
    expect(isValidExercise({ ...good, moves: 'e2e4' })).toBe(false);
    expect(isValidExercise({ ...good, moves: 'e2e4 <script>' })).toBe(false);
    expect(isValidExercise({ ...good, fen: 'not a position' })).toBe(false);
    // chess.js takes the king; the position after it cannot be shown.
    expect(isValidExercise({ ...good, fen: '4k3/p7/8/8/8/8/4R3/4K3 w - - 0 1', moves: 'e2e8 a7a6' })).toBe(false);
  });
});
