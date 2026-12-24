// What winter does over any board, the usual one and the 3D one: snow in the air, crumbs that fall
// off a piece, the crunch of its step, bells now and then. All of it rests while nobody sees it.

import type { Square } from 'chess.js';
import type { Snow } from '../../core/snow';
import { playSound } from '../../platform/sound';
import { getStore } from '../../storage/store';
import { createAir } from './air';
import { countBoard } from './bells';
import { winterSound } from './sounds';
import './winter.css';

export interface Weather {
  /** Puts the canvas of the air where the board is now, and fits it. */
  place(): void;
  /** A move led to this snow. `placeOf`: where on the board, in parts of it, the piece of a square is seen. */
  step(snow: Snow, placeOf: (square: Square) => [x: number, y: number]): void;
  free(): void;
}

/** Tells whenever an element comes into sight or leaves it: scrolled away, or the app put aside. */
function watchSight(element: Element, change: (seen: boolean) => void): () => void {
  let near = false;
  let seen = false;
  const tell = () => {
    if ((near && !document.hidden) === seen) return;
    seen = !seen;
    change(seen);
  };
  const observer = new IntersectionObserver((entries) => {
    near = entries.at(-1)?.isIntersecting ?? false;
    tell();
  });
  observer.observe(element);
  document.addEventListener('visibilitychange', tell);
  return () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', tell);
    if (seen) change(false);
  };
}

/** `home` gives the element that the canvas of the air belongs into: chessground makes it anew at times. */
export function openWeather(board: HTMLElement, home: () => HTMLElement | null): Weather {
  const air = createAir();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let seen = false;
  const place = () => {
    const container = home();
    if (!container) return;
    if (!calm.matches && air.canvas.parentNode !== container) container.append(air.canvas);
    air.resize(Math.round(container.clientWidth));
  };
  const run = () => {
    air.run(seen && !calm.matches);
    if (calm.matches) air.canvas.remove();
    else place();
  };
  const stopSight = watchSight(board, (now) => {
    seen = now;
    countBoard(now);
    run();
  });
  calm.addEventListener('change', run);
  return {
    place,
    step({ shaken, crunch }, placeOf) {
      for (const { square, amount } of shaken) air.puff(...placeOf(square), amount);
      if (crunch && getStore().data.settings.soundOn) playSound(winterSound('crunch'));
    },
    free() {
      stopSight();
      air.run(false);
      calm.removeEventListener('change', run);
      air.canvas.remove();
    },
  };
}
