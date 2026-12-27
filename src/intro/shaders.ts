// What the graphics chip runs for the intro. One program draws every body of every scene: a soft lamp with
// shadows, light from the room, a bright edge from behind, a polish that mirrors the lamps. The picture then
// gets its glow, the blurred things right before the lens, and the window in the shape of the king.

export const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
`;

/** Every shape is there once; where it is, how it is bent and its colours come with each copy. */
export const BODY_POINTS = `${HEAD}
in vec3 at;
in vec4 up, tint, kind, feel;
/** Where the foot is, and the size. */
in vec4 spot;
/** How it is turned: a quaternion. */
in vec4 spin;
/** Longer by, bent by so many radians over a height of 1, to which side, and how much it shines by itself. */
in vec4 form;
/** The colour of its first part, and how solid it is; the colour of its second part, and how much of the dark edge it gets. */
in vec4 tone, side;
uniform mat4 camera;
/** -1 draws the mirror image under the floor. */
uniform float over;
/** The time of the waves, and how high they go; only water is drawn with it. Below 0: so much deeper the mirror image is. */
uniform vec2 swell;
out vec3 place, facing, own, flat_;
out vec4 base, make, touch_;
vec3 spun(vec3 v) { return v + 2. * cross(spin.xyz, cross(spin.xyz, v) + spin.w * v); }
void main() {
  float thin = 1. / sqrt(form.x);
  vec3 p = at * vec3(thin, form.x, thin), n = normalize(up.xyz / vec3(thin, form.x, thin));
  own = p * spot.w;
  flat_ = up.xyz;
  if (abs(form.y) > 1e-4) {
    float c = cos(form.z), s = sin(form.z), a = form.y * p.y, ca = cos(a), sa = sin(a);
    vec2 q = vec2(p.x * c - p.z * s, p.x * s + p.z * c), m = vec2(n.x * c - n.z * s, n.x * s + n.z * c);
    vec2 bow = vec2((1. - ca) / form.y + q.x * ca, sa / form.y - q.x * sa), leaned = vec2(m.x * ca + n.y * sa, n.y * ca - m.x * sa);
    p = vec3(bow.x * c + q.y * s, bow.y, q.y * c - bow.x * s);
    n = vec3(leaned.x * c + m.y * s, leaned.y, m.y * c - leaned.x * s);
  }
  place = spun(p) * spot.w + spot.xyz;
  facing = spun(n);
  if (swell.y > 0.) {
    // As in scenes/sea.ts, so that the ships know where the water is.
    vec3 a = vec3(.9 * place.x + 1.7 * swell.x, 1.3 * place.z - .5 * place.x + 2.3 * swell.x, 2.6 * place.x + 1.9 * place.z - 3.1 * swell.x);
    vec3 c = cos(a) * vec3(.09, .07, .04) * swell.y;
    place.y += dot(sin(a), vec3(.09, .07, .04)) * swell.y;
    facing = normalize(vec3(-(.9 * c.x - .5 * c.y + 2.6 * c.z), 1, -(1.3 * c.y + 1.9 * c.z)));
  }
  vec3 first = mix(tone.rgb, side.rgb, kind.z);
  base = vec4(tint.rgb * tint.rgb * first, tint.a);
  make = vec4(kind.x, kind.y + form.w, tone.a, kind.w);
  touch_ = feel;
  gl_Position = camera * vec4(place.x, place.y * over + min(swell.y, 0.), place.z, 1);
}`;

export const NOTHING = `${HEAD}
void main() {}`;

/** How a number becomes what is seen: bright light bends over instead of being cut off. */
const SHOWN = `
vec3 shownAs(vec3 c) {
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
float lot(vec2 p) { return fract(52.9829 * fract(dot(p, vec2(.06711, .00584)))); }`;

export const BODY_COLOURS = `${HEAD}
in vec3 place, facing, own, flat_;
in vec4 base, make, touch_;
uniform vec3 eye;
/** The lamp: the way to it, its colour, and how soft its shadows are. */
uniform vec3 keyWay, keyTone;
uniform float soft;
/** What comes from above and from below. */
uniform vec3 skyTone, groundTone;
/** The light from behind. */
uniform vec3 rimWay, rimTone;
/** A lamp beside the eye: it reaches only what is near, in the last number the distance at which it has lost half. */
uniform vec4 fill;
/** The air: its colour, how thick it is; where it begins, how much thicker it is near the floor, how much light the wall lets through. */
uniform vec4 haze, hazeMore;
/** The light falls through windows in the wall x = panes.x: the first corner (z, y), the size of one; how far apart they are, and how many. */
uniform vec4 panes, panesMore;
uniform sampler2DShadow depth;
uniform mat4 lamp;
uniform sampler2D grain;
uniform float over;
/** How much of a mirror the floor is; only the floor is drawn with it. */
uniform float mirror;
uniform vec2 swell;
out vec4 colour;
${SHOWN}
float lit(vec3 p, float r0) {
  vec3 q = (lamp * vec4(p, 1)).xyz * .5 + .5;
  if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) return 1.;
  float turn = 6.2832 * lot(gl_FragCoord.xy), sum = 0.;
  for (int i = 0; i < 9; i++) {
    float r = sqrt((float(i) + .5) / 9.) * r0, a = float(i) * 2.4 + turn;
    sum += texture(depth, vec3(q.xy + r * vec2(cos(a), sin(a)), min(q.z, 1.)));
  }
  return sum / 9.;
}
/** How much of the sun comes through the windows to a point. */
float through(vec3 p) {
  if (panesMore.z == 0.) return 1.;
  float far = (panes.x - p.x) / keyWay.x;
  if (far < 0.) return 1.;
  vec2 q = vec2(p.z + keyWay.z * far, p.y + keyWay.y * far) - panes.yz;
  q.x = mod(q.x + (panesMore.x - panes.w) * .5, panesMore.x) - (panesMore.x - panes.w) * .5;
  float blur = .012 + .02 * far, w = panes.w, h = panesMore.y;
  vec2 in_ = smoothstep(vec2(-blur), vec2(blur), q) * smoothstep(vec2(-blur), vec2(blur), vec2(w, h) - q);
  // The bars of the window: two panes across, several up.
  vec2 bar = abs(fract(vec2(q.x / w * 2., q.y / h * panesMore.w) + .5) - .5) * vec2(w * .5, h / panesMore.w);
  vec2 free = smoothstep(vec2(.022 - blur), vec2(.022 + blur), bar);
  return mix(hazeMore.z, 1., in_.x * in_.y * free.x * free.y);
}
/** A soft lamp as a rectangle, seen in the mirror of a surface. */
float panel(vec3 ray, vec3 to, vec2 size, float blur) {
  vec3 across = normalize(cross(vec3(0, 1, 0), to)), upward = cross(to, across);
  float ahead = dot(ray, to);
  vec2 q = abs(vec2(dot(ray, across), dot(ray, upward))) / max(ahead, .01) - size;
  return ahead > 0. ? smoothstep(blur, -blur, max(q.x, q.y)) : 0.;
}
void main() {
  if (over < 0. && place.y < 0.) discard;
  vec3 n = normalize(facing);
  if (swell.y > 0.) {
    // Small ripples; far away they would only flicker.
    vec2 q = place.xz * .11;
    vec3 r = texture(grain, q + swell.x * vec2(.03, .021)).rgb + texture(grain, q.yx * 1.7 - swell.x * vec2(.024, .033)).rgb - 1.;
    n = normalize(n + vec3(r.b, 0, r.r) * .55 / (1. + .04 * length(eye - place)));
  }
  vec3 v = normalize(eye - vec3(place.x, place.y * over, place.z));
  if (over < 0.) v = normalize(vec3(eye.x, -eye.y, eye.z) - place);
  float open = base.a, gloss = make.x, skin = make.w;
  vec3 stuff = base.rgb;
  if (touch_.x > 0.) {
    // Wood has long fibres, plaster is only a little uneven.
    vec3 a = abs(flat_);
    vec2 q = a.y > max(a.x, a.z) ? own.xz : a.x > a.z ? own.zy : own.xy;
    vec4 g = texture(grain, touch_.y > .5 ? q.yx * vec2(.22, 2.6) : q * .55);
    float line = touch_.y > .5 ? g.g * 1.3 - .65 + (g.b - .5) * .5 : (g.r - .5) * .7 + (g.b - .5) * .7;
    stuff *= max(1. + touch_.x * line, 0.);
    gloss *= 1. - .45 * touch_.x * g.r;
  }
  float turned_ = dot(n, keyWay);
  float seen = turned_ > -.35 ? lit(place + n * .012 + keyWay * .008, soft) * through(place) : 0.;
  float hard = max(turned_, 0.), wrap = smoothstep(-.4, 1., turned_);
  // Light goes a little way into the skin of the king and comes out warmer.
  vec3 into = mix(vec3(hard), vec3(wrap) * vec3(1., .86, .74) + hard * vec3(0., .12, .2), skin * .75);
  float behind = max(dot(n, rimWay), 0.), edge = 1. - max(dot(n, v), 0.);
  vec3 room = mix(groundTone, skyTone, n.y * .5 + .5) * open;
  float far = length(eye - place);
  room += fill.rgb * max(dot(n, v), 0.) / (1. + pow(far / fill.w, 2.));
  vec3 c = stuff * (keyTone * into * seen + room + rimTone * behind * .35 * open);
  // A bright line where the light from behind goes over the edge.
  c += rimTone * (.12 + stuff) * pow(edge, 2.4) * smoothstep(-.3, .45, dot(n, rimWay)) * 2. * open;
  if (gloss > 0.) {
    vec3 ray = reflect(-v, n);
    float mirrored = .035 + .9 * pow(edge, 5.);
    vec3 around = mix(groundTone, skyTone, smoothstep(-.35, .75, ray.y)) * 1.3;
    around += keyTone * 9. * panel(ray, keyWay, vec2(.1, .42), .07) * mix(.12, 1., seen);
    around += rimTone * 4. * panel(ray, rimWay, vec2(.16, .9), .16);
    c += around * mirrored * gloss * mix(.35, 1., open);
  }
  c = mix(c, stuff * 3.2 + vec3(.02), clamp(make.y, 0., 1.)) + stuff * max(make.y - 1., 0.) * 3.;
  float air = 1. - exp(-haze.a * max(far - hazeMore.x, 0.) * (1. + hazeMore.y * exp(-max(place.y, 0.) * 1.4)));
  c = mix(c, haze.rgb, air * (1. - .7 * clamp(make.y, 0., 1.)));
  float solid = make.z;
  if (mirror > 0.) solid *= 1. - mirror * (.35 + .65 * pow(edge, 3.)) * (.6 + .4 * gloss);
  // The last channel says how much of this place glows: only lamps, letters of light and wet edges do.
  float glow = clamp(make.y, 0., 1.);
  vec3 shown = shownAs(c) + (lot(gl_FragCoord.yx) - .5) / 160.;
  colour = vec4(shown * solid, mirror > 0. ? solid : solid * mix(.0, 1., glow));
}`;

/* What is behind everything */

export const FULL_POINTS = `${HEAD}
in vec2 corner;
out vec2 at;
void main() {
  at = corner * .5 + .5;
  gl_Position = vec4(corner, 1, 1);
}`;

export const BACK_COLOURS = `${HEAD}
in vec2 at;
/** The way through the middle of the picture, and how it changes to the right and upwards. */
uniform vec3 ahead, rightward, upward;
uniform vec3 high, middle, low;
/** The way to the sun, its size; its colour, and how much its halo shines. */
uniform vec4 sun, sunTone;
/** Where the horizon is, and how soft. */
uniform vec2 rim;
/** -1: as the water shows it. */
uniform float over;
out vec4 colour;
${SHOWN}
void main() {
  vec3 way = normalize(ahead + rightward * (at.x * 2. - 1.) + upward * (at.y * 2. - 1.));
  way.y *= over;
  float h = way.y - rim.x;
  vec3 c = h > 0. ? mix(middle, high, pow(smoothstep(0., .9, h), .7)) : mix(middle, low, smoothstep(0., rim.y, -h));
  float near = dot(way, sun.xyz), glow = 0.;
  if (sun.w > 0.) {
    float disc = smoothstep(sun.w * .985, sun.w * .965, acos(clamp(near, -1., 1.)));
    c = mix(c + sunTone.rgb * sunTone.a * pow(max(near, 0.), 14.) * .35, sunTone.rgb, disc);
    glow = disc * .35;
  }
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) / 128., glow);
}`;

/* Light in the air: dust, beams, sparks */

export const GLOW_POINTS = `${HEAD}
in vec2 corner;
in vec4 spot, tone, way;
uniform mat4 camera;
uniform vec3 eye, across, upwards;
out vec2 at;
out vec4 tint;
flat out float kind;
void main() {
  at = corner;
  tint = tone;
  kind = way.w;
  vec3 p;
  if (dot(way.xyz, way.xyz) > 0.) {
    // Long ones lie along their way and turn their flat side to the eye.
    vec3 middle = spot.xyz + way.xyz * (corner.y * .5 + .5);
    vec3 side = normalize(cross(way.xyz, eye - middle));
    p = middle + side * corner.x * spot.w;
  } else p = spot.xyz + (across * corner.x + upwards * corner.y) * spot.w;
  gl_Position = camera * vec4(p, 1);
}`;

export const GLOW_COLOURS = `${HEAD}
in vec2 at;
in vec4 tint;
flat in float kind;
uniform sampler2D grain;
out vec4 colour;
void main() {
  float r = length(at), a;
  if (kind < .5) a = pow(max(1. - r, 0.), 2.);
  else if (kind < 1.5) a = smoothstep(.12, 0., abs(r - .86)) * step(r, 1.);
  // A beam: soft at its sides, weaker towards its end.
  else if (kind < 2.5) a = pow(max(1. - abs(at.x), 0.), 1.4) * smoothstep(1., -1., at.y) * smoothstep(-1., -.8, at.y) * (.75 + .5 * texture(grain, vec2(at.x * .3 + tint.r, at.y * .06)).b);
  // A spark or a streak: a hard core, pointed at both ends.
  else if (kind < 3.5) a = smoothstep(1., .2, abs(at.x) / max(1. - at.y * at.y, .02));
  // A star with four long points.
  else if (kind < 4.5) {
    vec2 q = abs(at);
    a = pow(max(1. - r, 0.), 5.) * 1.5 + max(0., 1. - q.x * 26. / max(1. - q.y, .03)) * (1. - q.y) + max(0., 1. - q.y * 26. / max(1. - q.x, .03)) * (1. - q.x);
  }
  // Dust and smoke: a ball with an uneven edge that takes light away.
  else {
    float n = texture(grain, at * .22 + tint.rg * 3.).b;
    a = smoothstep(1., .25, r + (n - .5) * .9);
  }
  a = clamp(a, 0., 1.6);
  colour = kind > 4.5 ? vec4(tint.rgb * a * tint.a, a * tint.a) : vec4(tint.rgb * a, 0.);
  if (kind < 4.5) colour.a = 0.;
}`;

/* Glow and blur: smaller and smaller, and back */

export const SMALLER_COLOURS = `${HEAD}
in vec2 at;
uniform sampler2D from;
/** The part of the picture that is used, and one of its points. */
uniform vec2 share, dot_;
/** 1: the first step takes only what glows. */
uniform float first;
out vec4 colour;
void main() {
  vec2 q = at * share, low = dot_ * .75, high = share - dot_ * .75;
  vec4 sum = vec4(0);
  for (int i = 0; i < 4; i++) {
    vec4 c = texture(from, clamp(q + dot_ * (vec2(i & 1, i >> 1) * 2. - 1.), low, high));
    if (first > .5) {
      float bright = max(c.r, max(c.g, c.b));
      c.rgb *= max(c.a, .55 * smoothstep(.86, 1., bright));
    }
    sum += c;
  }
  colour = sum * .25;
}`;

export const LARGER_COLOURS = `${HEAD}
in vec2 at;
uniform sampler2D from, own;
uniform vec2 share, dot_, ownShare;
/** How much of its own picture this step keeps. */
uniform float keep;
out vec4 colour;
void main() {
  vec2 q = at * share, low = dot_ * .5, high = share - dot_ * .5;
  vec4 sum = texture(from, clamp(q, low, high)) * 4.;
  for (int i = 0; i < 4; i++) {
    vec2 s = vec2(i & 1, i >> 1) * 2. - 1.;
    sum += texture(from, clamp(q + s * dot_, low, high)) * 2.;
    sum += texture(from, clamp(q + (i < 2 ? vec2(s.x, 0.) : vec2(0., s.x)) * dot_ * 1.5, low, high));
  }
  colour = sum / 16. + (keep > 0. ? texture(own, at * ownShare) * keep : vec4(0));
}`;

/* The whole picture */

export const FINAL_COLOURS = `${HEAD}
in vec2 at;
uniform sampler2D scene, bloom, lens, sign;
/** The parts of these pictures that are used; one point of the scene. */
uniform vec2 share, bloomShare, lensShare, dot_;
/** The middle of the pull, how strong it is, and how far the colours come apart. */
uniform vec4 pull;
uniform vec4 flash;
/** How much glows, how dark the corners are, how much grain, how colourful. */
uniform vec4 mood;
/** Darkness over everything. */
uniform float dark;
uniform float seed, aspect, hasLens;
/** The window in the shape of the king: his foot in the picture, his height, 1 when it is there; the light of its edge, how far the echoes have gone, rays. */
uniform vec4 window, windowMore;
uniform vec2 signSize;
out vec4 colour;
float lot(vec2 p) { return fract(52.9829 * fract(dot(p, vec2(.06711, .00584)))); }
vec3 look(vec2 q) { return texture(scene, clamp(q * share, dot_ * .5, share - dot_ * .5)).rgb; }
/** How far a place is inside the outline of the king, in heights of the king. */
float inKing(vec2 q) {
  vec2 p = vec2((q.x - window.x) * aspect, q.y - window.y) / window.z;
  vec2 t = vec2(p.x / signSize.x + .5, (p.y + signSize.y) / (1. + 2. * signSize.y));
  vec2 off = max(abs(t - .5) - .5, 0.) * vec2(signSize.x, 1. + 2. * signSize.y);
  return texture(sign, clamp(t, 0., 1.)).r - length(off);
}
void main() {
  vec2 q = at;
  vec3 c;
  if (pull.z > 0.) {
    vec2 step_ = (pull.xy - at) * pull.z / 9.;
    q += step_ * lot(gl_FragCoord.xy);
    // Torn apart, the red of a place comes first and its blue last.
    vec3 all = vec3(0);
    c = vec3(0);
    for (int i = 0; i < 9; i++) {
      float t = float(i) / 8.;
      vec3 part = mix(vec3(1), vec3(max(1. - 1.6 * t, 0.), 1. - abs(2. * t - 1.), max(1.6 * t - .6, 0.)), pull.w);
      c += look(q + step_ * float(i)) * part;
      all += part;
    }
    c /= all;
  } else c = look(q);
  c += texture(bloom, at * bloomShare).rgb * mood.x;
  if (hasLens > 0.) {
    vec4 near = texture(lens, at * lensShare);
    c = c * (1. - near.a) + near.rgb;
  }
  float grey = dot(c, vec3(.3, .59, .11));
  c = mix(vec3(grey), c, mood.w);
  if (window.w > 0.) {
    float d = inKing(at), px = 1. / float(textureSize(scene, 0).y), high = window.z;
    float inside = smoothstep(-px, px, d * high);
    // Outside there is only black, the light of the edge, echoes of the outline and rays.
    vec2 way = vec2((at.x - window.x) * aspect, at.y - window.y - high * .62);
    float light = 0., out_ = -d * high;
    for (int i = 0; i < 4; i++) {
      float far = windowMore.y * (1. - .24 * float(i)) , thick = .0035 + .0025 * float(3 - i);
      light += smoothstep(thick, 0., abs(out_ - far)) * (.85 - .2 * float(i)) * windowMore.w;
    }
    float angle = atan(way.y, way.x), streak = lot(vec2(floor(angle * 34.) * 7., 3.)) * lot(vec2(floor(angle * 34.) * 3., 11.));
    light += windowMore.z * smoothstep(.28, .7, streak) * smoothstep(.5, .1, abs(fract(angle * 34.) - .5)) * smoothstep(windowMore.y * .4, windowMore.y * 1.4 + .02, length(way));
    light += exp(-max(out_, 0.) * 26.) * .8 * windowMore.x;
    vec3 around = vec3(min(light, 1.));
    c = mix(around, c, inside);
    c = mix(c, vec3(1), min(smoothstep(.006 * (1. + windowMore.x), 0., abs(d * high)) * windowMore.x * 1.6, 1.));
  }
  c = mix(c, flash.rgb, flash.a);
  vec2 corner = (at - .5) * vec2(min(aspect, 1.), min(1. / aspect, 1.)) * 2.;
  c *= 1. - mood.y * smoothstep(.35, 1.25, length(corner));
  c += (fract(sin(dot(gl_FragCoord.xy + seed * 61.7, vec2(12.9898, 78.233))) * 43758.5453) - .5) * mood.z * (1. - .5 * grey);
  colour = vec4(clamp(c, 0., 1.) * (1. - dark), 1);
}`;
