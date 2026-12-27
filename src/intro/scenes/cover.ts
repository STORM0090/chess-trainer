// Pawns right before the lens, too near to be sharp. Two lead, one from each side; behind them a crowd
// closes for a tenth of a second, and when it parts the steppe is there instead of the hall.

import { after as then, spinOf } from '../../chess2/flip/space.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { ease, lotOf, mix, part, slowDown, speedUp } from '../moves.ts';
import type { Body, Frame, Light } from '../stage.ts';
import { tone } from '../tones.ts';
import { tallness, viewOf } from '../view.ts';

/** So long before and after the cut there is a pawn in the picture. */
export const [CLOSING, PARTING] = [0.36, 0.34];

/** The sun of the steppe is behind them, on both sides. */
const LIGHT: Light = {
  key: [-0.78, 0.3, -0.55],
  keyTone: [3.2, 1.15, 0.28],
  soft: 0.03,
  sky: [0.045, 0.04, 0.05],
  ground: [0.03, 0.016, 0.01],
  rim: [0.66, 0.42, -0.62],
  rimTone: [5.2, 2.5, 0.8],
};
const [Y, Z]: [Vec, Vec] = [[0, 1, 0], [0, 0, 1]];
const DARK = tone('#6b4a38');
/** The distance of the crowd, and the room between two of it. */
const NEAR = 0.9;
const [STEP_X, STEP_Y] = [0.44, 0.7];

/** `since`: the time since they covered everything, negative before. */
export function coverLens(since: number, aspect: number): Frame['lens'] {
  if (since <= -CLOSING || since >= PARTING) return undefined;
  const view = viewOf({ at: [0, 0, 0], to: [0, 0, -1], field: 40 }, aspect);
  const slope = Math.tan((20 * Math.PI) / 180);
  /** Half of the picture, one step ahead. */
  const [wide, high] = [slope * Math.max(1, aspect), slope * Math.max(1, 1 / aspect)];
  const bodies: Body[] = [];

  /* The two that lead: they come from the sides, come nearer and pass the eye */
  const tall = tallness(aspect);
  // The watch must be seen as long as possible: the one beside it comes last.
  for (const [i, side] of (tall > 0.5 ? [1, -1] : [-1, 1]).entries()) {
    const come = slowDown(part(since, -CLOSING + 0.05 * i, -0.08 + 0.02 * i), 2);
    const go = speedUp(part(since, 0.02, PARTING - 0.02 * i), 1.5);
    const deep = mix(mix(0.95, 0.62, ease(part(since, -CLOSING, 0.02))), 0.1, go) + 0.06 * i;
    const size = mix(0.62, 0.78, tall);
    // Places are shares of the picture: so both shapes of it show the same.
    const x = side * (mix(1.5, 0.42 + 0.1 * i, come) * wide * deep + (1 - come) * 0.4 * size + go * (0.5 * size + 0.1));
    const y = -mix(0.95, 0.62 + 0.12 * i, tall) * high * deep - 0.18 * size - 0.25 * go;
    bodies.push({ mesh: 'near p', at: [x, y, -deep], spin: then(spinOf(Z, side * (0.2 * (1 - come) - 0.06 - 0.5 * go)), spinOf(Y, i)), size, tone: DARK });
  }

  /* The crowd: it fills the picture only around the cut */
  const come = part(since, -0.19, 0);
  const go = part(since, 0.01, 0.2);
  if (come > 0 && go < 1) {
    for (const layer of [0, 1]) {
      const far = NEAR * (1 + 0.42 * layer);
      const [columns, rows] = [Math.ceil((wide * far) / STEP_X) + 1, Math.ceil((high * far) / STEP_Y) + 1];
      for (let j = -rows; j <= rows; j++) {
        for (let i = -columns; i <= columns; i++) {
          const seed = i * 31 + j * 7 + layer * 131;
          const x = (i + (((j + layer) & 1) === 1 ? 0.5 : 0)) * STEP_X;
          const y = (j + 0.5 * layer) * STEP_Y;
          const side = x + 0.01 < 0 ? -1 : 1;
          const late = 0.34 * (1 - Math.min(1, Math.abs(x) / (wide * far))) + 0.1 * layer;
          const closed = ease(part(come, late * 0.8, 0.56 + late));
          const parted = speedUp(part(go, 0.1 * lotOf(seed, 4), 1), 1.4);
          const p: Vec = [
            x + side * ((1 - closed) * (1.05 * wide * far + 0.5) + parted * (0.5 + 1.1 * wide * far)),
            y - 0.6 - 0.2 * (1 - closed) + 0.05 * (lotOf(seed, 6) - 0.5) + parted * (y > 0 ? 0.3 : -0.3) * lotOf(seed, 7),
            -Math.max(0.12, far + 0.16 * lotOf(seed, 5) - 0.5 * parted),
          ];
          const lean = side * mix(0.24, 0.05, closed) + 0.14 * (lotOf(seed, 8) - 0.5) - side * 0.6 * parted;
          bodies.push({ mesh: 'small p', at: p, spin: then(spinOf(Z, lean), spinOf(Y, 3 * lotOf(seed, 9))), size: 1.24 + 0.08 * lotOf(seed, 11), tone: DARK });
        }
      }
    }
  }
  return { view, light: LIGHT, bodies, blur: 1 };
}
