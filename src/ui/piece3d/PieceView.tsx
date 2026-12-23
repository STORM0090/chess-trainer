import { useEffect, useRef, useState } from 'preact/hooks';
import { fmt, t } from '../../i18n';
import '../board/sets/realistic.css';
import type { Piece } from './pieces.ts';
import type { Colour } from './renderer.ts';
import { openViewer, type Counter, type Viewer, type ViewerState } from './viewer.ts';

/** The names that the sets of pieces use. */
const ROLES: Record<Piece, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

interface PieceViewProps {
  piece: Piece;
  colour: Colour;
  counter?: Counter | undefined;
  /** Stands under the piece as long as it can be turned. */
  help: string;
}

/**
 * One piece in 3D on a plain stage. It turns under the finger, in every direction.
 * Without WebGL the stage has the picture from the realistic set.
 */
export function PieceView({ piece, colour, counter, help }: PieceViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<Viewer | undefined>(undefined);
  const [state, setState] = useState<'loading' | ViewerState>('loading');
  const words = { piece: t.pieces.names[piece], colour: t.pieces.colours[colour] };

  useEffect(() => {
    if (!canvas.current) return;
    const opened = openViewer(canvas.current, setState);
    viewer.current = opened;
    return () => opened.close();
  }, []);
  useEffect(() => viewer.current?.show(piece, colour, counter), [piece, colour, counter?.storm, counter?.number]);

  return (
    <>
      <div class={`piece-stage piece-stage-${colour}`} data-pieces="realistic">
        {state === 'unsupported' ? (
          <span class={`piece-still ${colour} ${ROLES[piece]}`} role="img" aria-label={fmt(t.pieces.still, words)} />
        ) : (
          <canvas
            ref={canvas}
            class="piece-canvas"
            role="img"
            aria-label={fmt(t.pieces.label, words)}
            tabIndex={0}
            data-state={state}
          />
        )}
        {(state === 'loading' || state === 'failed') && (
          <p class="piece-message" role="status">
            {state === 'failed' ? t.pieces.failed : t.loading}
          </p>
        )}
      </div>
      <p class="hint-text pieces-help">{state === 'unsupported' ? t.pieces.unsupported : help}</p>
    </>
  );
}
