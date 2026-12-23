import { Chess, SQUARES, type Square } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { legalDests } from '../src/core/chess-helpers';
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
import { changed, isMoving, menOf, poseOf, settled, spotOf, squareAt, type Man } from '../src/ui/board3d/men.ts';
import { outlineOf, squaresOn, tapOn, type Standing } from '../src/ui/board3d/pick.ts';
import { shapeOf } from '../src/ui/piece3d/pieces.ts';

/** Cameras from all sides, from low, from above and from near. */
const CAMERAS: Camera[] = [-3, -2.2, -0.7, 0, 0.4, 1.57, 2.9].flatMap((yaw) =>
  [LIMITS.lowest, 0.7, HOME.pitch, LIMITS.highest].flatMap((pitch) => [
    { yaw, pitch, zoom: 1, x: 0, z: 0 },
    { yaw, pitch, zoom: 2.3, x: -1.1, z: 1.8 },
  ]),
);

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
        const tops = [-1, 1].flatMap((x) => [-1, 1].map((z) => project(view, [x * 3.9, 1.05, z * 3.9])));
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
  const standing = async (fen: string, black: boolean): Promise<Standing[]> =>
    Promise.all(
      menOf(fen).map(async ({ square, kind }) => {
        const [x, z] = spotOf(square, black);
        return { square, x, z, outline: outlineOf(kind === 'n' ? await shapeOf('b') : await shapeOf(kind), 0.72) };
      }),
    );

  it('meets the piece on its head and on its square, and the empty square between the pieces', async () => {
    for (const black of [false, true]) {
      const men = await standing(new Chess().fen(), black);
      const view = viewOf(HOME, 1);
      const see = (square: Square, y: number, nearer = 0) => {
        const [x, z] = spotOf(square, black);
        return squaresOn(rayAt(view, ...project(view, [x, y, z + nearer])), men, black)[0];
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

  it('chooses, changes the choice, moves and lets go', () => {
    const chess = new Chess();
    chess.move('e4');
    chess.move('d5');
    const dests = legalDests(chess);
    expect(tapOn(['g1'], undefined, dests)).toEqual({ choose: 'g1' });
    expect(tapOn(['d5'], undefined, dests)).toBe('nothing');
    expect(tapOn(['e5'], undefined, dests)).toBe('nothing');
    expect(tapOn([], undefined, dests)).toBe('nothing');
    expect(tapOn(['d5'], 'e4', dests)).toEqual({ from: 'e4', to: 'd5' });
    expect(tapOn(['g1'], 'e4', dests)).toEqual({ choose: 'g1' });
    expect(tapOn(['e4'], 'e4', dests)).toBe('drop');
    expect(tapOn(['h5'], 'e4', dests)).toBe('drop');
    expect(tapOn([], 'e4', dests)).toBe('drop');
  });

  it('reaches a target behind a piece that is in the way, but not behind one of its own', () => {
    const chess = new Chess();
    const dests = legalDests(chess);
    expect(tapOn(['h7', 'f3'], 'g1', dests)).toEqual({ from: 'g1', to: 'f3' });
    expect(tapOn(['f2', 'f3'], 'g1', dests)).toEqual({ choose: 'f2' });
    // The rook cannot move, so nothing else can be meant than the square behind it.
    expect(tapOn(['h1', 'h3'], 'g1', dests)).toEqual({ from: 'g1', to: 'h3' });
    expect(tapOn(['g1', 'f3'], 'g1', dests)).toBe('drop');
  });
});
