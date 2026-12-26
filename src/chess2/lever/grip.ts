// The feel of the lever: it follows the finger, resists halfway, then gives and goes to its end by itself.

/** From here on the lever resists, and here it gives way. Shares of the way of the finger. */
const RESISTS = 0.42;
export const GIVES = 0.7;

/** Where the lever is when the finger has gone this share of its way. */
export function strained(pulled: number): number {
  if (pulled <= 0) return Math.max(-0.04, pulled * 0.1);
  if (pulled < RESISTS) return pulled;
  return RESISTS + 0.13 * (1 - Math.exp(-(pulled - RESISTS) * 5));
}

export interface Grip {
  /** The finger has taken it, or let it go. */
  hold(on: boolean): void;
  /** How much of its way the finger has gone. */
  pull(share: number): void;
  /** A tap: it gives a sign that it can be moved. */
  nudge(): void;
  /** Where it is now; 0 is where it was found, 1 the other end. */
  step(now: number): number;
  /** It has given way. */
  readonly given: boolean;
  /** Nothing moves any more. */
  readonly still: boolean;
}

/** `gives` is called at the moment when it gives way. */
export function createGrip(gives: () => void): Grip {
  let [at, speed, goal] = [0, 0, 0];
  let [held, given, still] = [false, false, true];
  let last: number | undefined;
  return {
    hold(on) {
      held = on;
      if (!on) goal = 0;
      still = false;
    },
    pull(share) {
      if (given) return;
      still = false;
      goal = strained(share);
      if (share < GIVES) return;
      given = true;
      gives();
    },
    nudge() {
      if (given) return;
      speed += 3.2;
      still = false;
    },
    step(now) {
      // A page that was asleep does not throw the lever about.
      let rest = Math.min(64, now - (last ?? now));
      last = now;
      const [target, pull, brake] = given ? [1, 900, 34] : held ? [goal, 1500, 78] : [0, 240, 15];
      for (; rest > 0; rest -= 4) {
        const step = Math.min(4, rest) / 1000;
        speed += (pull * (target - at) - brake * speed) * step;
        at += speed * step;
      }
      still = !held && Math.abs(target - at) < 0.002 && Math.abs(speed) < 0.02;
      if (still) [at, speed, last] = [target, 0, undefined];
      return at;
    },
    get given() {
      return given;
    },
    get still() {
      return still;
    },
  };
}
