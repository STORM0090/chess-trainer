import type { Chess, Square } from 'chess.js';
import type { ComponentChildren, ComponentType } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { TRIAL } from '../../build-info';
import type { Color } from '../../core/chess-helpers';
import { STORM_EXAMPLE, trackPiece } from '../../core/track';
import { t } from '../../i18n';
import { updateSettings, useStore } from '../../storage/store';
import type { Board3DProps } from '../board3d/Board3D';
import type { Stage, StageState } from '../board3d/stage';
import { loadPart } from '../load-part';
import { Board } from './Board';

/** The code of the 3D board; it stays once it is loaded. */
let loaded: ComponentType<Board3DProps> | undefined;

/**
 * The StormTrack piece of a game. It will be chosen when captures are counted (M13). Until then it is
 * the king's knight of the player, with an example on its counter, and only in previews.
 */
export function useStorm(chess: Chess, side: Color): Board3DProps['storm'] {
  return useMemo(() => {
    const square: Square | undefined = TRIAL ? trackPiece(chess.history({ verbose: true }), side === 'white' ? 'g1' : 'g8') : undefined;
    return square && { square, number: STORM_EXAMPLE };
  }, [chess.fen()]);
}

interface GameBoardProps extends Omit<Board3DProps, 'camera' | 'shown' | 'tell' | 'onLook' | 'stage'> {
  /** Stands right under the board, above the buttons: the clock of the player. */
  children?: ComponentChildren;
}

/**
 * The board of a game: the usual one or, when the player wants it, the 3D one. The usual board stays
 * until the other is ready, and comes back when the device cannot show it.
 */
export function GameBoard({ waiting, storm, children, ...board }: GameBoardProps) {
  const { board3d, camera } = useStore().data.settings;
  const [Board3D, setBoard3D] = useState(() => loaded);
  const [state, setState] = useState<'loading' | StageState>('loading');
  const stage = useRef<Stage | null>(null);
  /** In the next game the 3D board is there at once: no usual board for a blink of an eye before it. */
  const [again, setAgain] = useState(board3d && loaded !== undefined);
  const shown = board3d && Board3D !== undefined && (again || state === 'ready');

  const tell = (next: StageState) => {
    setState(next);
    if (next !== 'ready') updateSettings({ board3d: false });
  };
  useEffect(() => {
    if (!board3d || Board3D) return;
    let alive = true;
    loadPart(() => import('../board3d/Board3D')).then(
      (part) => {
        loaded = part.Board3D;
        if (alive) setBoard3D(() => part.Board3D);
      },
      () => alive && tell('failed'),
    );
    return () => {
      alive = false;
    };
  }, [board3d]);

  const message = board3d ? (state === 'ready' ? undefined : t.board3d.loading) : state === 'unsupported' || state === 'failed' ? t.board3d[state] : undefined;
  return (
    <>
      <div class="game-board">
        {!shown && <Board {...board} />}
        {board3d && Board3D && (
          <Board3D
            {...board}
            waiting={waiting}
            storm={storm}
            camera={camera}
            shown={shown}
            tell={tell}
            onLook={(next) => updateSettings({ camera: next })}
            stage={stage}
          />
        )}
      </div>
      {children}
      <div class="board-tools">
        <button
          type="button"
          class={`button${board3d ? ' button-chosen' : ''}`}
          aria-pressed={board3d}
          aria-label={t.board3d.name}
          onClick={() => {
            setState('loading');
            setAgain(false);
            updateSettings({ board3d: !board3d });
          }}
        >
          {t.board3d.toggle}
        </button>
        {shown && (
          <button type="button" class="button" disabled={camera === null} onClick={() => stage.current?.home()}>
            {t.board3d.home}
          </button>
        )}
        {message && (
          <p class={`hint-text${shown ? ' hint-late' : ''}`} role="status">
            {message}
          </p>
        )}
      </div>
    </>
  );
}
