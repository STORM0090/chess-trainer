// The chosen style: two attributes on the page. boards.css and sets/*.css do the rest.

import type { Settings, Style } from '../../core/progress';
import { getStore, subscribeStore } from '../../storage/store';

/**
 * What a style needs before its pieces or its board are shown. The classic pieces are in the
 * main file, so there is always something to show; the others are loaded when they are chosen.
 */
const LOAD: Record<Style, () => Promise<unknown>> = {
  classic: () => Promise.resolve(),
  realistic: () => import('./sets/realistic').then((set) => set.loadPictures()),
  retro: () => import('./sets/retro.css'),
  cyberpunk: () => import('./sets/cyberpunk.css'),
  tournament: () => import('./sets/tournament.css'),
  minimal: () => import('./sets/minimal.css'),
};

/** A start that waits longer than this goes on with the classic look; the style follows when it is here. */
const PATIENCE_MS = 1500;

let wanted = '';

async function show({ pieces, board }: Settings): Promise<void> {
  const choice = `${pieces} ${board}`;
  if (choice === wanted) return;
  wanted = choice;
  try {
    await Promise.all([LOAD[pieces](), LOAD[board]()]);
    // Another style may have been chosen in the meantime.
    if (wanted === choice) Object.assign(document.documentElement.dataset, { pieces, board });
  } catch (error) {
    // What is shown now stays; the next change or start tries again.
    console.error(error);
    if (wanted === choice) wanted = '';
  }
}

/** Shows the style of the settings now, and after every change. */
export async function startStyle(): Promise<void> {
  subscribeStore(({ data }) => void show(data.settings));
  await Promise.race([show(getStore().data.settings), new Promise((done) => setTimeout(done, PATIENCE_MS))]);
}
