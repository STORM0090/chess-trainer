import { SKIN_CODE } from './skins.ts';

// What the graphics chip runs. The picture is a small photo studio: a table that turns with the
// piece, a large soft light at the front left, a narrow one at the right and one behind.

/** Both passes place the points alike: turned with the table, then seen from the camera or the light. */
export const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
`;

/** Where the key light comes from: the front left, high. */
export const KEY = [-0.5185, 0.7259, 0.4518] as const;
const KEY_CODE = `const vec3 KEY = vec3(${KEY.join()});`;

export const PIECE_POINTS = `${HEAD}
in vec3 at, up;
/** How much light arrives, and twice the number of the stuff. */
in float light;
uniform mat4 camera;
uniform mat3 turn;
uniform float middle;
out vec3 wood, place, facing, straight;
out float open;
flat out int stuff;
void main() {
  wood = at;
  place = turn * (at - vec3(0, middle, 0));
  straight = up;
  facing = turn * up;
  stuff = int(light * .5 + .25);
  open = light - 2. * float(stuff);
  gl_Position = camera * vec4(place, 1);
}`;

export const SHADOW_COLOURS = `${HEAD}
void main() {}`;

/** How much of the key light arrives: 16 looks into the depth picture, turned a little at every pixel. */
export const SHADOW = `
uniform sampler2DShadow depth;
uniform mat4 lamp;
float lit(vec3 p, float soft) {
  vec3 q = (lamp * vec4(p, 1)).xyz * .5 + .5;
  float spin = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), sum = 0.;
  for (int i = 0; i < 16; i++) {
    float r = sqrt((float(i) + .5) / 16.) * soft, a = float(i) * 2.4 + spin;
    sum += texture(depth, vec3(q.xy + r * vec2(cos(a), sin(a)), min(q.z, 1.)));
  }
  return sum / 16.;
}`;

export const NOISE = `
float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec2 e = vec2(0, 1);
  return mix(
    mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
    mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
}`;

/** The pattern of wood; it needs the noise. */
export const PLANK = `
/** Turned from a plank: year rings round an axis outside the piece, fine fibres along it. 0 is light wood, 1 dark. */
float plank(vec3 p, out float rough) {
  vec3 bent = p + .05 * vec3(noise(p * vec3(2.5, 1.1, 2.5)), 0, noise(p.zyx * vec3(2.5, 1.3, 2.5) + 7.));
  float ring = length(bent.xz + vec2(.62, .35) + bent.y * vec2(.07, -.05)) * 17. + noise(p * vec3(5, .8, 5)) * .7;
  float blur = fwidth(ring);
  float year = fract(ring);
  float dark = smoothstep(.25, .85, year) * (1. - smoothstep(.9, 1., year));
  dark = mix(dark, .4, smoothstep(.25, 1., blur));
  vec3 thin = vec3(bent.x * 95., bent.y * 5., bent.z * 95.);
  float fine = smoothstep(1.4, .4, fwidth(thin.x) + fwidth(thin.z));
  float fibre = (noise(thin) - .5) * fine;
  float pore = smoothstep(.7, .9, noise(thin * vec3(1.7, .8, 1.7) + 31.)) * fine;
  float cloud = noise(p * vec3(3.1, 1.3, 3.1) + 11.) - .5;
  rough = pore;
  return clamp(dark * .8 + cloud * .55 + fibre * .5, 0., 1.);
}`;

/**
 * How things look in the studio: the pattern of wood, what a surface is made of, and the light on it.
 * For every picture that has shadows.
 */
export const STUDIO = `
${KEY_CODE}
${SHADOW}
${NOISE}
${PLANK}
struct Surface {
  /** What scatters light, and what mirrors it like a metal. */
  vec3 base, metal;
  /** Its direction, before the piece is turned. */
  vec3 up;
  /** How strong the clear lacquer mirrors, and how blurred the mirror of the metal is. */
  float lacquer, blur;
  /** The pattern of the wood: 0 is light, 1 is dark. */
  float grain;
};
/** The plain piece: varnished wood. */
Surface varnished(vec3 wood, vec3 early, vec3 late, float gain, vec3 up) {
  float rough;
  float grain = plank(wood, rough);
  return Surface(mix(early, late, grain) * (1. - .14 * rough) * gain, vec3(0), normalize(up), 1. - .3 * rough, .1, grain);
}
/** Under the foot of a piece. */
Surface felt(vec3 wood, vec3 up) {
  return Surface(vec3(.012, .07, .035) * (.7 + .6 * noise(wood * 160.)), vec3(0), up, 0., 1., 0.);
}
/** A soft light: a rectangle in the direction \`to\`, seen in the mirror of the surface. */
float panel(vec3 ray, vec3 to, vec2 size, float soft) {
  vec3 side = normalize(cross(vec3(0, 1, 0), to)), over = cross(to, side);
  float ahead = dot(ray, to);
  vec2 q = abs(vec2(dot(ray, side), dot(ray, over))) / max(ahead, .01) - size;
  return ahead > 0. ? smoothstep(soft, -soft, max(q.x, q.y)) : 0.;
}
vec3 studio(vec3 ray, float soft, float key) {
  vec3 room = mix(vec3(.09, .085, .08), vec3(.42, .45, .5), smoothstep(-.35, .9, ray.y));
  return room
    + vec3(8.5, 8., 7.2) * key * panel(ray, normalize(vec3(-.62, .52, .58)), vec2(.3, .42), soft)
    + vec3(2.8, 3.1, 3.5) * panel(ray, normalize(vec3(.93, .22, .22)), vec2(.1, .75), soft + .12)
    + vec3(2.6, 2.8, 3.1) * panel(ray, normalize(vec3(.35, .5, -.8)), vec2(.5, .4), soft);
}
/** The light that comes from a surface: \`n\` is its direction, \`v\` the way to the eye, \`seen\` how much of the key light reaches it. */
vec3 shine(Surface s, vec3 n, vec3 v, float open, float seen) {
  float shade = open * open * (3. - 2. * open);
  float key = max(dot(n, KEY), 0.);
  vec3 diffuse = vec3(3., 2.8, 2.55) * key * seen
    + vec3(.4, .41, .45) * max(dot(n, normalize(vec3(.85, .2, .5))), 0.) * shade
    + mix(vec3(.2, .17, .15), vec3(.53, .53, .56), .5 + .5 * n.y) * shade;
  float edge = pow(1. - max(dot(n, v), 0.), 5.);
  vec3 ray = reflect(-v, n);
  // Lacquer: a clear mirror of the room over a wide, dull one.
  float away = mix(.25, 1., smoothstep(-.3, .3, ray.y)) * shade;
  vec3 clear = studio(ray, .07, mix(.25, 1., seen)) * (.04 + .8 * edge) * away;
  vec3 dull = vec3(1., .95, .88) * pow(max(dot(n, normalize(KEY + v)), 0.), 28.) * .22 * seen;
  vec3 metal = s.metal == vec3(0) ? vec3(0) : mix(s.metal, vec3(1), edge * .6) * studio(ray, s.blur, mix(.25, 1., seen)) * mix(.3, 1., shade);
  vec3 c = s.base * diffuse + clear * s.lacquer + dull * min(s.lacquer * 1.4, 1.) + metal;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}`;

/** `look` is more shader code: the function `void adorn(inout Surface s)` changes the plain piece. */
export const pieceColours = (look = 'void adorn(inout Surface s) {}'): string => `${HEAD}
in vec3 wood, place, facing, straight;
in float open;
flat in int stuff;
uniform vec3 eye;
uniform mat3 turn;
/** The two colours of the wood, light and dark, and how strong its pattern is. */
uniform vec3 early, late;
uniform float gain;
out vec4 colour;
${STUDIO}
${look}
${SKIN_CODE}
void main() {
  Surface s = varnished(wood, early, late, gain, straight);
  vec3 toEye = normalize(eye - place);
  vec3 glow = clad(s, normalize(turn * s.up), toEye);
  adorn(s);
  if (wood.y < .0005) s = felt(wood, s.up);
  vec3 n = normalize(turn * s.up);
  float seen = dot(n, KEY) > 0. ? lit(place + normalize(facing) * .012, .014) : 0.;
  colour = vec4(min(shine(s, n, toEye, open, seen) + glow, 1.), 1);
}`;

export const TABLE_POINTS = `${HEAD}
in vec2 corner;
uniform mat4 camera;
uniform float middle, reach;
out vec3 place;
void main() {
  place = vec3(corner.x * reach, -middle, corner.y * reach);
  gl_Position = camera * vec4(place, 1);
}`;

/** The table itself is not drawn, only the shadow on it. */
export const TABLE_COLOURS = `${HEAD}
in vec3 place;
uniform float reach, foot, below;
out vec4 colour;
${SHADOW}
void main() {
  float far = length(place.xz);
  float hidden = 1. - lit(place + vec3(0, .004, 0), .01 + .035 * smoothstep(foot, reach, far));
  float close = exp(-max(far - foot, 0.) * 9.);
  float fade = 1. - smoothstep(reach * .35, reach * .95, far);
  colour = vec4(0, 0, 0, .5 * hidden * fade + .55 * close * (1. - .5 * hidden)) * below;
}`;
