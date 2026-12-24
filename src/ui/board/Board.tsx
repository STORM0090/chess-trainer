import { useEffect, useRef } from 'preact/hooks';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Dests as BoardDests, Key } from '@lichess-org/chessground/types';
import type { Square } from 'chess.js';
import '@lichess-org/chessground/assets/chessground.base.css';
import './boards.css';
import './sets/classic.css';
import type { Color, Dests } from '../../core/chess-helpers';
import { moveEffect } from '../../core/move-sound';
import type { Snow } from '../../core/snow';
import { moveFeedback, pickFeedback } from '../feedback';
import { improveDrag } from './drag';
import { useCover } from './winter';

export interface BoardProps {
  fen: string;
  orientation: Color;
  turnColor: Color;
  /** Which side the user may move. `undefined` makes the board read-only. */
  movableColor: Color | 'both' | undefined;
  dests: Dests;
  lastMove: [Square, Square] | undefined;
  inCheck: boolean;
  /**
   * Change this to force the board back to `fen` even when `fen` itself did not change,
   * for example after a cancelled promotion, when the pawn already sits on the last rank.
   */
  syncKey: number;
  /** Called after the user moved a piece by tapping two squares or by dragging, or a premove was played. */
  onMove: (from: Square, to: Square, premove: boolean) => void;
  /**
   * The user may make one move ahead while the other side is to move. It is played as soon as
   * the board shows a position with the user to move, or dropped when it is not legal there.
   */
  premove?: boolean;
  /** The change to this position makes no sound: a jump, not a move. */
  silent?: boolean;
  /** A hint drawn over the board: `piece` circles one square, `move` draws an arrow. */
  hint?: BoardHint;
  /** Snow on squares and pieces, in winter; without it snow only falls. */
  snow?: Snow | undefined;
}

export type BoardHint =
  | { kind: 'piece'; square: Square }
  | { kind: 'move'; from: Square; to: Square };

function hintShapes(hint: BoardHint | undefined): DrawShape[] {
  if (!hint) return [];
  return hint.kind === 'piece'
    ? [{ orig: hint.square, brush: 'green' }]
    : [{ orig: hint.from, dest: hint.to, brush: 'green' }];
}

function positionConfig(props: BoardProps): Config {
  return {
    fen: props.fen,
    orientation: props.orientation,
    turnColor: props.turnColor,
    check: props.inCheck,
    lastMove: props.lastMove,
    movable: {
      free: false,
      color: props.movableColor,
      // chess.js squares and chessground keys are the same strings ("e4").
      dests: props.dests as BoardDests,
      showDests: true,
    },
    premovable: { enabled: props.premove === true },
  };
}

/** A thin Preact wrapper around chessground. All chess rules live outside, in chess.js. */
export function Board(props: BoardProps) {
  const element = useRef<HTMLDivElement>(null);
  const api = useRef<Api | undefined>(undefined);
  const onMove = useRef(props.onMove);
  onMove.current = props.onMove;
  /** The position whose move was heard last, and the player's latest move on this board. */
  const heardFen = useRef(props.fen);
  const ownMove = useRef('');

  useEffect(() => {
    const wrap = element.current;
    if (!wrap) return;
    const board = Chessground(wrap, {
      ...positionConfig(props),
      coordinates: true,
      // Dragging a piece must not scroll the page under the finger.
      blockTouchScroll: true,
      // Lights the target square under the finger; `:hover` does that for a mouse only.
      jsHover: true,
      animation: { enabled: true, duration: 180 },
      highlight: { lastMove: true, check: true },
      draggable: { enabled: true, showGhost: true },
      selectable: { enabled: true },
      // The user cannot draw; the app draws hints.
      drawable: { enabled: false, visible: true, autoShapes: hintShapes(props.hint) },
      events: {},
    });
    board.set({
      movable: {
        events: {
          after: (from: Key, to: Key, { premove }) => {
            ownMove.current = from + to;
            onMove.current(from as Square, to as Square, premove);
          },
        },
      },
      events: {
        select: (key: Key) => {
          if (board.state.movable.dests?.has(key)) pickFeedback();
        },
      },
    });
    api.current = board;

    // chessground caches the board's screen position and refreshes it only on scroll and
    // resize. When something above the board appears or disappears (the update banner),
    // the cache goes stale and taps land one row off. Refresh it before every touch.
    const refreshBounds = () => board.state.dom.bounds.clear();
    wrap.addEventListener('touchstart', refreshBounds, { capture: true, passive: true });
    wrap.addEventListener('mousedown', refreshBounds, { capture: true });
    const stopDrag = improveDrag(wrap, board);

    return () => {
      stopDrag();
      wrap.removeEventListener('touchstart', refreshBounds, { capture: true });
      wrap.removeEventListener('mousedown', refreshBounds, { capture: true });
      board.destroy();
      api.current = undefined;
    };
    // Created once; later changes go through the effect below.
  }, []);

  useEffect(() => {
    api.current?.set(positionConfig(props));
    // dests, lastMove and inCheck are all derived from the position, so `fen` covers them.
  }, [props.fen, props.orientation, props.turnColor, props.movableColor, props.syncKey, props.premove]);

  const cover = useCover(element, props.snow);
  // Every move that appears on a board is heard, whoever made it.
  useEffect(() => {
    const effect = moveEffect(heardFen.current, props.fen, props.lastMove);
    heardFen.current = props.fen;
    if (effect && !props.silent) moveFeedback(effect, props.lastMove?.join('') === ownMove.current);
    ownMove.current = '';
    cover.current?.show(props.snow, effect !== undefined && !props.silent);
  }, [props.fen]);

  // A piece that went back, or the board turned round: chessground has drawn its pieces again.
  useEffect(() => cover.current?.show(props.snow, false), [props.orientation, props.syncKey]);

  // After the sound of the move that was waited for.
  useEffect(() => {
    if (props.premove === undefined) return;
    if (!props.premove) api.current?.cancelPremove();
    else if (props.movableColor === props.turnColor) api.current?.playPremove();
  }, [props.fen, props.turnColor, props.movableColor, props.syncKey, props.premove]);

  const hintKey = props.hint ? JSON.stringify(props.hint) : '';
  useEffect(() => {
    api.current?.setAutoShapes(hintShapes(props.hint));
  }, [hintKey]);

  return <div class="board" ref={element} />;
}
