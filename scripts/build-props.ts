// Builds src/chess2/world/chess2-props.json: ships, walls, trees and rocks of the 3D sea map, from
// ready-made models under CC0. Their colours are sorted into materials (wood, cloth, stone ...),
// which the app paints itself, so models of two authors look like one set.
//
//   npm run build:props
//
// The sources are not in the repository. Download and unpack them once into the git-ignored cache:
//   .cache/models/kenney-pirate/      Pirate Kit 2.1 by Kenney,
//     https://opengameart.org/content/pirate-kit (uploaded by Kenney), kenney_pirate-kit_2.1.zip
//   .cache/models/quaternius-nature/  Ultimate Nature Pack, June 2019, by Quaternius,
//     https://opengameart.org/content/low-poly-nature-pack-1 (uploaded by Quaternius),
//     ultimate_nature_pack_by_quaternius_1.zip

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';
import { packModel, type ModelHead } from '../shared/mesh-pack.ts';
import { STUFF } from '../src/chess2/world/stuff.ts';
import { cornerNormals, cornersOf, Surface, weld } from './lib/mesh-source.ts';
import { readGlb, readObj, type Face } from './lib/model-source.ts';
import { dot, pointOf, simplify, type Vec } from './lib/simplify.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MODELS = join(ROOT, '.cache', 'models');
const OUT = join(ROOT, 'src', 'chess2', 'world', 'chess2-props.json');
const ARCHIVES = {
  'kenney_pirate-kit_2.1.zip': '667ed2caf92954ddb98f7b7cede831fe99ab75063c26b25e23d32715bee9c943',
  'quaternius_nature.zip': '92daf8b532f60ac0fb53371144d0f8e9ec2f82a2fa408effdf1a64cb8fbaee09',
};

const kenney = (name: string): Face[] => readGlb(join(MODELS, 'kenney-pirate', 'Models', 'GLB format', `${name}.glb`));
const quaternius = (name: string): Face[] => readObj(join(MODELS, 'quaternius-nature', 'Ultimate Nature Pack - Jun 2019', 'OBJ', `${name}.obj`));

/** What a colour of the sources stands for. */
function stuffOf([r, g, b]: Face['colour'], name: string): number {
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const light = (high + low) / 510;
  if (name.startsWith('Rock')) return STUFF.rock;
  if (r === 0 && g === b) return STUFF.flower;
  if (g === high && g > b * 1.05) return light < 0.24 || (name.startsWith('Palm') && light < 0.3) ? STUFF.darkLeaf : STUFF.leaf;
  if (g === high) return light < 0.36 ? STUFF.darkLeaf : STUFF.leaf;
  if (b === high) {
    if (b - r > 90) return STUFF.roof;
    if (light < 0.37) return name.startsWith('ship') ? STUFF.blackCloth : STUFF.iron;
    // White cloth is violet to the eye of the picture: as much red as green.
    if (g - r < 3 && light > 0.7) return STUFF.cloth;
    if (name === 'chest' || name === 'barrel') return STUFF.iron;
    return light < 0.52 ? STUFF.rock : STUFF.stone;
  }
  if (r < 0x70) return STUFF.bark;
  if (name.startsWith('palm')) return STUFF.bark;
  return light > 0.62 ? STUFF.lightWood : light > 0.47 ? STUFF.wood : STUFF.darkWood;
}

interface Part {
  faces: Face[];
  name: string;
  /** Moved by this before it is made smaller. */
  by?: Vec;
}
interface Recipe {
  parts: Part[];
  /** One number, or one for each axis. */
  size: number | Vec;
  /** Triangles that are left; all of them when nothing is said. */
  target?: number;
  /** Faces that meet at less than this angle look like one round surface. */
  smooth?: number;
}

const one = (name: string, size: Recipe['size'], more: Partial<Recipe> = {}): Recipe => ({
  parts: [{ faces: /^[A-Z]/.test(name) ? quaternius(name) : kenney(name), name }],
  size,
  ...more,
});

const RECIPES: Record<string, Recipe> = {
  turret: {
    parts: [
      { faces: kenney('tower-base'), name: 'tower-base' },
      { faces: kenney('tower-top'), name: 'tower-top', by: [0, 2, 0] },
    ],
    size: 0.112,
  },
  spire: one('tower-complete-small', 0.125),
  wall: one('castle-wall', [0.5, 0.085, 0.07]),
  gate: one('castle-gate', [0.25, 0.095, 0.075]),
  flag: one('flag', 0.2),
  ship: one('ship-small', 0.112),
  pirate: one('ship-pirate-small', 0.112),
  boat: one('boat-row-small', 0.16),
  palm: one('palm-detailed-bend', 0.2),
  palm2: one('palm-detailed-straight', 0.17),
  tree: one('CommonTree_3', 0.25, { target: 520, smooth: 24 }),
  tree2: one('CommonTree_1', 0.29, { target: 560, smooth: 24 }),
  pine: one('PineTree_4', 0.27, { target: 640, smooth: 24 }),
  pine2: one('PineTree_2', 0.24, { target: 640, smooth: 24 }),
  bush: one('Bush_1', 0.24, { target: 220, smooth: 24 }),
  stone: one('Rock_5', 0.3),
  stone2: one('Rock_6', 0.3),
  stone3: one('Rock_2', 0.34),
  crag: one('rocks-b', 0.13),
  crag2: one('rocks-c', 0.13),
  dock: one('structure-platform-dock-small', 0.38),
  bridge: one('structure-platform', [0.4, 0.34, 0.4]),
  chest: one('chest', 0.26),
  barrel: one('barrel', 0.17),
  crate: one('crate', 0.2),
  cannon: one('cannon', 0.2),
  tuft: one('grass', 0.3),
  plant: one('grass-plant', 0.24),
  flowers: one('Flowers', 0.2, { smooth: 24 }),
};

