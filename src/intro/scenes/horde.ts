// The second world: the Genghis Khan opening. White horses run at the king and past the eye; at the end
// two of them make a heart, and in it is the night. A first version: the rhythm, the colours, the caption.

import { after as then, spinOf } from '../../chess2/flip/space.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { kingBodies } from '../king.ts';
import { after, along, ease, lotOf, mix, part, slowDown, tremble } from '../moves.ts';
import type { Score } from '../score.ts';
import type { Body, Glow, Light, Shot } from '../stage.ts';
import { blend, dimmed, tone } from '../tones.ts';
import { edgesAt, reach, tallness, viewOf, type Eye } from '../view.ts';
import { lineBodies, wideOf } from '../words.ts';

const [X, Y, Z]: [Vec, Vec, Vec] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const LIGHT: Light = {
  key: [-0.5, 0.56, 0.66],
  keyTone: [0.62, 0.47, 0.34],
  soft: 0.06,
  sky: [0.2, 0.13, 0.09],
  ground: [0.2, 0.08, 0.025],
  rim: [0.3, 0.38, -0.87],
  rimTone: [1.3, 0.62, 0.17],
  haze: { tone: [0.5, 0.19, 0.035], thick: 0.018, from: 7, low: 0.7 },
};
const WHITE = tone('#fff4e2');
const BROWN = tone('#5a2410');
const SAND = tone('#8f4d22');

/** Where the two horses meet. */
const HEART = 3.2;
const eyeAt = ({ cover, heart }: Score, time: number, tall: number): Eye => {
  const z = along(time, [
    [cover - 0.3, 11.2],
    [cover + 0.5, 8.6],
    [heart - 0.75, 7],
    [heart - 0.35, 5.4],
    [heart, HEART + 0.24],
    [heart + 0.1, HEART - 0.2],
  ]);
  const near = ease(part(time, heart - 0.9, heart - 0.25));
  const rumble = part(time, cover, heart - 0.6) * (1 - near) * 0.02;
  return {
    at: [0.02 * Math.sin(time * 31) * rumble * 20, mix(mix(1.35, 1.7, tall), 1.95, near) + rumble * Math.sin(time * 43), z],
    to: [0, mix(mix(2.2, 3.3, tall), 1.95, near), z - 8],
    field: 40,
    roll: rumble * 0.6 * Math.sin(time * 27),
  };
};

