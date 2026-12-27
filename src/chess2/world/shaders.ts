// What the graphics chip runs for the 3D sea map: land, water, clouds, and everything that stands there.
// The wood of the pieces is that of the trainer (piece3d/shaders.ts).

import { HEAD, NOISE, PLANK } from '../../ui/piece3d/shaders.ts';
import { FULL } from './haze.ts';
import { STUFF } from './stuff.ts';
import { GROUND, WATER } from './terrain.ts';

/** What is marked on a cell; several can be together. */
export const MARK = {
  last: 1,
  chosen: 2,
  target: 4,
  prize: 8,
  /** Where an ability works. */
  use: 16,
  /** A way into the fog, as far as anybody knows. */
  maybe: 32,
  /** Where a pawn becomes somebody else. */
  crown: 64,
  /** Where the enemy reaches. */
  foe: 128,
  /** Where a shell comes down. */
  danger: 256,
  /** What the kraken holds. */
  arms: 512,
  /** A touched cell where nobody stands. */
  spot: 1024,
  /** Where an ability works on somebody who stands there. */
  grip: 2048,
} as const;

/** How many walking pieces and ships the shaders know. */
export const MOST = { walking: 4, hulls: 6 } as const;

const float = (value: number): string => (Number.isInteger(value) ? `${value}.` : String(value));

/** The numbers of the look, see styles.ts. */
const LOOK = `
uniform vec3 eye, sun, sunlight, sky, floor_, rim, mirror;
uniform float exposure, time;
uniform vec2 size;`;

/** How much of the sun arrives: 16 looks into the depth picture, turned a little at every pixel. */
const SHADOW = `
uniform sampler2DShadow depth;
uniform mat4 lamp;
/** The picture of the shadows covers maps of any size; this keeps their edges equally soft. */
uniform vec2 spread;
float lit(vec3 p, float soft) {
  vec3 q = (lamp * vec4(p, 1)).xyz * .5 + .5;
  float spin = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), sum = 0.;
  for (int i = 0; i < 16; i++) {
    float r = sqrt((float(i) + .5) / 16.) * soft, a = float(i) * 2.4 + spin;
    sum += texture(depth, vec3(q.xy + r * spread * vec2(cos(a), sin(a)), min(q.z, 1.)));
  }
  return sum / 16.;
}`;

/** So high the haze over the map reaches. */
const CEILING = 0.95;

/** The haze, for everything that lies in it and for what rolls over it. */
const HAZE = `
precision highp sampler3D;
/** How much fog lies on every place; of haze also how torn it is, and how far it has been pushed. */
uniform sampler2D veil;
uniform sampler3D billow;
/** The colour of the haze, as the screen shows it; the last number is 0 when there are thick clouds instead. */
uniform vec4 haze;
/** How thick, 1 at rest, how torn, and the push, in cells. */
vec4 hazeAt(vec2 p) {
  vec4 v = textureLod(veil, p / size + .5, 0.);
  return vec4(v.r * ${float(255 / FULL)}, v.g, (v.ba * 255. - 128.) / 127. * 1.1);
}
/** Lumps of about half a cell, around .5. The cube of billows is cut askew, or one would see it repeat. */
float lumpOf(vec3 p, float fine) {
  float n = textureLod(billow, vec3(p.x * .23 + p.z * .11 + time * .008, p.y * .33 - time * .006, p.z * .21 - p.x * .13 + time * .005) * fine, 0.).r;
  return clamp((n - .487) * 2.2 + .5, 0., 1.);
}`;

const LIGHT = `
${LOOK}
${SHADOW}
${NOISE}
${PLANK}
struct Surface {
  /** What scatters light, and its direction. */
  vec3 base, up;
  /** How strong the lacquer mirrors, how much it is a metal, how much light goes through it. */
  float gloss, metal, through;
};
float panel(vec3 ray, vec3 to, vec2 wide, float soft) {
  vec3 side = normalize(cross(vec3(0, 1, 0), to)), over = cross(to, side);
  float ahead = dot(ray, to);
  vec2 q = abs(vec2(dot(ray, side), dot(ray, over))) / max(ahead, .01) - wide;
  return ahead > 0. ? smoothstep(soft, -soft, max(q.x, q.y)) : 0.;
}
/** What is mirrored: the sky, the sun behind a thin cloud, and a bright strip on the other side. */
vec3 room(vec3 ray, float soft, float key) {
  vec3 around = mix(floor_ * .55, mix(mirror, sky, .5) * .8, smoothstep(-.35, .9, ray.y));
  return around + sunlight * 2.5 * key * panel(ray, normalize(sun + vec3(0, -.12, 0)), vec2(.3, .42), soft)
    + rim * 5. * panel(ray, normalize(vec3(.93, .22, .22)), vec2(.1, .75), soft + .12)
    + rim * 4. * panel(ray, normalize(vec3(.35, .5, -.8)), vec2(.5, .4), soft);
}
vec3 shine(Surface s, vec3 v, float open, float seen) {
  vec3 n = s.up;
  float shade = open * open * (3. - 2. * open), key = dot(n, sun);
  vec3 light = sunlight * (max(key, 0.) + s.through * .55 * max(-key, 0.)) * seen
    + rim * .8 * max(dot(n, normalize(vec3(.85, .2, .5))), 0.) * shade
    + mix(floor_, sky, .5 + .5 * n.y) * shade;
  float edge = pow(1. - max(dot(n, v), 0.), 5.);
  vec3 c = s.base * light;
  if (s.gloss > 0.) {
    vec3 ray = reflect(-v, n);
    float away = mix(.25, 1., smoothstep(-.3, .3, ray.y)) * shade;
    vec3 back = room(ray, mix(.45, .07, s.gloss), mix(.25, 1., seen));
    vec3 dull = sunlight * .33 * pow(max(dot(n, normalize(sun + v)), 0.), 28.) * .22 * seen;
    c += (back * (.04 + .8 * edge) * away * (1. - s.metal) + dull * min(s.gloss * 1.4, 1.)) * s.gloss;
    c = mix(c, s.base * back * 1.6 * mix(.3, 1., shade), s.metal);
  }
  return c;
}
/** From light to the colours of a screen. */
vec3 shown(vec3 c) {
  c *= exposure;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
${HAZE}
/**
 * The land in the haze is paler. The haze has a depth: three looks on the way up to the eye, so its lumps shift against the
 * ground when the map moves, and its edge is a slope. It lies low: summits stand out of it. clear is how much of it a mark drives away.
 */
vec3 misty(vec3 c, vec3 p, float clear) {
  if (haze.w < .5) return c;
  vec3 up = (eye - p) / max(eye.y - p.y, .5);
  float deep = max(${float(CEILING)} - p.y, .1), sum = 0., pale = 0.;
  for (int i = 0; i < 3; i++) {
    float high = (float(i) + .5) / 3.;
    vec3 q = p + up * deep * high;
    vec4 v = hazeAt(q.xz);
    if (v.x <= 0.) continue;
    float lump = lumpOf(q - vec3(v.z, 0., v.w), 1.);
    // While it is torn up the thin places open first, and the lumps stay for a while.
    float much = v.x * (.46 - .13 * float(i)) * max(0., 1. + (lump - .5) * (1.1 + 5.5 * v.y));
    sum += much;
    pale += much * (.88 + .16 * high + .34 * (lump - .5));
  }
  if (sum <= 0.) return c;
  float broad = noise(vec3(p.x * .5 + time * .05, p.z * .5 + time * .03, 2.)) - .5;
  float much = min(sum * (.6 + .3 * broad) * mix(1., .62, smoothstep(.1, 1.2, p.y)) * (1. - clear), .92);
  return mix(mix(c, vec3(dot(c, vec3(.3, .55, .15))), much), haze.rgb * pale / sum, much);
}`;

