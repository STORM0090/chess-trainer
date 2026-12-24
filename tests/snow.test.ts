import { Chess, SQUARES, type Square } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { snowOf, type Snow } from '../src/core/snow';
import { snowsAt, winterOf } from '../src/core/winter';

/** A game with these moves. */
function game(moves: string): Chess {
  const chess = new Chess();
  for (const san of moves.split(' ').filter(Boolean)) chess.move(san);
  return chess;
}

const snowIn = (chess: Chess): Snow => snowOf(chess.history({ verbose: true }));
const after = (moves: string): Snow => snowIn(game(moves));

/** Moves of the two king's knights that only let time pass; Black begins. */
const wait = (plies: number) => Array.from({ length: plies }, (_, i) => ['Nf6', 'Nf3', 'Ng8', 'Ng1'][i % 4]).join(' ');

const notFull = (amounts: Snow['ground']) => SQUARES.filter((square) => amounts[square] !== 1).sort();

// A move is a pair of plies: 5 moves are 10 plies.
const GROUND_AFTER = [...Array<number>(10).fill(0), 0.2, 0.4, 0.6, 0.8, 1, 1, 1];
const PIECE_AFTER = [...Array<number>(16).fill(0), 0.2, 0.4, 0.6, 0.8, 1, 1, 1];

