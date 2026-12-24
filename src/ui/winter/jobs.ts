// Drawing that can wait. It is done in short stretches, and between them the page answers a finger
// and moves its pieces: a slow phone must not stand still while the snow is drawn.

/** Milliseconds of work at a stretch. A job is never cut in two, so jobs have to be small. */
const STRETCH_MS = 6;

const jobs: (() => void)[] = [];
let waiting = false;

function work(): void {
  const end = performance.now() + STRETCH_MS;
  do {
    try {
      jobs.shift()?.();
    } catch (error) {
      // The jobs after it have nothing to do with that.
      console.error(error);
    }
  } while (jobs.length > 0 && performance.now() < end);
  waiting = jobs.length > 0;
  if (waiting) setTimeout(work);
}

/** Does this after everything that was asked for before it. */
export function later(job: () => void): void {
  jobs.push(job);
  if (waiting) return;
  waiting = true;
  setTimeout(work);
}