const SWELL = `
uniform float swell;
/** The slow swell of the sea; show.ts has the same for the ships. */
float swellAt(vec2 p) {
  return swell * (sin(p.x * 2.1 + p.y * 1.3 + time * 1.1) + sin(p.y * 2.4 - p.x * 1.2 + time * 1.4) + .6 * sin(p.x * 3.7 + p.y * .6 - time * 1.9));
}`;

/** The map of heights and what is written about the cells. */
const MAP = `
uniform sampler2D ground, cells;
/** Height, light, the way to the coast (more than 0 on land), the way to the nearest foam. */
vec4 groundAt(vec2 p) { return textureLod(ground, p / size + .5, 0.); }
/** What the cell is, how wide the foot is that stands there, its marks, how burnt it is. */
vec4 cellAt(vec2 p) {
  return texelFetch(cells, ivec2(clamp(floor(p + size * .5), vec2(0), size - 1.)), 0);
}`;

/** Marks on a cell, for land and water. */
const MARKS = `
/** So much of the haze is driven away where something is marked. */
const float CLEAR = .55;
uniform vec3 walking[${MOST.walking}];
/** A line around a castle: its middle, how far it runs from there, and 1 when it is shown. */
uniform vec4 walls;
/** A disc with a light rim. */
vec3 disc(vec3 base, float far, float wide, float fine, vec3 tone, float bright) {
  base = mix(base, vec3(.95, .93, .82) * bright, .8 * smoothstep(wide * 1.29 + fine, wide * 1.29 - fine, far));
  return mix(base, tone * bright, .95 * smoothstep(wide + fine, wide - fine, far));
}
vec3 marked(vec3 base, vec2 p, int marks, float bright) {
  vec2 q = fract(p + size * .5) - .5;
  float far = length(q), edge = max(abs(q.x), abs(q.y)), fine = max(fwidth(p.x), fwidth(p.y)) * .8 + .002;
  // Seen from far away the discs are larger, or nobody would see them.
  float wide = max(.12, min(fine * 8., .2)), band = max(.03, min(fine * 2., .06));
  if ((marks & ${MARK.foe}) != 0) base = mix(base, vec3(.62, .05, .03) * bright, .3 + .4 * smoothstep(.36, .5, edge));
  if ((marks & ${MARK.arms}) != 0) base = mix(base, vec3(.42, .02, .1) * bright, .22 + .55 * smoothstep(.36, .5, edge));
  if ((marks & ${MARK.spot}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .8 * smoothstep(fine, -fine, abs(edge - .455) - .018));
  if ((marks & ${MARK.last}) != 0) base = mix(base, vec3(.72, .47, .1) * bright, .16 + .5 * smoothstep(.3, .5, edge));
  if ((marks & ${MARK.chosen}) != 0) base = mix(base, vec3(.95, .62, .12) * bright, .3 + .6 * smoothstep(fine, -fine, abs(edge - .455) - .022));
  if ((marks & ${MARK.target}) != 0) base = disc(base, far, wide, fine, vec3(.05, .3, .09), bright);
  if ((marks & ${MARK.use}) != 0) base = disc(base, far, wide * 1.15, fine, vec3(.9, .3, .02), bright);
  if ((marks & ${MARK.maybe}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .9 * smoothstep(fine, -fine, abs(far - wide * 1.2) - band * .8));
  if ((marks & ${MARK.crown}) != 0) base = disc(base, far * (1. - .24 * cos(5. * atan(q.x, -q.y))), wide * 1.35, fine, vec3(.95, .6, .1), bright);
  if ((marks & ${MARK.prize}) != 0) base = mix(base, vec3(.85, .06, .03) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${MARK.grip}) != 0) base = mix(base, vec3(.95, .36, .02) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${MARK.danger}) != 0) {
    float lines = smoothstep(fine, -fine, min(abs(q.x), abs(q.y)) - band * .7) * smoothstep(.16, .2, far) * smoothstep(.5, .47, edge);
    base = mix(base, vec3(.9, .05, .02) * bright, .95 * max(lines, smoothstep(fine, -fine, abs(far - .33) - band)));
  }
  return base;
}
/** The line in front of the walls of the enemy, where a pawn wants to go. */
vec3 walled(vec3 base, vec2 p, float bright) {
  if (walls.w < .5) return base;
  vec2 q = abs(p - walls.xy);
  float fine = max(fwidth(p.x), fwidth(p.y)) + .002, off = abs(max(q.x, q.y) - walls.z), along = q.x > q.y ? p.y : p.x;
  float dash = smoothstep(.3, .24, abs(fract(along * 1.5) - .5));
  return mix(base, vec3(.95, .62, .12) * bright, .9 * dash * smoothstep(fine, -fine, off - max(.045, fine)));
}
/** Little light reaches the ground right beside a foot. */
float beside(vec2 p, float foot) {
  float shade = foot > 0. ? exp(-max(length(fract(p + size * .5) - .5) - foot, 0.) * 12.) : 0.;
  for (int i = 0; i < ${MOST.walking}; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 12.));
  return 1. - .6 * shade;
}`;

