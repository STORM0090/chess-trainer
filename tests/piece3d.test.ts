import { describe, expect, it } from 'vitest';
import { PIECES, shapeOf, type Piece } from '../src/ui/piece3d/pieces.ts';
import { ball, cut, lathe, type Shape, type Vec } from '../src/ui/piece3d/shape.ts';
import { follow, glide, greeting, isStill, pushed, release, STILL } from '../src/ui/piece3d/spin.ts';

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const key = (at: Vec) => at.map((value) => Math.round(value * 1e5)).join();

/** The volume inside, the share of the surface that shows its back, and the edges that do not meet exactly one other. */
function measure({ vertices, triangles }: Shape) {
  const known = new Map<string, number>();
  const places = vertices.map(({ at }) => {
    const name = key(at);
    const place = known.get(name) ?? known.size;
    known.set(name, place);
    return place;
  });
  /** An edge is one number: from which place to which. */
  const edges = new Map<number, number>();
  let [volume, area, wrong] = [0, 0, 0];
  for (let i = 0; i < triangles.length; i += 3) {
    const corners = [0, 1, 2].map((j) => vertices[triangles[i + j] ?? -1]);
    const [a, b, c] = corners.map((corner) => corner?.at ?? [NaN, NaN, NaN]) as [Vec, Vec, Vec];
    volume += dot(a, cross(b, c)) / 6;
    const face = cross(sub(b, a), sub(c, a));
    const size = Math.hypot(...face);
    // The direction for the light must agree with the side the triangle shows.
    area += size;
    if (corners.every((corner) => dot(corner?.up ?? [0, 0, 0], face) < 0)) wrong += size;
    for (let j = 0; j < 3; j++) {
      const [one, two] = [places[triangles[i + j] ?? 0] ?? 0, places[triangles[i + ((j + 1) % 3)] ?? 0] ?? 0];
      if (one !== two) edges.set(one * known.size + two, (edges.get(one * known.size + two) ?? 0) + 1);
    }
  }
  let open = 0;
  for (const [edge, count] of edges) if (edges.get((edge % known.size) * known.size + Math.floor(edge / known.size)) !== count) open++;
  return { volume, wrong: wrong / area, open: open / edges.size };
}

describe('turned shapes', () => {
  it('are closed, face outwards and have the right volume', () => {
    const { volume, open, wrong } = measure(lathe(ball(1, 0.5)));
    expect(open).toBe(0);
    expect(wrong).toBe(0);
    expect(volume).toBeCloseTo((4 / 3) * Math.PI * 0.5 ** 3, 2);
  });

  it('are darker in a groove than on a ball', () => {
    const light = (path: string) => Math.min(...lathe(path, 8).vertices.map((vertex) => vertex.light));
    expect(light('M0 0L1 0L1 .5L.2 .5L.2 .6L1 .6L1 1L0 1')).toBeLessThan(0.5);
    expect(light(ball(3, 0.5))).toBeGreaterThan(0.6);
  });

  it('stay closed after a cut', () => {
    const drum = lathe('M0 0L1 0L1 1L0 1', 64);
    // A slot across the upper half, 0.4 wide.
    const less = cut(drum, [[{ out: [1, 0, 0], at: 0.2 }, { out: [-1, 0, 0], at: 0.2 }, { out: [0, -1, 0], at: -0.5 }]], [0.5, 1]);
    const [before, after] = [measure(drum), measure(less)];
    expect(after.open).toBe(0);
    expect(after.wrong).toBeLessThan(1e-9);
    const slot = 0.2 * Math.sqrt(1 - 0.04) + Math.asin(0.2);
    expect(before.volume - after.volume).toBeCloseTo(slot, 2);
  });
});

describe('the pieces', () => {
  const heights: Record<Piece, [number, number]> = { p: [1, 1.1], n: [1.35, 1.45], b: [1.5, 1.65], r: [1.1, 1.2], q: [1.6, 1.75], k: [1.8, 1.95] };

  it.each(PIECES)('%s stands on the table and is well made', async (piece) => {
    const shape = await shapeOf(piece);
    const heightsOf = shape.vertices.map(({ at }) => at[1]);
    expect(Math.min(...heightsOf)).toBe(0);
    const top = Math.max(...heightsOf);
    expect(top).toBeGreaterThan(heights[piece][0]);
    expect(top).toBeLessThan(heights[piece][1]);
    const bad = shape.vertices.filter(({ up, light }) => !(Math.abs(Math.hypot(...up) - 1) < 1e-6 && light >= 0 && light <= 1));
    expect(bad).toEqual([]);
    const { volume, wrong, open } = measure(shape);
    expect(volume).toBeGreaterThan(0.1);
    // Needles in the folds of the horse may show their back: too small for anyone to see.
    expect(wrong).toBeLessThan(piece === 'n' ? 1e-4 : 1e-9);
    // The horse is open at the bottom, where the neck goes in. Everything else is closed.
    expect(open).toBeLessThan(piece === 'n' ? 0.01 : 1e-9);
  });
});

