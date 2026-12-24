import { Chess, SQUARES, type Square } from 'chess.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { legalDests } from '../src/core/chess-helpers';
import { aheadDests } from '../src/ui/board3d/ahead.ts';
import {
  between,
  EDGE,
  groundOf,
  HOME,
  kept,
  LIMITS,
  pinched,
  project,
  rayAt,
  sameView,
  turned,
  viewOf,
  type Camera,
} from '../src/ui/board3d/camera.ts';
import { trackPiece } from '../src/core/track';
import { changed, gone, isMoving, menOf, poseOf, sameMen, settled, spotOf, squareAt, type Man } from '../src/ui/board3d/men.ts';
import { outlineOf, sightOf, tapOn, type Outline, type Sight, type Standing } from '../src/ui/board3d/pick.ts';
import { PIECES, shapeOf, type Piece } from '../src/ui/piece3d/pieces.ts';

/** Cameras from all sides, from low, from above and from near. */
const CAMERAS: Camera[] = [-3, -2.2, -0.7, 0, 0.4, 1.57, 2.9].flatMap((yaw) =>
  [LIMITS.lowest, 0.7, HOME.pitch, LIMITS.highest].flatMap((pitch) => [
    { yaw, pitch, zoom: 1, x: 0, z: 0 },
    { yaw, pitch, zoom: 2.3, x: -1.1, z: 1.8 },
  ]),
);

describe('a move ahead on the 3D board', () => {
  it('goes wherever the other side could open a way, for this colour only', () => {
    const chess = new Chess();
    chess.move('e4');
    const black = aheadDests(chess.fen(), 'black');
    // The pawn may take where nothing stands yet, the knight take back on d7, the queen go through her own pawn.
    expect([...(black.get('e7') ?? [])].sort()).toEqual(['d6', 'e5', 'e6', 'f6']);
    expect([...(black.get('b8') ?? [])].sort()).toEqual(['a6', 'c6', 'd7']);
    expect(black.get('d8')).toContain('h4');
    expect([...black.keys()].every((square) => chess.get(square)?.color === 'b')).toBe(true);
  });

  it('offers every move that is legal when its turn comes', () => {
    const chess = new Chess();
    for (const san of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3', 'Nf6', 'Nc3', 'd6', 'Bg5', 'h6', 'Bh4', 'g5', 'Nxg5', 'hxg5', 'Bxg5', 'Rg8', 'O-O']) {
      const mover = chess.turn() === 'w' ? 'black' : 'white';
      const ahead = aheadDests(chess.fen(), mover);
      chess.move(san);
      for (const [from, squares] of legalDests(chess)) expect(ahead.get(from)).toEqual(expect.arrayContaining([...squares]));
    }
  });
});