/* Things: pieces, ships, walls, trees */

export const THING_POINTS = `${HEAD}
in vec3 at, up;
/** How much light arrives, and twice the number of the stuff. */
in float light;
/** Where the foot is, and its size. */
in vec4 spot;
/** Turned by this angle; 1 for White, 0 for Black, 2 for nobody's; a number of its own; how strongly its edge glows, less than 0 in red. */
in vec4 state;
/** Tipped over along x and z by so many radians; how much of it is gone; how much it bends in the wind. */
in vec4 lean;
/** How tired it looks; how much ice is on it; how much it shines by itself; whether it is a floor that shows the marks of its cell. */
in vec4 more;
uniform mat4 camera;
uniform float time;
out vec3 wood, place, facing, straight;
out float open, gone;
flat out int stuff;
flat out vec4 own, extra;
flat out vec2 turned;
vec3 tipped(vec3 p, vec2 by) {
  float angle = length(by);
  if (angle < 1e-4) return p;
  // The axis lies on the ground, across the way the thing falls.
  vec3 axis = vec3(by.y, 0, -by.x) / angle;
  return p * cos(angle) + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1. - cos(angle));
}
void main() {
  turned = vec2(cos(state.x), sin(state.x));
  mat3 turn = mat3(turned.x, 0, -turned.y, 0, 1, 0, turned.y, 0, turned.x);
  wood = at;
  straight = up;
  stuff = int(light * .5 + .02);
  open = light - 2. * float(stuff);
  own = state;
  extra = more;
  gone = lean.z;
  vec3 p = at * spot.w;
  float seed = state.z * 6.28 + spot.x * .9 + spot.z * .6;
  if (stuff == ${STUFF.flesh} || stuff == ${STUFF.pale}) {
    // An arm of the kraken gropes about, its tip most of all.
    float free_ = lean.w * p.y * p.y;
    p.x += free_ * .16 * sin(time * 1.5 + seed + p.y * 2.4);
    p.z += free_ * .12 * sin(time * 1.1 + seed * 1.7 + p.y * 1.9);
  } else if (lean.w > 0.) {
    // The trunk bends a little, the leaves tremble.
    float gust = .6 + .4 * sin(time * .53 + spot.x * .5);
    p.xz += lean.w * p.y * p.y * gust * vec2(.16 + .1 * sin(time * 1.5 + seed), .07 * sin(time * 1.15 + seed * 2.));
    if (stuff == ${STUFF.leaf} || stuff == ${STUFF.darkLeaf}) p += lean.w * .012 * sin(time * 3.1 + at.zxy * 24. + seed);
  }
  if (stuff == ${STUFF.cloth} || stuff == ${STUFF.blackCloth}) {
    p += up * spot.w * .035 * (sin(time * 2.6 + at.y * 9. + at.x * 7. + seed) + .5 * sin(time * 4.3 + at.y * 15. - at.x * 11.));
  }
  facing = tipped(turn * up, lean.xy);
  place = tipped(turn * p, lean.xy) + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`;

export const THING_SHADOW = `${HEAD}
in vec3 wood;
in float gone;
${NOISE}
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
}`;

