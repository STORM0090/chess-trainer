// How the king falls, the hatch opens and the lever rises. Only numbers: every picture of it, on the
// usual board and on the one in 3D, is made from one `Pose`.

/** What is seen at one moment. Shares go from 0 to 1. */
export interface Pose {
  /** How far the king leans while a finger holds him, in radians: to the right is more than 0. */
  lean: number;
  /** How far he has fallen, and to which side: 1 is the right one. */
  fallen: number;
  side: 1 | -1;
  hatch: number;
  /** How far the lever has come out. */
  rise: number;
  /** Where it stands: 0 is up, 1 is down. */
  lever: number;
  /** Milliseconds since the world has changed: the pieces hop. */
  hop: number | undefined;
}

export const STANDS: Pose = { lean: 0, fallen: 0, side: 1, hatch: 0, rise: 0, lever: 0, hop: undefined };

/** The king trembles when he is held so long, and gives way after this time. */
export const TREMBLES_MS = 350;
export const LOOSE_MS = 900;
/** Nobody touches the lever for so long: the hatch closes. */
export const PATIENCE_MS = 10_000;

const within = (value: number): number => Math.min(1, Math.max(0, value));
export const ease = (share: number): number => {
  const t = within(share);
  return t * t * (3 - 2 * t);
};

/** How far a held king leans by himself. The tremble grows, then he sways. */
export function unrest(held: number): number {
  if (held < TREMBLES_MS) return 0;
  if (held < LOOSE_MS) return 0.035 * ((held - TREMBLES_MS) / (LOOSE_MS - TREMBLES_MS)) * Math.sin(held / 13);
  return 0.11 * Math.sin((held - LOOSE_MS) / 170);
}

const FALL_MS = 430;
/** He touches the ground now. */
export const LANDS_MS = 300;
const HATCH_AT = 420;
const HATCH_MS = 340;
const RISE_AT = 640;
const RISE_MS = 560;
export const OPENS_MS = RISE_AT + RISE_MS;

/** Faster and faster, and one small jump when he is down. */
function toppled(ms: number): number {
  if (ms < LANDS_MS) return within(ms / LANDS_MS) ** 2.2;
  return 1 - 0.07 * Math.sin(Math.PI * within((ms - LANDS_MS) / (FALL_MS - LANDS_MS)));
}

/** A machine that comes up goes a little too far and settles. */
const settles = (share: number): number => {
  const t = within(share);
  return t === 1 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(6.6 * t);
};

/** `from` is how he was held at the moment when he gave way. */
export const opening = (ms: number, from: Pose): Pose => ({
  ...STANDS,
  lean: from.lean,
  side: from.side,
  fallen: toppled(ms),
  hatch: ease((ms - HATCH_AT) / HATCH_MS),
  rise: ms < RISE_AT ? 0 : settles((ms - RISE_AT) / RISE_MS),
});

const SINKS_MS = 280;
const SHUTS_MS = 260;
const STANDS_MS = 420;
export const CLOSES_MS = SINKS_MS + SHUTS_MS + STANDS_MS;

export const closing = (ms: number, from: Pose): Pose => ({
  ...STANDS,
  side: from.side,
  rise: from.rise * (1 - ease(ms / SINKS_MS)),
  lever: from.lever * (1 - ease(ms / SINKS_MS)),
  hatch: from.hatch * (1 - ease((ms - SINKS_MS) / SHUTS_MS)),
  fallen: from.fallen * (1 - ease((ms - SINKS_MS - SHUTS_MS) / STANDS_MS)),
});

/** How far the king is turned over in all; `whole` is the angle at which he lies. */
export const tilted = ({ lean, fallen, side }: Pose, whole: number): number =>
  fallen === 0 ? lean : side * Math.max(fallen * whole, lean * side * (1 - fallen));

/** How high a piece hops when the edge of the new world passes it, `far` squares from the lever. */
export function hopOf(ms: number | undefined, far: number): number {
  if (ms === undefined) return 0;
  const share = (ms - far * 55) / 300;
  return share <= 0 || share >= 1 ? 0 : Math.sin(Math.PI * share) * 0.34;
}