describe('the rules of the snow', () => {
  it('before the first move every square and every piece is covered', () => {
    const snow = after('');
    expect(notFull(snow.ground)).toEqual([]);
    expect(notFull(snow.pieces)).toEqual([]);
    expect(snow.crunch).toBe(false);
    expect(snow.shaken).toEqual([]);
  });

  it('a piece shakes its snow off, treads its new square and leaves a trace on the old one', () => {
    const snow = after('e4');
    expect(notFull(snow.ground)).toEqual(['e2', 'e4']);
    expect([snow.ground.e2, snow.ground.e4, snow.pieces.e4]).toEqual([0, 'trodden', 0]);
    expect(snow.pieces.d2, 'its neighbour still has all of its snow').toBe(1);
    expect(snow.shaken).toEqual([{ square: 'e2', amount: 1 }]);
  });

  it.each(GROUND_AFTER.map((amount, plies) => [plies, amount]))('an empty square %i plies after it was left: %f', (plies, amount) => {
    expect(after(`e4 ${wait(plies)}`).ground.e2).toBe(amount);
  });

  it.each(PIECE_AFTER.map((amount, plies) => [plies, amount]))('a piece %i plies after it moved: %f', (plies, amount) => {
    const snow = after(`e4 ${wait(plies)}`);
    expect(snow.pieces.e4).toBe(amount);
    expect(snow.ground.e4, 'no snow falls under a piece').toBe('trodden');
  });

  it('the next move of a piece shakes off what has fallen since, and its time starts again', () => {
    // White's pawn moves again at ply 18: 17 plies after its first move.
    const snow = after(`e4 ${wait(17)} e5`);
    expect(snow.shaken).toEqual([{ square: 'e4', amount: 0.4 }]);
    expect(snow.pieces.e5).toBe(0);
    expect(snow.ground.e4, 'the pawn has just left').toBe(0);
    expect(after(`e4 ${wait(15)} e5`).shaken, 'there was nothing to shake off yet').toEqual([]);
  });

  it('taking in passing leaves a trace on the square of the taken pawn', () => {
    const snow = after('e4 a6 e5 d5 exd6');
    expect(notFull(snow.ground)).toEqual(['a6', 'a7', 'd5', 'd6', 'd7', 'e2', 'e4', 'e5']);
    expect(snow.ground.d5).toBe(0);
  });

  it.each([
    ['short', 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O', ['e1', 'h1'], ['f1', 'g1']],
    ['long', 'd4 d5 Nc3 Nc6 Bf4 Bf5 Qd2 Qd7 O-O-O', ['a1', 'e1'], ['c1', 'd1']],
  ] as const)('castling %s: king and rook both shake their snow off', (_name, moves, left, reached) => {
    const snow = after(moves);
    expect(snow.shaken.map(({ square }) => square).sort()).toEqual(left);
    for (const square of left) expect(snow.ground[square], square).toBe(0);
    for (const square of reached) expect([snow.ground[square], snow.pieces[square]], square).toEqual(['trodden', 0]);
  });

  it('a new queen has no snow, and gets it as if it had moved', () => {
    const queen = 'a4 b5 axb5 a6 bxa6 Bb7 axb7 h6 bxa8=Q';
    expect(after(queen).pieces.a8).toBe(0);
    expect(after(`${queen} ${wait(20)}`).pieces.a8).toBe(1);
  });
});

describe('the crunch', () => {
  it.each([
    ['fresh snow', 'e4', true],
    ['a square left just now', 'Nf3 e5 Ng1', false],
    ['a square on which snow begins to lie again', `e4 ${wait(11)} Qe2`, true],
    ['the place of a piece that had moved there', 'e4 d5 exd5', false],
    ['the place of a piece that had stood there from the start', 'e4 e5 Qh5 Nc6 Bc4 a6 Qxf7#', true],
    ['castling over squares left just now', 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O', false],
    // The bishop left f1 eleven plies ago, the knight left g1 with the last move but one.
    ['castling where only the rook gets into snow', 'e4 e5 Bc4 a6 a3 b6 b3 c6 c3 d6 d3 h6 Nf3 g6 O-O', true],
  ])('%s', (_name, moves, crunch) => {
    expect(after(moves).crunch).toBe(crunch);
  });
});

describe('the snow follows from the moves and nothing else', () => {
  /** Repeatable random games: long enough for snow to come back many times. */
  function randomGame(seed: number, plies: number): Chess {
    let state = seed;
    const random = () => (state = (state * 16_807) % 2_147_483_647) / 2_147_483_647;
    const chess = new Chess();
    while (chess.history().length < plies && !chess.isGameOver()) {
      const moves = chess.moves();
      chess.move(moves[Math.floor(random() * moves.length)] ?? '');
    }
    return chess;
  }

  it('taking a move back shows the snow of before, and so does a game that is continued', () => {
    const chess = randomGame(5, 60);
    const seen = [snowIn(chess)];
    for (let i = 0; i < 6; i++) {
      chess.undo();
      seen.push(snowIn(chess));
    }
    // Saved, loaded after a restart, and the same moves played again.
    const saved = randomGame(5, 60).history();
    const continued = new Chess();
    continued.loadPgn(chess.pgn());
    for (let i = 6; i >= 0; i--) {
      expect(snowIn(continued)).toEqual(seen[i]);
      const next = saved[continued.history().length];
      if (next) continued.move(next);
    }
  });

  // The same rules told by looking at the board only: a square whose piece changed was left or
  // reached. It knows nothing of castling or of taking in passing.
  // Castling is in the games 18 and 32, taking in passing in 47 and 55, promotion in 18, 47 and 55.
  it.each([18, 32, 47, 55])('a game of random moves, number %i: the board tells the same', (seed) => {
    const moves = randomGame(seed, 140).history({ verbose: true });
    const chess = new Chess();
    const touched = new Map<Square, number>();
    const pieceOn = () => new Map(SQUARES.map((square) => [square, JSON.stringify(chess.get(square) ?? null)]));
    // Collected and compared once: an `expect` for each of 18,000 squares takes seconds on a busy computer.
    const wrong: string[] = [];
    moves.forEach((move, index) => {
      const before = pieceOn();
      chess.move(move);
      const now = pieceOn();
      for (const square of SQUARES) if (before.get(square) !== now.get(square)) touched.set(square, index + 1);
      const snow = snowOf(moves.slice(0, index + 1));
      for (const square of SQUARES) {
        const at = touched.get(square);
        const plies = at === undefined ? undefined : index + 1 - at;
        const occupied = chess.get(square) !== undefined;
        const ground = plies === undefined ? 1 : occupied ? 'trodden' : (GROUND_AFTER[plies] ?? 1);
        if (snow.ground[square] !== ground) wrong.push(`${square} after ${index + 1} plies: ${snow.ground[square]}, not ${ground}`);
        const piece = plies === undefined ? 1 : (PIECE_AFTER[plies] ?? 1);
        if (occupied && snow.pieces[square] !== piece) wrong.push(`the piece on ${square} after ${index + 1} plies: ${snow.pieces[square]}, not ${piece}`);
      }
    });
    expect(wrong).toEqual([]);
    expect(moves.length).toBeGreaterThan(100);
    expect(moves.some((move) => move.isKingsideCastle() || move.isQueensideCastle() || move.isEnPassant())).toBe(true);
  });
});

describe('when it is winter', () => {
  const at = (text: string) => new Date(`${text}T12:00:00`).getTime();

  it.each([
    ['2026-11-30', undefined],
    ['2026-12-01', 2026],
    ['2026-12-31', 2026],
    ['2027-01-01', 2026],
    ['2027-01-15', 2026],
    ['2027-01-16', undefined],
    ['2027-07-01', undefined],
    ['2027-12-01', 2027],
  ])('%s', (day, winter) => {
    expect(winterOf(at(day))).toBe(winter);
  });

  it('begins and ends at midnight of the device', () => {
    expect(winterOf(new Date(2026, 11, 1, 0, 0, 0).getTime())).toBe(2026);
    expect(winterOf(new Date(2026, 11, 1, 0, 0, 0).getTime() - 1)).toBeUndefined();
    expect(winterOf(new Date(2027, 0, 15, 23, 59, 59).getTime())).toBe(2026);
    expect(winterOf(new Date(2027, 0, 16, 0, 0, 0).getTime())).toBeUndefined();
  });

  it('switched off it stays away until the winter is over, and comes back with the next one', () => {
    expect(snowsAt(at('2026-12-20'), null)).toBe(true);
    expect(snowsAt(at('2026-12-20'), 2026)).toBe(false);
    expect(snowsAt(at('2027-01-10'), 2026), 'the new year is still the same winter').toBe(false);
    expect(snowsAt(at('2027-12-01'), 2026)).toBe(true);
    expect(snowsAt(at('2027-07-01'), null)).toBe(false);
  });
});
