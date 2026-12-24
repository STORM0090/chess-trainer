import { describe, expect, it } from 'vitest';
import type { Ground } from '../src/core/snow';
import { drawSnow, heightsOf, lumpsOf, type Tints } from '../src/ui/winter/ground';

/** Points along a square: a phone has a square of 48, and the snow has two to each. */
const SIZE = 96;
const TINTS: Tints = { light: [247, 249, 252], dark: [198, 210, 224], shade: [127, 148, 176] };
const WOOD = [
  [240, 217, 181],
  [181, 136, 99],
] as const;

/** Column and row of every square. */
const SQUARES = Array.from({ length: 64 }, (_, i) => [i % 8, Math.floor(i / 8)] as const);
/** Every point of a square, measured from its middle. */
const POINTS = Array.from({ length: SIZE * SIZE }, (_, i) => [((i % SIZE) + 0.5) / SIZE - 0.5, (Math.floor(i / SIZE) + 0.5) / SIZE - 0.5] as const);

interface Picture {
  /** How solid the snow is at every point: 0 is bare wood, 1 is snow. */
  solid: number[];
  /** Red, green and blue of every point, one after the other: the snow over the wood. */
  colours: Float32Array;
}

function draw([column, row]: readonly [number, number], ground: Ground): Picture {
  const picture = { data: new Uint8ClampedArray(4 * SIZE * SIZE) };
  const paper = { createImageData: () => picture, putImageData: () => undefined };
  drawSnow(paper as unknown as CanvasRenderingContext2D, SIZE, column, row, ground, TINTS);
  const wood = WOOD[(column + row) % 2 === 0 ? 0 : 1];
  const solid = POINTS.map((_, i) => (picture.data[4 * i + 3] ?? 0) / 255);
  const colours = new Float32Array(3 * solid.length);
  solid.forEach((part, i) => {
    wood.forEach((under, k) => (colours[3 * i + k] = under + ((picture.data[4 * i + k] ?? 0) - under) * part));
  });
  return { solid, colours };
}

const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
const isBare = (solid: number | undefined) => (solid ?? 0) < 0.5;
const bareShare = ({ solid }: Picture) => mean(solid.map((part) => (isBare(part) ? 1 : 0)));
/** How far the colours of two pictures are from each other, on the average of all points. */
function distance(one: Picture, other: Picture): number {
  const apart = (i: number) => (one.colours[i] ?? 0) - (other.colours[i] ?? 0);
  let sum = 0;
  for (let i = 0; i < one.colours.length; i += 3) sum += Math.sqrt(apart(i) ** 2 + apart(i + 1) ** 2 + apart(i + 2) ** 2);
  return sum / one.solid.length;
}

/** How far the bare wood goes from the middle, in directions all around. */
const reach = ({ solid }: Picture) =>
  Array.from({ length: 48 }, (_, direction) => {
    const angle = (direction * Math.PI) / 24;
    const at = (far: number, part: number) => Math.floor(SIZE / 2 + far * part);
    let far = 0;
    while (far < SIZE / 2 && isBare(solid[at(far, Math.sin(angle)) * SIZE + at(far, Math.cos(angle))])) far += 0.5;
    return far / SIZE;
  });

/** How many lumps of snow lie on the wood by themselves. */
function lumpsOnWood({ solid }: Picture): number {
  const seen = solid.map(isBare);
  /** Goes over all the snow that hangs together, and tells how much it is. */
  const walk = (start: number): number => {
    const next = [start];
    seen[start] = true;
    let points = 0;
    for (let at = next.pop(); at !== undefined; at = next.pop()) {
      points++;
      const column = at % SIZE;
      const near = [column > 0 ? at - 1 : -1, column < SIZE - 1 ? at + 1 : -1, at - SIZE, at + SIZE];
      for (const other of near) {
        if (seen[other] !== false) continue;
        seen[other] = true;
        next.push(other);
      }
    }
    return points;
  };
  walk(0);
  return solid.filter((_, i) => seen[i] === false && walk(i) > 3).length;
}

