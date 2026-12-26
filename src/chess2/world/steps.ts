// Long work that can be done in small steps: whoever waits for it anyway lets it run to the end, and whoever
// needs it later does a little of it at a time, so that the page goes on answering to the finger.

/** Work that rests after every step. */
export type Steps<Result> = Generator<undefined, Result>;

/** All of it now. */
export function finish<Result>(steps: Steps<Result>): Result {
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/** For so long, in milliseconds, the page is kept waiting. */
const SHARE_MS = 6;

/** A little of it at a time. */
export async function unhurried<Result>(steps: Steps<Result>): Promise<Result> {
  for (;;) {
    const until = performance.now() + SHARE_MS;
    while (performance.now() < until) {
      const step = steps.next();
      if (step.done) return step.value;
    }
    await new Promise((done) => setTimeout(done, 4));
  }
}
