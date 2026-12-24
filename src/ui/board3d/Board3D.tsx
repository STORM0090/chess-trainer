import type { Square } from 'chess.js';
import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import type { Camera } from '../../core/camera';
import { t } from '../../i18n';
import type { BoardProps } from '../board/Board';
import { useMoveSound } from '../board/useMoveSound';
import { useSnows } from '../board/winter';
import { pickFeedback } from '../feedback';
import { loadPart } from '../load-part';
import { watchSize } from '../watch-size';
import type { Weather } from '../winter/weather';
import { aheadDests } from './ahead.ts';
import { HOME, sameView } from './camera.ts';
import { openStage, type Stage, type StageState } from './stage.ts';

export interface Board3DProps extends BoardProps {
  /** A pawn on the last rank for which the player chooses a piece. */
  waiting: { from: Square; to: Square } | undefined;
  storm: { square: Square; number: number } | undefined;
  /** How the board is turned when it opens. */
  camera: Camera | null;
  /** Until then the usual board is in its place, and this one is neither seen nor heard. */
  shown: boolean;
  tell: (state: StageState) => void;
  /** The player has turned the board; `null`: it stands as at first. */
  onLook: (camera: Camera | null) => void;
  stage: RefObject<Stage | null>;
}

/** Where the snow falls off a piece, in squares above its foot. */
const SHAKEN_AT = 0.45;

/** The board of a game in 3D. It shows and asks for the same as `Board`. */
export function Board3D(props: Board3DProps) {
  const { stage, shown, movableColor } = props;
  /** The player may make a move ahead now. */
  const early = props.premove === true && movableColor !== props.turnColor;
  const dests = useMemo(() => (early && movableColor && movableColor !== 'both' ? aheadDests(props.fen, movableColor) : props.dests), [early, props.fen, movableColor, props.dests]);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const weather = useRef<Weather | null>(null);
  const latest = useRef(props);
  latest.current = props;

  const ownMove = useMoveSound({ ...props, silent: props.silent || !shown }, (moved) => {
    if (moved && props.snow) weather.current?.step(props.snow, (square) => stage.current?.placeOf(square, SHAKEN_AT) ?? [0, 0]);
  });

  useLayoutEffect(() => {
    if (!canvas.current) return;
    const opened = openStage(canvas.current, props.camera ?? HOME, {
      tell: (state) => latest.current.tell(state),
      pick: pickFeedback,
      move(from, to, premove) {
        ownMove.current = from + to;
        latest.current.onMove(from, to, premove);
      },
      look: (camera) => latest.current.onLook(sameView(camera, HOME) ? null : camera),
    });
    stage.current = opened;
    return () => {
      opened.close();
      stage.current = null;
    };
    // Opened once; what is on it goes through the effect below.
  }, []);

  useLayoutEffect(() => {
    stage.current?.show({
      fen: props.fen,
      black: props.orientation === 'black',
      dests,
      early,
      lastMove: props.lastMove,
      check: props.inCheck,
      waiting: props.waiting,
      hint: props.hint,
      storm: props.storm,
      snow: props.snow,
    });
  }, [props.fen, props.orientation, dests, early, props.waiting, props.storm, props.snow, props.hint && JSON.stringify(props.hint)]);

  // As on the usual board: after the sound of the move that was waited for.
  useEffect(() => {
    if (props.premove === undefined) return;
    if (!props.premove) stage.current?.forget();
    else if (movableColor === props.turnColor) stage.current?.playAhead();
  }, [props.fen, props.turnColor, movableColor, props.syncKey, props.premove]);

  // Not installed yet and no network: a board without snow is a whole board.
  const winter = () => loadPart(() => import('../winter/cover3d')).catch(() => undefined);
  const snows = useSnows();
  useLayoutEffect(() => {
    if (!snows) return;
    stage.current?.winter(winter());
    return () => stage.current?.winter(undefined);
  }, [snows]);
  useEffect(() => {
    if (!snows || !shown) return;
    const closing = new AbortController();
    winter().then((part) => {
      if (closing.signal.aborted || !part || !box.current) return;
      weather.current = part.openWeather(box.current, () => box.current);
      watchSize(box.current, weather.current.place, closing.signal);
    });
    return () => {
      closing.abort();
      weather.current?.free();
      weather.current = null;
    };
  }, [snows, shown]);

  return (
    <div class={`board3d${shown ? '' : ' board3d-coming'}`} ref={box}>
      <canvas ref={canvas} role="img" aria-label={t.board3d.label} />
    </div>
  );
}
