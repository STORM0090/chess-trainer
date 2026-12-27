// The end: the moves are taken back, only the king is left. Lightning strikes him, and in its light stands
// the logo: black and white, flat, without any other lamp.

import type { Vec } from '../../ui/piece3d/shape.ts';
import { LOGO, LOGO_KING, LOGO_SIZE } from '../logo.ts';
import { after, ease, mix, part, tremble } from '../moves.ts';
import type { Score } from '../score.ts';
import type { Body, Light, Shot } from '../stage.ts';
import { dimmed } from '../tones.ts';
import { tallness, viewOf } from '../view.ts';

/** Nothing shines but the letters themselves. */
const DARK: Light = { key: [0, 1, 0], keyTone: [0, 0, 0], sky: [0, 0, 0], ground: [0, 0, 0], rim: [0, 1, 0], rimTone: [0, 0, 0] };
const WHITE: Vec = [0.31, 0.31, 0.31];
/** How many shapes of the lightning there are. */
export const BOLTS = 3;

/** The whole logo at a time after the lightning. */
export function logoShot(score: Score, time: number, aspect: number): Shot {
  const { bolt, knock, end } = score;
  const tall = tallness(aspect);
  const [wide, high] = LOGO_SIZE;
  // As wide as 84 percent of a phone, as high as 60 percent of a monitor; it comes a little nearer all the time.
  const far = mix(high / 0.6, wide / 0.84, tall) / (2 * Math.tan((20 * Math.PI) / 180));
  const near = far * (1 - 0.035 * part(time, bolt, end));
  const bodies: Body[] = [];
  const since = time - bolt;
  // He lifts himself a little and comes down on the board with the knock.
  const lift = 0.13 * Math.sin(Math.PI * part(time, knock - 0.2, knock) ** 0.7) * (time < knock ? 1 : 0);
  const jolt = tremble(time, knock, 0.05, 80);
  const shine = 1 + 1.4 * after(time, bolt, 0.12);
  for (const { name, at } of LOGO) {
    // The light runs from him to the letters: the far ones are there a moment later.
    const lit = part(since, 0.05 * Math.abs(at[0] - LOGO_KING.at[0]), 0.03 + 0.05 * Math.abs(at[0] - LOGO_KING.at[0]));
    if (lit > 0) bodies.push({ mesh: name, at: [at[0], at[1] + 0.012 * jolt, at[2]], tone: dimmed(WHITE, shine * lit), glow: 1, cast: false });
  }
  bodies.push({ mesh: LOGO_KING.name, at: [LOGO_KING.at[0], LOGO_KING.at[1] + lift, 0.01], tone: dimmed(WHITE, shine), glow: 1, cast: false });
  if (since >= 0 && since < 0.3) {
    // It changes its shape twice while it goes out; the picture itself flashes only once.
    const shape = Math.min(BOLTS - 1, Math.floor(since / 0.07));
    const left = 1 - ease(part(since, 0.1, 0.3));
    bodies.push({ mesh: `bolt ${shape}`, at: [LOGO_KING.at[0], LOGO_SIZE[1] / 2 - 0.05, 0.02], size: mix(1.4, 2.3, tall), tone: dimmed([1, 1, 1], left), glow: 1, cast: false });
  }
  return {
    view: viewOf({ at: [0, 0, near], to: [0, 0, 0], field: 40 }, aspect),
    light: DARK,
    back: { high: [0, 0, 0], middle: [0, 0, 0], low: [0, 0, 0] },
    bodies,
    cast: { at: [0, 0, 0], reach: 1 },
  };
}
