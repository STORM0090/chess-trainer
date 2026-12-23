// Bells of a sledge far away, once in one to three minutes of time with a board on the screen. The
// time that is left goes with the player from one board to the next.

import { playSound } from '../../platform/sound';
import { getStore } from '../../storage/store';
import { winterSound } from './sounds';

const MINUTE = 60_000;
const pause = () => MINUTE * (1 + 2 * Math.random());

let left = pause();
let boards = 0;
let since = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function wait(): void {
  since = performance.now();
  timer = setTimeout(() => {
    const { soundOn, bellsOn } = getStore().data.settings;
    if (soundOn && bellsOn) playSound(winterSound('bells'));
    left = pause();
    wait();
  }, left);
}

/** A board came into sight, or left it. */
export function countBoard(seen: boolean): void {
  boards += seen ? 1 : -1;
  if (seen && boards === 1) wait();
  if (boards === 0) {
    clearTimeout(timer);
    left -= performance.now() - since;
  }
}