export const THING_COLOURS = `${HEAD}
in vec3 wood, place, facing, straight;
in float open, gone;
flat in int stuff;
flat in vec4 own, extra;
flat in vec2 turned;
${LIGHT}
${MAP}
${MARKS}
uniform vec3 white, white2, black, black2, whiteCloth, blackCloth, whiteRoof, blackRoof, rock, snow, stone, leaf, darkLeaf, timber, grass;
out vec4 colour;
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
  vec3 n = normalize(facing), v = normalize(eye - place);
  bool light = own.y > .5 && own.y < 1.5, nobody = own.y > 1.5;
  float rough, glow = 0.;
  Surface s = Surface(vec3(.5), n, 0., 0., 0.);
  if (stuff == ${STUFF.piece} || stuff == ${STUFF.inlay} || stuff == ${STUFF.mitre}) {
    float grain = plank(wood, rough);
    s.gloss = 1. - .3 * rough;
    if (nobody) s.base = mix(vec3(.17, .013, .011), vec3(.045, .005, .005), grain);
    else if (!light) s.base = mix(black, black2, grain);
    else {
      // Pale wood in the sun shows its stripes and not its shape. So the stripes are quiet, the folds are stained as on an
      // old piece, and what turns away from the eye is darker: one part stands out from the next, and all from the meadow.
      float fold = smoothstep(.35, .95, open), turned_ = 1. - max(dot(n, v), 0.);
      s.base = mix(white, white2, .12 + .5 * grain) * .5 * mix(vec3(.3, .2, .13), vec3(1), fold) * (1. - .55 * turned_ * turned_);
      float dark = stuff == ${STUFF.inlay} ? 1. : 0.;
      // The cleft of the bishop: a slanted slab, see piece3d/pieces.ts.
      if (stuff == ${STUFF.mitre}) dark = smoothstep(.078, .066, abs(dot(wood.xy - vec2(0, 1.13), vec2(.7776, -.6288)))) * smoothstep(-.05, -.03, dot(wood.xy - vec2(0, 1.13), vec2(.6288, .7776)));
      s.base = mix(s.base, mix(vec3(.085, .03, .013), vec3(.03, .011, .006), grain), dark);
    }
    s.base *= 1. - .14 * rough;
  } else if (stuff <= ${STUFF.darkWood} || stuff == ${STUFF.bark}) {
    // Planks: fine fibres along the thing, and every one a little different.
    vec3 q = wood * 9.;
    float fibre = noise(q * vec3(9., 2.2, 1.6) + own.z * 9.) * .6 + noise(q * vec3(22., 5., 4.)) * .4;
    s.base = timber * (stuff == ${STUFF.lightWood} ? 1.55 : stuff == ${STUFF.wood} ? 1. : .5) * (.72 + .56 * fibre);
    if (stuff == ${STUFF.bark}) s.base = timber * vec3(.62, .66, .72) * (.55 + .8 * noise(wood * vec3(30., 9., 30.)));
    else s.gloss = .22;
  } else if (stuff == ${STUFF.cloth}) {
    s.base = (light ? whiteCloth : nobody ? vec3(.021, .019, .022) : blackCloth) * (.86 + .2 * noise(wood * vec3(26., 70., 26.)));
    s.through = .8;
  } else if (stuff == ${STUFF.blackCloth}) {
    s.base = (nobody ? vec3(.021, .019, .022) : blackCloth) * (.8 + .4 * noise(wood * 50.));
    s.through = .4;
  } else if (stuff == ${STUFF.stone}) {
    // Blocks of stone with joints, each with a tone of its own.
    vec3 q = wood * vec3(1, 1, 1) * 13.;
    float row = floor(q.y * .9);
    vec2 cell = vec2(floor((abs(straight.x) > abs(straight.z) ? q.z : q.x) * .55 + mod(row, 2.) * .5), row);
    s.base = stone * (light ? vec3(1) : vec3(.42, .4, .45)) * (.8 + .28 * hash(vec3(cell, 3.)) + .22 * (noise(wood * 45.) - .5));
    s.gloss = .06;
  } else if (stuff == ${STUFF.rock}) {
    s.base = rock * (.68 + .7 * noise(wood * 11. + own.z * 7.)) * (.9 + .25 * noise(wood * 38.));
    s.base = mix(s.base, grass * .9, .65 * smoothstep(.72, .95, n.y + .25 * (noise(wood * 17.) - .5)));
  } else if (stuff == ${STUFF.iron}) {
    s.base = vec3(.2, .205, .22) * (.7 + .5 * noise(wood * 30.));
    s.gloss = .5;
    s.metal = .55;
  } else if (stuff == ${STUFF.gold}) {
    s.base = vec3(.95, .6, .19);
    s.gloss = .8;
    s.metal = .9;
  } else if (stuff == ${STUFF.leaf} || stuff == ${STUFF.darkLeaf}) {
    vec3 tone = stuff == ${STUFF.leaf} ? leaf : darkLeaf;
    float luck = noise(wood * 6. + own.z * 31.);
    s.base = tone * mix(vec3(.72, .8, .8), vec3(1.42, 1.24, .95), luck) * (.86 + .28 * own.z);
    s.through = .75;
    s.gloss = .1;
  } else if (stuff == ${STUFF.roof}) {
    float tile = fract(wood.y * 34. + .3 * noise(wood * 60.));
    s.base = (light ? whiteRoof : blackRoof) * (.7 + .45 * tile) * (.85 + .3 * noise(wood * 40.));
    s.gloss = .3;
  } else if (stuff == ${STUFF.flower}) {
    s.base = mix(vec3(.75, .16, .1), vec3(.85, .66, .16), step(.5, own.z));
    s.through = .6;
  } else if (stuff == ${STUFF.ice}) {
    s.base = vec3(.42, .66, .82) * (.8 + .4 * noise(wood * 12.));
    s.through = .9;
    s.gloss = .9;
  } else if (stuff == ${STUFF.flesh}) {
    // The skin of the kraken: wet, with pale spots.
    float spots = smoothstep(.55, .85, noise(wood * 15. + own.z * 5.));
    s.base = mix(vec3(.045, .006, .02), vec3(.1, .014, .035), noise(wood * 5.)) * (.7 + .6 * noise(wood * 34.));
    s.base = mix(s.base, vec3(.2, .06, .06), .6 * spots);
    s.gloss = .8;
    s.through = .12;
  } else if (stuff == ${STUFF.pale}) {
    s.base = vec3(.36, .19, .17) * (.8 + .3 * noise(wood * 40.));
    s.gloss = .6;
  } else if (stuff == ${STUFF.coal}) {
    s.base = vec3(.018, .015, .013) * (.5 + 1.2 * noise(wood * 40.));
  } else {
    // Mountains: layers of rock, snow where it can lie.
    float layer = noise(vec3(place.x * 3., place.y * 17. + noise(place * 5.) * 3., place.z * 3.));
    s.base = rock * (.62 + .75 * layer) * (.85 + .3 * noise(place * 31.));
    s.base = mix(s.base, grass * .8, .8 * smoothstep(.34, .06, place.y + .1 * noise(place * 13.)) * smoothstep(.35, .7, n.y));
    float white_ = smoothstep(.7, .8, place.y + .22 * n.y + .22 * (noise(place * 7.) - .5)) * smoothstep(.2, .42, n.y);
    s.base = mix(s.base, snow, white_);
    s.gloss = .12 * white_;
  }
  if (extra.w > .5 && n.y > .3) {
    // Whoever crosses a bridge sees the marks on its planks.
    s.base = marked(s.base, place.xz, int(cellAt(place.xz).z + .5), 1.) * beside(place.xz, cellAt(place.xz).y);
  }
  if (extra.y > 0.) {
    // Ice has grown over it, from the foot upwards.
    float cold = extra.y * (.62 + .38 * noise(wood * 15.));
    s.base = mix(s.base, vec3(.42, .64, .8), cold * .8);
    s.gloss = mix(s.gloss, 1., cold);
    s.metal *= 1. - cold;
    s.through = max(s.through, .5 * cold);
  }
  float seen = dot(n, sun) > 0. || s.through > 0. ? lit(place + n * .02, .0032) : 0.;
  vec3 c = shine(s, v, open, seen) + vec3(1., .62, .2) * extra.z;
  c = shown(c);
  // Who has acted in this turn is pale, and without a shine.
  c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.66, .68, .72) + .06, extra.x);
  c = misty(c, place, 0.);
  // A piece that is chosen has a bright edge, whatever stands behind it.
  c = mix(c, own.w < 0. ? vec3(1., .12, .06) : vec3(1., .83, .35), abs(own.w) * (.12 + .75 * pow(1. - max(dot(n, v), 0.), 2.)));
  colour = vec4(c, 1);
}`;

