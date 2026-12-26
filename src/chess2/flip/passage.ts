// The last step of both ways to Chess 2: the sea on the back of the board becomes its first page.

import { routeHref } from '../../router';
import { loadPart } from '../../ui/load-part';

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
/** Longer than this nobody waits for the files; then the page itself says that it is coming. */
const PATIENCE_MS = 1500;

export const isCalm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The files of the first page. */
export const homePage = (): Promise<unknown> => loadPart(() => import('../Chess2')).catch(() => undefined);

let isEntering = false;

export async function enter(): Promise<void> {
  if (isEntering) return;
  isEntering = true;
  const go = (): void => void (location.hash = routeHref({ name: 'chess2' }));
  try {
    await Promise.race([homePage(), wait(PATIENCE_MS)]);
    if (typeof document.startViewTransition !== 'function' || isCalm()) return go();
    await document.startViewTransition(async () => {
      go();
      for (let i = 0; i < 50 && !document.querySelector('.home2'); i++) await wait(10);
    }).finished;
  } catch {
    // A page that is hidden shows no passage; it has changed all the same.
  } finally {
    isEntering = false;
  }
}
