// The way from one world to the other: the light goes out for a moment, and a circle spreads from the
// lever. Behind its edge is the same screen in the other colours. Then the page changes.

import '../look.css';
import { keepLever } from '../../storage/lever';
import { showWorld, type World } from '../world-look.ts';
import { leverSound } from './sounds.ts';
import type { Point } from './king.ts';

const DARK_MS = 100;
const CIRCLE_MS = 620;
/** The last pieces come down, then the next page is shown. All of it takes less than a second and a half. */
const AFTER_MS = 330;

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

let isCrossing = false;

export async function cross({ x, y }: Point, world: World, { changed, gone }: { changed?: () => void; gone: () => void }): Promise<void> {
  if (isCrossing) return;
  isCrossing = true;
  if (world === 'chess2') keepLever();
  const root = document.documentElement;
  const change = (): void => {
    showWorld(world);
    changed?.();
  };
  try {
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition !== 'function') change();
    else if (isCalm) await document.startViewTransition(change).finished;
    else {
      leverSound('world');
      const night = document.createElement('div');
      night.className = 'world-night';
      document.body.append(night);
      await wait(DARK_MS);
      root.dataset.crossing = '';
      const passage = document.startViewTransition(() => {
        night.remove();
        change();
      });
      await passage.ready;
      const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: CIRCLE_MS, easing: 'cubic-bezier(.45, .05, .35, 1)', pseudoElement: '::view-transition-new(root)', fill: 'both' },
      );
      await passage.finished;
      await wait(AFTER_MS);
    }
  } catch {
    // A page that is hidden shows no passage: it only changes.
    change();
  } finally {
    delete root.dataset.crossing;
    document.querySelector('.world-night')?.remove();
    isCrossing = false;
    gone();
  }
}
