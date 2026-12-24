import { useEffect, useRef, useState } from 'preact/hooks';
import { fmt } from '../../i18n';
import { world } from '../../i18n/chess2-world.ru';
import { routeHref } from '../../router';
import { Choice } from '../../ui/Choice';
import { openShow, type Show, type ShowState } from './show';
import { STYLE_NAMES, type StyleName } from './styles';
import './world.css';

const KEY = 'chess2-look';

/** The look that was chosen last; it is only a wish, so it does not matter when it is lost. */
function remembered(): StyleName {
  try {
    const name = localStorage.getItem(KEY);
    return STYLE_NAMES.find((one) => one === name) ?? 'study';
  } catch {
    return 'study';
  }
}

/** A piece of the sea map in 3D, to choose how the whole of it will look. */
export function WorldScreen() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const show = useRef<Show | undefined>(undefined);
  const [look, setLook] = useState(remembered);
  const [state, setState] = useState<ShowState | 'loading'>('loading');
  const [playing, setPlaying] = useState(false);
  const [fog, setFog] = useState(true);
  const [speed, setSpeed] = useState<{ frames: number; dense: number }>();

  useEffect(() => {
    if (!canvas.current) return;
    const opened = openShow(canvas.current, look, {
      tell: setState,
      playing: setPlaying,
      speed: (frames, dense) => setSpeed({ frames, dense }),
    });
    show.current = opened;
    return () => opened.close();
  }, []);

  const choose = (name: StyleName) => {
    setLook(name);
    show.current?.style(name);
    try {
      localStorage.setItem(KEY, name);
    } catch {
      // Without a storage the next visit begins with the first look.
    }
  };
  const veil = () => {
    show.current?.fog(!fog);
    setFog(!fog);
  };

  const ready = state === 'ready';
  return (
    <div class="screen world-screen">
      <div class={`world-stage world-${look}`}>
        <canvas ref={canvas} class="world-canvas" role="img" aria-label={world.canvas} data-state={state} />
        {!ready && (
          <p class="world-wait" role="status">
            {state === 'loading' ? world.loading : world[state]}
          </p>
        )}
        {speed && ready && <span class="world-speed">{fmt(world.speed, { frames: speed.frames, dense: speed.dense })}</span>}
      </div>
      <Choice kind="world-looks" label={world.look} names={STYLE_NAMES} texts={world.looks} chosen={look} choose={choose} />
      <div class="world-tools">
        <button type="button" class="button button-primary" disabled={!ready} onClick={() => show.current?.play(!playing)}>
          {playing ? world.stop : world.play}
        </button>
        <button type="button" class="button" disabled={!ready} aria-pressed={fog} onClick={veil}>
          {world.fog}
        </button>
        <button type="button" class="button" disabled={!ready} onClick={() => show.current?.home()}>
          {world.home}
        </button>
      </div>
      <p class="world-hint">{world.hint}</p>
      <a class="button" href={routeHref({ name: 'chess2Sea' })}>
        {world.toSea}
      </a>
    </div>
  );
}