describe('turning', () => {
  it('makes one full turn when a finger crosses the picture', () => {
    expect(follow(STILL, 360, 0, 360).yaw - STILL.yaw).toBeCloseTo(2 * Math.PI);
    expect(follow(STILL, -90, 0, 360).yaw - STILL.yaw).toBeCloseTo(-Math.PI / 2);
  });

  it('goes round without an end, but not over the top', () => {
    let spin = STILL;
    for (let i = 0; i < 40; i++) spin = follow(spin, 100, 100, 360);
    expect(spin.yaw).toBeGreaterThan(60);
    expect(spin.pitch).toBeLessThan(Math.PI / 2);
    for (let i = 0; i < 40; i++) spin = follow(spin, 0, -100, 360);
    expect(spin.pitch).toBeGreaterThan(-Math.PI / 4);
    expect(spin.pitch).toBeLessThan(0);
  });

  it('goes on after a swipe and comes to rest', () => {
    const touches = [0, 16, 32, 48].map((at) => ({ x: at * 0.6, y: 0, at }));
    let spin = release(STILL, touches, 50, 360);
    expect(spin.yawSpeed).toBeGreaterThan(5);
    expect(isStill(spin)).toBe(false);
    const start = spin.yaw;
    let frames = 0;
    while (!isStill(spin) && frames < 1000) {
      spin = glide(spin, 1 / 120);
      frames++;
    }
    expect(spin.yaw - start).toBeGreaterThan(1);
    expect(frames).toBeLessThan(120 * 4);
  });

  it('hardly tilts after a quick swipe to the side that is not quite level', () => {
    // 120 pixels to the side and 32 down in a tenth of a second: 15 degrees off, as a thumb does it.
    const touches = [0, 20, 40, 60, 80, 100].map((at) => ({ x: at * 1.2, y: at * 0.32, at }));
    const start = release(STILL, touches, 100, 360);
    let spin = start;
    for (let i = 0; i < 480; i++) spin = glide(spin, 1 / 120);
    expect(spin.yaw - start.yaw).toBeGreaterThan(Math.PI);
    expect(spin.pitch).toBeGreaterThan(start.pitch);
    expect(spin.pitch - start.pitch).toBeLessThan(0.25);
  });

  it('stays where the finger stopped', () => {
    const touches = [0, 16, 32].map((at) => ({ x: at, y: 0, at }));
    expect(isStill(release(STILL, touches, 400, 360))).toBe(true);
    expect(isStill(release(STILL, [], 0, 360))).toBe(true);
  });

  it('does not depend on the frame rate', () => {
    const fling = { ...STILL, yawSpeed: 9, pitchSpeed: 1 };
    let [slow, fast] = [fling, fling];
    for (let i = 0; i < 30; i++) slow = glide(slow, 1 / 30);
    for (let i = 0; i < 120; i++) fast = glide(fast, 1 / 120);
    expect(slow.yaw).toBeCloseTo(fast.yaw, 6);
    expect(slow.pitch).toBeCloseTo(fast.pitch, 6);
  });

  it('goes on after a key, not faster and faster while it is held', () => {
    let spin = pushed(STILL, 2.5, 0, false);
    expect(isStill(spin)).toBe(false);
    for (let i = 0; i < 60; i++) spin = pushed(spin, 2.5, 0, false);
    expect(spin.yawSpeed).toBeLessThan(2 * Math.PI);
  });

  it('turns by a step and stands still again when less motion is wanted', () => {
    const step = pushed({ ...STILL, yawSpeed: 3 }, 2.5, 0, true);
    expect(isStill(step)).toBe(true);
    expect(step.yaw - STILL.yaw).toBeGreaterThan(0.1);
    expect(step.yaw - STILL.yaw).toBeLessThan(0.5);
    expect(pushed(STILL, 0, 99, true).pitch).toBeLessThan(Math.PI / 2);
  });

  it('ends the greeting in the usual place', () => {
    let spin = greeting();
    for (let i = 0; i < 600; i++) spin = glide(spin, 1 / 60);
    expect(spin.yaw).toBeCloseTo(STILL.yaw, 3);
    expect(spin.pitch).toBe(STILL.pitch);
  });
});
