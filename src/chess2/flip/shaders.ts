// What the graphics chip runs for the board that is turned over. Wood, lacquer and light are those of
// the 3D board of the trainer (piece3d/shaders.ts); the sea on the back is drawn by the shaders of the
// sea map (world/shaders.ts) as they are: they only see the room turned the other way.

import { HEAD, STUDIO } from '../../ui/piece3d/shaders.ts';

/** What the figures are made of; the number travels with every point. */
export const STUFF = { wood: 0, brass: 1, steel: 2 } as const;

/** The mood of the room, and the light that breaks out of the board. */
const ROOM = `
uniform vec3 eye;
/** The picture of the shadows covers more or less of the room; this keeps their edges equally soft. */
uniform float blur;
/** Where light breaks out, and how strongly; and its colour. */
uniform vec4 beam;
uniform vec3 beamTone;
/** How dark it is around the pool of light, its middle, and how wide it is. */
uniform vec4 pool;
vec3 shownAs(vec3 c) {
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
/** The picture of a surface with the light of the beam on it, in the mood of the room. */
vec3 staged(vec3 c, vec3 base, vec3 p, vec3 n) {
  float dark = pool.x * smoothstep(.55, 1.5, length((p.xz - pool.yz) * vec2(1., .82)) / pool.w);
  c *= 1. - .8 * dark;
  if (beam.w > 0.) {
    vec3 to = beam.xyz - p;
    float far = dot(to, to), got = beam.w * (.3 + .7 * max(dot(n, to / sqrt(far + 1e-4)), 0.)) / (.22 + far);
    c = 1. - (1. - c) * (1. - shownAs(base * beamTone * got));
  }
  return c;
}`;

/** Every shape is there once; where it is, and how it is turned, comes with each copy. */
export const FIGURE_POINTS = `${HEAD}
in vec3 at, up;
/** How much light arrives, and twice the number of the stuff. */
in float light;
/** Where the foot is, and its size. */
in vec4 spot;
/** How it is turned: a quaternion. */
in vec4 spin;
/** 1 for White; how strongly its edge glows, less than 0 in red; how hot the metal is; what is below this height is inside the board. */
in vec4 state;
uniform mat4 camera;
out vec3 wood, place, facing, straight;
out float open;
flat out int stuff;
flat out vec4 own, turn;
vec3 spun(vec3 v) { return v + 2. * cross(spin.xyz, cross(spin.xyz, v) + spin.w * v); }
void main() {
  wood = at;
  straight = up;
  facing = spun(up);
  stuff = int(light * .5 + .25);
  open = light - 2. * float(stuff);
  own = state;
  turn = spin;
  place = spun(at) * spot.w + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`;

/** The letters of the blade: seven places, one under the other. */
export const RUNES = 7;

export const FIGURE_COLOURS = `${HEAD}
in vec3 wood, place, facing, straight;
in float open;
flat in int stuff;
flat in vec4 own, turn;
/** For Black and for White: the two colours of the wood, and how strong its pattern is. */
uniform vec3 early[2], late[2];
uniform float gain[2];
/** What is written on the blade: how deep it is cut in. */
uniform sampler2D runes;
/** Where the first letter is under the foot, how high one is, half the width of a letter. */
uniform vec3 script;
out vec4 colour;
${STUDIO}
${ROOM}
vec3 spun(vec3 v) { return v + 2. * cross(turn.xyz, cross(turn.xyz, v) + turn.w * v); }
float cutAt(vec2 p) {
  vec2 q = vec2(p.x / script.z * .5 + .5, (-p.y - script.x) / (script.y * ${RUNES}.));
  return min(q.x, q.y) < 0. || max(q.x, q.y) > 1. ? 0. : texture(runes, q).r;
}
void main() {
  if (place.y < own.w) discard;
  int side = own.x > .5 ? 1 : 0;
  Surface s = varnished(wood, early[side], late[side], gain[side], straight);
  vec3 ember = vec3(0);
  if (stuff == ${STUFF.wood} && wood.y < .0005) s = felt(wood, s.up);
  if (stuff == ${STUFF.brass}) {
    float worn = noise(wood * 60.) * .5 + noise(wood * 23.) * .5, r = length(wood.xz);
    // Turned on a lathe: fine rings on the head.
    vec3 round = wood.y > .01 && r > .01 ? vec3(wood.x, 0., wood.z) / r * sin(r * 420.) * .05 * smoothstep(.5, .9, straight.y) : vec3(0);
    s = Surface(vec3(.05, .026, .006), mix(vec3(.95, .68, .3), vec3(.78, .47, .17), worn), normalize(straight + round), 0., .16, 0.);
  } else if (stuff == ${STUFF.steel}) {
    float line = noise(vec3(wood.x * 9., wood.y * 150., wood.z * 9.)), side_ = sign(wood.z);
    // The flat side is ground hollow: so it catches the light somewhere from every side.
    float hollow = abs(straight.z) > .5 ? clamp(wood.x / .14, -1., 1.) : 0.;
    s = Surface(vec3(.03), vec3(.86, .9, .97) * (.86 + .2 * line), normalize(straight + vec3(-.42 * hollow, .22 + .05 * (line - .5), 0.)), 0., .14, 0.);
    // Letters cut into the steel and filled with gold. They can be read from both sides.
    vec2 q = vec2(wood.x * side_, wood.y), e = vec2(.006, 0.);
    float deep = cutAt(q);
    if (deep > .01 && abs(straight.z) > .5) {
      vec2 slope = vec2(cutAt(q + e) - cutAt(q - e), cutAt(q + e.yx) - cutAt(q - e.yx));
      s.up = normalize(s.up + vec3(slope.x * side_, slope.y, 0.) * .8);
      s.metal = mix(s.metal, vec3(1., .66, .22), smoothstep(.25, .7, deep));
      s.base = mix(s.base, vec3(.12, .05, .008), smoothstep(.25, .7, deep));
      ember = vec3(1., .42, .06) * .75 * own.z * smoothstep(.3, .8, deep);
    }
    ember += vec3(1., .72, .35) * own.z * .35 * pow(1. - abs(straight.z), 2.);
  }
  vec3 n = normalize(spun(s.up)), v = normalize(eye - place);
  float seen = dot(n, KEY) > 0. ? lit(place + normalize(facing) * .02, .0035 * blur) : 0.;
  // Steel in the light of the slot would be nothing but white.
  vec3 c = staged(shine(s, n, v, open, seen), s.base + s.metal * (stuff == ${STUFF.steel} ? .12 : .6), place, n) + ember;
  // As on the board of the trainer: a bright edge for who is meant, a red one for a king in check.
  c = mix(c, own.y < 0. ? vec3(1., .12, .06) : vec3(1., .83, .35), abs(own.y) * (.12 + .75 * pow(1. - max(dot(n, v), 0.), 2.)));
  colour = vec4(min(c, 1.), 1);
}`;

