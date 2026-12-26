import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import {
  chooseStorm,
  countStorm,
  dressStorm,
  emptyStorm,
  favourites,
  kindAt,
  placeFor,
  STARTS,
  stormPiece,
  totalOf,
  type Start,
} from '../src/core/storm';
import { follow } from '../src/core/track';

/** What the piece captured in this game, as the player of that side. */
function captured(moves: string, start: Start, side: 'white' | 'black' = 'white', fen?: string) {
  const chess = new Chess(fen);
  for (const move of moves.split(' ')) chess.move(move);
  return follow(chess.history({ verbose: true }), placeFor(start, side)).captures.map(({ kind, on }) => kind + on);
}

describe('what a piece captures in a game', () => {
  it('counts only the captures of that piece, in order', () => {
    const game = 'Nf3 e5 Nxe5 Nc6 Nxc6 dxc6 e4 Qd4';
    expect(captured(game, 'g1')).toEqual(['pe5', 'nc6']);
    expect(captured(game, 'b1')).toEqual([]);
    // For Black it is the piece on the other side of the board: the pawn d7 took the knight.
    expect(captured(game, 'd2', 'black')).toEqual(['nc6']);
  });

  it('stops when the piece is taken: what takes it is not the piece', () => {
    expect(captured('e4 d5 exd5 Qxd5 Nc3 Qxg2 Bxg2', 'e2')).toEqual(['pd5']);
  });

  it('knows a capture in passing, and where the pawn stands after it', () => {
    expect(captured('e4 a6 e5 d5 exd6 Nc6 dxc7', 'e2')).toEqual(['pd6', 'pc7']);
  });

  it('follows the rook through castling on both sides', () => {
    expect(captured('O-O a6 Rxf7', 'h1', 'white', '4k3/p4p2/8/8/8/8/8/R3K2R w KQ - 0 1')).toEqual(['pf7']);
    expect(captured('O-O-O a6 Rxd7', 'a1', 'white', '4k3/p2p4/8/8/8/8/8/R3K2R w KQ - 0 1')).toEqual(['pd7']);
    expect(captured('a4 O-O a5 Rxf2', 'h1', 'black', 'r3k2r/8/8/8/8/8/P4P2/6K1 w kq - 0 1')).toEqual(['pf2']);
  });

  it('a pawn that became a queen is still the same piece', () => {
    const chess = new Chess('r3k3/pP6/8/8/8/8/8/4K3 w - - 0 1');
    for (const move of ['bxa8=Q+', 'Kd7', 'Qxa7+']) chess.move(move);
    const path = follow(chess.history({ verbose: true }), 'b7');
    expect(path).toEqual({ at: 'a7', captures: [{ kind: 'r', on: 'a8' }, { kind: 'p', on: 'a7' }] });
  });

  it('a move that was taken back never gets in', () => {
    const chess = new Chess();
    for (const move of ['Nf3', 'e5', 'Nxe5', 'd6']) chess.move(move);
    chess.undo();
    chess.undo();
    chess.move('d4');
    expect(follow(chess.history({ verbose: true }), 'g1').captures).toEqual([]);
  });
});

describe('the places of the pieces', () => {
  it('sixteen, each with a mirror for Black', () => {
    const chess = new Chess();
    expect(new Set(STARTS).size).toBe(16);
    for (const start of STARTS) {
      expect(chess.get(placeFor(start, 'white'))).toEqual({ type: kindAt(start), color: 'w' });
      expect(chess.get(placeFor(start, 'black'))).toEqual({ type: kindAt(start), color: 'b' });
    }
  });
});

describe('the numbers', () => {
  it('begin at nothing and grow with every game; every piece has its own', () => {
    let storm = chooseStorm(emptyStorm(), 'g1');
    expect(totalOf(stormPiece(storm, 'g1'))).toBe(0);
    storm = countStorm(storm, 'g1', ['p', 'p', 'q']);
    storm = countStorm(storm, 'g1', ['b']);
    storm = countStorm(storm, 'a2', ['n']);
    expect(storm.pieces.g1).toEqual({ taken: { p: 2, n: 0, b: 1, r: 0, q: 1 }, best: 3, skin: 'wood' });
    expect(totalOf(stormPiece(storm, 'a2'))).toBe(1);
    const other = chooseStorm(storm, 'a2');
    expect(other.pieces).toEqual(storm.pieces);
    expect(countStorm(storm, 'g1', [])).toBe(storm);
  });

  it('a new skin leaves the numbers alone', () => {
    const storm = dressStorm(countStorm(emptyStorm(), 'g1', ['p']), 'g1', 'gold');
    expect(storm.pieces.g1).toEqual({ taken: { p: 1, n: 0, b: 0, r: 0, q: 0 }, best: 1, skin: 'gold' });
    expect(countStorm(storm, 'g1', ['r']).pieces.g1?.skin).toBe('gold');
  });

  it('names the two kinds taken most often; the more valuable one first when they are equal', () => {
    const storm = countStorm(emptyStorm(), 'g1', ['p', 'n', 'b', 'p', 'q']);
    expect(favourites(stormPiece(storm, 'g1'))).toEqual([{ kind: 'p', count: 2 }, { kind: 'q', count: 1 }]);
    expect(favourites(stormPiece(storm, 'b1'))).toEqual([]);
  });
});
