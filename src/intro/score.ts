// The times of the intro in seconds. The picture and the sound take them from here and from nowhere else:
// a blow is seen and heard in the same moment because it is one number.

export interface Score {
  /** The player has found Chess 2: its scene is longer and has a title. Otherwise it is only a glimpse. */
  found: boolean;
  /** The six pieces light up like the hours of a clock. */
  ticks: readonly number[];
  /** They leave their places; the king is finished; his crown opens as a window. */
  gather: number;
  whole: number;
  open: number;
  /** The words I, HATE and CHESS hit the wall. */
  words: readonly number[];
  /** The stopwatch runs for exactly 2.13 seconds. */
  clock: readonly [start: number, stop: number];
  /** Pawns cover the lens, behind them is the steppe. */
  cover: number;
  /** Two horses make a heart, in it is the night. */
  heart: number;
  /** The king slams the table. */
  slam: number;
  /** The board begins to turn over; the eye dives into its sea. */
  turn: number;
  dive: number;
  /** All moves are taken back. */
  back: number;
  /** Only the king is left; the lightning; he knocks on the board. */
  dark: number;
  bolt: number;
  knock: number;
  /** The five notes of Storm Games. */
  motif: readonly number[];
  end: number;
}

const TICK = 0.17;
const GATHER = 1.08;
/** From the start to the sea both versions are the same. */
const DIVE = 8.1;
const SEA = { glimpse: 0.7, whole: 1.9 };
const REWIND = { glimpse: 0.8, whole: 0.9 };

export function scoreOf(found: boolean): Score {
  const back = DIVE + (found ? SEA.whole : SEA.glimpse);
  const dark = back + (found ? REWIND.whole : REWIND.glimpse);
  const round = (time: number): number => Math.round(time * 1000) / 1000;
  const later = (seconds: number): number => round(dark + seconds);
  return {
    found,
    ticks: [0, 1, 2, 3, 4, 5].map((i) => round(0.12 + i * TICK)),
    gather: GATHER,
    whole: 1.4,
    open: 1.5,
    words: [2.3, 2.47, 2.66],
    // It starts when the pieces leave the dial and stops when all of this is said.
    clock: [GATHER, GATHER + 2.13],
    cover: 3.63,
    heart: 5.55,
    slam: 6.5,
    turn: 7.6,
    dive: DIVE,
    back: round(back),
    dark: round(dark),
    bolt: later(0.25),
    knock: later(1),
    motif: [1.12, 1.3, 1.48, 1.66, 1.92].map(later),
    end: later(2.4),
  };
}

/** The moments at which a scene changes or something falls with a deep blow. */
export const blowsOf = (score: Score): number[] => [score.open, score.cover, score.heart, score.slam, score.dive, score.bolt];
/** So long it is quiet before every one of them. */
export const HUSH = 0.1;

/**
 * Which moment of the story is shown at a time of the film. Only while the moves are taken back the two are
 * different: then the story runs backwards from the sea to the first second.
 */
export function storyAt(score: Score, time: number): number {
  if (time < score.back || time >= score.dark) return time;
  const share = (time - score.back) / (score.dark - score.back);
  // Slowly at first, as if it had to be pulled loose, then faster and faster.
  const gone = share ** 1.5;
  return score.back - gone * (score.back - score.whole);
}