const prints = SQUARES.map((square) => draw(square, 'trodden'));
const traces = SQUARES.map((square) => draw(square, 0));
const whites = SQUARES.map((square) => draw(square, 1));
/** How much of a trace is seen on every square: how far it is from fresh snow. */
const seenIn = (pictures: Picture[]) => pictures.map((picture, i) => distance(picture, whites[i] as Picture));

describe('the snow on the squares', () => {
  it('along its edges a square is white, whatever has happened on it', () => {
    const edge = POINTS.flatMap(([x, y], i) => (Math.max(Math.abs(x), Math.abs(y)) > 0.47 ? [i] : []));
    for (const pictures of [prints, traces, whites]) {
      expect(Math.min(...pictures.flatMap(({ solid }) => edge.map((i) => solid[i] ?? 0)))).toBe(1);
    }
  });

  it('a piece clears the middle of its square, and snow is left around it', () => {
    const middle = POINTS.flatMap(([x, y], i) => (Math.hypot(x, y) < 0.08 ? [i] : []));
    for (const print of prints) {
      expect(Math.max(...middle.map((i) => print.solid[i] ?? 1))).toBeLessThan(0.1);
      expect(bareShare(print)).toBeGreaterThan(0.15);
      expect(bareShare(print)).toBeLessThan(0.55);
    }
  });

  it('its print is torn and not round, and another one on every square', () => {
    for (const far of prints.map(reach)) {
      const middle = mean(far);
      expect(Math.sqrt(mean(far.map((one) => (one - middle) ** 2))) / middle, 'not round').toBeGreaterThan(0.1);
      expect(mean(far.map((one, i) => Math.abs(one - (far[(i + 1) % far.length] ?? 0)))) / middle, 'torn').toBeGreaterThan(0.05);
    }
    const bare = prints.map(({ solid }) => new Set(solid.flatMap((part, i) => (isBare(part) ? [i] : []))));
    /** The part of the bare wood that two prints do not share, by how far their squares are from each other. */
    const unlike = new Map<string, number[]>();
    bare.forEach((one, i) => {
      bare.slice(0, i).forEach((other, j) => {
        let both = 0;
        for (const point of one) if (other.has(point)) both++;
        const [right, down] = [0, 1].map((k) => (SQUARES[i]?.[k] ?? 0) - (SQUARES[j]?.[k] ?? 0));
        const list = unlike.get(`${right} ${down}`) ?? [];
        unlike.set(`${right} ${down}`, [...list, 1 - both / (one.size + other.size - both)]);
      });
    });
    expect(Math.min(...[...unlike.values()].flat())).toBeGreaterThan(0.2);
    // The noise repeats: at no distance may the shapes come again.
    for (const [apart, list] of unlike) if (list.length > 7) expect(mean(list), `squares ${apart} apart`).toBeGreaterThan(0.32);
  });

  it('lumps of snow lie on the wood that it has cleared', () => {
    expect(prints.reduce((sum, print) => sum + lumpsOnWood(print), 0)).toBeGreaterThan(50);
  });

  it('what it leaves behind is much calmer: nobody takes that for a piece', () => {
    const print = seenIn(prints);
    const calm = seenIn(traces).map((trace, i) => trace / (print[i] ?? 0));
    expect(Math.max(...calm)).toBeLessThan(0.5);
    expect(mean(calm)).toBeLessThan(0.3);
    expect(Math.max(...traces.map(bareShare)), 'the wood only shines through').toBeLessThan(0.06);
    expect(Math.min(...seenIn(traces)), 'but it is seen').toBeGreaterThan(4);
  });

  it('it fades with every step alike until the square is white', () => {
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map((ground) => seenIn(SQUARES.map((square) => draw(square, ground))));
    steps.slice(1).forEach((step, i) => {
      step.forEach((one, square) => expect(one).toBeLessThan(steps[i]?.[square] ?? 0));
      const lost = (mean(steps[i] ?? []) - mean(step)) / mean(steps[0] ?? []);
      expect(lost, `step ${i + 1}`).toBeGreaterThan(0.1);
      expect(lost, `step ${i + 1}`).toBeLessThan(0.3);
    });
  });

  it('no line is seen between a print and the next square', () => {
    const border = POINTS.flatMap(([x, y], i) => (Math.max(Math.abs(x), Math.abs(y)) > 0.49 ? [i] : []));
    [...prints, ...traces].forEach(({ colours }, i) => {
      const white = whites[i % 64]?.colours ?? [];
      const apart = border.flatMap((point) => [0, 1, 2].map((k) => Math.abs((colours[3 * point + k] ?? 0) - (white[3 * point + k] ?? 0))));
      expect(Math.max(...apart)).toBeLessThan(30);
    });
  });

  it('the same square looks the same again', () => {
    expect(draw([3, 4], 'trodden').colours).toEqual(prints[4 * 8 + 3]?.colours);
  });
});

