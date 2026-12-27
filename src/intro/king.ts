// The hero of the intro: one white king from the first second to the logo. A grumpy one, turned on the lathe
// like the pieces of the trainer, but with a big head, because a face has to fit on it.

import { join, lathe, type Shape, type Vec } from '../ui/piece3d/shape.ts';
import { after, spinOf, turned, type Spin } from '../chess2/flip/space.ts';
import { arc, orb, shaped, stuffed, tube } from './forms.ts';
import { solidOf } from './letters.ts';
import type { Body, Stuff } from './stage.ts';
import { tone } from './tones.ts';

/** From the middle of the foot outwards and up to the cross. */
export const PROFILE =
  'M0 0L.6 0Q.64 0 .64 .03L.64 .1Q.64 .125 .61 .125L.585 .128C.67 .14 .68 .27 .53 .3L.505 .302Q.53 .325 .505 .35L.475 .356' +
  'C.4 .5 .325 .68 .3 .93L.36 .935Q.415 .97 .36 1.005L.3 1.012L.3 1.03C.42 1.045 .475 1.13 .49 1.26C.5 1.4 .505 1.5 .552 1.64' +
  'Q.57 1.69 .54 1.705L.5 1.71C.42 1.8 .28 1.845 .13 1.865L.118 1.885Q.135 1.91 .112 1.93L0 1.935';
/** The cross of the logo; 100 is its height. */
export const CROSS = 'M36 100L38.5 59L6 67.5Q1 46.5 6 26.5L38.5 35L31 2.5Q50 -3 69 2.5L61.5 35L94 26.5Q99 46.5 94 67.5L61.5 59L64 100Z';
export const CROSS_FOOT = 1.92;
export const CROSS_HIGH = 0.44;
/** From the foot to the tip of the cross. */
export const TALL = CROSS_FOOT + CROSS_HIGH;

const crossShape = (): Shape => {
  const half = shaped(solidOf(CROSS, 100, { deep: 0.15, bevel: 0.035 }), [0, 0, 0.15]);
  const both = join(half, shaped(half, [0, 0, 0], 1, spinOf([0, 1, 0], Math.PI)));
  return stuffed(0, shaped(both, [0, CROSS_FOOT, 0], CROSS_HIGH));
};
export const kingShape = (turns = 72): Shape => join(lathe(PROFILE, turns, 0.05), crossShape());

/** Skin, the white of an eye, what is dark, the shine in an eye. */
export const KING_STUFF: Stuff[] = [{ tint: [1, 1, 1], gloss: 0.85, skin: 0.6 }];
export const FACE_STUFF: Stuff[] = [
  { tint: [1, 1, 1], gloss: 0.6, skin: 0.6 },
  { tint: tone('#fbfaf4'), gloss: 1, skin: 0.3 },
  { tint: tone('#1b1714'), gloss: 1 },
  { tint: [1, 1, 1], glow: 0.9 },
  { tint: tone('#a8433a'), gloss: 0.6 },
];

/** The parts of the face, each around its own middle, looking at the viewer. */
export function faceShapes(): Record<string, Shape> {
  const eye = join(
    stuffed(1, orb(28, 16)),
    // The iris is a disc that lies on the ball.
    stuffed(2, shaped(orb(20, 6, 0.8), [0, 0, 0.06], [0.98, 1, 0.98], spinOf([1, 0, 0], Math.PI / 2))),
    stuffed(3, shaped(orb(10, 6), [-0.2, 0.26, 0.96], 0.1)),
  );
  const lid = join(orb(28, 9, 0), tube(arc(1.0, 0, 180, 16).map(([x, y]): Vec => [x, 0, y]), 0.09, 8));
  return {
    eye,
    lid: stuffed(0, shaped(lid, [0, 0, 0], 1.09)),
    brow: stuffed(2, tube(arc(1.5, 118, 62, 10).map(([x, y]): Vec => [x, y - 1.42, 0]), (t) => 0.16 + 0.1 * Math.sin(Math.PI * (0.15 + 0.7 * t)), 10)),
    // Wide open: a dark hollow with a tongue.
    shout: join(stuffed(2, shaped(orb(26, 14), [0, 0, 0], [1, 0.8, 0.5])), stuffed(4, shaped(orb(18, 10), [0, -0.42, 0.12], [0.6, 0.32, 0.42]))),
    mouth: stuffed(2, tube(arc(1, 150, 30, 14, 0.75).map(([x, y]): Vec => [x, y - 0.55, 0]), (t) => 0.1 + 0.06 * Math.sin(Math.PI * t), 10)),
    bag: stuffed(0, tube(arc(1, 205, 335, 12, 0.7), (t) => 0.035 + 0.07 * Math.sin(Math.PI * t), 8)),
  };
}