describe('the camera of the 3D board', () => {
  it('finds under a finger what it shows there', () => {
    for (const camera of CAMERAS) {
      for (const aspect of [1, 1.6]) {
        const view = viewOf(camera, aspect);
        for (const [x, z] of [[-3.5, -3.5], [0.5, -2.5], [3.5, 3.5], [0, 0]] as const) {
          const [gx, gz] = groundOf(rayAt(view, ...project(view, [x, 0, z]))) ?? [NaN, NaN];
          expect(gx).toBeCloseTo(x, 6);
          expect(gz).toBeCloseTo(z, 6);
        }
      }
    }
  });

  it('shows the whole board from every side, and as large as it can', () => {
    for (const { yaw, pitch } of CAMERAS) {
      for (const aspect of [0.8, 1, 1.6]) {
        const view = viewOf({ yaw, pitch, zoom: 1, x: 0, z: 0 }, aspect);
        const places = [-1, 1].flatMap((x) => [-1, 1].map((z) => project(view, [x * EDGE, 0, z * EDGE])));
        const tops = [-1, 1].flatMap((x) => [-1, 1].map((z) => project(view, [x * 3.6, 1.42, z * 3.6])));
        const all = [...places, ...tops].flat();
        expect(Math.min(...all)).toBeGreaterThan(0);
        expect(Math.max(...all)).toBeLessThan(1);
        const size = (axis: 0 | 1) => {
          const list = [...places, ...tops].map((place) => place[axis]);
          return Math.max(...list) - Math.min(...list);
        };
        expect(Math.max(size(0), size(1))).toBeGreaterThan(0.93);
      }
    }
  });

  it('turns with the finger: the near edge goes where the finger goes, and down means from above', () => {
    const near = (camera: Camera) => project(viewOf(camera, 1), [0, 0, EDGE])[0];
    expect(near(turned(HOME, 0.2, 0))).toBeGreaterThan(near(HOME) + 0.05);
    expect(turned(HOME, 0, 0.1).pitch).toBeGreaterThan(HOME.pitch);
    expect(turned(HOME, 0, 5).pitch).toBe(LIMITS.highest);
    expect(turned(HOME, 0, -5).pitch).toBe(LIMITS.lowest);
    // Two fingers' widths are a whole turn: the camera is where it was.
    expect(sameView(turned(HOME, 2, 0), HOME)).toBe(true);
  });

  it('keeps the place between two fingers between them', () => {
    const from: [number, number] = [0.35, 0.6];
    const to: [number, number] = [0.42, 0.55];
    const start = { ...HOME, yaw: 0.6 };
    const place = groundOf(rayAt(viewOf(start, 1), ...from));
    const next = pinched(start, 1, 2, from, to);
    expect(next.zoom).toBe(2);
    const now = groundOf(rayAt(viewOf(next, 1), ...to));
    expect(now?.[0]).toBeCloseTo(place?.[0] ?? NaN, 5);
    expect(now?.[1]).toBeCloseTo(place?.[1] ?? NaN, 5);
  });

  it('never loses the board: zoomed out it is in the middle, and nothing goes beyond the limits', () => {
    const near = pinched(HOME, 1, 2.5, [0.1, 0.2], [0.1, 0.2]);
    expect(Math.hypot(near.x, near.z)).toBeGreaterThan(0.5);
    const back = pinched(near, 1, 0.01, [0.9, 0.9], [0.2, 0.2]);
    expect(back).toEqual({ ...HOME, x: 0, z: 0 });
    expect(pinched(HOME, 1, 99, [0.5, 0.5], [0.5, 0.5]).zoom).toBe(LIMITS.nearest);
    const far = kept({ yaw: 40, pitch: 9, zoom: 2, x: 99, z: -99 });
    expect(Math.abs(far.yaw)).toBeLessThanOrEqual(Math.PI);
    expect(far.x).toBeLessThan(EDGE);
    expect(far.z).toBeGreaterThan(-EDGE);
  });

  it('comes home by the shorter way', () => {
    const half = between(kept({ ...HOME, yaw: 6 }), HOME, 0.5);
    expect(Math.abs(half.yaw)).toBeLessThan(0.2);
    expect(between(half, HOME, 1)).toEqual(HOME);
  });
});

