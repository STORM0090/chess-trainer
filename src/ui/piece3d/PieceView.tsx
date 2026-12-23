import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import type { Piece } from './pieces.ts';
import type { Colour } from './renderer.ts';
import { openViewer, type Counter, type Viewer, type ViewerState } from './viewer.ts';

interface PieceViewProps {
  piece: Piece;
  colour: Colour;
  counter?: Counter | undefined;
  /** What a screen reader says. */
  label: string;
}

/** One piece in 3D on a plain stage. It turns under the finger, in every direction. */
export function PieceView({ piece, colour, counter, label }: PieceViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<Viewer | undefined>(undefined);
  const [state, setState] = useState<'loading' | ViewerState>('loading');

  useEffect(() => {
    if (!canvas.current) return;
    const opened = openViewer(canvas.current, setState);
    viewer.current = opened;
    return () => opened.close();
  }, []);
  useEffect(() => viewer.current?.show(piece, colour, counter), [piece, colour, counter?.storm, counter?.number]);

  return (
    <div class={`piece-stage piece-stage-${colour}`}>
      <canvas ref={canvas} class="piece-canvas" role="img" aria-label={label} tabIndex={0} data-state={state} />
      {state !== 'ready' && (
        <p class="piece-message" role="status">
          {state === 'loading' ? t.loading : t.pieces[state]}
        </p>
      )}
    </div>
  );
}
