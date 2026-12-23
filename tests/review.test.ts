import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { positionKey, readBook } from '../shared/position-key.ts';
import book from '../content/openings/book.json';
import {
  continueReview,
  countBadges,
  explain,
  firstWith,
  gameAccuracy,
  isComplete,
  isGoodAnswer,
  judge,
  lineSan,
  materialLost,
  mistakeOf,
  newReview,
  nextMistake,
  readMoves,
  winPercent,
  type Badge,
  type Evaluation,
  type GameMove,
  type Search,
} from '../src/core/review';

/** The last move of a game given as SAN. */
function lastMove(sans: string): GameMove {
  const move = readMoves(sans.split(' ')).at(-1);
  if (!move) throw new Error('no move');
  return move;
}
const cp = (value: number, best = '', ...pv: string[]): Evaluation => ({ cp: value, best, pv: best ? [best, ...pv] : [] });
const mate = (value: number, best = '', ...pv: string[]): Evaluation => ({ mate: value, best, pv: best ? [best, ...pv] : [] });
/** The evaluation in centipawns that gives this Win%. */
const cpFor = (win: number) => Math.log(win / (100 - win)) / 0.00368208;

const QUIET = lastMove('e4 e5 Nf3 Nc6 a3');

describe('mistakes', () => {
  /** The mover goes from `before` to `after` percent. */
  const change = (before: number, after: number) => mistakeOf(QUIET, cp(cpFor(before), 'f1b5'), cp(cpFor(100 - after)));

  it.each([
    [55, 50.1, undefined],
    [55, 49.9, 'inaccuracy'],
    [55, 45.1, 'inaccuracy'],
    [55, 44.9, 'mistake'],
    [55, 40.1, 'mistake'],
    [55, 39.9, 'blunder'],
    [55, 60, undefined],
  ])('from %d%% to %d%%: %s', (before, after, badge) => {
    expect(change(before, after)).toBe(badge);
  });

  it('the first choice of the engine is never a mistake', () => {
    expect(mistakeOf(QUIET, cp(500, 'a2a3'), cp(500))).toBeUndefined();
  });

  it('a mate in three or less that is gone is a missed mate, a slower one is not', () => {
    expect(mistakeOf(QUIET, mate(3, 'f1b5'), cp(-900))).toBe('missedMate');
    expect(mistakeOf(QUIET, mate(1, 'f1b5'), mate(2)), 'and now the mover gets mated').toBe('missedMate');
    expect(mistakeOf(QUIET, mate(1, 'f1b5'), mate(-4)), 'still a mate').toBeUndefined();
  });

  it('a longer mate that is gone is judged by what is left', () => {
    expect(mistakeOf(QUIET, mate(4, 'f1b5'), cp(-1200))).toBe('inaccuracy');
    expect(mistakeOf(QUIET, mate(4, 'f1b5'), cp(-800))).toBe('mistake');
    expect(mistakeOf(QUIET, mate(4, 'f1b5'), cp(-600))).toBe('blunder');
    expect(mistakeOf(QUIET, mate(4, 'f1b5'), mate(3))).toBe('blunder');
  });

  it('letting the opponent mate is a blunder unless the game was lost before', () => {
    expect(mistakeOf(QUIET, cp(0, 'f1b5'), mate(1))).toBe('blunder');
    expect(mistakeOf(QUIET, cp(-800, 'f1b5'), mate(1))).toBe('mistake');
    expect(mistakeOf(QUIET, cp(-1200, 'f1b5'), mate(1))).toBe('inaccuracy');
    expect(mistakeOf(QUIET, mate(-3, 'f1b5'), mate(1)), 'already being mated').toBeUndefined();
  });

  it('a missed win: +3 before, about equal after, and no material given up', () => {
    expect(mistakeOf(QUIET, cp(300, 'f1b5'), cp(0, 'a7a6'))).toBe('missedWin');
    expect(mistakeOf(QUIET, cp(299, 'f1b5'), cp(0, 'a7a6'))).toBe('blunder');
    expect(mistakeOf(QUIET, cp(300, 'f1b5'), cp(100, 'a7a6')), 'worse than equal').toBe('blunder');
    // 3.Nxe5 gives a knight for a pawn: the ordinary blunder, not a missed win.
    const gives = lastMove('e4 e5 Nf3 Nc6 Nxe5');
    expect(mistakeOf(gives, cp(400, 'f1b5'), cp(0, 'c6e5', 'd2d4', 'e5g6'))).toBe('blunder');
  });
});