export interface Face {
  /** How far the eyes are shut: 0 wide open, 1 closed. */
  shut: number;
  /** Where they look: to the right, up. */
  look: [number, number];
  /** The brows: 1 is angry, -1 sad, 0 straight; and how far up they are. */
  brow: number;
  lift?: number;
  /** The mouth: how much it hangs, 0 to 1, and how wide it is. */
  mouth: number;
  wide?: number;
  /** How wide open it is, from 0 to 1. */
  shout?: number;
}
export interface KingPose {
  at: Vec;
  size?: number;
  spin?: Spin;
  stretch?: number;
  /** How much he is bent, in radians over a height of 1, and to which side (around the upright axis, 0 is to his left). */
  bend?: number;
  way?: number;
  face?: Face;
  tone?: Vec;
  glow?: number;
}

export const IVORY = tone('#f1e6cf');

/** Where a point of the straight body is when it is stretched and bent, and how it is turned there. As in the shader. */
export function bent([x, y, z]: Vec, stretch: number, bend: number, way: number): { at: Vec; spin: Spin } {
  const thin = 1 / Math.sqrt(stretch);
  const [px, py, pz] = [x * thin, y * stretch, z * thin];
  if (Math.abs(bend) < 1e-4) return { at: [px, py, pz], spin: [0, 0, 0, 1] };
  const [c, s] = [Math.cos(way), Math.sin(way)];
  const [u, w] = [px * c - pz * s, px * s + pz * c];
  const a = bend * py;
  const [mu, my] = [(1 - Math.cos(a)) / bend + u * Math.cos(a), Math.sin(a) / bend - u * Math.sin(a)];
  // Turned around the axis across the bend.
  return { at: [mu * c + w * s, my, w * c - mu * s], spin: spinOf([-s, 0, -c], a) };
}

/** The king with his face, ready to be drawn. */
export function kingBodies({ at, size = 1, spin = [0, 0, 0, 1], stretch = 1, bend = 0, way = 0, face, tone: skin = IVORY, glow = 0 }: KingPose): Body[] {
  const bodies: Body[] = [{ mesh: 'king', at, size, spin, stretch, bend, way, tone: skin, glow }];
  if (!face) return bodies;
  const put = (mesh: string, round: number, high: number, out: number, big: number, own: Spin, more: Partial<Body> = {}): void => {
    const spot = bent([Math.sin(round) * out, high, Math.cos(round) * out], stretch, bend, way);
    const p = turned(spin, spot.at);
    const facing = after(after(spin, spot.spin), after(spinOf([0, 1, 0], round), own));
    bodies.push({ mesh, at: [at[0] + p[0] * size, at[1] + p[1] * size, at[2] + p[2] * size], size: big * size, spin: facing, tone: skin, glow, cast: false, ...more });
  };
  const { shut, look, brow, mouth, lift = 0, wide = 1, shout = 0 } = face;
  const shade: Vec = [skin[0] * 0.62, skin[1] * 0.55, skin[2] * 0.55];
  for (const side of [-1, 1]) {
    const round = side * 0.37;
    put('eye', round, 1.42, 0.425, 0.128, after(spinOf([0, 1, 0], -round * 0.75 + look[0] * 0.55), spinOf([1, 0, 0], -look[1] * 0.5)));
    // The upper lid goes over the eye from above, the lower one from below; tired eyes hang outwards.
    const lean = spinOf([0, 0, 1], -side * (0.13 - 0.2 * Math.max(0, brow)));
    put('lid', round, 1.42, 0.425, 0.128, after(lean, spinOf([1, 0, 0], -0.75 + shut * 1.35)), { tone: [skin[0] * 0.86, skin[1] * 0.8, skin[2] * 0.76] });
    put('lid', round, 1.42, 0.425, 0.127, after(lean, spinOf([1, 0, 0], Math.PI + 0.72 - shut * 0.34)), { tone: [skin[0] * 0.86, skin[1] * 0.8, skin[2] * 0.76] });
    put('bag', round * 1.04, 1.345, 0.49, 0.13, spinOf([1, 0, 0], 0.12), { tone: shade });
    put('brow', side * 0.385, 1.6 + lift * 0.06 - Math.max(0, brow) * 0.035, 0.535, 0.185, after(spinOf([1, 0, 0], 0.18), spinOf([0, 0, 1], side * (0.12 + brow * 0.38))));
  }
  if (shout > 0.05) put('shout', 0, 1.15 - 0.02 * shout, 0.45, 0.07 + 0.085 * shout, spinOf([1, 0, 0], -0.12), { tone: [1, 1, 1], stretch: 0.7 + 0.5 * shout });
  else put('mouth', 0, 1.155, 0.475, 0.125 * wide, spinOf([1, 0, 0], -0.12), { stretch: 0.55 + mouth * 0.9 });
  return bodies;
}
