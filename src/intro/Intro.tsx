// The page of the launch intro. In this stage it is there only in trial builds, by its own address, with a
// choice of what is to be compared; later it opens by itself at the first start.

import { useEffect, useRef, useState } from 'preact/hooks';
import { fmt } from '../i18n';
import { intro as t } from '../i18n/intro.ru';
import { stepAside } from '../platform/sound';
import { routeHref } from '../router';
import { createPlayer, type Pace, type Player, type Wish } from './player';
import './intro.css';

type Phase = 'loading' | 'ready' | 'playing' | 'over' | 'failed';

const isCalm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const leave = (): void => void (location.hash = routeHref({ name: 'today' }));

export function Intro() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<Player | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>('loading');
  const [pace, setPace] = useState<Pace>();
  const [wish, setWish] = useState<Wish>(() => ({ found: true, motif: 'bright', calm: isCalm() }));

  useEffect(stepAside, []);
  useEffect(() => {
    const place = canvas.current;
    if (!place) return;
    let alive = true;
    setPhase('loading');
    void createPlayer(place, wish, (seen) => {
      setPace(seen);
      setPhase('over');
    }).then((made) => {
      if (!alive) return made?.free();
      player.current = made;
      setPhase(made ? 'ready' : 'failed');
    });
    // Nobody hears an intro in the pocket.
    const onHide = (): void => {
      if (!document.hidden || !player.current) return;
      player.current.stop();
      setPhase((now) => (now === 'playing' ? 'over' : now));
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onHide);
      player.current?.free();
      player.current = undefined;
    };
  }, [wish]);

  const start = (): void => {
    setPhase('playing');
    // The numbers of the last time are not those of this one, should it be broken off.
    setPace(undefined);
    player.current?.play();
  };
  const choice = <K extends 'found' | 'motif'>(key: K, value: Wish[K], text: string) => (
    <button type="button" class="intro-choice" aria-pressed={wish[key] === value} disabled={phase === 'loading'} onClick={() => wish[key] !== value && setWish({ ...wish, [key]: value })}>
      {text}
    </button>
  );
  const isOpen = phase !== 'playing';
  return (
    <main class="intro" data-phase={phase}>
      {/* A canvas that has lost its drawing never gets it back: every wish has its own. */}
      <canvas key={`${wish.found}-${wish.motif}`} ref={canvas} class="intro-canvas" aria-hidden="true" />
      {phase === 'playing' && (
        <button type="button" class="intro-skip" onClick={leave}>
          {t.skip}
        </button>
      )}
      {isOpen && (
        <div class="intro-panel">
          {phase === 'failed' ? (
            <p class="intro-note">{t.failed}</p>
          ) : (
            <button type="button" class="intro-start" disabled={phase === 'loading'} onClick={start}>
              {phase === 'loading' ? t.loading : phase === 'over' ? t.again : t.start}
            </button>
          )}
          <button type="button" class="intro-leave" onClick={leave}>
            {phase === 'over' || phase === 'failed' ? t.leave : t.skip}
          </button>
          <fieldset class="intro-trial">
            <legend>{t.trial.version}</legend>
            {choice('found', false, t.trial.short)}
            {choice('found', true, t.trial.long)}
          </fieldset>
          <fieldset class="intro-trial">
            <legend>{t.trial.motif}</legend>
            {choice('motif', 'bright', t.trial.bright)}
            {choice('motif', 'dark', t.trial.dark)}
          </fieldset>
          {phase === 'over' && pace && pace.pictures > 0 && (
            <p class="intro-note" data-testid="intro-pace">
              {fmt(t.trial.pace, { mean: Math.round(pace.mean), least: Math.round(pace.least), share: Math.round(pace.share * 100) })}
            </p>
          )}
        </div>
      )}
    </main>
  );
}