describe('material', () => {
  it('counts the last quiet position of the line', () => {
    const move = lastMove('e4 e5 Nf3 Nc6 Nxe5');
    expect(materialLost(move, ['c6e5', 'd2d4', 'e5g6']), 'a knight for a pawn').toBe(2);
    expect(materialLost(move, ['a7a6']), 'nothing taken').toBe(0);
    expect(materialLost(move, ['not a move'])).toBe(0);
    expect(materialLost(lastMove('e4 d5 exd5 Qxd5 a3'), ['d5g2']), 'the bishop can take back').toBe(0);
    // Eight half-moves end in the middle of a trade: the recapture is seen, not counted as quiet.
    const long = lastMove('e4 e5 Nf3 Nc6 a3');
    const line = ['a7a6', 'b2b3', 'b7b6', 'c2c3', 'g7g6', 'd2d3', 'f7f6', 'f3e5', 'c6e5'];
    expect(materialLost(long, line), 'a pawn won by a knight that is taken next').toBe(0);
    expect(materialLost(long, line, Infinity), 'and the whole line').toBe(2);
    // The trade is not over while captures go on.
    expect(materialLost(lastMove('e4 d5 exd5'), ['d8d5', 'b1c3', 'd5a5'])).toBe(0);
  });
});

describe('badges', () => {
  const never: Search = () => Promise.reject(new Error('no search expected'));
  const noBook = () => false;
  const badgeOf = async (sans: string, before: Evaluation, after: Evaluation, search = never, isBook = noBook) => {
    const moves = readMoves(sans.split(' '));
    const move = moves.at(-1);
    if (!move) throw new Error('no move');
    return judge(move, moves.at(-2), before, after, isBook, search);
  };

  it('excellent below 2 points, good below 5', async () => {
    const at = (after: number) => badgeOf('e4 e5 Nf3 Nc6 a3', cp(cpFor(55), 'f1b5'), cp(cpFor(100 - after)));
    expect(await at(57)).toEqual({ badge: 'excellent' });
    expect(await at(53.1)).toEqual({ badge: 'excellent' });
    expect(await at(52.9)).toEqual({ badge: 'good' });
    expect(await at(50.1)).toEqual({ badge: 'good' });
  });

  it('a book move is a book move, but a mistake in the book is a mistake', async () => {
    const inBook = () => true;
    expect(await badgeOf('e4', cp(20, 'e2e4'), cp(-20), never, inBook)).toEqual({ badge: 'book' });
    expect(await badgeOf('f3 e5 g4', cp(-80, 'e2e4'), mate(1), never, inBook)).toEqual({ badge: 'blunder' });
  });

  it('the only legal move has no badge', async () => {
    // The king is in check, every other square is covered: it has to take the queen.
    const forced = 'e4 e5 Qh5 Nc6 Qxf7+ Kxf7';
    expect(lastMove(forced).forced).toBe(true);
    expect(await badgeOf(forced, cp(800, 'e8f7'), cp(-800))).toEqual({ badge: undefined });
  });

  /** Answers the search without the best move, then the search after the accepted sacrifice. */
  const answers = (...list: Evaluation[]): Search & { asked: number } => {
    const search = Object.assign(
      () => {
        const next = list[search.asked++];
        return next ? Promise.resolve(next) : Promise.reject(new Error('one search too many'));
      },
      { asked: 0 },
    );
    return search;
  };
  const LEGAL = 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5';

  it('"!!" is a real sacrifice: Legal, 5.Nxe5', async () => {
    const search = answers(cp(100, 'h2h3'), mate(2, 'c4f7', 'e8e7', 'c3d5'));
    expect(await badgeOf(LEGAL, cp(230, 'f3e5'), cp(-230), search)).toEqual({ badge: 'brilliant', sacrificed: 'q' });
    expect(search.asked).toBe(2);
  });

  it('no "!!" when it was won anyway, when the material comes back, or when it was lost anyway', async () => {
    const wonAnyway = answers(cp(650, 'h2h3'));
    expect(await badgeOf(LEGAL, cp(700, 'f3e5'), cp(-700), wonAnyway)).toEqual({ badge: 'best' });
    // An even trade of queens is no sacrifice.
    const trade = 'e4 e5 d4 exd4 Qxd4 Qf6 Qxf6';
    expect((await badgeOf(trade, cp(50, 'd4f6'), cp(-50), answers(cp(30, 'd4d1')))).badge).toBe('best');
    // The other move leaves the queen to be taken as well.
    const lostAnyway = answers(cp(200, 'f3g1'));
    expect(await badgeOf(LEGAL, cp(230, 'f3e5'), cp(-230), lostAnyway)).toEqual({ badge: 'best' });
    // Lasker's trap: 6...dxe3 offers the bishop, but after 7.Bxb4 exf2+ only a point is missing.
    const back = answers(cp(-20, 'b4d2'), cp(0, 'e3f2'));
    expect(await badgeOf('d4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3', cp(0, 'd4e3'), cp(0), back)).toEqual({ badge: 'best' });
    expect(back.asked, 'the sacrifice was looked at').toBe(2);
  });

  it('"!" is the only good move', async () => {
    const played = 'e4 e5 Nf3 Nc6 Bb5';
    const others = (win: number) => answers(cp(cpFor(win), 'a2a3'));
    const before = cp(cpFor(55), 'f1b5');
    expect(await badgeOf(played, before, cp(-50), others(44.9))).toEqual({ badge: 'only' });
    expect(await badgeOf(played, before, cp(-50), others(45.1))).toEqual({ badge: 'best' });
    // Worse than slightly: nothing to praise, and nothing to search.
    expect(await badgeOf(played, cp(cpFor(44), 'f1b5'), cp(50))).toEqual({ badge: 'best' });
  });

  it('no praise when the search after the move disagrees', async () => {
    expect(await badgeOf(LEGAL, cp(5, 'f3e5'), cp(150))).toEqual({ badge: 'best' });
    expect(await badgeOf('e4 e5 Nf3 Nc6 Bb5', cp(0, 'f1b5'), cp(300))).toEqual({ badge: 'best' });
  });

  it('no "!" when the second-best move still wins', async () => {
    const played = 'e4 e5 Nf3 Nc6 Bb5';
    const winning = (second: Evaluation) => badgeOf(played, mate(7, 'f1b5'), mate(-6), answers(second));
    expect(await winning(cp(300, 'a2a3'))).toEqual({ badge: 'best' });
    expect(await winning(mate(9, 'a2a3'))).toEqual({ badge: 'best' });
    expect(await winning(cp(299, 'a2a3'))).toEqual({ badge: 'only' });
    expect(await winning(mate(-3, 'a2a3'))).toEqual({ badge: 'only' });
  });

  it('an obvious move is no "!": taking back, or taking what is free', async () => {
    expect(await badgeOf('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6', cp(0, 'd7c6'), cp(0))).toEqual({ badge: 'best' });
    expect(await badgeOf('e4 e5 Nf3 Nc6 Bb5 Qg5 Nxg5', cp(900, 'f3g5'), cp(-900))).toEqual({ badge: 'best' });
  });
});

