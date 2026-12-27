// The first second and a half: six pieces light up like the hours of a clock, fly together and become one
// king on the lathe. He opens his eyes, and his crown opens as a window.

import { after as then, spinOf, type Spin } from '../../chess2/flip/space.ts';
import type { Piece } from '../../ui/piece3d/pieces.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { IVORY, kingBodies, TALL } from '../king.ts';
import { after, ease, landed, lotOf, mix, part, slowDown, speedUp, tremble } from '../moves.ts';
import type { Score } from '../score.ts';
import type { Body, Glow, Light, Shot } from '../stage.ts';
import { dimmed, tone } from '../tones.ts';
import { STAGES } from '../turnery.ts';
import { reach, tallness, viewOf, type Eye } from '../view.ts';

/** In the order in which they light up, from twelve o'clock on; how big each is, and which way it looks. */
const HOURS: readonly { piece: Piece; size: number; turn: number }[] = [
  { piece: 'p', size: 0.92, turn: 0 },
  { piece: 'n', size: 0.92, turn: 2.45 },
  { piece: 'b', size: 0.78, turn: 0.5 },
  { piece: 'r', size: 0.9, turn: 0.26 },
  { piece: 'q', size: 0.74, turn: 0.2 },
  { piece: 'k', size: 0.72, turn: 0 },
];
const HEIGHT: Record<Piece, number> = { p: 1.05, n: 1.35, b: 1.59, r: 1.15, q: 1.67, k: 1.9 };
const MARKS = 60;
const UP: Vec = [0, 1, 0];

const LIGHT: Light = {
  key: [-0.74, 0.56, 0.37],
  keyTone: [0.88, 0.84, 0.78],
  soft: 0.03,
  sky: [0.03, 0.036, 0.05],
  ground: [0.006, 0.007, 0.01],
  rim: [0.78, 0.3, -0.55],
  rimTone: [0.95, 1.25, 1.8],
};
/** How big the king is when he is finished. */
const SIZE = 1.18;
/** The angle of the picture. */
const FIELD = 32;

/** The ring of the clock: wide on a monitor, high on a phone, and everywhere with room for the pieces. */
const ringOf = (aspect: number): { x: number; y: number } => {
  const [side, up] = reach(FIELD, 7.3, aspect);
  return { x: Math.min(2.75, side - 0.62), y: Math.min(2.5, up - 0.72) };
};
const eyeAt = (time: number): Eye => {
  // Always a little nearer, never still.
  const near = 7.6 - 0.32 * time - 0.9 * ease(part(time, 0.9, 1.5));
  return { at: [0, 0.02, near], to: [0, 0, 0], field: FIELD, roll: 0.05 * (1 - time) };
};

/** Where the finished king stands: for the window that takes his place. */
export const standing: { foot: Vec; tip: Vec; head: Vec } = {
  foot: [0, -TALL * SIZE * 0.5, 0],
  tip: [0, TALL * SIZE * 0.5, 0],
  head: [0, TALL * SIZE * -0.5 + 1.42 * SIZE, 0],
};
export const startView = (time: number, aspect: number) => viewOf(eyeAt(time), aspect);

/** Which outline is on the lathe, for the shape `lathe`; undefined when nothing is. */
export function latheAt(score: Score, time: number): number | undefined {
  const share = part(time, score.gather + 0.05, score.whole - 0.03);
  return share > 0 && share < 1 ? share * STAGES : undefined;
}

/** Before the lightning: he is alone in the dark and hears something above him. */
export function aloneShot(since: number, aspect: number): Shot {
  const up = ease(part(since, 0.02, 0.14));
  return {
    view: viewOf({ at: [0, 0.02, 5.9 - 0.25 * since], to: [0, 0, 0], field: 32 }, aspect),
    light: LIGHT,
    back: { high: [0, 0, 0], middle: [0, 0, 0], low: [0, 0, 0] },
    bodies: kingBodies({ at: standing.foot, size: SIZE, face: { shut: mix(0.5, 0, up), look: [0, 0.75 * up], brow: mix(0.8, -0.4, up), lift: 1.1 * up, mouth: 0.8 } }),
    cast: { at: [0, 0, 0], reach: 3.4 },
  };
}