/* Land */

export const LAND_POINTS = `${HEAD}
in vec2 corner;
uniform mat4 camera;
uniform vec2 size;
${MAP}
out vec3 place;
void main() {
  // Under water nothing is seen of it: the water draws its bed itself.
  place = vec3(corner.x, max(groundAt(corner).x, ${float(WATER - 0.06)}), corner.y);
  gl_Position = camera * vec4(place, 1);
}`;

export const LAND_COLOURS = `${HEAD}
in vec3 place;
${LIGHT}
${MAP}
${MARKS}
uniform vec3 grass, grass2, sand, rock, floorStone;
uniform float squares;
out vec4 colour;
void main() {
  vec2 p = place.xz, e = vec2(.03, 0);
  vec4 here = groundAt(p), cell = cellAt(p);
  if (here.x < ${float(WATER - 0.055)}) discard;
  int kind = int(cell.x + .5);
  vec2 at = floor(p + size * .5), q = fract(p + size * .5) - .5;
  float dark = mod(at.x + at.y, 2.), fine = max(fwidth(p.x), fwidth(p.y));
  float wide = noise(vec3(p * 2.3, 1.)), small = noise(vec3(p * 19., 2.)), tiny = noise(vec3(p * 71., 3.));
  vec3 n = normalize(vec3(groundAt(p - e.xy).x - groundAt(p + e.xy).x, 2. * e.x, groundAt(p - e.yx).x - groundAt(p + e.yx).x));
  // Meadow in the two tones of a chessboard, sand along the coast.
  float even = clamp(.5 + (dark - .5) * squares, 0., 1.);
  vec3 base = mix(grass, grass2, even) * (.82 + .24 * wide + .22 * small) * (.86 + .28 * tiny);
  vec3 beach = sand * mix(1.05, .84, even) * (.88 + .16 * small + .12 * tiny);
  float dry = smoothstep(.1, .17, here.z + .05 * (small - .5) + .03 * (wide - .5));
  if (kind == ${GROUND.island}) dry *= .55 * smoothstep(.3, .5, wide + here.z);
  base = mix(beach, base, dry);
  // Wet sand is darker.
  base *= mix(.52, 1., smoothstep(${float(WATER)}, ${float(WATER * 0.45)}, here.x + .01 * small));
  float bump = .25;
  if (kind == ${GROUND.castle}) {
    vec2 tile = fract(q * 3. + .5) - .5;
    vec2 number = floor(q * 3. + .5) + at * 3.;
    float joint = smoothstep(.5, .455, max(abs(tile.x), abs(tile.y)));
    vec3 paved = floorStone * mix(1.12, .62, even) * (.86 + .24 * hash(vec3(number, 5.)) + .16 * (small - .5)) * mix(.5, 1., joint);
    base = mix(base, paved, smoothstep(.02, .06, here.z));
    bump = .1;
  } else if (kind == ${GROUND.mountain}) base = mix(base, rock * (.6 + .6 * small), .75 * smoothstep(.0, .12, here.z));
  base = mix(base, vec3(.02, .016, .013) * (.6 + small), cell.w * smoothstep(.55, .28, length(q) + .3 * (small - .5)));
  // The lines between the cells.
  float line = smoothstep(fine + .012, .004, .5 - max(abs(q.x), abs(q.y)));
  base *= 1. - .28 * line;
  base = walled(marked(base, p, int(cell.z + .5), 1.), p, 1.);
  n = normalize(n + bump * vec3(noise(vec3(p * 38., 7.)) - .5, 0, noise(vec3(p * 38., 9.)) - .5));
  float seen = lit(place + vec3(0, .012, 0), .0042);
  Surface s = Surface(base, n, 0., 0., 0.);
  colour = vec4(misty(shown(shine(s, normalize(eye - place), here.y * beside(p, cell.y), seen)), place, cell.z > .5 ? CLEAR : 0.), 1);
}`;

/* Water */

export const WATER_POINTS = `${HEAD}
in vec2 corner;
uniform mat4 camera;
uniform float time;
uniform vec2 size;
${SWELL}
out vec3 place;
void main() {
  vec2 rim = smoothstep(vec2(0), vec2(.35), size * .5 - abs(corner));
  place = vec3(corner.x, ${float(WATER)} + swellAt(corner) * rim.x * rim.y, corner.y);
  gl_Position = camera * vec4(place, 1);
}`;