describe('Найди сам', () => {
  it('takes the best move and every move that loses less than 5 points', () => {
    const before = cp(cpFor(55), 'f1b5');
    expect(isGoodAnswer(QUIET, before, cp(cpFor(49)))).toBe(true);
    expect(isGoodAnswer(QUIET, before, cp(cpFor(51)))).toBe(false);
    expect(isGoodAnswer({ ...QUIET, uci: 'f1b5' }, before, cp(900))).toBe(true);
    expect(isGoodAnswer(QUIET, mate(2, 'f1b5'), cp(-2000)), 'no mate any more').toBe(false);
  });
});

describe('explanations', () => {
  it('a missed mate is played out on the board', () => {
    const move = lastMove('e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nd4 a3');
    expect(explain(move, mate(1, 'f3f7'), cp(0, 'd4f3'))).toEqual({ kind: 'missedMate', moves: 1 });
    // The line of the engine is no mate: nothing is claimed.
    expect(explain(move, mate(1, 'f3f6'), cp(0, 'a7a6')).kind).toBe('better');
  });

  it('a move that allows a mate, only when the line really ends in one', () => {
    const move = lastMove('e4 e5 Qh5 Nc6 Bc4 Nf6');
    expect(explain(move, cp(0, 'g7g6'), mate(1, 'h5f7'))).toEqual({ kind: 'allowsMate', moves: 1 });
    const two = lastMove('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1');
    expect(explain(two, cp(-200, 'd6e5'), mate(2, 'c4f7', 'e8e7', 'c3d5'))).toEqual({ kind: 'allowsMate', moves: 2 });
    expect(explain(two, cp(-200, 'd6e5'), mate(2, 'c4f7')).kind, 'the line is cut off').not.toBe('allowsMate');
    expect(explain(move, cp(0, 'g7g6'), mate(1, 'c4f7')).kind, 'a check, no mate').not.toBe('allowsMate');
    expect(explain(move, mate(1, 'c6d4'), mate(1, 'h5f7')).kind, 'the claimed own mate is none').toBe('allowsMate');
  });

  it('a piece without defence', () => {
    expect(explain(lastMove('e4 e5 Qh5 Nf6 a3'), cp(100, 'h5e5'), cp(700, 'f6h5'))).toEqual({
      kind: 'hanging',
      piece: 'q',
      square: 'h5',
    });
    // Defended by the queen: no hanging piece, but material is lost.
    const defended = lastMove('e4 e5 Nf3 Nc6 Nxe5');
    expect(explain(defended, cp(30, 'f1b5'), cp(300, 'c6e5', 'd2d4', 'e5g6'))).toEqual({ kind: 'hanging', piece: 'n', square: 'e5' });
    const guarded = lastMove('e4 d5 Nc3 dxe4 Bc4 Nf6 Qh5');
    expect(explain(guarded, cp(0, 'c3e4'), cp(900, 'f6h5')).kind).toBe('hanging');
  });

  it('a pinned defender is not called a missing one', () => {
    const before = new Chess('6k1/p5p1/5n2/8/8/2B3R1/8/6K1 b - - 0 1');
    const fen = before.fen();
    before.move('a5');
    const move: GameMove = { ...QUIET, ply: 1, side: 'black', san: 'a5', uci: 'a7a5', from: 'a7', to: 'a5', before: fen, after: before.fen() };
    expect(explain(move, cp(0, 'g8f7'), cp(400, 'c3f6')).kind).toBe('material');
  });

  it('otherwise there is a better move, and nothing is claimed', () => {
    expect(explain(QUIET, cp(200, 'f1b5'), cp(0, 'g8f6'))).toEqual({ kind: 'better' });
  });

  it('a line is written in SAN and stops at the first move that does not fit', () => {
    expect(lineSan(QUIET.before, ['f1b5', 'a7a6', 'b5c6', 'd7c6'], 3)).toEqual(['Bb5', 'a6', 'Bxc6']);
    expect(lineSan(QUIET.before, ['f1b5', 'f1b5'], 3)).toEqual(['Bb5']);
  });
});

