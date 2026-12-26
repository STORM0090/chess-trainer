import { Chess, type Square } from 'chess.js';
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Camera } from '../../core/camera';
import { gameStatus, lastMoveSquares, legalDests, turnColor } from '../../core/chess-helpers';
import { fmt, t } from '../../i18n';
import { flip as words } from '../../i18n/chess2-flip.ru';
import { routeHref } from '../../router';
import { Board3D } from '../../ui/board3d/Board3D';
import { menOf } from '../../ui/board3d/men.ts';
import type { Stage, StageState } from '../../ui/board3d/stage.ts';
import { answerTo, LOST } from './lost.ts';
import { openFlip, type Flip, type Phase } from './play.ts';
import { windingOf } from './winding.ts';
import './chess2-flip.css';

/** Black thinks for a moment; after the mate there is a moment of silence too. */
const ANSWER_MS = 650;
const SILENCE_MS = 900;

/** The prototype: a game that is lost, and what the board does then. */
export function FlipScreen() {
  const [round, setRound] = useState(0);
  // A new game is a new board, a new secret, and nothing of the old one.
  return <Game key={round} again={() => setRound(round + 1)} />;
}

function Game({ again }: { again: () => void }) {
  const [game] = useState(() => new Chess(LOST));
  const [fen, setFen] = useState(LOST);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [board, setBoard] = useState<StageState | 'loading'>('loading');
  /** The picture of the secret has taken the place of the board. */
  const [covered, setCovered] = useState(false);
  const [phase, setPhase] = useState<Phase>();
  const stage = useRef<Stage | null>(null);
  const spot = useRef<HTMLDivElement>(null);

  const mated = game.isCheckmate();
  const own = !mated && game.turn() === 'w';
  const dests = useMemo(() => legalDests(game), [fen]);
  const lastMove = useMemo(() => lastMoveSquares(game), [fen]);

  const move = (from: Square, to: Square): void => {
    game.move({ from, to, promotion: 'q' });
    setFen(game.fen());
  };
  useEffect(() => {
    if (own || mated) return;
    const timer = setTimeout(() => {
      const answer = answerTo(game);
      if (answer) move(answer.from, answer.to);
    }, ANSWER_MS);
    return () => clearTimeout(timer);
  }, [fen]);
  const lose = (): void => {
    const first = game.moves({ verbose: true }).find(({ san }) => san === 'O-O');
    if (first) move(first.from, first.to);
  };

  const line = board === 'unsupported' || board === 'failed' ? words.failed : mated ? (phase ? words.hints.screws : words.lost) : own ? words.turn : words.answers;
  return (
    <div class="screen board-screen flip-screen">
      <h1 class="screen-title">{words.title}</h1>
      <p class="hint" role="status">
        {line}
      </p>
      <div class={`game-board${covered ? ' flip-covered' : ''}`} ref={spot}>
        <Board3D
          fen={fen}
          orientation="white"
          turnColor={turnColor(game)}
          movableColor={own ? 'white' : undefined}
          dests={dests}
          lastMove={lastMove}
          inCheck={['check', 'checkmate'].includes(gameStatus(game))}
          syncKey={0}
          onMove={move}
          waiting={undefined}
          storm={undefined}
          camera={null}
          shown={board === 'ready'}
          tell={setBoard}
          onLook={setCamera}
          stage={stage}
        />
        {board === 'loading' && <p class="flip-wait">{t.board3d.loading}</p>}
      </div>
      <div class="flip-row">
        <button type="button" class="button button-primary" disabled={!own || board !== 'ready'} onClick={lose}>
          {words.lose}
        </button>
        <button type="button" class="button" disabled={fen === LOST} onClick={again}>
          {words.again}
        </button>
      </div>
      {/* Before the game is lost there is nothing of it: no listener, no canvas, no work. */}
      {mated && board === 'ready' && <Secret fen={fen} camera={camera} place={() => spot.current?.getBoundingClientRect() ?? new DOMRect()} shown={() => setCovered(true)} phase={phase} tell={setPhase} again={again} />}
    </div>
  );
}

interface SecretProps {
  fen: string;
  camera: Camera | null;
  place: () => DOMRect;
  shown: () => void;
  phase: Phase | undefined;
  tell: (phase: Phase) => void;
  again: () => void;
}

