import { useEffect, useRef, useState } from 'preact/hooks';
import { fmt } from '../../i18n';
import { lever as words } from '../../i18n/chess2-lever.ru';
import { leverFound } from '../../storage/lever';
import { loadPart } from '../../ui/load-part';
import { pickFeedback } from '../../ui/feedback';
import { cross } from './cross.ts';
import { Lever } from './Lever';
import { leverSound } from './sounds.ts';
import './chess2-lever.css';

/** So many turns to the left until a screw falls out; the loose one has done most of them. */
const TURNS = [1.25, 1.25, 0.45, 1.25];
/** The phone ticks as often as this while a screw turns. */
const TICK = 1 / 8;
const COVER_MS = 700;

/** One screw. The finger goes round it, against the clock. */
function Screw({ n, turns, loose, out }: { n: number; turns: number; loose: boolean; out: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const [turned, setTurned] = useState(0);
  const now = useRef(0);
  const last = useRef<number>(undefined);
  const gone = turned >= turns;

  const angle = (event: PointerEvent): number => {
    const box = button.current?.getBoundingClientRect();
    return box ? Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) / (2 * Math.PI) : 0;
  };
  const turn = (by: number): void => {
    if (now.current >= turns) return;
    // To the right it is tight.
    const next = Math.min(turns, Math.max(0, now.current + by));
    if (Math.floor(next / TICK) !== Math.floor(now.current / TICK)) pickFeedback();
    now.current = next;
    setTurned(next);
    if (next < turns) return;
    leverSound('screw');
    out();
  };

  const share = Math.min(1, turned / turns);
  return (
    <button
      type="button"
      ref={button}
      class={`screw screw-${n}${gone ? ' screw-gone' : ''}`}
      aria-label={fmt(words.screw, { n })}
      disabled={gone}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = angle(event);
      }}
      onPointerMove={(event) => {
        if (last.current === undefined) return;
        const next = angle(event);
        // The short way round.
        const by = next - last.current - Math.round(next - last.current);
        last.current = next;
        turn(-by);
      }}
      onPointerUp={() => (last.current = undefined)}
      onPointerCancel={() => (last.current = undefined)}
      onClick={(event) => event.detail === 0 && turn(0.25)}
    >
      <i style={{ rotate: `${((loose ? 0.09 : n * 0.13) - turned) * 360}deg`, scale: `${1 + 0.16 * share + (loose ? 0.08 : 0)}` }} />
    </button>
  );
}

/** What was behind the cover all the time. */
const Wires = () => (
  <svg class="shield-wires" viewBox="0 0 320 190" preserveAspectRatio="none" aria-hidden="true">
    {[
      ['#d8432f', 'M0 42C60 40 70 96 118 92S146 120 160 120'],
      ['#f0b429', 'M0 66C40 66 62 128 112 120S150 128 160 126'],
      ['#3f7de0', 'M320 30C262 34 256 88 208 90S172 118 160 118'],
      ['#3aa66a', 'M320 146C276 150 250 108 214 112S170 128 160 130'],
    ].map(([colour, way]) => (
      <g key={colour} fill="none" stroke-linecap="round">
        <path d={way} stroke="#000" stroke-opacity=".5" stroke-width="7" transform="translate(1.5 3)" />
        <path d={way} stroke={colour} stroke-width="5" />
        <path d={way} stroke="#fff" stroke-opacity=".35" stroke-width="1.2" transform="translate(-.6 -1.3)" />
      </g>
    ))}
  </svg>
);

/**
 * The spare door to Chess 2, on the screen «Ещё»: a cover with four screws, one of them loose. Once the
 * lever was pulled, here or under the king, it stays in sight and has its name.
 */
export function Shield() {
  const [found] = useState(leverFound);
  const [left, setLeft] = useState(TURNS.length);
  const card = useRef<HTMLElement>(null);
  const [state, setState] = useState<'shut' | 'falls' | 'open'>(found ? 'open' : 'shut');

  useEffect(() => {
    if (left > 0 || found) return;
    setState('falls');
    leverSound('cover');
    const timer = setTimeout(() => {
      setState('open');
      // The card has grown over the edge of the screen.
      card.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }, COVER_MS);
    return () => clearTimeout(timer);
  }, [left]);
  // The first page of Chess 2 comes while the player looks at the lever.
  useEffect(() => {
    if (state !== 'shut') loadPart(() => import('../Chess2')).catch(() => undefined);
  }, [state]);

  return (
    <section ref={card} class={`shield shield-${state}`} aria-label={found ? words.name : words.shield}>
      {state !== 'shut' && (
        <div class="shield-inside">
          <Wires />
          <Lever label={words.pull} gives={(at) => void cross(at, 'chess2', { gone: () => (location.hash = '#/chess2') })} />
          {found && (
            <div class="shield-name">
              <h2>{words.name}</h2>
              <p>{words.found}</p>
            </div>
          )}
        </div>
      )}
      {state !== 'open' && (
        <div class="shield-cover">
          {TURNS.map((turns, i) => (
            <Screw key={i} n={i + 1} turns={turns} loose={turns < 1} out={() => setLeft((now) => now - 1)} />
          ))}
        </div>
      )}
    </section>
  );
}