/** Fewer triangles, each material by itself, so that none of them runs into another one. */
function fewer(faces: { corners: Vec[]; stuff: number }[], target: number): { corners: Vec[]; stuff: number }[] {
  const stuffs = [...new Set(faces.map(({ stuff }) => stuff))];
  const areaOf = (stuff: number): number =>
    faces.filter((face) => face.stuff === stuff).reduce((sum, { corners: [a, b, c] }) => {
      const [u, v] = [b, c].map((p) => (p as Vec).map((value, k) => value - (a as Vec)[k]!)) as [Vec, Vec];
      return sum + Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    }, 0);
  const areas = stuffs.map(areaOf);
  const all = areas.reduce((sum, area) => sum + area, 0);
  return stuffs.flatMap((stuff, i) => {
    const mesh = weld(faces.filter((face) => face.stuff === stuff).flatMap(({ corners }) => corners), 1e-4);
    // Thin trunks have little surface, but without some triangles they are no trunks.
    const wanted = Math.round(Math.max(60, target * ((areas[i] ?? 0) / all)));
    const small = simplify(mesh, { target: wanted, mirrorX: 1e9, sharp: 40, normals: cornerNormals(mesh, 40), shading: 0.002 });
    const corners = cornersOf(small);
    return Array.from({ length: corners.length / 3 }, (_, t) => ({ corners: corners.slice(t * 3, t * 3 + 3), stuff }));
  });
}

for (const [name, sha] of Object.entries(ARCHIVES)) {
  const found = createHash('sha256').update(readFileSync(join(MODELS, name))).digest('hex');
  if (found !== sha) throw new Error(`${name} is not the archive this script was written for: SHA-256 ${found}`);
}

const props: Record<string, ModelHead & { data: string }> = {};
let whole = 0;
for (const [title, { parts, size, target, smooth = 34 }] of Object.entries(RECIPES)) {
  const sizes = typeof size === 'number' ? [size, size, size] : size;
  let faces = parts.flatMap(({ faces: list, name, by = [0, 0, 0] }) =>
    list.map(({ corners, colour }) => ({
      corners: corners.map((p) => p.map((value, k) => (value + (by[k] ?? 0)) * (sizes[k] ?? 1)) as Vec),
      stuff: stuffOf(colour, name),
    })),
  );
  if (target) faces = fewer(faces, target);
  const mesh = weld(faces.flatMap(({ corners }) => corners), 1e-5);
  // Welding drops triangles that are only a line, so the materials are found again by the middle.
  const middleOf = (corners: Vec[]): string => [0, 1, 2].map((k) => Math.round(corners.reduce((sum, p) => sum + (p[k] ?? 0), 0) * 2e4)).join();
  const stuffs = new Map(faces.map(({ corners, stuff }) => [middleOf(corners), stuff]));
  const normals = cornerNormals(mesh, smooth);
  const surface = new Surface(mesh, 0.05, smooth);
  const known = new Map<string, number>();
  const packed = { points: [] as number[], normals: [] as number[], light: [] as number[], triangles: [] as number[] };
  for (let t = 0; t < mesh.triangles.length; t += 3) {
    const ids = [0, 1, 2].map((j) => mesh.triangles[t + j] ?? 0);
    const places = ids.map((id) => pointOf(mesh, id));
    const stuff = stuffs.get(middleOf(places)) ?? [...stuffs.values()][0] ?? 0;
    ids.forEach((id, j) => {
      const normal = normals[t + j] as Vec;
      const key = `${id} ${stuff} ${normal.map((value) => value.toFixed(2)).join()}`;
      let index = known.get(key);
      if (index === undefined) {
        index = known.size;
        known.set(key, index);
        const place = places[j] as Vec;
        packed.points.push(...place);
        packed.normals.push(...normal);
        // The ground takes a part of the light from whatever is near it and looks down.
        const ground = 1 - 0.35 * Math.exp(-Math.max(0, place[1]) * 9) * (1 - Math.max(0, dot(normal, [0, 1, 0])));
        const open = Math.min(1, Math.max(0, surface.openness(place, normal, 220, 0.8))) * ground;
        packed.light.push(Math.round(open * 24) / 25 + 2 * stuff);
      }
      packed.triangles.push(index);
    });
  }
  const { head, bytes } = packModel(packed);
  const data = deflateRawSync(bytes, { level: 9 }).toString('base64');
  props[title] = { ...head, data };
  whole += data.length;
  console.log(`${title.padEnd(9)} ${String(head.triangles).padStart(5)} triangles, ${String(head.points).padStart(5)} points, ${(data.length / 1024).toFixed(1)} KiB`);
}
const about = 'Pirate Kit 2.1 by Kenney (kenney.nl), CC0; Ultimate Nature Pack by Quaternius (quaternius.com), CC0. Built by scripts/build-props.ts';
writeFileSync(OUT, `${JSON.stringify({ about, props }, undefined, 1)}\n`);
console.log(`${Object.keys(props).length} models, ${(whole / 1024).toFixed(0)} KiB`);
