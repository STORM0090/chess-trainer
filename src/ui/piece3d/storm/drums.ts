// StormTrack, the piece that counts. An instrument from a ship: brass rings hold the piece, and
// the number stands on drums in the window of a counter that a hand could have built.

import { shapeOf, type Fineness, type Piece } from '../pieces.ts';
import { add, join, loft, madeOf, spun, type Shape, type Vec, type Vertex } from '../shape.ts';
import { DIRECTIONS, fitted, HEIGHT, onBase, onWall, type Dressed } from './base.ts';
import { drawDigits, FAR, MARGIN, STEP } from './digits.ts';

const [WALL, BRASS, DRUM, KNURL] = [1, 2, 3, 4];
/** The drums: how many, how wide, how round, the size of a digit and the way to the next one. */
const COUNT = 4;
const WIDE = 0.116;
const ROUNDING = 0.235;
const SIZE = 0.122;
const PITCH = (2 * Math.PI * ROUNDING) / 10;
/** Half the size of the window, and how wide its frame is. */
const WINDOW: [number, number] = [(COUNT * WIDE) / 2 + 0.004, 0.081];
const FRAME = 0.038;
const MIDDLE = HEIGHT / 2;
/** The frame hides the lower edge of the drums from eyes above it, so the digits stand a little higher. */
const RAISED = 0.008;

const CODE = `
${DIRECTIONS}
uniform sampler2D digits;
uniform vec2 area;
uniform float radius;
/** What the drums show, from the left. */
uniform vec4 shown;
void brass(inout Surface s) {
  float worn = noise(wood * 23.);
  s = Surface(vec3(.05, .026, .006), mix(vec3(.92, .64, .27), vec3(.82, .5, .17), worn), s.up, 0., .16, 0.);
}
void adorn(inout Surface s) {
  float turned = atan(dot(wood, SIDE), dot(wood, FRONT));
  if (stuff == ${WALL}) {
    // Mahogany.
    s.base = mix(vec3(.062, .0135, .007), vec3(.017, .0042, .0028), s.grain);
  } else if (stuff == ${BRASS}) brass(s);
  else if (stuff == ${KNURL}) {
    brass(s);
    float wave = turned * 90.;
    float fine = smoothstep(1.8, .3, fwidth(wave));
    vec3 side = normalize(vec3(wood.z, 0, -wood.x));
    s.up = normalize(s.up + side * cos(wave) * .5 * fine);
    s.metal *= mix(.8, .35 + .75 * smoothstep(-1., .3, sin(wave)), fine);
    s.blur = .3;
  } else if (stuff == ${DRUM}) {
    float along = turned * radius / ${WIDE} + ${(COUNT / 2).toFixed(1)};
    int k = clamp(int(along), 0, ${COUNT - 1});
    float x = (along - float(k) - .5) * ${WIDE};
    float down = -asin(clamp((wood.y - ${MIDDLE + RAISED}) / ${ROUNDING}, -1., 1.)) * ${ROUNDING};
    float at = shown[k] + down / ${PITCH.toFixed(5)};
    float cell = floor(at + .5);
    vec2 q = vec2(clamp(x / ${SIZE}, -.4, .4) + mod(cell, 10.) * ${STEP} + ${(MARGIN + 0.3).toFixed(3)}, ${(MARGIN + 0.5).toFixed(3)} - (at - cell) * ${PITCH.toFixed(5)} / ${SIZE});
    float far = (texture(digits, q / area).r * 255. - 128.) / 127. * ${FAR} * ${SIZE};
    float edge = max(fwidth(far) * .7, 1e-5);
    vec3 enamel = vec3(.74, .66, .5) * (.93 + .12 * noise(wood * 40.));
    s.base = mix(enamel, vec3(.012, .013, .02), smoothstep(edge, -edge, far));
    // The gap to the next drum.
    s.base *= smoothstep(${(WIDE / 2).toFixed(4)}, ${(WIDE / 2 - 0.007).toFixed(4)}, abs(x));
    s.lacquer = .9;
  }
}`;

/** Lines in the wall: a rectangle with round corners, counter-clockwise seen from the front. */
function around(radius: number, [w, h]: [number, number], corner: number, out: number): Vec[] {
  const flat: [number, number][] = [];
  const middles: [number, number][] = [[w - corner, h - corner], [corner - w, h - corner], [corner - w, corner - h], [w - corner, corner - h]];
  middles.forEach(([x, y], quarter) => {
    for (let i = 0; i <= 5; i++) {
      const angle = ((quarter + i / 5) * Math.PI) / 2;
      flat.push([x + corner * Math.cos(angle), y + corner * Math.sin(angle)]);
    }
    // The long sides bend with the wall.
    if (quarter % 2 === 0) for (let i = 1; i < 14; i++) flat.push([(x > 0 ? 1 : -1) * (w - corner) * (1 - i / 7), quarter ? -h : h]);
  });
  return flat.map(([x, y]) => onWall(radius, x, MIDDLE + y, out));
}