function Secret({ fen, camera, place, shown, phase, tell, again }: SecretProps) {
  const [seen, setSeen] = useState(false);
  const [awake, setAwake] = useState(false);
  const [out, setOut] = useState<readonly number[]>([]);
  const [speed, setSpeed] = useState<{ n: number; least: number }>();
  const [failed, setFailed] = useState(false);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const screws = useRef<(HTMLButtonElement | null)[]>([null, null, null, null]);
  const king = useRef<HTMLButtonElement>(null);
  const flip = useRef<Flip | undefined>(undefined);

  useEffect(() => {
    if (!canvas.current) return;
    const opened = openFlip(canvas.current, place, () => ({ screws: screws.current, king: king.current }), {
      shown() {
        setSeen(true);
        // The board of the game goes when the new picture has come up over it.
        setTimeout(shown, 380);
      },
      phase: tell,
      out: (screw) => setOut((before) => [...before, screw]),
      speed: (n, least) => setSpeed({ n, least }),
      failed: () => setFailed(true),
    });
    flip.current = opened;
    const timer = setTimeout(() => opened.begin(menOf(fen, undefined), camera), SILENCE_MS);
    return () => {
      clearTimeout(timer);
      opened.close();
    };
  }, []);

  // From the first touch on it has the page for itself.
  useLayoutEffect(() => {
    if (!awake) return;
    const others = [...document.querySelectorAll<HTMLElement>('.header, .notice, .flip-screen > :not(.flip-layer)')];
    for (const other of others) other.inert = true;
    const leave = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') again();
    };
    window.addEventListener('keydown', leave);
    return () => {
      for (const other of others) other.inert = false;
      window.removeEventListener('keydown', leave);
    };
  }, [awake]);
  // Whoever uses the keyboard goes on where the story goes on.
  useEffect(() => {
    if (!awake || !layer.current) return;
    const inside = document.activeElement === document.body || layer.current.contains(document.activeElement);
    if (!inside) return;
    if (phase === 'screws') screws.current.find((_, i) => !out.includes(i))?.focus({ preventScroll: true });
    if (phase === 'king') king.current?.focus({ preventScroll: true });
    if (phase === 'sea') layer.current.querySelector<HTMLElement>('.flip-end a')?.focus({ preventScroll: true });
  }, [awake, phase, out]);

  const wake = (): void => {
    if (awake) return;
    flip.current?.wake();
    setAwake(true);
  };
  if (failed) {
    return (
      <p class="hint" role="alert">
        {words.failed}
      </p>
    );
  }
  const hint = phase === 'screws' ? words.hints.turn : phase === 'king' ? words.hints.king : undefined;
  return (
    <div class={`flip-layer${seen ? ' flip-seen' : ''}${awake ? ' flip-awake' : ''}`} data-flip={phase} ref={layer}>
      <Looker look={(right, down) => flip.current?.look(right, down)}>
        <canvas ref={canvas} class="flip-canvas" role="img" aria-label={words.title} />
      </Looker>
      {phase === 'screws' &&
        [0, 1, 2, 3].map((i) => (
          <Screw key={i} n={i + 1} gone={out.includes(i)} button={(element) => (screws.current[i] = element)} wake={wake} touch={(on) => flip.current?.touch(on ? i : undefined)} turn={(by) => flip.current?.turn(i, by)} />
        ))}
      {phase === 'king' && <King button={king} flip={() => flip.current} />}
      {awake && hint && (
        <p class="flip-hint" role="status" key={hint}>
          {hint}
        </p>
      )}
      {awake && (
        <button type="button" class="flip-close" aria-label={words.close} onClick={again}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
      {phase === 'sea' && (
        <section class="flip-end">
          <h2>{words.name}</h2>
          <div class="flip-row">
            <a class="button button-primary" href={routeHref({ name: 'chess2' })}>
              {words.enter}
            </a>
            <button type="button" class="button" onClick={again}>
              {words.again}
            </button>
          </div>
          {speed && <p class="flip-speed">{fmt(words.speed, speed)}</p>}
        </section>
      )}
    </div>
  );
}

/** A finger beside the screws turns the whole board, as in the game. */
function Looker({ look, children }: { look: (right: number, down: number) => void; children: ComponentChildren }) {
  const last = useRef<[number, number]>(undefined);
  const wide = Math.max(280, Math.min(innerWidth, 700));
  return (
    <div
      class="flip-look"
      onPointerDown={(event) => {
        if (!event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = [event.clientX, event.clientY];
      }}
      onPointerMove={(event) => {
        if (!last.current || !event.isPrimary) return;
        look((event.clientX - last.current[0]) / wide, (event.clientY - last.current[1]) / wide);
        last.current = [event.clientX, event.clientY];
      }}
      onPointerUp={() => (last.current = undefined)}
      onPointerCancel={() => (last.current = undefined)}
    >
      {children}
    </div>
  );
}

interface ScrewProps {
  n: number;
  gone: boolean;
  button: (element: HTMLButtonElement | null) => void;
  wake: () => void;
  touch: (on: boolean) => void;
  turn: (by: number) => void;
}

/** The place for a finger over a screw. The screw itself is in the picture. */
function Screw({ n, gone, button, wake, touch, turn }: ScrewProps) {
  const winding = useRef<ReturnType<typeof windingOf>>(undefined);
  const leave = (): void => {
    if (winding.current) touch(false);
    winding.current = undefined;
  };
  return (
    <button
      type="button"
      ref={button}
      class="flip-screw"
      aria-label={fmt(words.screw, { n })}
      disabled={gone}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        winding.current = windingOf(event.clientX, event.clientY);
        wake();
        touch(true);
      }}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const by = winding.current?.(event.clientX, event.clientY, box.left + box.width / 2, box.top + box.height / 2);
        if (by) turn(-by);
      }}
      onPointerUp={leave}
      onPointerCancel={leave}
      onClick={(event) => {
        if (event.detail !== 0) return;
        wake();
        turn(0.25);
      }}
    />
  );
}

function King({ button, flip }: { button: RefObject<HTMLButtonElement | null>; flip: () => Flip | undefined }) {
  const from = useRef<[number, number]>(undefined);
  const drop = (): void => {
    if (from.current) flip()?.hold(false);
    from.current = undefined;
  };
  return (
    <button
      type="button"
      ref={button}
      class="flip-king"
      aria-label={words.king}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        from.current = [event.clientX, event.clientY];
        flip()?.hold(true);
      }}
      onPointerMove={(event) => from.current && flip()?.pull(event.clientX - from.current[0], from.current[1] - event.clientY)}
      onPointerUp={drop}
      onPointerCancel={drop}
      onClick={(event) => event.detail === 0 && flip()?.draw()}
    />
  );
}
