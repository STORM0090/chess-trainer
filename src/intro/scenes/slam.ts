// The third world: night, a board as big as a table. He sees that his rook is gone and slams the board;
// everything on it flies, and the board itself turns over. A first version: rhythm, colours, captions.

import { after as then, spinOf, turned, type Spin } from '../../chess2/flip/space.ts';
import type { Piece } from '../../ui/piece3d/pieces.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { kingBodies } from '../king.ts';
import { after, along, ease, lotOf, mix, part, slowDown, speedUp, tremble } from '../moves.ts';
import type { Score } from '../score.ts';
import type { Body, Glow, Light, Shot } from '../stage.ts';
import { dimmed, tone } from '../tones.ts';
import { edgesAt, tallness, viewOf, type Eye } from '../view.ts';
import { lineBodies, wideOf } from '../words.ts';

/** The sign in the background. Take it out with `false`. */
const THEFT_SIGN = true;

const [X, Y, Z]: [Vec, Vec, Vec] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const LIGHT: Light = {
  key: [0.42, 0.78, 0.46],
  keyTone: [0.86, 0.78, 0.74],
  soft: 0.04,
  sky: [0.08, 0.08, 0.2],
  ground: [0.07, 0.035, 0.08],
  rim: [-0.62, 0.3, -0.72],
  rimTone: [1, 0.35, 1.1],
  haze: { tone: [0.045, 0.04, 0.16], thick: 0.02, from: 8 },
};
const IVORY = tone('#f3e6c8');
const EBONY = tone('#4a2a1a');
const YELLOW = tone('#ffd21f');
const DEEP = tone('#7a3d00');
const NEON = tone('#ff7a1a');

const eyeAt = ({ heart, slam, turn, dive }: Score, time: number, tall: number): Eye => {
  const far = mix(1, 1.04, tall);
  const z = along(time, [
    [heart - 0.8, 17 * far],
    [heart, 13.2 * far],
    [slam, 10.6 * far],
    [turn, 9.2 * far],
    [dive - 0.12, 7.4],
    [dive, 3.2],
  ]);
  const shake = tremble(time, slam, 0.14, 62);
  const dived = ease(part(time, turn, dive - 0.1));
  return { at: [0.05 * shake, mix(mix(4.1, 5.6, tall), 3.2, dived) + 0.22 * shake, z], to: [0, mix(mix(2.85, 3.3, tall), 3.2, dived) + 0.1 * shake, z - 9], field: 40, roll: 0.03 * shake };
};

/** The board turns over its far edge: the near edge comes up, and its other side is seen. */
function boardAt({ slam, turn, dive }: Score, time: number): { at: Vec; spin: Spin; upright: number } {
  const jolt = 0.05 * tremble(time, slam, 0.1, 50);
  const upright = ease(part(time, turn - 0.06, dive - 0.12));
  const angle = upright * (Math.PI / 2) + jolt;
  return { at: [0, 3.2 * upright, 0], spin: spinOf(X, -angle), upright };
}
/** The sea on the back of the board: a hole in the picture. */
export function seaHole(score: Score, time: number): Body[] {
  const { at, spin, upright } = boardAt(score, time);
  return upright > 0.35 ? [{ mesh: 'field', at, spin, cast: false }] : [];
}

const MEN: { piece: Piece; dark: boolean; x: number; z: number }[] = Array.from({ length: 22 }, (_, i) => {
  const spot = Math.floor(lotOf(i, 1) * 3) + i * 3;
  return { piece: (['p', 'p', 'n', 'b', 'r', 'q', 'p', 'p'] as const)[i % 8] ?? 'p', dark: i % 2 === 1, x: (spot % 8) - 3.5, z: Math.floor(spot / 8) - 3.5 };
}).filter(({ z }) => z < 4);