describe('the pieces of the 3D board', () => {
  /** What moves between the position before the last move and the one after it. */
  function lastStep(chess: Chess, storm?: Square) {
    const after = menOf(chess.fen(), storm);
    const move = chess.undo();
    const before = menOf(chess.fen());
    return changed(before, after, move ? [move.from, move.to] : undefined).filter(({ taken, from, square }) => taken || from !== square);
  }
  const game = (moves: string) => {
    const chess = new Chess();
    for (const san of moves.split(' ')) chess.move(san);
    return chess;
  };

  it('stand where the FEN says, and every square is found again', () => {
    const chess = game('e4 e5 Nf3 Nc6 Bb5');
    const men = menOf(chess.fen(), 'f3');
    expect(men).toHaveLength(32);
    for (const { square, kind, white } of men) expect(chess.get(square)).toEqual({ type: kind, color: white ? 'w' : 'b' });
    expect(men.filter(({ storm }) => storm).map(({ square, kind }) => square + kind)).toEqual(['f3n']);
    for (const square of SQUARES) for (const black of [false, true]) expect(squareAt(...spotOf(square, black), black)).toBe(square);
    expect(spotOf('a1', false)).toEqual([-3.5, 3.5]);
    expect(spotOf('a1', true)).toEqual([3.5, -3.5]);
    expect(squareAt(4.1, 0, false)).toBeUndefined();
  });

  it('go the way of the move; a taken piece stays until the other comes', () => {
    expect(lastStep(game('e4'))).toMatchObject([{ kind: 'p', from: 'e2', square: 'e4' }]);
    const taking = lastStep(game('e4 d5 exd5'));
    expect(taking).toMatchObject([
      { from: 'e4', square: 'd5', white: true, taken: false },
      { square: 'd5', white: false, taken: true },
    ]);
    const [, taken] = taking as [Man, Man];
    expect(poseOf(taken, 0.3, false).size).toBe(1);
    expect(poseOf(taken, 1, false).size).toBe(0);
    expect(settled(taking)).toMatchObject([{ from: 'd5', square: 'd5' }]);
  });

  it('castle with both, and the rook goes over the king', () => {
    const [king, rook] = lastStep(game('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O')).sort((a, b) => a.kind.localeCompare(b.kind));
    expect(king).toMatchObject({ kind: 'k', from: 'e1', square: 'g1' });
    expect(rook).toMatchObject({ kind: 'r', from: 'h1', square: 'f1' });
    expect(poseOf(rook as Man, 0.5, false).y).toBeGreaterThan(1);
    expect(poseOf(king as Man, 0.5, false).y).toBeLessThan(0.2);
  });

  it('take in passing: the pawn beside the way goes', () => {
    expect(lastStep(game('e4 a6 e5 d5 exd6'))).toMatchObject([
      { from: 'e5', square: 'd6', taken: false },
      { square: 'd5', taken: true, white: false },
    ]);
  });

  it('a pawn becomes a queen on its way, or on the spot when it is there already', () => {
    const start = '7k/P7/8/8/8/8/8/K7 w - - 0 1';
    const queen = menOf('Q6k/8/8/8/8/8/8/K7 b - - 0 1');
    expect(changed(menOf(start), queen, ['a7', 'a8']).filter((man) => man.from !== man.square)).toMatchObject([{ kind: 'q', from: 'a7', square: 'a8' }]);
    // While the player chooses, the pawn stands on the last rank.
    const there = menOf('P6k/8/8/8/8/8/8/K7 w - - 0 1');
    const chosen = changed(there, queen, ['a7', 'a8']);
    expect(isMoving(chosen)).toBe(false);
    expect(chosen).toHaveLength(3);
  });

  it('go back when a move is taken back, also the piece that was taken', () => {
    const chess = game('e4 d5 exd5 Qxd5');
    const now = menOf(chess.fen());
    chess.undo();
    chess.undo();
    const back = changed(now, menOf(chess.fen()), ['d7', 'd5']);
    expect(back.filter(({ from, square }) => from !== square).map(({ kind, from, square }) => kind + from + square)).toEqual(['qd5d8']);
    expect(settled(back)).toHaveLength(32);
  });

  it('the StormTrack piece keeps its counter', () => {
    const chess = game('Nf3 e5 Nxe5');
    const after = menOf(chess.fen(), 'e5');
    chess.undo();
    expect(changed(menOf(chess.fen(), 'f3'), after, ['f3', 'e5']).filter(({ storm }) => storm)).toMatchObject([{ from: 'f3', square: 'e5', taken: false }]);
  });

  it('every game of random moves ends with exactly the pieces of its position', () => {
    let state = 7;
    const chance = (count: number) => (state = (state * 48271) % 2147483647) % count;
    const chess = new Chess();
    let men = menOf(chess.fen());
    for (let ply = 0; ply < 160 && !chess.isGameOver(); ply++) {
      const moves = chess.moves({ verbose: true });
      const move = moves[chance(moves.length)];
      if (!move) break;
      chess.move(move);
      men = settled(changed(men, menOf(chess.fen()), [move.from, move.to]));
      expect(men.map(({ square, kind, white }) => `${square}${kind}${white}`).sort()).toEqual(
        menOf(chess.fen()).map(({ square, kind, white }) => `${square}${kind}${white}`).sort(),
      );
    }
  });
});