export const WATER_COLOURS = `${HEAD}
in vec3 place;
${LIGHT}
${MAP}
${MARKS}
uniform sampler2D ripple;
uniform vec3 swallow, deep, foam, sand, rock;
uniform float rough, glitter, lace, squares;
/** Ships: the place, and the way they look, as long as they are. */
uniform vec4 hulls[${MOST.hulls}];
/** The kraken under water: its place, how dark its shadow is, and how it lies. */
uniform vec4 beast;
out vec4 colour;
void main() {
  vec2 p = place.xz;
  vec3 v = normalize(eye - place);
  float t = time;
  vec4 a = texture(ripple, p * .21 + vec2(.011, .017) * t), b = texture(ripple, p * .37 + vec2(-.019, .009) * t + .37), c4 = texture(ripple, p * 1.13 + vec2(.03, -.041) * t);
  vec2 slope = (a.xy - .5) * 1.1 + (b.xy - .5) * .9 + (c4.xy - .5) * .55;
  vec3 n = normalize(vec3(-slope.x * rough, 1., -slope.y * rough));
  vec4 here = groundAt(p), cell = cellAt(p);
  // The bed, bent aside by the water.
  float down = max(${float(WATER)} - here.x, 0.);
  vec3 into = refract(-v, n, .75);
  vec2 bed = p + into.xz / max(-into.y, .3) * down;
  vec4 below = groundAt(bed);
  down = max(${float(WATER)} - below.x, 0.);
  bed = p + into.xz / max(-into.y, .3) * down;
  float far = down * (1. / max(-into.y, .3) + 1.1);
  float seen = lit(place + vec3(0, .01, 0), .0045);
  // Light that the waves gather on the bed.
  float web = 1. - abs(texture(ripple, bed * .55 + vec2(.02, .013) * t).z - texture(ripple, bed * .55 + vec2(-.017, .021) * t + .31).z) * 3.4;
  web = pow(max(web, 0.), 9.) * smoothstep(.75, .08, down) * smoothstep(.35, .75, sun.y);
  float grains = noise(vec3(bed * 23., 4.));
  float even = clamp(.5 + (mod(floor(p.x + size.x * .5) + floor(p.y + size.y * .5), 2.) - .5) * squares, 0., 1.);
  vec3 floorTone = mix(sand, rock, smoothstep(.25, .75, noise(vec3(bed * 1.7, 8.)) * .6 + down * .55)) * (.75 + .4 * grains);
  vec3 lightBelow = sunlight * sun.y * (.35 + .65 * seen) * (.7 + 1.5 * web) + sky;
  vec3 through = exp(-swallow * far);
  vec3 body = deep * (sunlight * .16 * (.4 + .6 * seen) + sky * .9) * mix(1.3, .76, even);
  vec3 c = floorTone * lightBelow * through * mix(1.1, .84, even) + body * (1. - through);
  // The squares go on over the sea, like the lines of a chart.
  vec2 q = fract(p + size * .5) - .5;
  float fine = max(fwidth(p.x), fwidth(p.y));
  c = mix(c, c * 1.35 + vec3(.012), .5 * smoothstep(fine + .012, .004, .5 - max(abs(q.x), abs(q.y))));
  if (beast.z > 0.) {
    vec2 off = p - beast.xy;
    float r = length(off), a = atan(off.y, off.x) + beast.w;
    float arm = .5 + .5 * cos(a * 7. + 1.1 * sin(r * 4.5 - t * 1.2));
    float dark = max(smoothstep(.5, .28, r + .1 * sin(a * 2. + t * .7)), smoothstep(.25, .8, arm) * smoothstep(1.35, .5, r));
    c = mix(c, vec3(.012, .004, .016), .82 * beast.z * dark);
  }
  int marks = int(cell.z + .5);
  if (marks != 0) c = marked(c, p, marks, .9);
  c = walled(c, p, .9);
  c *= beside(p, 0.);
  // What it mirrors: the sky, and the sun on every small wave.
  vec3 ray = reflect(-v, n);
  float edge = .025 + .975 * pow(1. - max(dot(n, v), 0.), 5.);
  vec3 above = mix(mirror, sky, smoothstep(.1, .8, ray.y));
  c = mix(c, above, edge * here.y);
  vec3 sharp = normalize(vec3(-slope.x * (rough + .5) - (c4.x - .5) * .8, 1., -slope.y * (rough + .5) - (c4.y - .5) * .8));
  float spark = pow(max(dot(reflect(-v, sharp), sun), 0.), 90.);
  c += sunlight * glitter * seen * (spark * .55 + .05 * pow(max(dot(reflect(-v, n), sun), 0.), 9.));
  // Foam: a seam at the coast, and lines that come in from the sea.
  float net = c4.w * .55 + texture(ripple, p * .62 + slope * .05 + vec2(.008, -.006) * t).w * .45;
  float coast = here.w + .035 * (a.z - .5) + .05 * (noise(vec3(p * 4., 1.)) - .5);
  float seam = smoothstep(.075 + .025 * sin(t * 1.3 + p.x * 2. + p.y * 1.4), .0, coast);
  float white = seam * smoothstep(.12, .5, net + seam * .35);
  for (int i = 0; i < 2; i++) {
    float turn = fract(t * .085 + float(i) * .5 + .22 * noise(vec3(p * .8, 3.)));
    float at = mix(.46, .03, turn), wide = mix(.03, .1, turn);
    float ring = smoothstep(wide, 0., abs(coast - at)) * smoothstep(0., .35, turn) * smoothstep(1., .7, turn);
    // It breaks into pieces: here and there nothing of it is left.
    float whole = smoothstep(.42, .66, noise(vec3(p * 1.7 + float(i) * 9., t * .06)));
    white = max(white, ring * whole * smoothstep(.45, .78, net + ring * .14) * .7);
  }
  // Around the hulls, and behind those that sail.
  for (int i = 0; i < ${MOST.hulls}; i++) {
    float span = length(hulls[i].zw);
    if (span < .01) continue;
    vec2 way = hulls[i].zw / span, off = p - hulls[i].xy;
    vec2 local = vec2(dot(off, way), dot(off, vec2(-way.y, way.x)));
    float hull = length(vec2(local.x * .5, local.y)) - .2;
    // Of a ship that dissolves in the fog the foam goes too.
    float ring = smoothstep(.11, 0., abs(hull - .03)) * smoothstep(0., .3, span);
    float wake = (span - 1.) * smoothstep(.0, -.3, local.x) * smoothstep(-1.9, -.4, local.x) * smoothstep(.07, .0, abs(abs(local.y) - .1 + local.x * .16) - .02);
    white = max(white, max(ring * smoothstep(.4, .7, net + ring * .2), clamp(wake, 0., 1.) * smoothstep(.45, .8, net + .06)) * .9);
    c *= 1. - .45 * smoothstep(.16, -.05, hull) * smoothstep(0., .3, span);
  }
  // A few white caps out at sea.
  white = max(white, smoothstep(.74, .83, a.z + .16 * (b.z - .5)) * smoothstep(.5, .8, net) * smoothstep(.4, .9, here.w) * .7);
  white = clamp(white * lace, 0., 1.);
  Surface s = Surface(foam, normalize(vec3(-slope.x, 1.6, -slope.y)), 0., 0., .3);
  c = mix(c, shine(s, v, here.y, seen), white * .92);
  colour = vec4(misty(shown(c), place, marks != 0 ? CLEAR : 0.), 1);
}`;

/* The frame and the table */

export const FRAME_POINTS = `${HEAD}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`;