export function startShot(score: Score, time: number, aspect: number): Shot {
  const { ticks, gather, whole, open } = score;
  const ring = ringOf(aspect);
  const bodies: Body[] = [];
  const glows: Glow[] = [];
  const place = (turns: number, far = 1): Vec => [Math.sin(turns * 2 * Math.PI) * ring.x * far, Math.cos(turns * 2 * Math.PI) * ring.y * far, 0];

  /* The marks of the minutes: the hand has passed them. */
  const step = (ticks[1] ?? 0) - (ticks[0] ?? 0);
  const hand = (time - (ticks[0] ?? 0)) / step / 6;
  const shut = 1 - ease(part(time, gather, gather + 0.2));
  for (let i = 0; i < MARKS; i++) {
    const own = i / MARKS;
    const lit = hand - own;
    if (lit < 0 || shut <= 0) continue;
    // Where a piece stands there is no mark.
    if (Math.min(i % 10, 10 - (i % 10)) < 2) continue;
    const bright = (0.1 + 0.9 * Math.exp(-lit * 9)) * shut;
    const at = place(own, mix(0.82, 1, shut));
    const spin = spinOf([0, 0, 1], -Math.atan2(Math.sin(own * 2 * Math.PI) * ring.y, Math.cos(own * 2 * Math.PI) * ring.x));
    bodies.push({ mesh: 'mark', at, spin, size: 0.105, glow: 1, tone: dimmed([1, 1, 1], bright * 0.42), cast: false });
  }
  if (hand > 0 && time < gather + 0.05) glows.push({ kind: 'soft', at: place(Math.min(hand, 1)), size: 0.16, tone: dimmed([1, 1, 1], 0.6 * shut) });

  /* The pieces */
  HOURS.forEach(({ piece, size, turn }, i) => {
    const born = ticks[i] ?? 0;
    if (time < born) return;
    const leaves = gather + 0.012 * i;
    const arrives = gather + 0.12 + 0.032 * i;
    const gone = part(time, leaves, arrives);
    if (gone >= 1) return;
    const grown = landed((time - born) / 0.16, 5.5, 4.6);
    // They swing in on a spiral and spin faster and faster.
    const pull = speedUp(gone, 1.9);
    const at = place(i / 6 + 0.42 * pull, 1 - pull);
    const spin: Spin = then(spinOf([0, 0, 1], -0.5 * pull), spinOf(UP, turn - 2.4 * (1 - slowDown((time - born) / 0.3)) + 0.16 * (time - born) + 22 * pull * pull));
    const big = size * grown * mix(1, 0.3, pull) * mix(0.8, 1, tallness(aspect));
    const lift = (HEIGHT[piece] * big) / 2;
    const flash = after(time, born, 0.05);
    bodies.push({ mesh: `near ${piece}`, at: [at[0], at[1] - lift, at[2] + 0.5 * Math.sin(gone * Math.PI)], spin, size: big, stretch: 1 + 0.5 * pull, glow: 0.85 * flash, tone: IVORY });
    glows.push({ kind: 'soft', at: [at[0], at[1], -0.6], size: 1.25 * size, tone: dimmed([0.62, 0.68, 0.8], (0.1 + 0.55 * flash) * (1 - pull)) });
    if (flash > 0.02) glows.push({ kind: 'star', at: [at[0], at[1] + lift * 0.85, 0.7], size: 0.9 * flash + 0.2, tone: dimmed([1, 1, 1], flash) });
    if (gone > 0.1) {
      // The trail behind it.
      for (let k = 1; k <= 5; k++) {
        const past = speedUp(Math.max(0, gone - 0.07 * k), 1.9);
        const p = place(i / 6 + 0.42 * past, 1 - past);
        glows.push({ kind: 'soft', at: [p[0], p[1], 0.1], size: 0.5 * (1 - k * 0.1), tone: dimmed([0.6, 0.66, 0.78], 0.32 * (1 - k / 6) * gone) });
      }
    }
  });

  /* The lathe */
  const foot = standing.foot;
  const stage = latheAt(score, time);
  const turns = 60 * (time - gather);
  if (stage !== undefined) {
    const share = stage / STAGES;
    const size = SIZE * mix(0.7, 1, slowDown(share, 2));
    bodies.push({ mesh: 'lathe', at: [0, mix(-0.4, foot[1], ease(share * 1.4)), 0], size, spin: spinOf(UP, turns), tone: IVORY, glow: 0.12 + 0.2 * share, stretch: 1 + 0.06 * Math.sin(share * 30) });
    glows.push({ kind: 'soft', at: [0, 0, -1], size: 2.6, tone: dimmed([0.55, 0.62, 0.75], 0.3 + 0.25 * share) });
    // Shavings fly off along the edge.
    for (let i = 0; i < 46; i++) {
      const born = lotOf(i, 1) * 0.24;
      const age = time - gather - 0.05 - born;
      if (age < 0 || age > 0.2) continue;
      const [a, fast, high] = [lotOf(i, 2) * 2 * Math.PI, 3 + 5 * lotOf(i, 3), lotOf(i, 4)];
      const r = 0.4 + fast * age;
      const at: Vec = [Math.cos(a) * r - Math.sin(a) * age * 3, foot[1] + high * 2.2 + 1.5 * age - 9 * age * age, Math.sin(a) * r + Math.cos(a) * age * 3];
      const way: Vec = [(Math.cos(a) * fast - Math.sin(a) * 3) * 0.035, 0.03 - 0.3 * age, (Math.sin(a) * fast + Math.cos(a) * 3) * 0.035];
      glows.push({ kind: 'spark', at, way, size: 0.018, tone: dimmed([1, 0.97, 0.9], 1 - age / 0.2) });
    }
  }
  if (time >= whole - 0.03) {
    // He stands with a jolt, looks at us, and his brows come down.
    const since = time - whole + 0.03;
    const jolt = Math.exp(-since / 0.035);
    const awake = part(time, whole + 0.005, whole + 0.04);
    const angry = ease(part(time, whole + 0.045, open));
    bodies.push(
      ...kingBodies({
        at: foot,
        size: SIZE,
        stretch: 1 + 0.14 * jolt * Math.cos(since * 70),
        spin: spinOf(UP, -1.6 * jolt * jolt),
        face: { shut: mix(1, 0.34, awake), look: [0, 0.1 * angry], brow: mix(-0.1, 1, angry), lift: 0.6 * awake - 0.9 * angry, mouth: 0.55 + 0.45 * angry },
        glow: 0.5 * Math.exp(-since / 0.02),
      }),
    );
    glows.push({ kind: 'soft', at: [0, 0.2, -1], size: 2.6, tone: dimmed([0.55, 0.62, 0.75], 0.3) });
    glows.push({ kind: 'ring', at: [0, 0, -0.4], size: 0.6 + 26 * since, tone: dimmed([1, 1, 1], 0.5 * Math.max(0, 1 - since / 0.1)) });
    // The first light in the crown.
    const spark = speedUp(part(time, whole + 0.05, open), 2);
    if (spark > 0) glows.push({ kind: 'star', at: [0, standing.tip[1] - 0.2, 0.5], size: 0.5 + 1.3 * spark, tone: dimmed([1, 1, 1], spark) });
  }

  const eye = eyeAt(time);
  const shake = tremble(time, whole - 0.03, 0.04, 90);
  return {
    view: viewOf({ ...eye, at: [eye.at[0], eye.at[1] + 0.03 * shake, eye.at[2]] }, aspect),
    light: LIGHT,
    back: { high: tone('#05060a'), middle: tone('#0b0d13'), low: tone('#020203'), soft: 0.6 },
    bodies,
    glows,
    cast: { at: [0, 0, 0], reach: 3.4 },
  };
}
