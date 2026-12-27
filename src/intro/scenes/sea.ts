// The world of Chess 2: a sea with ships, a castle and the kraken. Whoever has not found it yet sees it
// for a moment and without its name. A first version with the ready-made models of the 3D map.

import { after as then, spinOf } from '../../chess2/flip/space.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { kingBodies } from '../king.ts';
import { along, lotOf, mix, part, slowDown, tremble } from '../moves.ts';
import type { Score } from '../score.ts';
import type { Body, Glow, Light, Shot } from '../stage.ts';
import { dimmed, tone } from '../tones.ts';
import { reach, tallness, viewOf, type Eye } from '../view.ts';
import { lineBodies, wideOf } from '../words.ts';

const [X, Y, Z]: [Vec, Vec, Vec] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const LIGHT: Light = {
  key: [-0.45, 0.68, 0.58],
  keyTone: [0.98, 0.9, 0.74],
  soft: 0.05,
  sky: [0.13, 0.23, 0.28],
  ground: [0.03, 0.13, 0.14],
  rim: [0.42, 0.36, -0.83],
  rimTone: [1.1, 0.9, 0.55],
  haze: { tone: [0.13, 0.4, 0.42], thick: 0.013, from: 10 },
};
const IVORY = tone('#f6eedb');
const WHITE = tone('#ffffff');
const TEAL = tone('#0b5560');
const RED = tone('#d3432f');
const NIGHT = tone('#3a3f52');

/** How high the water stands at a place: the same waves as in the shader. */
const waterAt = (x: number, z: number, time: number): number =>
  0.09 * Math.sin(0.9 * x + 1.7 * time) + 0.07 * Math.sin(1.3 * z - 0.5 * x + 2.3 * time) + 0.04 * Math.sin(2.6 * x + 1.9 * z - 3.1 * time);

const eyeAt = ({ dive, back }: Score, time: number, tall: number): Eye => {
  const z = along(time, [
    [dive - 0.4, 16.5],
    [dive, 12.8],
    [dive + 0.35, 10.9],
    // Whoever has not found it yet leaves earlier and flies faster.
    [back, mix(8.8, 9.5, tall)],
    [back + 0.4, mix(8.2, 9, tall)],
  ]);
  return { at: [0.25 * Math.sin(time * 0.9), 2.1 + 0.08 * Math.sin(time * 1.9), z], to: [0, mix(2.2, 2.9, tall), z - 9], field: 40, roll: 0.018 * Math.sin(time * 1.4) };
};