export const FRAME_COLOURS = `${HEAD}
in vec3 place, facing;
${LIGHT}
uniform vec3 frame, frame2, inlay;
uniform sampler2D letters;
out vec4 colour;
/** The picture has eight letters and numbers in a row, and eight rows. */
float letter(vec2 q, float number) {
  vec2 at = q / .27 + .5;
  if (min(at.x, at.y) < 0. || max(at.x, at.y) > 1.) return 0.;
  return texture(letters, (vec2(mod(number, 8.), floor(number / 8.)) + at) / 8.).r;
}
void main() {
  vec2 p = place.xz, side = abs(p), half_ = size * .5;
  float rough, over = max(side.x - half_.x, side.y - half_.y), fine = max(fwidth(p.x), fwidth(p.y));
  bool across = side.x - half_.x > side.y - half_.y;
  float grain = plank((across ? vec3(place.x, place.z, place.y) : vec3(place.z, place.x, place.y)) + 3., rough);
  vec3 n = normalize(facing), v = normalize(eye - place);
  Surface s = Surface(mix(frame, frame2, grain), n, .85 - .25 * rough, 0., 0.);
  if (n.y > .9) {
    float band = max(smoothstep(fine, 0., abs(over - .07) - .011), smoothstep(fine, 0., abs(over - .385) - .006));
    vec2 q = across ? vec2(p.x, fract(p.y + half_.y) - .5) : vec2(fract(p.x + half_.x) - .5, p.y);
    float ink = 0.;
    if (!across && side.x < half_.x) ink = letter(vec2(q.x, p.y - sign(p.y) * (half_.y + .23)) * sign(p.y), floor(p.x + half_.x));
    if (across && side.y < half_.y) ink = letter(vec2(p.x + -sign(p.x) * (half_.x + .23), q.y) * -sign(p.x), size.x + size.y - 1. - floor(p.y + half_.y));
    s.base = mix(s.base, inlay, max(band, ink * .85));
    s.metal = band * .85;
  }
  float seen = dot(n, sun) > 0. ? lit(place + n * .02, .0045) : 0.;
  // The inner wall stands in the water.
  float open = place.y < ${float(WATER + 0.03)} && over < .02 ? .5 : 1.;
  colour = vec4(shown(shine(s, v, open, seen)), 1);
}`;

export const TABLE_POINTS = `${HEAD}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 1, 1);
}`;

export const TABLE_COLOURS = `${HEAD}
in vec2 at;
${LIGHT}
uniform vec3 table, table2, corners[3];
uniform vec2 edge;
uniform float below;
out vec4 colour;
void main() {
  // Where the line of sight meets the table; the eye never looks up.
  vec3 way = corners[0] + corners[1] * at.x + corners[2] * at.y;
  vec2 p = eye.xz + way.xz * (below - eye.y) / min(way.y, -.02);
  float half_ = max(edge.x, edge.y), far = length(p) / (half_ * 2.3);
  vec3 base = mix(table, table2, smoothstep(.25, 1.35, far + .1 * dot(normalize(sun.xz), -p) / half_));
  base *= .93 + .14 * noise(vec3(p * vec2(70., 70.), 1.));
  // The shadow of the board: soft right beside it, longer away from the sun.
  vec2 q = abs(p) - edge, away = abs(p + sun.xz / sun.y * .32) - edge;
  float near_ = length(max(q, 0.)) + min(max(q.x, q.y), 0.), slant = length(max(away, 0.)) + min(max(away.x, away.y), 0.);
  base *= (1. - .72 * exp(-max(near_, 0.) * 3.2)) * (1. - .5 * smoothstep(.55, -.25, slant));
  colour = vec4(shown(base * 2.6), 1);
}`;

/* Clouds */

/** How high the clouds over the hidden cells go, and where the wisps over the haze begin. */
const TOP = 1.02;
const WISPS = 0.34;

export const SCREEN_POINTS = `${HEAD}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 0, 1);
}`;

/** How far away something is, along the axis of the eye. */
const FAR = `
uniform sampler2D depths;
/** The nearest and the farthest distance that is drawn. */
uniform vec2 range;
float farAt(vec2 uv) {
  float z = 2. * textureLod(depths, uv, 0.).r - 1.;
  return 2. * range.x * range.y / (range.y + range.x - z * (range.y - range.x));
}`;