/* The board */

/** The pattern belongs to the board, the light to the room. */
export const BOARD_POINTS = `${HEAD}
in vec3 at, up;
uniform mat4 camera, body;
out vec3 local, place, straight;
void main() {
  local = at;
  straight = up;
  place = (body * vec4(at, 1)).xyz;
  gl_Position = camera * vec4(place, 1);
}`;

export const BOARD_COLOURS = `${HEAD}
in vec3 local, place, straight;
uniform mat4 body;
/** The letters and numbers of the frame, one after the other, and 1 when Black sits in front. */
uniform sampler2D letters;
uniform float black;
/** The holes of the screws: the place, and how far each is open. */
uniform vec3 holes[4];
/** The slot of the blade: its middle, half its width, and how strongly it shines. */
uniform vec4 slot;
/** Light between the two halves of the board. */
uniform float seam;
uniform vec3 seamTone;
/** How wide the feet are that stand here: place and width. */
uniform vec3 feet[32];
out vec4 colour;
${STUDIO}
${ROOM}
float letter(vec2 q, float number) {
  vec2 at = q / .27 + .5;
  if (min(at.x, at.y) < 0. || max(at.x, at.y) > 1.) return 0.;
  return texture(letters, vec2((number + at.x) / 16., at.y)).r;
}
void main() {
  // The same boards as in board3d/shaders.ts: whoever looks from one to the other sees no change.
  vec2 p = local.xz, side = abs(p);
  float out_ = max(side.x, side.y);
  vec2 cell = floor(p + 4.);
  bool dark = mod(cell.x + cell.y, 2.) > .5, top = straight.y > .9;
  float rough;
  vec3 cut = vec3(hash(vec3(cell, 1.)), hash(vec3(cell, 2.)), hash(vec3(cell, 3.))) * 5.;
  vec3 plankAt = dark ? vec3(p.y, p.x, 0) * .8 + cut : vec3(p.x, p.y, 0) * .8 + cut;
  bool frame = out_ > 4.;
  if (frame) plankAt = (side.x > side.y ? vec3(local.x, local.z, local.y) : vec3(local.z, local.x, local.y)) + 3.;
  float grain = plank(plankAt, rough);
  vec3 base = dark ? mix(vec3(.152, .061, .023), vec3(.085, .031, .012), grain) : mix(vec3(.43, .275, .135), vec3(.31, .18, .078), grain);
  if (frame) base = mix(vec3(.075, .03, .014), vec3(.034, .0135, .0075), grain);
  Surface s = Surface(base, vec3(0), normalize(straight), .45 - .2 * rough, .12, grain);
  float fine = max(fwidth(p.x), fwidth(p.y)), open = 1.;
  vec3 glow = vec3(0);
  if (frame && top) {
    float inlay = smoothstep(fine, 0., abs(out_ - 4.045) - .012);
    s.base = mix(s.base, vec3(.5, .34, .17), inlay);
    vec2 q = side.y > side.x ? vec2(fract(p.x + 4.) - .5, p.y) : vec2(p.x, fract(p.y + 4.) - .5);
    float ink = 0.;
    if (side.x < 4. && side.y > 4.) ink = letter(vec2(q.x, p.y - sign(p.y) * 4.24) * sign(p.y), mix(cell.x, 7. - cell.x, black));
    else if (side.y < 4. && side.x > 4.) ink = letter(vec2(p.x + -sign(p.x) * 4.24, q.y) * -sign(p.x), 8. + mix(7. - cell.y, cell.y, black));
    s.base = mix(s.base, vec3(.72, .58, .38), ink);
    for (int i = 0; i < 4; i++) {
      // A hole with a brass ring around it.
      float far = length(p - holes[i].xy), r = .2 * holes[i].z;
      if (holes[i].z <= 0. || far > r + .06) continue;
      float ring = smoothstep(fine, -fine, abs(far - r - .012) - .014);
      s.metal = mix(s.metal, vec3(.92, .64, .27), ring);
      s.base = mix(s.base, vec3(.05, .026, .006), ring);
      float hole = smoothstep(fine, -fine, far - r);
      s.base *= 1. - .97 * hole;
      s.lacquer *= 1. - hole;
      open *= 1. - .8 * hole;
    }
  } else if (!frame) {
    vec2 joint = abs(fract(p + .5) - .5);
    s.base *= mix(.72, 1., smoothstep(0., fine + .008, min(joint.x, joint.y)));
    float shade = 0.;
    for (int i = 0; i < 32; i++) if (feet[i].z > 0.) shade = max(shade, exp(-max(length(p - feet[i].xy) - feet[i].z, 0.) * 13.));
    open = 1. - .55 * shade;
    if (slot.z > 0.) {
      // The slot in which the blade was: dark steel at its edge, light in it.
      vec2 q = abs(p - slot.xy) - vec2(slot.z, .055);
      float far = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
      float rim = smoothstep(fine, -fine, abs(far - .018) - .018);
      s.metal = mix(s.metal, vec3(.5, .46, .4), rim);
      s.base = mix(s.base, vec3(.02), rim);
      float inner = smoothstep(fine, -fine, far);
      s.base *= 1. - inner;
      s.lacquer *= 1. - inner;
      glow += beamTone * (inner * min(slot.w, 1.) + .22 * slot.w * exp(-max(far, 0.) * 9.));
    }
  }
  if (!top && seam > 0.) glow += seamTone * seam * (smoothstep(.05, .0, abs(local.y + .15)) + .25 * smoothstep(-.02, -.15, local.y));
  vec3 n = normalize(mat3(body) * s.up), v = normalize(eye - place);
  float seen = dot(n, KEY) > 0. ? lit(place + n * .02, .0045 * blur) : 0.;
  colour = vec4(min(staged(shine(s, n, v, open, seen), s.base + s.metal * .5, place, n) + glow, 1.), 1);
}`;