describe('a tap on the 3D board', () => {
  const outlines = new Map<Piece, Outline>();
  beforeAll(async () => {
    for (const kind of PIECES) outlines.set(kind, outlineOf(await shapeOf(kind, 'board'), 0.72));
  });
  /** `chosen` hovers over its square. */
  const standing = (fen: string, black: boolean, chosen?: Square): Standing[] =>
    menOf(fen).map(({ square, kind, white }) => {
      const [x, z] = spotOf(square, black);
      return { square, own: white !== black, x, y: square === chosen ? 0.13 : 0, z, outline: outlines.get(kind) as Outline };
    });

  it('knows how high and how wide every piece is', () => {
    const high = PIECES.map((kind) => [kind, outlines.get(kind)?.height ?? 0] as const).sort((a, b) => a[1] - b[1]);
    expect(high.map(([kind]) => kind)).toEqual(['p', 'r', 'n', 'b', 'q', 'k']);
    expect(high.at(-1)?.[1]).toBeCloseTo(1.37, 1);
    for (const [, { radii }] of outlines) expect(Math.max(...radii)).toBeLessThan(0.45);
  });

  it('meets the piece on its head and on its square, and the empty square between the pieces', () => {
    for (const black of [false, true]) {
      const men = standing(new Chess().fen(), black);
      const view = viewOf(HOME, 1);
      const see = (square: Square, y: number, nearer = 0) => {
        const [x, z] = spotOf(square, black);
        return sightOf(rayAt(view, ...project(view, [x, y, z + nearer])), men, black).squares[0];
      };
      // The other side's pawn: the ball of its head, and the ground in front of its foot.
      const pawn = black ? 'd2' : 'd7';
      expect(see(pawn, 0.6)).toBe(pawn);
      expect(see(pawn, 0, 0.42)).toBe(pawn);
      // The player's own queen hides the foot of the pawn before her, not its head.
      const own = black ? 'd7' : 'd2';
      expect(see(own, 0.6)).toBe(own);
      expect(see(own, 0, 0.42)).toBe(black ? 'd8' : 'd1');
      for (const file of 'abcdefgh') for (const rank of '3456') expect(see(`${file}${rank}` as Square, 0)).toBe(`${file}${rank}`);
    }
  });

  it('looks past the pieces of the player, and at those of the other side', () => {
    const chess = new Chess();
    for (const san of ['e4', 'e5', 'Qh5', 'Nc6']) chess.move(san);
    const men = standing(chess.fen(), false);
    const view = viewOf(HOME, 1);
    const at = (square: Square, y: number) => {
      const [x, z] = spotOf(square, false);
      return sightOf(rayAt(view, ...project(view, [x, y, z])), men, false);
    };
    // From the top of a bishop the eye looks at the square behind it, through the pawn that stands there.
    expect(at('f1', 1.05)).toEqual({ squares: ['f1', 'f2'], piece: true, dot: undefined });
    // A pawn of the other side hides e6, and nobody means a square behind it.
    expect(at('e5', 0.75)).toEqual({ squares: ['e5'], piece: true, dot: undefined });
    expect(at('e6', 0)).toEqual({ squares: ['e6'], piece: false, dot: 'e6' });
  });

  it('on any dot is that move, wherever the eye is and whatever stands before it', () => {
    let state = 11;
    const chance = (count: number) => (state = (state * 48271) % 2147483647) % count;
    const views = [HOME, { ...HOME, pitch: LIMITS.lowest }, { ...HOME, pitch: 0.65 }, { ...HOME, pitch: LIMITS.highest }, { ...HOME, yaw: 2.6 }, { yaw: -0.7, pitch: 0.6, zoom: 2, x: 1, z: -1 }].map((camera) => viewOf(camera, 1));
    let hidden = 0;
    const missed: string[] = [];
    for (let round = 0; round < 4; round++) {
      const chess = new Chess();
      for (let ply = 0; ply < 60 && !chess.isGameOver(); ply++) {
        const moves = chess.moves();
        chess.move(moves[chance(moves.length)] ?? '');
        // Every ninth position: White and Black in turn.
        if (ply % 9 !== 5) continue;
        const black = chess.turn() === 'b';
        const dests = legalDests(chess);
        for (const [from, targets] of dests) {
          const men = standing(chess.fen(), black, from);
          for (const to of targets.filter((square) => !chess.get(square))) {
            for (const view of views) {
              const [x, z] = spotOf(to, black);
              const sight = sightOf(rayAt(view, ...project(view, [x + 0.1, 0, z + 0.1])), men, black);
              const first = sight.squares[0];
              if (first && first !== to) hidden++;
              // Only a piece that can be taken comes before the dot.
              const wanted = from + (first && targets.includes(first) ? first : to);
              const meant = tapOn(sight, from, dests);
              const move = typeof meant === 'object' && 'to' in meant ? meant.from + meant.to : 'no move';
              if (move !== wanted) missed.push(`${chess.fen()}: ${wanted}, not ${move}`);
            }
          }
        }
      }
    }
    expect(missed).toEqual([]);
    expect(hidden, 'dots behind a piece').toBeGreaterThan(100);
  });

  it('on the chosen piece itself lets it go, also when a dot is behind its head', () => {
    const chess = new Chess();
    for (const san of ['e4', 'e5', 'Qe2', 'Nc6', 'Qd1', 'Nf6']) chess.move(san);
    const dests = legalDests(chess);
    const view = viewOf(HOME, 1);
    for (const from of ['e1', 'd1', 'f1'] as Square[]) {
      const men = standing(chess.fen(), false, from);
      const [x, z] = spotOf(from, false);
      const tapAt = (y: number) => tapOn(sightOf(rayAt(view, ...project(view, [x, y, z])), men, false), from, dests);
      for (const y of [0, 0.2, 0.4, 0.6]) expect(tapAt(y)).toBe('drop');
    }
  });

  const piece = (...squares: Square[]): Sight => ({ squares, piece: true, dot: undefined });
  const empty = (...squares: Square[]): Sight => ({ squares, piece: false, dot: undefined });

  it('chooses, changes the choice, moves and lets go', () => {
    const chess = new Chess();
    chess.move('e4');
    chess.move('d5');
    const dests = legalDests(chess);
    expect(tapOn(piece('g1'), undefined, dests)).toEqual({ choose: 'g1' });
    expect(tapOn(piece('d5'), undefined, dests)).toBe('nothing');
    expect(tapOn(empty('e5'), undefined, dests)).toBe('nothing');
    expect(tapOn(empty(), undefined, dests)).toBe('nothing');
    expect(tapOn(piece('d5'), 'e4', dests)).toEqual({ from: 'e4', to: 'd5' });
    expect(tapOn(piece('g1'), 'e4', dests)).toEqual({ choose: 'g1' });
    expect(tapOn(piece('e4'), 'e4', dests)).toBe('drop');
    expect(tapOn(empty('h5'), 'e4', dests)).toBe('drop');
    expect(tapOn(empty(), 'e4', dests)).toBe('drop');
    // A piece that cannot be taken: the tap missed, and what is chosen stays chosen.
    expect(tapOn(piece('d8'), 'e4', dests)).toBe('nothing');
  });

  it('goes past a piece with which nothing can be done', () => {
    const dests = legalDests(new Chess());
    // The king stands before the pawn and cannot move.
    expect(tapOn(piece('e1', 'e2'), undefined, dests)).toEqual({ choose: 'e2' });
    expect(tapOn(piece('e1', 'e2'), 'g1', dests)).toEqual({ choose: 'e2' });
    expect(tapOn(piece('h1', 'h3'), 'g1', dests)).toEqual({ from: 'g1', to: 'h3' });
    expect(tapOn(piece('f2', 'f3'), 'g1', dests)).toEqual({ choose: 'f2' });
    expect(tapOn(piece('g1', 'f3'), 'g1', dests)).toBe('drop');
    expect(tapOn(piece('e1'), 'g1', dests)).toBe('nothing');
  });

  it('means the dot, not the piece before it, unless that can be taken or nothing goes there', () => {
    const chess = new Chess();
    for (const san of ['e4', 'd5', 'Bb5+', 'c6']) chess.move(san);
    const dests = legalDests(chess);
    expect(tapOn({ ...piece('e1', 'e2'), dot: 'e2' }, 'b5', dests)).toEqual({ from: 'b5', to: 'e2' });
    expect(tapOn({ ...piece('e1', 'e2'), dot: 'e2' }, 'e1', dests)).toEqual({ from: 'e1', to: 'e2' });
    expect(tapOn({ ...piece('c6'), dot: 'c7' as Square }, 'b5', dests)).toEqual({ from: 'b5', to: 'c6' });
    expect(tapOn({ ...piece('e1', 'e2'), dot: 'e2' }, undefined, dests)).toEqual({ choose: 'e1' });
    expect(tapOn({ ...piece('g1', 'g3'), dot: 'g3' }, 'b5', dests)).toEqual({ choose: 'g1' });
  });
});

