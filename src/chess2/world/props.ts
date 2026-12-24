// The ready-made models of the 3D sea map, as scripts/build-props.ts has packed them.

import { unpackModel, type ModelHead } from '../../../shared/mesh-pack.ts';
import type { Shape } from '../../ui/piece3d/shape.ts';

type Packed = typeof import('./chess2-props.json');
export type Prop = keyof Packed['props'];

async function unfold(data: string): Promise<Uint8Array> {
  const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** All models, by their names. The light of a point carries the number of its stuff, see stuff.ts. */
export async function loadProps(): Promise<Map<Prop, Shape>> {
  // A file of its own, so that it comes beside the code and not after it.
  const { props } = await import('./chess2-props.json');
  const list = await Promise.all(
    (Object.entries(props) as [Prop, ModelHead & { data: string }][]).map(async ([name, { data, ...head }]) => {
      const { points, normals, light, triangles } = unpackModel(head, await unfold(data));
      const vertices = Array.from(light, (value, i) => {
        const stuff = Math.floor(value / 2 + 0.02);
        return {
          at: [points[i * 3] ?? 0, points[i * 3 + 1] ?? 0, points[i * 3 + 2] ?? 0] as [number, number, number],
          up: [normals[i * 3] ?? 0, normals[i * 3 + 1] ?? 0, normals[i * 3 + 2] ?? 0] as [number, number, number],
          light: value - 2 * stuff,
          stuff,
        };
      });
      const shape: Shape = { vertices, triangles: [...triangles] };
      return [name, shape] as const;
    }),
  );
  return new Map(list);
}
