import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { fmt } from '../../i18n';
import { flip as words } from '../../i18n/chess2-flip.ru';
import { routeHref } from '../../router';
import { doorFound, keepDoor } from '../../storage/door';
import { menOf } from '../../ui/board3d/men.ts';
import type { Stage } from '../../ui/board3d/stage.ts';
import { enter } from './passage.ts';
import { takePhoto } from './photo.ts';
import { openFlip, type Flip, type Phase } from './play.ts';
import { windingOf } from './winding.ts';
import './chess2-flip.css';

/** After the end of the game there is a moment of silence. */
const SILENCE_MS = 900;
/** The board of the game goes when the new picture has come up over it. */
const COMES_MS = 380;

export interface SecretProps {
  /** The position in which the game was lost. */
  fen: string;
  /** Black sits in front, and has lost. */
  black: boolean;
  check: boolean;
  /** The 3D board of the game, when it is the one that is seen. */
  stage: () => Stage | null | undefined;
}

/**
 * What comes out of the board after a game that was lost to the bot. It lies over the board of the game and
 * nowhere else, until somebody touches a screw; then it has the page for itself, and gives it back.
 */
export function Secret(props: SecretProps) {
  const [round, setRound] = useState(0);
  const [over, setOver] = useState(false);
  if (over) return null;
  // Whoever goes away before the board is turned over can try it again; whoever has seen the sea has a card for it.
  return <Board key={round} {...props} leave={() => (doorFound() ? setOver(true) : setRound((before) => before + 1))} />;
}

/** Nothing of the page can be reached but this element. Returns the way back. */
function alone(element: HTMLElement): () => void {
  const others: HTMLElement[] = [];
  for (let own = element; own !== document.body && own.parentElement; own = own.parentElement) {
    for (const other of own.parentElement.children) {
      if (other === own || !(other instanceof HTMLElement) || other.inert) continue;
      other.inert = true;
      others.push(other);
    }
  }
  return () => {
    for (const other of others) other.inert = false;
  };
}

function Board({ fen, black, check, stage, leave }: SecretProps & { leave: () => void }) {
  const [phase, setPhase] = useState<Phase>();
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
    const opened = openFlip(canvas.current, () => stage()?.camera(), () => ({ screws: screws.current, king: king.current }), {
      shown: () => setSeen(true),
      phase(next) {
        // The board turns over: from now on the way is known.
        if (next === 'flies') keepDoor();
        setPhase(next);
      },
      out: (screw) => setOut((before) => [...before, screw]),
      photo: takePhoto,
      speed: (n, least) => setSpeed({ n, least }),
      failed: () => setFailed(true),
    });
    flip.current = opened;
    const timer = setTimeout(() => opened.begin({ men: menOf(fen), black, check }), SILENCE_MS);
    // The 3D board of the game lies under this one and is turned as before.
    const closing = new AbortController();
    const stir = (): void => void (stage() && opened.stir());
    for (const name of ['pointerdown', 'pointerup', 'touchmove', 'wheel', 'click'] as const) document.addEventListener(name, stir, { capture: true, passive: true, signal: closing.signal });
    return () => {
      closing.abort();
      clearTimeout(timer);
      opened.close();
    };
  }, []);

  // From the first touch on it has the page for itself.
  useLayoutEffect(() => {
    if (!awake || !layer.current) return;
    const back = alone(layer.current);
    const key = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') leave();
    };
    window.addEventListener('keydown', key);
    return () => {
      back();
      window.removeEventListener('keydown', key);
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
    // The same class as below, but now: the picture must be drawn in its new place before the page is.
    flip.current?.wake(() => layer.current?.classList.add('flip-awake'));
    setAwake(true);
  };
  // Without this the game has only ended as every other one.
  if (failed) return null;
  const hint = phase === 'screws' ? words.hints.turn : phase === 'king' ? words.hints.king : undefined;
  return (
    <>
      <div class={`flip-stage${seen ? ' flip-seen' : ''}`} style={{ transitionDuration: `${COMES_MS}ms` }} />
      <div class={`flip-layer${seen ? ' flip-seen' : ''}${awake ? ' flip-awake' : ''}`} style={{ transitionDuration: `${COMES_MS}ms` }} data-flip={phase} ref={layer}>
        <Looker look={(right, down) => flip.current?.look(right, down)}>
          <canvas ref={canvas} class="flip-canvas" role="img" aria-label={words.name} />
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
          <button type="button" class="flip-close" aria-label={words.close} onClick={leave}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
        {phase === 'sea' && (
          <section class="flip-end">
            <h2>{words.name}</h2>
            <p>{words.kept}</p>
            <div class="flip-row">
              <a
                class="button button-primary"
                href={routeHref({ name: 'chess2' })}
                onClick={(event) => {
                  event.preventDefault();
                  void enter();
                }}
              >
                {words.enter}
              </a>
              <button type="button" class="button" onClick={leave}>
                {words.back}
              </button>
            </div>
            {speed && <p class="flip-speed">{fmt(words.speed, speed)}</p>}
          </section>
        )}
      </div>
    </>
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