/** The body of the board for the shadows only. */
export const BODY_SHADOW_POINTS = `${HEAD}
in vec3 at;
uniform mat4 camera, body;
void main() { gl_Position = camera * body * vec4(at, 1); }`;

/* The table */

export const TABLE_POINTS = `${HEAD}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 1, 1);
}`;

/** At first only the shadow of the board is there, as in the trainer; the table comes with the story. */
export const TABLE_COLOURS = `${HEAD}
in vec2 at;
uniform vec3 corners[3], table, table2;
/** How much of the table is seen; how high it is; half of the board; how high the board hovers. */
uniform vec4 plate;
uniform float seam;
uniform vec3 seamTone;
out vec4 colour;
${STUDIO}
${ROOM}
void main() {
  vec3 way = corners[0] + corners[1] * at.x + corners[2] * at.y;
  vec2 p = eye.xz + way.xz * (plate.y - eye.y) / min(way.y, -.02);
  float half_ = plate.z;
  vec2 q = abs(p - vec2(.12, -.1)) - half_ + .25;
  float under = .55 * (1. - smoothstep(-.1, 1.35, length(max(q, 0.)) + min(max(q.x, q.y), 0.)));
  if (plate.x <= 0.) {
    if (under <= 0.) discard;
    colour = vec4(0, 0, 0, under);
    return;
  }
  float far = length(p) / (half_ * 2.3);
  vec3 base = mix(table, table2, smoothstep(.25, 1.35, far + .1 * dot(normalize(KEY.xz), -p) / half_)) * (.93 + .14 * noise(vec3(p * 70., 1.)));
  vec2 edge = abs(p) - half_;
  float beside = length(max(edge, 0.)) + min(max(edge.x, edge.y), 0.), near_ = exp(-3. * plate.w);
  vec3 at_ = vec3(p.x, plate.y, p.y);
  float seen = max(abs(p.x), abs(p.y)) < 30. ? lit(at_ + vec3(0, .012, 0), .006 * blur) : 1.;
  vec3 light = base * 2.6 * (.42 + .58 * seen) * (1. - .72 * near_ * exp(-max(beside, 0.) * 3.2));
  light += base * seamTone * seam * near_ * 9. * exp(-max(beside, 0.) * 1.1);
  vec3 c = staged(shownAs(light), base * 1.6, at_, vec3(0, 1, 0));
  colour = vec4(c * plate.x, max(plate.x, under));
}`;
