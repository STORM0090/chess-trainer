import { describe, expect, it } from 'vitest';
import { packModel, unpackModel } from '../shared/mesh-pack.ts';

/** A ball of 200 points in a net of triangles: every direction occurs. */
function ballModel() {
  const [rows, columns] = [10, 20];
  const points: number[] = [];
  const light: number[] = [];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const [a, b] = [((i + 0.5) / rows) * Math.PI, (j / columns) * 2 * Math.PI];
      points.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b));
      light.push((i * columns + j) / (rows * columns - 1));
    }
  }
  const triangles: number[] = [];
  for (let i = 0; i + 1 < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const [a, b] = [i * columns + j, i * columns + ((j + 1) % columns)];
      triangles.push(a, b, a + columns, b, b + columns, a + columns);
    }
  }
  return { points, normals: points.slice(), light, triangles };
}

/** The corners of all triangles, in a form that does not depend on the numbers of the points. */
const cornersOf = (points: ArrayLike<number>, triangles: ArrayLike<number>) =>
  Array.from({ length: triangles.length / 3 }, (_, t) =>
    [0, 1, 2].map((j) => [0, 1, 2].map((k) => Math.round((points[(triangles[t * 3 + j] ?? 0) * 3 + k] ?? 0) * 40 + 0.27)).join(' ')),
  );

describe('packed models', () => {
  const model = ballModel();
  const { head, bytes } = packModel(model);
  const back = unpackModel(head, bytes);

  it('come back with the same triangles, turned the same way', () => {
    expect(head).toMatchObject({ points: 200, triangles: 360 });
    const rolled = (corners: string[]) => {
      const first = corners.indexOf([...corners].sort()[0] ?? '');
      return [0, 1, 2].map((j) => corners[(first + j) % 3]).join(' | ');
    };
    const [before, after] = [cornersOf(model.points, model.triangles), cornersOf(back.points, back.triangles)].map((all) => all.map(rolled).sort());
    expect(after).toEqual(before);
  });

  it('keep the direction and the light of every point', () => {
    for (let i = 0; i < 200; i++) {
      const [x, y, z] = [0, 1, 2].map((k) => back.points[i * 3 + k] ?? 0) as [number, number, number];
      const [nx, ny, nz] = [0, 1, 2].map((k) => back.normals[i * 3 + k] ?? 0) as [number, number, number];
      expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 5);
      // On a ball the direction is the place: less than a third of a degree is lost.
      expect((x * nx + y * ny + z * nz) / Math.hypot(x, y, z)).toBeGreaterThan(0.99998);
      expect(back.light[i]).toBeGreaterThanOrEqual(0);
      expect(back.light[i]).toBeLessThanOrEqual(1);
    }
    expect(Math.min(...back.light)).toBe(0);
    expect(Math.max(...back.light)).toBe(1);
  });

  it('keep the middle exactly, where the halves of the knight meet', () => {
    const half = packModel({ points: [0, 0, 0, -0.7, 0.1, 0, 0, 1, 0.3], normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], light: [1, 1, 1], triangles: [0, 1, 2] });
    const { points } = unpackModel(half.head, half.bytes);
    expect([points[0], points[3], points[6]].filter((x) => x === 0)).toHaveLength(2);
  });

  it('refuse a file that ends too early', () => {
    expect(() => unpackModel(head, bytes.slice(0, 500))).toThrow('too early');
  });
});