export function slamShot(score: Score, time: number, aspect: number): Shot {
  const tall = tallness(aspect);
  const { heart, slam, turn } = score;
  const bodies: Body[] = [];
  const glows: Glow[] = [];
  const since = time - slam;

  /* The town */
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 4.3 + 1.5 * lotOf(i, 21);
    const high = 9 + 12 * lotOf(i, 22);
    const z = -24 - 6 * lotOf(i, 23);
    bodies.push({ mesh: 'plate', at: [x, high / 2 - 7, z], size: high, tone: dimmed(tone('#2a2766'), 0.5 + 0.5 * lotOf(i, 24)), cast: false });
    for (let k = 0; k < 9; k++) {
      if (lotOf(i, k + 30) < 0.45) continue;
      bodies.push({ mesh: 'mark', at: [x + ((k % 3) - 1) * 1.1, high - 9 - Math.floor(k / 3) * 1.7, z + high * 0.05 + 0.3], size: 0.62, stretch: 1, glow: 0.7, tone: tone('#ffcf6b', 0.35), cast: false });
    }
  }

  /* The board and what stands on it */
  const board = boardAt(score, time);
  const onBoard = (p: Vec): Vec => {
    const q = turned(board.spin, p);
    return [q[0] + board.at[0], q[1] + board.at[1], q[2] + board.at[2]];
  };
  bodies.push({ mesh: 'board', at: board.at, spin: board.spin });
  MEN.forEach(({ piece, dark, x, z }, i) => {
    const mesh = `small ${piece}`;
    const look = { size: 0.95, tone: dark ? EBONY : IVORY };
    if (since < 0) {
      bodies.push({ mesh, at: onBoard([x, 0, z]), spin: spinOf(Y, dark ? 0 : Math.PI), ...look });
      return;
    }
    // Thrown up and at the lens, slower and slower, as if the time itself held its breath.
    const t = since < 0.35 ? since : 0.35 + (since - 0.35) * 0.55;
    const [vx, vy, vz] = [x * 0.5 + 3 * (lotOf(i, 41) - 0.5), 7 + 4 * lotOf(i, 42), 4 + 7 * lotOf(i, 43)];
    const at: Vec = [x + vx * t, 0.1 + vy * t - 5.5 * t * t, z + vz * t];
    const axis: Vec = [0.6 + 0.4 * lotOf(i, 44), 0, 0.8 * (lotOf(i, 45) - 0.5)];
    const long = Math.hypot(...axis);
    bodies.push({ mesh, at, spin: then(spinOf([axis[0] / long, 0, axis[2] / long], (3 + 5 * lotOf(i, 46)) * t), spinOf(Y, i)), ...look });
  });
  // The rook that all of this is about comes straight at us.
  const thrown = since < 0 ? 0 : since < 0.35 ? since : 0.35 + (since - 0.35) * 0.62;
  bodies.push({
    mesh: since < 0 ? 'near r' : 'r',
    at: since < 0 ? onBoard([1.5, 0, 0.5]) : [mix(1.5, 0.9, thrown), 5.2 * thrown - 2.6 * thrown * thrown, 0.5 + 9.4 * thrown],
    spin: then(spinOf(X, 4.2 * thrown), spinOf(Z, 1.2 * thrown)),
    size: 1.15,
    tone: IVORY,
  });

  /* The king */
  const up = part(time, slam - 0.34, slam - 0.12);
  const down = speedUp(part(time, slam - 0.12, slam), 2);
  const jump = 2.6 * slowDown(up, 2) * (1 - down);
  const cry = ease(part(time, heart + 0.12, heart + 0.25)) * (1 - ease(part(time, slam + 0.35, slam + 0.5)));
  const gone = ease(part(time, turn, turn + 0.2));
  if (gone < 1) {
    bodies.push(
      ...kingBodies({
        at: [0, jump - 6 * gone, -5.4],
        size: 2.05,
        stretch: 1 + 0.16 * up * (1 - down) - 0.2 * after(time, slam, 0.07) * Math.cos(since * 34),
        spin: spinOf(X, -0.12 * up * (1 - down) + 0.2 * after(time, slam, 0.2)),
        face: { shut: mix(0.1, 0.34, up), look: [0, -0.4], brow: 1, lift: -0.3, mouth: 1, shout: cry },
      }),
    );
  }
  if (since > 0 && since < 0.5) {
    glows.push({ kind: 'ring', at: [0, 0.25, -2], size: 1 + 22 * since, tone: dimmed([1, 0.9, 0.7], 0.5 * (1 - since / 0.5)) });
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 2 * Math.PI;
      const r = 1 + 9 * slowDown(since / 0.5, 2);
      glows.push({ kind: 'smoke', at: [Math.cos(a) * r, 0.3, -2 + Math.sin(a) * r], size: 0.5 + 2 * since, tone: [0.55, 0.48, 0.72], thick: 0.4 * (1 - since / 0.5) });
    }
  }

  /* The captions */
  const left = 1 - ease(part(time, turn - 0.05, turn + 0.15));
  const cryOut = (text: string, x: number, y: number, size: number, from: number, to: number): void => {
    bodies.push(
      ...lineBodies({
        text,
        at: [x, y + 8 * (1 - left), -8],
        size,
        tone: YELLOW,
        side: DEEP,
        glow: 0.14,
        each: (i, count) => {
          const born = mix(from, to, i / count);
          const grown = slowDown(part(time, born, born + 0.07), 2);
          return grown > 0 ? { size: grown * (1 + 0.5 * after(time, born, 0.05)), spin: spinOf(Z, 0.07 * (lotOf(i, 51) - 0.5) + 0.09 * tremble(time, slam, 0.2, 48, i)) } : undefined;
        },
      }),
    );
  };
  // Right under the upper edge of the picture, but not in the clouds.
  const top = Math.min(12.6, edgesAt(eyeAt(score, turn - 0.05, tall), -8, aspect)[1] - 0.15);
  if (tall > 0.5) {
    cryOut('THE', 0, top - 1.9, 1.9, heart + 0.08, heart + 0.16);
    cryOut('ROOOOK!', 0, top - 4.3, 8.6 / wideOf('ROOOOK!'), heart + 0.22, heart + 0.62);
  } else cryOut('THE ROOOOK!', 0.2, 5.4, 2.05, heart + 0.08, heart + 0.6);

  /* A sign of the town */
  if (THEFT_SIGN) {
    const at: Vec = [mix(8.4, 3.4, tall), tall > 0.5 ? Math.min(5.2, top - 6.6) : 3.1, -13];
    const size = mix(0.98, 0.8, tall);
    const spin = spinOf(Z, -0.05);
    const flicker = 0.85 + 0.15 * Math.sin(time * 40) * Math.sin(time * 23);
    bodies.push({ mesh: 'neon', at, spin, size: size * 3.1, tone: dimmed(NEON, 0.42 * flicker), glow: 1, cast: false });
    bodies.push({ mesh: 'plate', at: [at[0], at[1], at[2] - 0.75], spin, size: size * 6, stretch: 0.52, tone: tone('#0c0a1e'), cast: false });
    bodies.push(...lineBodies({ text: 'GRAND THEFT', at: [at[0], at[1] + 0.12 * size, at[2]], size, spin, tone: dimmed(NEON, 0.42), side: NEON, glow: flicker, flat: true }));
    bodies.push(...lineBodies({ text: 'ROOK', at: [at[0], at[1] - 1.22 * size, at[2]], size, spin, tone: dimmed(NEON, 0.42), side: NEON, glow: flicker, flat: true }));
  }

  return {
    view: viewOf(eyeAt(score, time, tall), aspect),
    light: { ...LIGHT, fill: { tone: [0.3, 0.28, 0.3], far: 12 } },
    back: { high: tone('#0a0b2a'), middle: tone('#3a2a78'), low: tone('#0a0818'), horizon: -0.12, soft: 0.4 },
    bodies,
    glows,
    cast: { at: [0, 1.5, 0], reach: 9 },
  };
}
