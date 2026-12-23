// "Циклон": the number stands in the eye of a storm on a weather map. Lines of equal pressure run
// out of a round shield of blue enamel and over the whole piece, let into the wood in metal.

import { cross, join, lathe, madeOf, placed, type Shape, type Vec } from '../shape.ts';
import { DIRECTIONS, fitted, FRONT, HEIGHT, onBase, onWall, SIDE, vec3, type Dressed } from './base.ts';
import { drawDigits, FAR, ROUND } from './digits.ts';

const [SILVER, ENAMEL, WALL] = [1, 2, 3];
/** The shield leans back a little, towards the eyes of the player. */
const LEAN = 0.2;
const OUT: Vec = [FRONT[0] * Math.cos(LEAN), Math.sin(LEAN), FRONT[2] * Math.cos(LEAN)];
const OVER: Vec = [-FRONT[0] * Math.sin(LEAN), Math.cos(LEAN), -FRONT[2] * Math.sin(LEAN)];
/** The radius of the enamel and of the whole shield, and how high its middle is. */
const EYE = 0.166;
const SHIELD = 0.204;
const MIDDLE = 0.208;

const CODE = `
${DIRECTIONS}
const vec3 OVER = ${vec3(OVER)};
uniform sampler2D digits;
uniform vec2 area;
/** The middle of the shield, and the size of a digit there. */
uniform vec4 eyeOf;
void silver(inout Surface s) {
  s = Surface(vec3(.02), vec3(.86, .88, .93), vec3(0), s.up, 0., .14, 0.);
}
/** How fast a value changes along the surface. */
float slope(float value) {
  vec3 a = dFdx(wood), b = dFdy(wood);
  float x = dFdx(value), y = dFdy(value), e = dot(a, a), g = dot(b, b), h = dot(a, b);
  return sqrt(max((g * x * x - 2. * h * x * y + e * y * y) / max(e * g - h * h, 1e-14), 0.));
}
void adorn(inout Surface s) {
  vec3 q = wood - eyeOf.xyz;
  if (stuff == ${SILVER}) silver(s);
  else if (stuff == ${ENAMEL}) {
    vec2 flat_ = vec2(dot(q, SIDE), dot(q, OVER));
    float r = length(flat_), way = atan(flat_.y, flat_.x);
    // Clear blue enamel over waves cut into silver.
    float wave = way * 36. + log(max(r, .004)) * 34.;
    float fine = smoothstep(2.4, .5, fwidth(wave));
    vec3 across = (SIDE * -sin(way) + OVER * cos(way)) * cos(wave) * .28 * fine;
    s = Surface(vec3(.004, .012, .05), vec3(.05, .16, .62) * (1.1 - .5 * r / ${EYE}), vec3(0), normalize(s.up + across), .8, .3, 0.);
    vec2 place = flat_ / eyeOf.w / area + .5;
    if (place == clamp(place, 0., 1.)) {
      float far = (texture(digits, place).r * 255. - 128.) / 127. * ${FAR} * eyeOf.w;
      float edge = max(fwidth(far) * .7, 1e-5);
      s.base = mix(s.base, vec3(.8, .82, .84), smoothstep(edge, -edge, far));
      s.metal *= smoothstep(-edge, edge, far);
      s.base *= mix(.25, 1., smoothstep(.001, .006, abs(far - .001)));
    }
  } else {
    if (stuff == ${WALL}) s = Surface(vec3(.003, .009, .035), vec3(.02, .055, .2), vec3(0), s.up, 1., .25, 0.);
    float r = length(q), air = 2.2 * log(r) + 8. * r + 2.1 * noise(wood * 2.4 + 4.) + .8 * noise(wood * 5.);
    float line = floor(air + .5), thick = mod(line, 4.) == 0. ? .0075 : .0032;
    float far = abs(air - line) / max(slope(air), 1.) - thick;
    float edge = max(fwidth(far) * .7, 1e-5), inside = smoothstep(edge, -edge, far);
    // Silver in dark wood and in enamel, blue steel in light wood, and a dark line around it.
    bool light = stuff == 0 && early.r > .2;
    Surface wire = Surface(light ? vec3(.003, .008, .03) : vec3(.05), light ? vec3(.08, .19, .6) : vec3(.86, .88, .93), vec3(0), s.up, light ? .4 : 0., .16, 0.);
    s.base = mix(s.base * mix(.3, 1., smoothstep(0., .004, far)), wire.base, inside);
    s.metal = mix(s.metal, wire.metal, inside);
    s.lacquer = mix(s.lacquer, wire.lacquer, inside);
    s.blur = mix(s.blur, wire.blur, inside);
  }
}`;

export function cycloneLook(piece: Shape, number: string): Dressed {
  const { shape: based, radius } = onBase(
    piece,
    WALL,
    (r) => `L${r - 0.01} 0L${r} .01L${r} .03L${r - 0.012} .034L${r - 0.012} ${HEIGHT - 0.034}L${r} ${HEIGHT - 0.03}L${r} ${HEIGHT - 0.012}L${r - 0.012} ${HEIGHT}`,
  );
  const rimmed = fitted(based, SILVER, (r, y) => r > radius - 0.0121 && y > 0.0099 && y < HEIGHT + 0.0001 && (y < 0.0341 || y > HEIGHT - 0.0341));
  const coin = lathe(
    `M0 0L${SHIELD - 0.01} 0Q${SHIELD} 0 ${SHIELD} .01L${SHIELD} .06C${SHIELD} .085 ${EYE + 0.004} .085 ${EYE + 0.002} .068L${EYE} .06C${EYE * 0.7} .068 ${EYE * 0.3} .072 0 .072`,
    96,
    0.02,
  );
  const shield = fitted(madeOf(SILVER, coin), ENAMEL, (r, y) => r <= EYE + 0.0001 && y > 0.05);
  const middle = onWall(radius, 0, MIDDLE, -0.045);
  const { width, height, data, wide, high } = drawDigits(number, ROUND, 0.07);
  const size = Math.min(0.14, 0.275 / (wide - 0.6));
  return {
    shape: join(rimmed, placed(shield, [SIDE, OUT, cross(SIDE, OUT)], middle)),
    look: {
      name: 'cyclone',
      code: CODE,
      values: { eyeOf: [...middle, size], area: [wide, high] },
      pictures: { digits: { kind: 'grey', size: [width, height], data } },
    },
  };
}