describe('the snow of the 3D board', () => {
  it.each(['trodden', 0, 1] as const)('is the same as on the usual board: %s', (ground) => {
    for (const [column, row] of SQUARES) {
      const heights = heightsOf(column, row, ground, SIZE);
      const { solid } = draw([column, row], ground);
      // Only the lumps are not in the heights. Snow of this height covers half of the wood.
      expect(mean(solid.map((part, i) => (isBare(part) === (heights[i] ?? 0) < 0.24 ? 0 : 1)))).toBeLessThan(0.05);
    }
  });

  it('has the lumps as things of their own: on the square of a piece, inside of its edges, unlike each other', () => {
    const all = SQUARES.map(([column, row]) => lumpsOf(column, row, 'trodden', 0));
    for (const lumps of all) {
      expect(lumps.length).toBeGreaterThan(10);
      for (const { x, y, wide, on } of lumps) {
        expect(Math.max(Math.abs(x), Math.abs(y)) + wide).toBeLessThan(0.5);
        expect(on).toBeGreaterThanOrEqual(0);
      }
    }
    expect(new Set(all.map((lumps) => JSON.stringify(lumps))).size).toBe(64);
    expect(all.flat().some(({ on }) => on === 0), 'some lie on the wood').toBe(true);
    expect(all.flat().some(({ on }) => on > 0.8), 'and some on the snow').toBe(true);
    for (const ground of [0, 0.4, 1]) expect(lumpsOf(3, 4, ground, 0)).toEqual([]);
  });

  it('has no lump that would come out of the foot of the piece', () => {
    for (const [column, row] of SQUARES) {
      const all = lumpsOf(column, row, 'trodden', 0);
      for (const foot of [0.3, 0.4]) {
        const left = lumpsOf(column, row, 'trodden', foot);
        for (const { x, y } of left) expect(Math.hypot(x, y)).toBeGreaterThan(foot);
        // The others stay where they are.
        expect(all.filter((lump) => left.some(({ x, y }) => x === lump.x && y === lump.y))).toEqual(left);
        expect(all.length - left.length).toBeLessThanOrEqual(all.filter(({ x, y, wide }) => Math.hypot(x, y) < foot + wide / 2).length);
      }
    }
  });

  it('runs on without a step from a print to the next square', () => {
    for (const [column, row] of SQUARES) {
      const fresh = heightsOf(column, row, 1, SIZE);
      for (const ground of ['trodden', 0] as const) {
        heightsOf(column, row, ground, SIZE).forEach((height, i) => {
          const [x, y] = POINTS[i] ?? [0, 0];
          if (Math.max(Math.abs(x), Math.abs(y)) > 0.49) expect(Math.abs(height - (fresh[i] ?? 0))).toBeLessThan(0.1);
        });
      }
    }
  });
});