describe('a pawn that waits on the last rank', () => {
  const fen = '3r2k1/4P3/8/8/8/8/8/4K3 w - - 0 1';

  it('goes there, takes what stands there, and becomes what the player chose', () => {
    const before = menOf(fen);
    const waits = gone(menOf(fen), 'e7', 'd8');
    expect(waits.map(({ square, kind }) => square + kind).sort()).toEqual(['d8p', 'e1k', 'g8k']);
    const going = changed(before, waits, undefined);
    expect(going.find(({ kind, taken }) => kind === 'p' && !taken)).toMatchObject({ from: 'e7', square: 'd8' });
    expect(going.find(({ taken }) => taken)).toMatchObject({ kind: 'r', square: 'd8' });
    // The queen is there at once: nothing moves, and nothing is taken any more.
    const crowned = changed(settled(going), menOf('3Q2k1/8/8/8/8/8/8/4K3 b - - 0 1'), ['e7', 'd8']);
    expect(crowned.find(({ square }) => square === 'd8')).toMatchObject({ kind: 'q', from: 'd8' });
    expect(isMoving(crowned)).toBe(false);
  });

  it('goes back when the player does not want to', () => {
    const waits = settled(gone(menOf(fen), 'e7', 'd8'));
    const back = changed(waits, menOf(fen));
    expect(back.find(({ kind }) => kind === 'p')).toMatchObject({ from: 'd8', square: 'e7' });
    expect(sameMen(settled(back), menOf(fen))).toBe(true);
    expect(sameMen(waits, menOf(fen))).toBe(false);
  });
});

