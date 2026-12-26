import type { ComponentChildren, ComponentType } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { TRIAL } from '../../build-info';
import { t } from '../../i18n';
import { doorFound } from '../../storage/door';
import { updateSettings, useStore } from '../../storage/store';
import type { Board3DProps } from '../board3d/Board3D';
import type { Stage, StageState } from '../board3d/stage';
import { spotOf } from '../board3d/men';
import { lazyScreen } from '../lazy';
import { loadPart } from '../load-part';
import { StormBadge, StormPlus } from '../play/StormBadge';
import type { Track } from '../play/useTrack';
import { Board } from './Board';

/** The way to the hidden mode. It is loaded after a game was lost, and when it does not come nothing is missed. */
const Secret = lazyScreen(() => import('../../chess2/flip/Secret').then((file) => file.Secret), true);

/** The code of the 3D board; it stays once it is loaded. */
let loaded: ComponentType<Board3DProps> | undefined;

interface GameBoardProps extends Omit<Board3DProps, 'camera' | 'shown' | 'tell' | 'onLook' | 'stage' | 'storm' | 'counts'> {
  /** The piece that counts its captures. */
  track: Track | undefined;
  /** How many moves were made. */
  ply: number;
  /** The game is over, and the bot has won it. */
  lost?: boolean;
  /** Stands right under the board, above the buttons: the clock of the player. */
  children?: ComponentChildren;
}

/**
 * The board of a game: the usual one or, when the player wants it, the 3D one. The usual board stays
 * until the other is ready, and comes back when the device cannot show it.
 */
export function GameBoard({ waiting, track, ply, lost = false, children, ...board }: GameBoardProps) {
  const { board3d, camera } = useStore().data.settings;
  const [Board3D, setBoard3D] = useState(() => loaded);
  const [state, setState] = useState<'loading' | StageState>('loading');
  const stage = useRef<Stage | null>(null);
  /** In the next game the 3D board is there at once: no usual board for a blink of an eye before it. */
  const [again, setAgain] = useState(board3d && loaded !== undefined);
  const shown = board3d && Board3D !== undefined && (again || state === 'ready');

  const black = board.orientation === 'black';
  // Until the game is lost there is nothing of the secret here, not even its files: it can disturb no move.
  const [hidden] = useState(() => TRIAL && !doorFound());
  const secret = useRef(false);
  secret.current ||= hidden && lost && (!board3d || shown);
  const seen = useRef(shown);
  seen.current = shown;
  const [square, number] = [track?.square, track?.number];
  const storm = useMemo(() => (square && number !== undefined ? { square, number } : undefined), [square, number]);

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
        {!shown && <Board {...board} counts={square} />}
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
        {secret.current && <Secret fen={board.fen} black={black} check={board.inCheck} stage={() => (seen.current ? stage.current : undefined)} />}
        {track && (
          <StormPlus
            track={track}
            ply={ply}
            placeOf={(at) => {
              const [x, z] = spotOf(at, black);
              // In 3D it comes out over the head of the piece.
              return (shown && stage.current?.placeOf(at, 1)) || [(x + 4) / 8, (z + 4) / 8];
            }}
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
        {track && <StormBadge track={track} />}
      </div>
    </>
  );
}
