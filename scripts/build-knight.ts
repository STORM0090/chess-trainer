// Builds content/models/knight.json, the horse of the 3D knight, from the MIT model of
// clarkerubber's Staunton-Pieces: 62,500 triangles become a few thousand.
//
//   npm run build:knight
//
// The source is not in the repository. Download it once into the git-ignored cache folder:
//   curl -L -o .cache/models/Knight.stl \
//     https://raw.githubusercontent.com/clarkerubber/Staunton-Pieces/<commit below>/Source/Staunton/Knight/Knight.STL
//
// Only the horse is taken, without the turned base (the app makes that in code), and only its
// left half: the two sides differ by 0.002 mm on average, so the app mirrors it. Directions of
// the surface and the shade in its folds are measured on the full model, which is why the
// small one looks like it. The same file always gives the same result.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';
import { packModel } from '../shared/mesh-pack.ts';
import { cornerNormals, cornersOf, cutAtX, readStl, Surface, weld } from './lib/mesh-source.ts';
import { cross, dot, length, pointOf, simplify, sub, unit, type Vec } from './lib/simplify.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMMIT = 'cef2c79445380c5bffec461a80c7c91caf89b3b2';
const SHA256 = '1d0b856d369d4a00cab0666780b3b5f344b84ed93ef710a333675c267fbd8e2b';

/** Triangles of the half. */
const TARGET = 3600;
/** The middle of the base in the source file, in millimetres; the horse looks towards -z. */
const MIDDLE: Vec = [15, 0, 15.749];
/** The neck of the base goes into the horse as a cylinder of this radius. */
const NECK_RADIUS = 7;
/** Edges sharper than this, in degrees, stay edges. */
const SHARP = 32;
/** A direction that is wrong by a radian counts like a point that is wrong by this, in centimetres. */
const SHADING = 0.03;

const file = readFileSync(join(ROOT, '.cache', 'models', 'Knight.stl'));
const sha = createHash('sha256').update(file).digest('hex');
if (sha !== SHA256) throw new Error(`The file is not the one of commit ${COMMIT}: SHA-256 ${sha}`);

// Centimetres around the middle of the base.
const source = readStl(file).map((corner) => corner.map((value, axis) => (value - (MIDDLE[axis] ?? 0)) / 10) as Vec);
const whole = weld(source, 1e-5);
const surface = new Surface(whole, 0.06, SHARP);

const radius = ([x, , z]: Vec): number => Math.hypot(x, z) * 10;
const isBase = (triangle: Vec[]): boolean =>
  triangle.every(([, y]) => y < 1.93) || triangle.every((corner) => Math.abs(radius(corner) - NECK_RADIUS) < 0.05 && corner[1] < 2.7);
const half = weld(cutAtX(cornersOf(whole, (triangle) => !isBase(triangle)), 0), 1e-5);
const small = simplify(half, { target: TARGET, mirrorX: 0, sharp: SHARP, normals: cornerNormals(half, SHARP, 0), shading: SHADING });

// Directions: every corner of every triangle asks the full model, then corners of one point
// that agree are joined. At a sharp edge a point stays double, one for each side.
interface Corner {
  point: number;
  normal: Vec;
  weight: number;
}
const corners: Corner[] = [];
let furthest = 0;
for (let i = 0; i < small.triangles.length; i += 3) {
  const ids = [0, 1, 2].map((j) => small.triangles[i + j] ?? 0);
  const [a, b, c] = ids.map((id) => pointOf(small, id)) as [Vec, Vec, Vec];
  const face = cross(sub(b, a), sub(c, a));
  ids.forEach((id) => {
    const p = pointOf(small, id);
    const { normal, distance } = surface.near(p, unit(face), 0.004);
    furthest = Math.max(furthest, distance);
    corners.push({ point: id, normal, weight: length(face) });
  });
}
interface Joined {
  point: number;
  sum: Vec;
  index: number;
}
const joined: Joined[] = [];
const triangles: number[] = [];
const JOIN = Math.cos((SHARP * Math.PI) / 180);
const groupOf: Joined[][] = Array.from({ length: small.points.length / 3 }, () => []);
for (const { point, normal, weight } of corners) {
  const known = groupOf[point]?.find(({ sum }) => dot(unit(sum), normal) > JOIN);
  if (known) {
    normal.forEach((value, k) => (known.sum[k] = (known.sum[k] ?? 0) + value * weight));
    triangles.push(known.index);
  } else {
    const entry: Joined = { point, sum: normal.map((value) => value * weight) as Vec, index: joined.length };
    joined.push(entry);
    groupOf[point]?.push(entry);
    triangles.push(entry.index);
  }
}

const points: number[] = [];
const normals: number[] = [];
const light: number[] = [];
for (const { point, sum } of joined) {
  const p = pointOf(small, point);
  const normal = unit(sum);
  // On the mirror plane both halves meet: no direction to the side, or the seam would show.
  if (p[0] === 0 && Math.abs(normal[0]) < 0.5) normal[0] = 0;
  points.push(...p);
  normals.push(...unit(normal));
  light.push(surface.openness(p, unit(normal), 1000, 3));
}

const { head, bytes } = packModel({ points, normals, light, triangles });
const packed = deflateRawSync(bytes, { level: 9 });
const model = {
  source: `https://github.com/clarkerubber/Staunton-Pieces at ${COMMIT.slice(0, 7)}, Source/Staunton/Knight, MIT, Copyright (c) 2014 clarkerubber`,
  ...head,
  data: packed.toString('base64'),
};
mkdirSync(join(ROOT, 'content', 'models'), { recursive: true });
writeFileSync(join(ROOT, 'content', 'models', 'knight.json'), `${JSON.stringify(model, undefined, 2)}\n`);
console.log(
  `knight: ${whole.triangles.length / 3} triangles, half ${half.triangles.length / 3} -> ${head.triangles}, ` +
    `${head.points} points (${small.points.length / 3} places), ${bytes.length} bytes, packed ${packed.length}, ` +
    `base64 ${(model.data.length / 1024).toFixed(1)} KiB, furthest point ${(furthest * 10).toFixed(3)} mm, SHA-256 ${sha}`,
);