function drums(radius: number): Shape {
  const parts = Array.from({ length: COUNT }, (_, k): Shape => {
    const along = (k + 0.5 - COUNT / 2) * WIDE;
    const front = add(onWall(1, along / radius, 0), [0, 0, 0]);
    const side = onWall(1, along / radius + Math.PI / 2, 0);
    const rows = 14;
    const shape: Shape = { vertices: [], triangles: [] };
    for (let i = 0; i <= rows; i++) {
      const angle = (i / rows - 0.5) * 2 * Math.asin((WINDOW[1] + 0.012) / ROUNDING);
      const middle = add([0, MIDDLE + ROUNDING * Math.sin(angle), 0], front, radius - 0.004 - ROUNDING * (1 - Math.cos(angle)));
      const up = add([0, Math.sin(angle), 0], front, Math.cos(angle));
      const light = 1 - 0.75 * Math.abs(i / rows - 0.5) ** 1.5 * 2.8;
      for (const end of [-1, 1]) shape.vertices.push({ at: add(middle, side, (end * WIDE) / 2), up, light });
      if (i > 0) shape.triangles.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    return shape;
  });
  return madeOf(DRUM, join(...parts));
}

/** The rings and small parts of each piece that are brass, from which height to which. Compare pieces.ts. */
const FITTINGS: Record<Piece, [number, number][]> = {
  p: [[0.24, 0.284], [0.615, 0.645]],
  n: [[0.24, 0.284], [0.4, 0.44]],
  b: [[0.24, 0.284], [0.685, 0.725], [1.43, 1.7]],
  r: [[0.24, 0.284], [0.765, 0.805]],
  q: [[0.24, 0.284], [0.825, 0.865], [0.995, 1.035], [1.36, 1.8]],
  k: [[0.24, 0.284], [0.825, 0.865], [0.995, 1.035], [1.455, 2]],
};

/** What each drum shows for a number up to 9999. No real counter stands quite straight. */
export const shownOf = (number: number): number[] =>
  [...String(Math.min(9999, number)).padStart(COUNT, '0')].map((digit, i) => Number(digit) + ([0.03, -0.02, 0.015, -0.035][i] ?? 0));

/** The piece on its counter, turned upon it by an angle. */
export async function stormOf(piece: Piece, number: number, fineness: Fineness = 'near', angle = 0): Promise<Dressed> {
  const ringed = fitted(spun(await shapeOf(piece, fineness), angle), BRASS, (_, y) => FITTINGS[piece].some(([low, high]) => y > low - 1e-6 && y < high + 1e-6));
  const { shape: based, radius } = onBase(
    ringed,
    WALL,
    (r) => `L${r - 0.012} 0L${r} .012L${r} .046L${r - 0.014} .05L${r - 0.014} ${HEIGHT - 0.05}L${r} ${HEIGHT - 0.046}L${r} ${HEIGHT - 0.012}L${r - 0.012} ${HEIGHT}`,
  );
  const [low, high] = [0.0119, HEIGHT - 0.0119];
  const rimmed = fitted(based, KNURL, (r, y) => r > radius - 0.001 && y > low && y < high && (y < 0.047 || y > HEIGHT - 0.047));
  // The wall is open behind the window.
  const front = onWall(radius, 0, 0);
  const open: Shape = { vertices: rimmed.vertices, triangles: [] };
  for (let i = 0; i < rimmed.triangles.length; i += 3) {
    const corners = rimmed.triangles.slice(i, i + 3);
    const middle = corners.reduce((sum, index) => add(sum, (rimmed.vertices[index] as Vertex).at, 1 / 3), [0, 0, 0] as Vec);
    const wall = corners.every((index) => {
      const { at } = rimmed.vertices[index] as Vertex;
      return Math.hypot(at[0], at[2]) > radius - 0.02 && at[1] < HEIGHT - 0.01;
    });
    const away = 2 * radius * Math.asin(Math.min(1, Math.hypot(middle[0] - front[0], middle[2] - front[2]) / 2 / radius));
    if (!(wall && away < WINDOW[0] + 0.016 && Math.abs(middle[1] - MIDDLE) < WINDOW[1])) open.triangles.push(...corners);
  }
  const outer: [number, number] = [WINDOW[0] + FRAME, WINDOW[1] + FRAME * 0.8];
  const inset = ([w, h]: [number, number], by: number): [number, number] => [w - by, h - by];
  const frame = loft([
    { points: around(radius, outer, 0.035, -0.03), light: 0.5 },
    { points: around(radius, outer, 0.035, 0.022), light: 1 },
    { points: around(radius, inset(outer, 0.009), 0.028, 0.031), light: 1 },
    { points: around(radius, inset(WINDOW, -0.008), 0.022, 0.031), light: 1 },
    { points: around(radius, WINDOW, 0.014, 0.023), light: 0.8 },
    { points: around(radius, WINDOW, 0.014, -0.03), light: 0.2 },
  ]);
  const { width, height, data, wide, high: tall } = drawDigits('0123456789', 0.078, 80);
  return {
    shape: join(open, madeOf(BRASS, frame), drums(radius)),
    look: {
      name: 'drums',
      code: CODE,
      values: { radius: [radius], area: [wide, tall], shown: shownOf(number) },
      pictures: { digits: { size: [width, height], data } },
    },
  };
}