/** The heart in the plane of the picture: its middle at 0, 2 wide. */
export const heartLine = (steps = 48): [number, number][] =>
  Array.from({ length: steps }, (_, i): [number, number] => {
    const t = (i / steps) * 2 * Math.PI;
    return [-(Math.sin(t) ** 3), (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.16];
  });

/** How big the heart is. */
const heartSize = (score: Score, time: number): number => 0.84 * ease(part(time, score.heart - 0.52, score.heart - 0.32));

/** The two horses and the heart between them, or nothing. */
export function heartOf(score: Score, time: number): { hole: Body[]; front: Body[] } | undefined {
  const come = part(time, score.heart - 0.72, score.heart - 0.36);
  if (come <= 0) return undefined;
  const met = slowDown(come, 2.2);
  const size = heartSize(score, time);
  const at: Vec = [0, 1.95, HEART];
  const front: Body[] = [-1, 1].map((side): Body => ({
    mesh: 'near n',
    at: [side * mix(4.6, 1.28, met), 0.62 + 0.24 * Math.abs(Math.sin((1 - met) * 9)), HEART - 0.12],
    spin: then(spinOf(Z, side * 0.12 * met), spinOf(Y, side * Math.PI * 0.5)),
    size: 1.62,
    tone: WHITE,
  }));
  if (size < 0.02) return { hole: [], front };
  front.push({ mesh: 'heart rim', at, size, tone: WHITE, glow: 0.35 });
  return { hole: [{ mesh: 'heart', at, size, cast: false }], front };
}

export function hordeShot(score: Score, time: number, aspect: number): Shot {
  const tall = tallness(aspect);
  const { cover } = score;
  const bodies: Body[] = [];
  const glows: Glow[] = [];
  const since = time - cover;
  const eye = eyeAt(score, time, tall);

  /* The steppe */
  for (let i = 0; i < 9; i++) {
    bodies.push({ mesh: 'orb', at: [(i - 4) * 14 + 5 * lotOf(i, 1), -4.2 - 2.5 * lotOf(i, 2), -58 + 10 * lotOf(i, 3)], size: 9 + 4 * lotOf(i, 4), tone: blend(SAND, tone('#8f4217'), lotOf(i, 5)), cast: false });
  }

  /* The horde */
  const [long, fast] = [62, 15];
  // As soon as the heart is wider than the picture, it hides all but the nearest.
  const deepest = 0.85 * heartSize(score, time) > reach(eye.field, eye.at[2] - HEART, aspect)[0] ? 9 : 99;
  for (let i = 0; i < 64; i++) {
    const lane = ((i % 16) - 7.5) * mix(1.05, 0.82, tall);
    const x = lane + Math.sign(lane) * 0.75 + 0.5 * (lotOf(i, 11) - 0.5);
    const z = -52 + ((lotOf(i, 12) * long + fast * (1 + 0.1 * lotOf(i, 13)) * Math.max(0, since + 0.3)) % long);
    // Nobody sees what is behind the eye or beside the picture.
    const away = eye.at[2] - z;
    if (away < 0.3 || away > deepest || Math.abs(x) > reach(eye.field, away, aspect)[0] + 1.6) continue;
    const step = time * 13 + i * 2.1;
    const size = 1.45 + 0.3 * lotOf(i, 14);
    bodies.push({
      mesh: away < 8 ? 'near n' : away < 19 ? 'horse' : away < 32 ? 'small n' : 'far n',
      at: [x, 0.42 * Math.abs(Math.sin(step)), z],
      spin: then(spinOf(X, 0.2 * Math.sin(step * 2 + 0.6) + 0.12), spinOf(Y, Math.PI + 0.2 * (lotOf(i, 15) - 0.5))),
      size,
      // Right before the eye they are in their own shade: big white shapes that rush past would flicker.
      tone: dimmed(WHITE, mix(0.3, 1, ease(part(away, 1.2, 7)))),
    });
    if (i % 2 === 0 && z > -40) {
      const puff = (step * 0.35) % 1;
      glows.push({ kind: 'smoke', at: [x + 0.4, 0.3 + 0.8 * puff, z - 0.9 - 1.4 * puff], size: 0.7 + 1.5 * puff, tone: [0.62, 0.3, 0.1], thick: 0.5 * (1 - puff) });
    }
  }

  /* He stands in their way */
  const scared = ease(part(time, cover + 0.75, cover + 0.9));
  bodies.push(
    ...kingBodies({
      at: [mix(-1.55, 0, tall), 0.03 * Math.abs(Math.sin(time * 40)) * scared, 1.6],
      size: 1.12,
      spin: spinOf(Y, mix(0.28, 0, tall) + 0.05 * tremble(time, cover + 0.9, 0.6, 60)),
      stretch: 1 + 0.1 * scared,
      face: { shut: mix(0.45, 0, scared), look: [0.12 * Math.sin(time * 30) * scared, 0.1 * scared], brow: mix(0.8, -0.6, scared), lift: 1.2 * scared, mouth: 0.9, shout: scared * 0.75 },
    }),
  );

  /* What it is called: it falls from the sky */
  const drop = (text: string, x: number, y: number, size: number, order: number): void => {
    bodies.push(
      ...lineBodies({
        text,
        at: [x, y, -9],
        size,
        tone: WHITE,
        side: BROWN,
        each: (i) => {
          const born = cover + 0.02 + 0.09 * order + 0.014 * i;
          const fall = part(time, born, born + 0.16);
          if (fall <= 0) return undefined;
          return { by: [0, 9 * (1 - fall ** 1.6) + 0.12 * tremble(time, born + 0.16, 0.07, 45, i), 0], glow: 0.05 + 0.3 * after(time, born + 0.16, 0.06) };
        },
      }),
    );
  };
  if (tall > 0.5) {
    const lines = [['OPENING', 9.2], ['KHAN', 7.4], ['GENGHIS', 9.2]] as const;
    const high = lines.reduce((sum, [text, wide]) => sum + wide / wideOf(text) + 0.35, 0);
    // All three are in the picture until the horses of the heart come. A tablet has less room above.
    const share = Math.min(1, (edgesAt(eyeAt(score, score.heart - 0.65, tall), -9, aspect)[1] - 5.6) / high);
    let y = 5.6;
    lines.forEach(([text, wide], i) => {
      const size = (share * wide) / wideOf(text);
      drop(text, 0, y, size, 2 - i);
      y += size + 0.35 * share;
    });
  } else {
    drop('OPENING', 1.6, 3.7, 1.9, 1);
    drop('GENGHIS KHAN', 0.6, 5.95, 1.9, 0);
  }

  return {
    view: viewOf(eye, aspect),
    light: { ...LIGHT, fill: { tone: [0.35, 0.27, 0.2], far: 7 } },
    back: { high: tone('#a8400f'), middle: tone('#ee8423'), low: tone('#a8521c'), horizon: 0.01, soft: 0.26, sun: { way: [0, mix(0.13, 0.1, tall), -0.99], size: mix(0.17, 0.2, tall), tone: tone('#ffd87e'), halo: 0.16 } },
    bodies,
    floor: { bodies: [{ mesh: 'steppe', at: [0, 0, 0], cast: false, tone: SAND }], mirror: 0 },
    glows,
    cast: { at: [0, 1, 2], reach: 11 },
  };
}
