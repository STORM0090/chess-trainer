import { useEffect, useRef, useState } from 'preact/hooks';
import { flip as words } from '../../i18n/chess2-flip.ru';
import { routeHref } from '../../router';
import { doorPhoto } from '../../storage/door';
import { enter, homePage, isCalm } from './passage.ts';
import type { Turn } from './turn.ts';
import './chess2-flip.css';

/** Nobody waits longer than this for a board that turns over: then the page changes without it. */
const PATIENCE_MS = 1800;
/** What takes long is done when the screen has come to rest. */
const REST_MS = 400;

/** The way to Chess 2 for those who have found it: the board turns over in a second and a half. */
export function Card() {
  const [photo] = useState(doorPhoto);
  const [state, setState] = useState<'rests' | 'waits' | 'turns'>('rests');
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Gets everything ready, once. */
  const prepare = useRef<() => Promise<Turn | undefined>>(() => Promise.resolve(undefined));
  const closed = useRef(false);

  useEffect(() => {
    if (isCalm()) return;
    const closing = new AbortController();
    let turn: Promise<Turn | undefined> | undefined;
    prepare.current = () => {
      void homePage();
      turn ??= import('./turn.ts').then(({ prepareTurn }) => (canvas.current ? prepareTurn(canvas.current, closing.signal) : undefined)).catch(() => undefined);
      return turn;
    };
    const timer = setTimeout(() => void prepare.current(), REST_MS);
    return () => {
      closed.current = true;
      clearTimeout(timer);
      closing.abort();
    };
  }, []);

  const go = async (): Promise<void> => {
    if (state !== 'rests') return;
    setState('waits');
    const turn = await Promise.race([prepare.current(), new Promise<undefined>((done) => setTimeout(done, PATIENCE_MS))]);
    // Without the picture it is a card like every other one.
    await turn?.(() => setState('turns')).catch(() => undefined);
    if (!closed.current) void enter();
  };

  return (
    <>
      <a
        class={`flip-card${state === 'rests' ? '' : ' flip-card-goes'}`}
        href={routeHref({ name: 'chess2' })}
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          void go();
        }}
      >
        {photo && <img src={photo} alt="" />}
        <span class="flip-card-title">{words.name}</span>
        <span class="flip-card-help">{words.card}</span>
      </a>
      {/* Who does not want to wait taps once more. */}
      <div class={`flip-layer flip-short${state === 'turns' ? ' flip-seen' : ''}`} onClick={() => void enter()}>
        <canvas ref={canvas} class="flip-canvas" aria-hidden="true" />
      </div>
    </>
  );
}
