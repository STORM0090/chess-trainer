// A dragged piece that is let go where it may not land glides back instead of jumping.
// chessground puts it back at once and has no setting for this, so the board remembers where
// the finger left the piece and plays the way back over the finished position.

const GLIDE_MS = 140;

interface PieceNode extends HTMLElement {
  /** chessground's name for the square of the piece. It changes when the move is played. */
  cgKey?: string;
}

/** Watches one board. Returns the function that stops it. */
export function glideBack(wrap: HTMLElement): () => void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onRelease = () => {
    const piece = calm.matches ? null : wrap.querySelector<PieceNode>('piece.dragging');
    if (!piece) return;
    const key = piece.cgKey;
    const left = piece.getBoundingClientRect();
    const showWayBack = () => {
      // The move was played, or chessground is already moving the piece itself.
      if (!piece.isConnected || piece.cgKey !== key) return;
      if (piece.classList.contains('dragging') || piece.classList.contains('anim')) return;
      const home = piece.getBoundingClientRect();
      const x = left.left + left.width / 2 - (home.left + home.width / 2);
      const y = left.top + left.height / 2 - (home.top + home.height / 2);
      // Let go over its own square: nothing to show.
      if (home.width === 0 || Math.hypot(x, y) < home.width) return;
      const at = piece.style.transform;
      piece.animate(
        [
          { transform: `translate(${x}px, ${y}px) ${at} scale(${left.width / home.width})`, zIndex: 11 },
          { transform: at, zIndex: 11 },
        ],
        { duration: GLIDE_MS, easing: 'ease-out' },
      );
    };
    // chessground redraws in the next frame; the frame after it sees the result.
    requestAnimationFrame(() => requestAnimationFrame(showWayBack));
  };
  // Capture on the window: before chessground's own listener on the document.
  window.addEventListener('touchend', onRelease, { capture: true, passive: true });
  window.addEventListener('mouseup', onRelease, { capture: true });
  return () => {
    window.removeEventListener('touchend', onRelease, { capture: true });
    window.removeEventListener('mouseup', onRelease, { capture: true });
  };
}
