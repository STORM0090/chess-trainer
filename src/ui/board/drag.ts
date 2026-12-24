// What chessground's drag lacks on a phone: the piece grows only when it is really dragged, the
// target square is always lit, a piece let go where it may not land glides back instead of
// jumping, and a drag broken off by the system leaves nothing behind.

import type { Api } from '@lichess-org/chessground/api';

const GLIDE_MS = 140;

/** Set on the board while a finger drags a piece. The look is in styles.css. */
const LIFTED = 'board-lifted';

/** chessground's name for the square of a piece or of a marked square. */
interface BoardNode extends HTMLElement {
  cgKey?: string;
}

/** Watches one board. Returns the function that stops it. */
export function improveDrag(wrap: HTMLElement, board: Api): () => void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** The piece that was let go and where it was on the screen. */
  let released: { piece: BoardNode; key: string | undefined; from: DOMRect } | undefined;

  // After chessground's own listener on the document, so the position is the new one.
  const onTouchMove = () => {
    const drag = board.state.draggable.current;
    if (!drag) return;
    const moved = Math.hypot(drag.pos[0] - drag.origPos[0], drag.pos[1] - drag.origPos[1]);
    if (moved >= board.state.draggable.distance) wrap.classList.add(LIFTED);
    // chessground lights the first square with this key, but squares it no longer shows keep
    // their old key in the page and could be found first.
    for (const square of wrap.querySelectorAll<BoardNode>('square.move-dest, square.premove-dest')) {
      if (square.style.display === 'none') delete square.dataset['key'];
      else square.dataset['key'] = square.cgKey;
    }
  };

  // Before chessground hears of it.
  const onRelease = () => {
    const piece = wrap.querySelector<BoardNode>('piece.dragging');
    released = piece ? { piece, key: piece.cgKey, from: piece.getBoundingClientRect() } : undefined;
  };

  const showWayBack = ({ piece, key, from }: NonNullable<typeof released>) => {
    // The move was played, or chessground is already moving the piece itself.
    if (!piece.isConnected || piece.cgKey !== key || piece.classList.contains('anim')) return;
    const home = piece.getBoundingClientRect();
    const x = from.left + from.width / 2 - (home.left + home.width / 2);
    const y = from.top + from.height / 2 - (home.top + home.height / 2);
    // Let go over its own square: nothing to show.
    if (home.width === 0 || Math.hypot(x, y) < home.width) return;
    const at = piece.style.transform;
    piece.animate(
      [
        { transform: `translate(${x}px, ${y}px) ${at} scale(${from.width / home.width})`, zIndex: 11 },
        { transform: at, zIndex: 11 },
      ],
      { duration: GLIDE_MS, easing: 'ease-out' },
    );
  };

  // After chessground: its redraw is queued first, so ours runs after it in the same frame and
  // the piece is never painted at home before the way back starts.
  const onReleased = () => {
    wrap.classList.remove(LIFTED);
    const last = released;
    released = undefined;
    if (!last) return;
    // A second finger ends the drag without a redraw.
    if (!board.state.draggable.current) board.state.dom.redraw();
    requestAnimationFrame(() => {
      if (!calm.matches && !last.piece.classList.contains('dragging')) showWayBack(last);
    });
  };

  // The system took the touch: a back gesture, the notification shade. chessground has no
  // listener for that and would leave the piece hanging.
  const onTouchCancel = () => {
    wrap.classList.remove(LIFTED);
    if (board.state.draggable.current) board.cancelMove();
  };

  const listeners: [string, () => void, boolean][] = [
    ['touchmove', onTouchMove, false],
    ['touchend', onRelease, true],
    ['mouseup', onRelease, true],
    ['touchend', onReleased, false],
    ['mouseup', onReleased, false],
    ['touchcancel', onTouchCancel, false],
  ];
  for (const [type, listener, capture] of listeners) {
    window.addEventListener(type, listener, { capture, passive: true });
  }
  return () => {
    for (const [type, listener, capture] of listeners) window.removeEventListener(type, listener, { capture });
  };
}