describe('a piece that is followed through a game', () => {
  const after = (start: Square, ...sans: string[]) => {
    const chess = new Chess();
    for (const san of sans) chess.move(san);
    return trackPiece(chess.history({ verbose: true }), start);
  };

  it('is where its moves have led it', () => {
    expect(after('g1')).toBe('g1');
    expect(after('g1', 'Nf3', 'e5', 'Nxe5', 'd6', 'Nf3')).toBe('f3');
    // Another knight on its first square is another knight.
    expect(after('b1', 'Nf3', 'e5', 'Nc3', 'd6', 'Ng1', 'a6', 'Nb1')).toBe('b1');
  });

  it('castles as a king and as a rook, on both sides', () => {
    const short = ['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Bc5', 'O-O', 'O-O'];
    expect([after('e1', ...short), after('h1', ...short), after('e8', ...short), after('h8', ...short)]).toEqual(['g1', 'f1', 'g8', 'f8']);
    const long = ['d4', 'd5', 'Nc3', 'Nc6', 'Bf4', 'Bf5', 'Qd2', 'Qd7', 'O-O-O', 'O-O-O'];
    expect([after('a1', ...long), after('a8', ...long), after('h1', ...long)]).toEqual(['d1', 'd8', 'h1']);
  });

  it('is gone when it was taken, also in passing', () => {
    expect(after('g8', 'e4', 'Nf6', 'e5', 'a6', 'exf6', 'a5')).toBeUndefined();
    expect(after('d7', 'e4', 'a6', 'e5', 'd5', 'exd6')).toBeUndefined();
    expect(after('e2', 'e4', 'a6', 'e5', 'd5', 'exd6')).toBe('d6');
  });
});