describe('accuracy by the formula of Lichess', () => {
  /** White's evaluations after each move; the start is +15. */
  const accuracy = (...white: number[]) => gameAccuracy([15, ...white].map((value, ply) => cp(ply % 2 === 0 ? value : -value)));
  const times = (count: number, ...values: number[]) => Array.from({ length: count }, () => values).flat();

  it.each([
    ['good moves', [15, 15], 100, 100, 1],
    ['a white blunder', [-900, -900], 10, 100, 5],
    ['a black blunder', [15, 900], 100, 10, 5],
    ['a late white blunder', [...times(20, 15), -900], 50, 100, 5],
    ['average play', times(50, -50, 15), 76, 76, 8],
    ['poor play', times(50, -135, 15), 54, 54, 8],
  ])('%s', (_name, white, first, second, within) => {
    const result = accuracy(...white);
    expect(Math.abs((result?.white ?? 0) - first)).toBeLessThanOrEqual(within);
    expect(Math.abs((result?.black ?? 0) - second)).toBeLessThanOrEqual(within);
  });

  it('needs a move of both sides, and a mate counts as ten pawns', () => {
    expect(gameAccuracy([cp(15), cp(-15)])).toBeUndefined();
    const mated = gameAccuracy([cp(15), cp(-15), mate(1)]);
    const lost = gameAccuracy([cp(15), cp(-15), cp(1000)]);
    expect(mated).toEqual(lost);
    expect(winPercent(1000)).toBeCloseTo(97.5, 1);
  });
});

