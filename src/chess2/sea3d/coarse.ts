// The same thing with fewer triangles, for when it is small on the screen: points that lie close together
// and look the same way become one, and triangles that have lost an edge are gone.

import type { Shape, Vec } from '../../ui/piece3d/shape.ts';

/** `grain` is how close, as a part of a cell when the thing has its usual size. */
export function coarser({ vertices, triangles }: Shape, grain: number): Shape {
  type Point = Shape['vertices'][number];
  const groups = new Map<string, { index: number; many: number; first: Point; at: Vec; up: Vec; light: number }>();
  const groupOf = vertices.map((point) => {
    const { at, up, light, stuff = 0 } = point;
    const key = [...at.map((value) => Math.round(value / grain)), ...up.map((value) => Math.round(value * 0.8)), stuff].join();
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { index: groups.size, many: 0, first: point, at: [0, 0, 0], up: [0, 0, 0], light: 0 }));
    group.many++;
    group.light += light;
    for (const k of [0, 1, 2] as const) {
      group.at[k] += at[k];
      group.up[k] += up[k];
    }
    return group.index;
  });
  const kept: number[] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => groupOf[triangles[i + k] ?? 0] ?? 0) as [number, number, number];
    if (a !== b && b !== c && a !== c) kept.push(a, b, c);
  }
  return {
    vertices: [...groups.values()].map(({ many, first, at, up, light }) => {
      const long = Math.hypot(...up) || 1;
      return { ...first, at: at.map((value) => value / many) as Vec, up: up.map((value) => value / long) as Vec, light: light / many };
    }),
    triangles: kept,
  };
}