/** Clouds over all hidden cells, from the eye to what stands there. It is drawn small and laid over the picture afterwards. */
export const CLOUD_COLOURS = `${HEAD}
in vec2 at;
${LOOK}
${FAR}
${HAZE}
/** 1 while haze is torn up somewhere. */
uniform float rolls;
uniform vec3 cloud, cloudShade, corners[3];
out vec4 colour;
/** Where wisps are: the same at every height. */
float lumpAt(vec2 p) { return textureLod(billow, vec3(p.x * .075 + p.y * .045 + time * .004, .37, p.y * .19 - p.x * .06 + time * .003), 0.).r; }
/** A few wisps that drift over the haze, only where it is thick: their edges are frayed, and they hide little. */
float wisps(vec3 p, float hidden) {
  float deep = smoothstep(.6, 1., hidden);
  if (deep <= 0.) return 0.;
  float wisp = smoothstep(.62, .82, lumpAt(p.xz)) * deep;
  if (wisp <= 0.) return 0.;
  float small = textureLod(billow, vec3(p.x * .42 + p.z * .2, p.y * .9, p.z * .8 - p.x * .25) + time * vec3(.02, -.004, .012), 0.).r;
  float middle = ${float((TOP + WISPS) / 2)}, half_ = ${float((TOP - WISPS) / 2)};
  return .3 * clamp(wisp * 1.35 - abs(p.y - middle) / half_ + (small - .6) * 2.6, 0., 1.);
}
/** Haze that somebody walks into gathers and rolls away over the ground, higher where it is torn the most. */
float rolling(vec3 p, vec4 v) {
  if (v.y <= .02) return 0.;
  vec3 q = p - vec3(v.z, 0., v.w);
  float lump = lumpOf(q, .9), small = lumpOf(q + vec3(0., -time * .1, 0.), 3.1);
  float high = v.y * (1.15 * lump - .05);
  return .24 * clamp((high - p.y) * 2.1 + (small - .75) * 1.1, 0., 1.) * smoothstep(.02, .35, v.y) * smoothstep(0., .3, v.x);
}
float thick(vec3 p) {
  if (haze.w > .5) {
    vec4 v = hazeAt(p.xz);
    return max(wisps(p, v.x), rolls > .5 ? rolling(p, v) : 0.);
  }
  float hidden = textureLod(veil, p.xz / size + .5, 0.).r;
  if (hidden <= .02) return 0.;
  vec3 drift = vec3(time * .021, time * -.004, time * .012);
  float big = textureLod(billow, p * vec3(.31, .4, .31) + drift, 0.).r;
  float cover = smoothstep(.3, .98, hidden + .5 * (big - .62));
  if (cover <= 0.) return 0.;
  float small = textureLod(billow, p * vec3(1.05, 1.2, 1.05) + drift * 2.3 + .4, 0.).r;
  // Towards the frame the clouds get lower, like a cushion.
  float rim = min(size.x * .5 - abs(p.x), size.y * .5 - abs(p.z));
  float high = cover * (.3 + 1.02 * big) * mix(.42, 1., smoothstep(0., .6, rim));
  return clamp((high - p.y - .12) * 3.4 + (small - .55) * 1.7, 0., 1.) * smoothstep(0., .35, cover);
}
void main() {
  vec3 way = corners[0] + corners[1] * at.x + corners[2] * at.y;
  way += vec3(lessThan(abs(way), vec3(1e-5))) * 1e-5;
  vec3 low = vec3(-size.x * .5, haze.w > .5 && rolls < .5 ? ${float(WISPS)} : ${float(WATER - 0.02)}, -size.y * .5), high = vec3(size.x * .5, ${float(TOP)}, size.y * .5);
  vec3 one = (low - eye) / way, two = (high - eye) / way, near_ = min(one, two), far_ = max(one, two);
  float first = max(max(near_.x, near_.y), near_.z), last = min(min(far_.x, far_.y), far_.z), stands = farAt(at * .5 + .5);
  bool falls = haze.w < .5 && last < stands && far_.y <= min(far_.x, far_.z);
  last = min(last, stands);
  colour = vec4(0);
  if (last <= first) return;
  if (haze.w > .5) {
    // Wisps are rare: most rays meet none, and a few looks at the big lumps on the way tell so.
    vec2 from = (eye + way * first).xz, to = (eye + way * last).xz;
    float most = 0., looks = clamp(ceil(length(to - from) / .5), 2., 12.);
    for (float i = 0.; i <= looks; i++) {
      vec2 look = mix(from, to, i / looks);
      most = max(most, max(lumpAt(look), rolls * step(.02, textureLod(veil, look / size + .5, 0.).g)));
    }
    if (most < .58) return;
  }
  const float STEPS = 26.;
  float long_ = length(way), count = clamp(ceil((last - first) * long_ / .1), 1., STEPS), stride = (last - first) / count, left = 1.;
  float start = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  vec3 sum = vec3(0);
  for (float i = 0.; i < count; i++) {
    vec3 p = eye + way * (first + stride * (i + start));
    float d = thick(p);
    if (d <= .01) continue;
    float lit_ = clamp(1.1 - thick(p + sun * .16) * .75 - thick(p + sun * .42) * .4, 0., 1.);
    vec3 tone = mix(cloudShade, cloud, lit_ * (.45 + .55 * smoothstep(-.1, .75, p.y)));
    float hides = 1. - exp(-d * stride * long_ * 15.);
    sum += tone * hides * left;
    left *= 1. - hides;
    if (left < .02) break;
  }
  if (falls && left > 0.) {
    // Nothing shines through where all is hidden: the land below is not known.
    float whole = smoothstep(.8, .95, textureLod(veil, (eye + way * last).xz / size + .5, 0.).r);
    sum += cloudShade * left * whole;
    left *= 1. - whole;
  }
  float all = 1. - left;
  if (all < .004) return;
  vec3 c = sum / all * 1.02;
  c *= exposure;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) * all, all);
}`;

/** The picture with the clouds over it. Every point takes those clouds beside it that end at the same distance. */
export const WHOLE_COLOURS = `${HEAD}
in vec2 at;
${FAR}
uniform sampler2D colours, clouds;
/** Points of the picture of the clouds; 0 when there are none. */
uniform vec2 coarse;
out vec4 colour;
void main() {
  vec2 uv = at * .5 + .5;
  vec3 c = textureLod(colours, uv, 0.).rgb;
  vec2 spot = uv * coarse - .5, corner = floor(spot), part = spot - corner;
  bool any_ = false;
  // Mostly there is no cloud at all near a point: then nothing has to be weighed.
  if (coarse.x > 0.) for (int i = 0; i < 4; i++) any_ = any_ || textureLod(clouds, (corner + vec2(i & 1, i >> 1) * 2.) / coarse, 0.).a > 0.;
  if (any_) {
    float here = farAt(uv), all = 0.;
    vec4 sum = vec4(0);
    for (int y = -1; y <= 2; y++) {
      for (int x = -1; x <= 2; x++) {
        vec2 off = vec2(x, y) - part, q = (corner + vec2(x, y) + .5) / coarse;
        float weight = exp(-dot(off, off) * .9) / (.03 + abs(farAt(q) - here));
        sum += textureLod(clouds, q, 0.) * weight;
        all += weight;
      }
    }
    sum /= all;
    c = c * (1. - sum.a) + sum.rgb;
  }
  colour = vec4(c, 1);
}`;

/* Dust and spray */

export const PUFF_POINTS = `${HEAD}
in vec2 corner;
/** The place and the size. */
in vec4 spot;
/** Its colour, and how much it hides. */
in vec4 tone;
uniform mat4 camera;
uniform vec3 across, over;
out vec2 at;
flat out vec4 own;
void main() {
  at = corner;
  own = tone;
  gl_Position = camera * vec4(spot.xyz + (across * corner.x + over * corner.y) * spot.w, 1);
}`;

export const PUFF_COLOURS = `${HEAD}
in vec2 at;
flat in vec4 own;
out vec4 colour;
void main() {
  float far = length(at);
  float hides = own.a * smoothstep(1., .25, far);
  if (hides < .004) discard;
  colour = vec4(own.rgb * (1. - .25 * (at.x - at.y) * .5) * hides, hides);
}`;
