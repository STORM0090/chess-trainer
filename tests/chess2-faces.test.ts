import { describe, expect, it } from 'vitest';
import * as flip from '../src/chess2/flip/shapes.ts';
import { coarser } from '../src/chess2/sea3d/coarse.ts';
import * as models from '../src/chess2/sea3d/models.ts';
import { LAND } from '../src/chess2/world/diorama.ts';
import { dressedShape } from '../src/chess2/world/dressed.ts';
import { loadProps } from '../src/chess2/world/props.ts';
import { STUFF } from '../src/chess2/world/stuff.ts';
import { mountainsOf } from '../src/chess2/world/terrain.ts';
import { VARIATIONS, variationShape } from '../src/chess2/world/variations.ts';
import { PIECES } from '../src/ui/piece3d/pieces.ts';
import type { Shape, Vec, Vertex } from '../src/ui/piece3d/shape.ts';

// The pictures leave out every triangle that is seen from behind. One whose corners go round the wrong
// way is seen from inside the thing only: then its far wall is drawn instead of the near one, and dark,
// because the light comes from the other side. The arms of the kraken were like that.

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** For everything a shape is made of: its triangles, those that show their back, and their share of the surface. */
function facesOf({ vertices, triangles }: Shape): Map<number, { all: number; inside: number; share: number }> {
  const found = new Map<number, { all: number; inside: number; area: number; wrong: number }>();
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = triangles.slice(i, i + 3).map((index) => vertices[index]) as [Vertex, Vertex, Vertex];
    const face = cross(sub(b.at, a.at), sub(c.at, a.at));
    const area = Math.hypot(...face);
    if (area < 1e-9) continue;
    const stuff = a.stuff ?? 0;
    const sum = found.get(stuff) ?? { all: 0, inside: 0, area: 0, wrong: 0 };
    found.set(stuff, sum);
    sum.all++;
    sum.area += area;
    if (dot(face, a.up) + dot(face, b.up) + dot(face, c.up) < 0) {
      sum.inside++;
      sum.wrong += area;
    }
  }
  return new Map([...found].map(([stuff, { all, inside, area, wrong }]) => [stuff, { all, inside, share: wrong / area }]));
}

/** Everything in a file that makes a shape without being told anything, so a new one is looked at too. */
const madeIn = (file: object): [string, Shape][] =>
  Object.entries(file).flatMap(([name, make]) => (typeof make === 'function' && make.length === 0 ? [[name, (make as () => Shape)()] as [string, Shape]] : []));

async function everything(): Promise<[string, Shape][]> {
  const props = await loadProps();
  const [chest, bridge] = [props.get('chest'), props.get('bridge')];
  if (!chest || !bridge) throw new Error('No chest or no bridge');
  const { box, lid } = models.opened(chest, 0.185, -0.14);
  return [
    ...madeIn(models),
    ...madeIn(flip),
    ...(await Promise.all(PIECES.map(async (name): Promise<[string, Shape]> => [`piece ${name}`, await dressedShape(name)]))),
    ...(await Promise.all(VARIATIONS.map(async (name): Promise<[string, Shape]> => [name, await variationShape(name)]))),
    ...[...props].map(([name, shape]): [string, Shape] => [`prop ${name}`, shape]),
    ['box', box],
    ['lid', lid],
    ['leaf', models.leaf(bridge, 0, 0.3)],
    ['mountains', mountainsOf(LAND)],
  ];
}

describe('the faces of the models', () => {
  it('look outwards, whatever a model is made of', async () => {
    const all = await everything();
    expect(all.length).toBeGreaterThan(55);
    const wrong = all.flatMap(([name, shape]) =>
      // A few tiny triangles in the folds of a bird or a sabre lie the wrong way: nobody can see them.
      [...facesOf(shape)].filter(([, { share }]) => share > 0.01).map(([stuff, { all: many, inside }]) => `${name}, stuff ${stuff}: ${inside} of ${many}`),
    );
    expect(wrong).toEqual([]);
  });

  it('of the arms of the kraken do so without any exception, and from far away too', () => {
    const arm = models.krakenArm();
    const skin = facesOf(arm).get(STUFF.flesh);
    expect(skin).toEqual({ all: 728, inside: 0, share: 0 });
    expect(facesOf(arm).get(STUFF.pale)?.inside).toBe(0);
    expect(facesOf(coarser(arm, 0.07)).get(STUFF.flesh)?.share).toBeLessThan(0.01);
  });
});