export function seaShot(score: Score, time: number, aspect: number): Shot {
  const tall = tallness(aspect);
  const { dive, found } = score;
  const bodies: Body[] = [];
  const glows: Glow[] = [];

  /* The castle: two rooks as towers and a gate between them */
  const apart = mix(4.4, 2.75, tall);
  for (const side of [-1, 1]) {
    bodies.push({ mesh: 'near r', at: [side * apart, -0.5, -9], size: 4.3, tone: IVORY });
    bodies.push({ mesh: 'flag', at: [side * apart, 4.3, -9], size: 2.6, spin: spinOf(Y, 0.3 * Math.sin(time * 5 + side)), tone: RED });
  }
  bodies.push({ mesh: 'gate', at: [0, -0.35, -9.6], size: mix(5.2, 3.6, tall), tone: RED });
  for (let i = 0; i < 7; i++) {
    bodies.push({ mesh: 'cloud', at: [(i - 3) * 8 + 3 * lotOf(i, 1) + 0.5 * time, 9 + 6 * lotOf(i, 2), -34 - 8 * lotOf(i, 3)], size: 3 + 2 * lotOf(i, 4), tone: WHITE, cast: false, mirrored: false });
  }

  /* The kraken */
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const up = slowDown(part(time, dive - 0.25 + 0.05 * i, dive + 0.3 + 0.05 * i), 2.5);
    const size = mix(3.6, 3.1, tall) * (1 - 0.13 * Math.floor(i / 2));
    bodies.push({
      mesh: 'arm',
      at: [side * (mix(3.4, 1.75, tall) + 0.9 * Math.floor(i / 2)), -2.6 * (1 - up) + 0.35, -3.4 - 1.7 * Math.floor(i / 2)],
      size,
      spin: then(spinOf(Y, side * (1.3 + 0.35 * Math.sin(time * 1.6 + i))), then(spinOf(Z, 0.1 * Math.sin(time * 2.3 + i * 2)), spinOf(X, 0.12 * Math.sin(time * 1.9 + i)))),
      bend: 0.08 * Math.sin(time * 2.4 + i),
      tone: tone('#c23a55'),
    });
  }

  /* The ships; he is the captain of the first one */
  const sail = (x: number, z: number, turn: number, size: number, dark: boolean, seed: number): { at: Vec; spin: ReturnType<typeof spinOf> } => {
    const y = waterAt(x, z, time) * 1.3 - 0.06;
    const spin = then(spinOf(Z, 0.09 * Math.sin(time * 2.1 + seed)), then(spinOf(X, 0.07 * Math.sin(time * 1.7 + seed * 2)), spinOf(Y, turn)));
    bodies.push({ mesh: dark ? 'pirate' : 'ship', at: [x, y, z], spin, size, tone: dark ? NIGHT : RED });
    return { at: [x, y, z], spin };
  };
  const first = sail(mix(-1.9, -0.75, tall) + 0.12 * (time - dive), 1.1, 0.55, mix(1.9, 1.7, tall), false, 0);
  sail(mix(2.1, 0.95, tall) - 0.1 * (time - dive), -1.5, -0.7, 1.6, true, 2);
  sail(mix(0.2, 0.1, tall), -5.2, 0.2, 1.5, false, 4);
  bodies.push(...kingBodies({ at: [first.at[0] + 0.02, first.at[1] + 0.42, first.at[2] + 0.42], size: 0.36, spin: first.spin, face: { shut: 0.4, look: [0.2, 0], brow: 0.9, mouth: 0.9 } }));

  /* The title comes out of the water */
  if (found) {
    const rise = (i: number): number => slowDown(part(time, dive + 0.32 + 0.05 * i, dive + 0.62 + 0.05 * i), 2.4);
    // It stays in the picture when the eye has come as near as it comes.
    const size = Math.min(1.22, (1.78 * reach(40, 5.2, aspect)[0]) / wideOf('CHESS 2'));
    bodies.push(
      ...lineBodies({
        text: 'CHESS 2',
        at: [0, 0.12, mix(2.8, 4.3, tall)],
        size,
        tone: WHITE,
        side: TEAL,
        glow: 0.06,
        each: (i) => ({ by: [0, -1.5 * size * (1 - rise(i)) + 0.05 * Math.sin(time * 2.6 + i * 0.9), 0], spin: then(spinOf(Z, 0.03 * Math.sin(time * 2 + i)), spinOf(X, -0.08 + 0.05 * tremble(time, dive + 0.62, 0.3, 20, i))) }),
      }),
    );
  }
  // Drops of the dive.
  const wet = part(time, dive - 0.05, dive + 0.45);
  if (wet > 0 && wet < 1) {
    for (let i = 0; i < 40; i++) {
      const a = lotOf(i, 61) * 2 * Math.PI;
      const r = 0.5 + 5 * wet * (0.4 + lotOf(i, 62));
      glows.push({ kind: 'soft', at: [Math.cos(a) * r, 2.2 + Math.sin(a) * r - 2.5 * wet * wet, eyeAt(score, time, tall).at[2] - 4], size: 0.05 + 0.1 * lotOf(i, 63), tone: dimmed([0.7, 1, 1], 1 - wet) });
    }
  }

  return {
    view: viewOf(eyeAt(score, time, tall), aspect),
    light: { ...LIGHT, fill: { tone: [0.2, 0.2, 0.19], far: 9 } },
    back: { high: tone('#1796b4'), middle: tone('#7fd6cd'), low: tone('#1f9aa2'), horizon: 0, soft: 0.12, sun: { way: [0, mix(0.27, 0.24, tall), -0.97], size: 0.12, tone: tone('#fff0b8'), halo: 0.12 } },
    bodies,
    floor: { bodies: [{ mesh: 'water', at: [0, 0, 0], cast: false, tone: tone('#0f8a90') }], mirror: 0.55, swell: time },
    glows,
    cast: { at: [0, 1, -3], reach: 11 },
  };
}
