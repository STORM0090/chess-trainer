// "Молния": lightning struck the piece. It is burnt into the wood and filled with glowing resin,
// and it grows out of the number in the rock below.

import type { Shape } from '../shape.ts';
import { DIRECTIONS, HEIGHT, onBase, onWall, type Dressed } from './base.ts';
import { drawDigits, FAR, STRUCK } from './digits.ts';
import { CELL, LOW, REACH, strike } from './strike.ts';

const SIZE = 0.165;

const CODE = `
${DIRECTIONS}
uniform usampler3D cells;
uniform sampler2D lines, digits;
/** The radius of the base, the height of the middle of the digits, and the size of a digit. */
uniform vec3 wall;
/** The size of the picture of the digits, in digits. */
uniform vec2 area;
/** How far the edge of the stroke is, along the surface, less than 0 inside; and half its thickness there. */
vec2 stroke(vec3 p, vec3 up) {
  uvec4 near = texelFetch(cells, ivec3((p - vec3(${LOW.join()})) / ${CELL}), 0);
  vec2 found = vec2(${REACH}, 0);
  for (int i = 0; i < 4; i++) {
    int line = int(near[i]) - 1;
    if (line < 0) break;
    vec4 a = texelFetch(lines, ivec2(0, line), 0), b = texelFetch(lines, ivec2(1, line), 0);
    vec3 way = b.xyz - a.xyz, q = p - a.xyz;
    vec3 flatWay = way - up * dot(way, up), flatQ = q - up * dot(q, up);
    float share = clamp(dot(flatQ, flatWay) / max(dot(flatWay, flatWay), 1e-6), 0., 1.);
    // What is on the other side of a thin part is not near.
    if (abs(dot(q - way * share, up)) > .03) continue;
    float thick = mix(a.w, b.w, share), far = length(flatQ - flatWay * share) - thick;
    if (far < found.x) found = vec2(far, thick);
  }
  return found;
}
float number(vec3 p) {
  vec2 q = vec2(atan(dot(p, SIDE), dot(p, FRONT)) * wall.x, p.y - wall.y) / wall.z / area + .5;
  if (q != clamp(q, 0., 1.)) return 1.;
  return (texture(digits, q).r * 255. - 128.) / 127. * ${FAR} * wall.z;
}
void adorn(inout Surface s) {
  vec2 found = stroke(wood, s.up);
  if (stuff == 1) {
    // Rock.
    float rough = noise(wood * 34.) * .6 + noise(wood * 90.) * .4;
    s.base = mix(vec3(.007, .008, .012), vec3(.03, .034, .044), rough * rough);
    s.lacquer = .5 * rough;
    float digit = abs(s.up.y) < .7 ? number(wood) : 1.;
    if (digit < found.x) found = vec2(digit, .012);
  }
  float far = found.x, wide = .015 + 2.4 * found.y;
  // Burnt wood, then the resin: white in the middle and blue at the edge.
  float burnt = smoothstep(wide, wide * .2, far + wide * (noise(wood * 45.) * .7 + noise(wood * 130.) * .5 - .6));
  s.base *= mix(vec3(1), vec3(.03, .016, .01), burnt);
  s.lacquer *= 1. - .9 * burnt;
  float edge = max(fwidth(far) * .7, 1e-4);
  // Light wood would turn violet in the blue light: there the glow stays close to the stroke.
  bool light = stuff == 0 && early.r > .2;
  s.glow = mix(vec3(.16, .4, 1.6), vec3(3.4, 4.6, 6.), smoothstep(.0005, -.0075, far)) * smoothstep(edge, -edge, far)
    + vec3(.05, .17, .8) * exp(-max(far, 0.) * (light ? 230. : 70.)) + (light ? vec3(.004, .02, .11) * burnt : vec3(0));
}`;

export function boltLook(piece: Shape, number: string): Dressed {
  const { shape, radius } = onBase(piece, 1, (r) => `L${r - 0.02} 0L${r} .02L${r} ${HEIGHT - 0.025}L${r - 0.025} ${HEIGHT}`);
  const { width, height, data, wide, high } = drawDigits(number, STRUCK, 0.062);
  const middle = HEIGHT / 2;
  const half = ((wide - 0.6) / 2) * SIZE + 0.03;
  const [front, back] = [onWall(radius, 0, 0), onWall(radius, Math.PI * radius, 0)];
  const { lines, cells } = strike(shape, {
    roots: [onWall(radius, 0, HEIGHT - 0.012), onWall(radius, -half, middle), onWall(radius, half, middle)],
    // Not across the digits, and not under the base.
    free: ([x, y, z]) => y < 0.012 || (y < HEIGHT - 0.022 && Math.hypot(x - front[0], z - front[2]) < half - 0.005),
    wish: ([x, y, z]) => (y > HEIGHT + 0.12 ? 1 : 0.25) * (Math.hypot(x - back[0], z - back[2]) < radius * 1.1 ? 0.35 : 1),
    branches: 34,
    seed: 7,
  });
  return {
    shape,
    look: {
      name: 'bolt',
      code: CODE,
      values: { wall: [radius, middle, SIZE], area: [wide, high] },
      pictures: {
        cells: { kind: 'cells', size: cells.size, data: cells.data },
        lines: { kind: 'row', size: [2, lines.length / 8], data: lines },
        digits: { kind: 'grey', size: [width, height], data },
      },
      spill: { at: onWall(radius + 0.06, 0, 0), colour: [0.02, 0.07, 0.3] },
    },
  };
}