describe('the whole review', () => {
  // 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6 4.Qxf7#, with made-up evaluations.
  const GAME = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
  const fens = readMoves(GAME).map((move) => move.before);
  const table = new Map<string, Evaluation>([
    [fens[0] ?? '', cp(20, 'e2e4')],
    [fens[1] ?? '', cp(-20, 'e7e5')],
    [fens[2] ?? '', cp(20, 'g1f3')],
    [fens[3] ?? '', cp(0, 'b8c6')],
    [fens[4] ?? '', cp(0, 'g1f3')],
    [fens[5] ?? '', cp(0, 'g7g6')],
    [fens[6] ?? '', mate(1, 'h5f7')],
  ]);
  const search: Search = async (fen, { only }) => {
    if (only) return cp(-300, only[0]);
    const found = table.get(fen);
    if (!found) throw new Error(`not expected: ${fen}`);
    return found;
  };
  const keys = readBook(book);
  const isBook = (fen: string) => keys.has(positionKey(fen));

  it('gives every move a badge, in order, and counts them', async () => {
    const review = newReview(GAME);
    let steps = 0;
    await continueReview(review, search, isBook, () => true, () => steps++);
    expect(isComplete(review)).toBe(true);
    expect(steps, 'eight positions and seven moves').toBe(15);
    const badges = review.judgements.map(({ badge }) => badge);
    expect(badges.slice(0, 3)).toEqual(['book', 'book', 'book']);
    expect(badges[5]).toBe('blunder');
    expect(badges[6], 'the mate at the end').toBe('best');
    const counts = countBadges(review);
    expect(counts.blunder).toEqual({ white: 0, black: 1 });
    expect(counts.book.white).toBeGreaterThanOrEqual(2);
    expect(firstWith(review, 'black', 'blunder')?.san).toBe('Nf6');
    expect(firstWith(review, 'white', 'blunder')).toBeUndefined();
    const accuracy = gameAccuracy(review.evaluations);
    expect(accuracy?.white).toBeGreaterThan(accuracy?.black ?? 100);
  });

  it('stops when nobody looks and goes on where it was', async () => {
    const review = newReview(GAME);
    let left = 4;
    await continueReview(review, search, isBook, () => left-- > 0, () => undefined);
    expect(review.evaluations.length + review.judgements.length).toBe(4);
    await continueReview(review, search, isBook, () => true, () => undefined);
    expect(isComplete(review)).toBe(true);
  });

  it('keeps what it has when the engine fails', async () => {
    const review = newReview(GAME);
    let calls = 0;
    const failing: Search = (fen, options) => (++calls > 3 ? Promise.reject(new Error('gone')) : search(fen, options));
    await expect(continueReview(review, failing, isBook, () => true, () => undefined)).rejects.toThrow('gone');
    expect(review.judgements).toHaveLength(2);
    await continueReview(review, search, isBook, () => true, () => undefined);
    expect(isComplete(review)).toBe(true);
  });

  it('a draw by repetition ends the game as a draw', async () => {
    const shuffle = ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8'];
    const review = newReview(shuffle);
    const winning: Search = async (fen) => cp(500, new Chess(fen).moves({ verbose: true })[0]?.lan);
    await continueReview(review, winning, () => false, () => true, () => undefined);
    expect(review.evaluations.at(-1)).toMatchObject({ cp: 0 });
  });

  it('the next mistake of one side, and round again', () => {
    const review = newReview(GAME);
    const badges: (Badge | undefined)[] = ['book', 'blunder', 'inaccuracy', 'missedMate', 'mistake', 'missedWin', 'best'];
    review.judgements = badges.map((badge) => ({ badge }));
    expect(nextMistake(review, 'black', -1)?.ply).toBe(1);
    expect(nextMistake(review, 'black', 1)?.ply).toBe(3);
    expect(nextMistake(review, 'black', 5)?.ply, 'round again').toBe(1);
    expect(nextMistake(review, 'white', -1)?.ply, 'an inaccuracy is not serious').toBe(4);
    expect(nextMistake(newReview(GAME), 'white', -1)).toBeUndefined();
  });
});

describe('the opening book', () => {
  const keys = readBook(book);
  const has = (sans: string) => keys.has(positionKey(lastMove(sans).after));

  it('has every position once and knows the usual openings, also by another order of moves', () => {
    expect(keys.size).toBe(book.positions);
    expect(book.positions).toBeGreaterThan(7000);
    expect(has('e4')).toBe(true);
    expect(has('e4 e5 Nf3 Nc6 Bb5 a6')).toBe(true);
    expect(has('Nf3 Nc6 e4 e5 Bb5 a6')).toBe(true);
    expect(has('e4 e5 Nf3 Nc6 Bb5 a6 h4')).toBe(false);
  });
});
