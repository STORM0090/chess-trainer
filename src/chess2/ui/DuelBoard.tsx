import { useEffect, useRef } from 'preact/hooks';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Key, Piece, PiecesDiff, Role } from '@lichess-org/chessground/types';
import '@lichess-org/chessground/assets/chessground.base.css';
import { improveDrag } from '../../ui/board/drag';
import { pickFeedback } from '../../ui/feedback';
import { inCheck, legalOrders, nameOf, orderFrom, orderTo, type Order, type Position, type Side } from '../rules';
import { ROLES, pieceStyles } from './icons';

const COLORS = ['white', 'black'] as const;

export interface DuelBoardProps {
  position: Position;
  /** The player's side is below. */
  player: Side;
  /** The player may give an order now. */
  active: boolean;
  last: Order | undefined;
  /** Classes for squares: bushes, banners, where a piece of the bot could go. */
  marks: ReadonlyMap<string, string>;
  /** Change it to put the board back to the position: a promotion was called off. */
  syncKey: number;
  onMove: (from: string, to: string) => void;
  /** A square was touched. */
  onTouch: (square: string) => void;
}

const piecesOf = ({ board }: Position): Map<Key, Piece> => {
  const pieces = new Map<Key, Piece>();
  board.forEach((piece, square) => {
    // chessground knows six roles by type, but only puts their names into the page.
    if (piece) pieces.set(nameOf(square) as Key, { role: ROLES[Math.abs(piece)] as Role, color: COLORS[piece > 0 ? 0 : 1] });
  });
  return pieces;
};

function destsOf(position: Position): Map<Key, Key[]> {
  const dests = new Map<Key, Set<Key>>();
  for (const order of legalOrders(position)) {
    const from = nameOf(orderFrom(order)) as Key;
    dests.set(from, (dests.get(from) ?? new Set()).add(nameOf(orderTo(order)) as Key));
  }
  return new Map([...dests].map(([from, to]) => [from, [...to]]));
}

/** What has to change on the board to show these pieces. */
function difference(shown: ReadonlyMap<Key, Piece>, wanted: ReadonlyMap<Key, Piece>): PiecesDiff {
  const diff: PiecesDiff = new Map();
  for (const key of shown.keys()) if (!wanted.has(key)) diff.set(key, undefined);
  for (const [key, piece] of wanted) {
    const old = shown.get(key);
    if (old?.role !== piece.role || old.color !== piece.color) diff.set(key, piece);
  }
  return diff;
}

/** The flat board of the duel: chessground with the rules of Chess 2. */
export function DuelBoard(props: DuelBoardProps) {
  const { position, player, active, last, marks, syncKey } = props;
  const element = useRef<HTMLDivElement>(null);
  const api = useRef<Api | undefined>(undefined);
  const events = useRef(props);
  events.current = props;

  const show = (board: Api) => {
    const diff = difference(board.state.pieces, piecesOf(position));
    if (diff.size > 0) board.setPieces(diff);
    const { side } = position;
    board.set({
      orientation: COLORS[player],
      turnColor: COLORS[side],
      check: inCheck(position) ? COLORS[side] : false,
      lastMove: last === undefined ? undefined : [nameOf(orderFrom(last)) as Key, nameOf(orderTo(last)) as Key],
      movable: { free: false, color: active ? COLORS[player] : undefined, dests: active ? destsOf(position) : new Map() },
    });
  };

  useEffect(() => {
    const wrap = element.current;
    if (!wrap) return;
    const board = Chessground(wrap, {
      coordinates: true,
      blockTouchScroll: true,
      jsHover: true,
      // There is no castling here: a king next to its rook must not start one.
      autoCastle: false,
      animation: { enabled: true, duration: 200 },
      highlight: { lastMove: true, check: true, custom: new Map(marks) as Map<Key, string> },
      movable: {
        free: false,
        showDests: true,
        rookCastle: true,
        events: { after: (from, to) => events.current.onMove(from, to) },
      },
      premovable: { enabled: false },
      draggable: { enabled: true, showGhost: true },
      drawable: { enabled: false, visible: false },
      events: {
        select: (key) => {
          if (board.state.movable.dests?.has(key)) pickFeedback();
          events.current.onTouch(key);
        },
      },
    });
    board.state.pieces.clear();
    show(board);
    api.current = board;
    // As in ui/board/Board.tsx: something above the board may have appeared since the last touch.
    const refresh = () => board.state.dom.bounds.clear();
    wrap.addEventListener('touchstart', refresh, { capture: true, passive: true });
    wrap.addEventListener('mousedown', refresh, { capture: true });
    const stopDrag = improveDrag(wrap, board);
    return () => {
      stopDrag();
      wrap.removeEventListener('touchstart', refresh, { capture: true });
      wrap.removeEventListener('mousedown', refresh, { capture: true });
      board.destroy();
      api.current = undefined;
    };
    // Made once; later changes go through the effects below.
  }, []);

  useEffect(() => {
    if (api.current) show(api.current);
  }, [position, player, active, syncKey]);

  useEffect(() => {
    api.current?.set({ highlight: { custom: new Map(marks) as Map<Key, string> } });
  }, [marks]);

  return (
    <>
      <style>{pieceStyles()}</style>
      <div class="duel-board" ref={element} />
    </>
  );
}
