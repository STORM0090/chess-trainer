// What a single piece can be made of. The wood is the piece as it is on the board; the others are
// only for the screen where it is looked at. Brass and counter of StormTrack stay as they are.

import { SKINS, type Skin } from '../../core/storm.ts';

/** The number of a skin in the shader. */
export const skinNumber = (skin: Skin): number => SKINS.indexOf(skin);

/** `clad` changes the body of the piece and gives the light that it sends out by itself. */
export const SKIN_CODE = `
uniform int skin;
/** 1 for White, 0 for Black. */
uniform float pale;
float vein(vec3 p, float thin) { return pow(1. - abs(2. * noise(p) - 1.), thin); }
vec3 clad(inout Surface s, vec3 n, vec3 v) {
  if (skin == 0 || stuff != 0) return vec3(0);
  vec3 p = wood;
  if (skin == ${skinNumber('marble')}) {
    vec3 q = p * 2.6 + 1.7 * vec3(noise(p * 2.1), noise(p * 2.3 + 5.), noise(p * 1.9 + 9.));
    float veins = min(vein(q, 16.) + .55 * vein(q * 2.3 + 3., 26.), 1.), cloud = noise(p * 1.7 + 2.);
    s.base = pale > .5
      ? mix(mix(vec3(.6, .59, .57), vec3(.44, .445, .46), cloud), vec3(.13, .135, .16), veins * .8)
      : mix(vec3(.012, .012, .015) + .01 * cloud, vec3(.42, .38, .3), veins * .75);
    s.lacquer = 1.;
  } else if (skin == ${skinNumber('gold')}) {
    float worn = noise(p * 19.);
    s.base = mix(vec3(.02, .017, .015), vec3(.07, .036, .006), pale);
    s.metal = mix(vec3(.2, .17, .15), vec3(1., .7, .26), pale) * (.94 + .1 * worn);
    s.lacquer = 0.;
    s.blur = .11 + .05 * worn;
  } else if (skin == ${skinNumber('neon')}) {
    vec3 light = mix(vec3(1., .09, .5), vec3(.02, .8, 1.), pale);
    s.base = vec3(.006, .008, .014);
    s.lacquer = 1.;
    float row = p.y / .155, wide = fwidth(row);
    float far = abs(fract(row) - .5), line = smoothstep(.055 + wide, .055, far) + .35 * smoothstep(.3, 0., far);
    return light * (line * .85 + .9 * pow(1. - max(dot(n, v), 0.), 2.6));
  } else {
    float bent = noise(p * 1.5 + 4.) + .45 * noise(p * 3.1);
    float band = .5 + .5 * sin(34. * bent + 5. * p.y), fine = .5 + .5 * sin(110. * bent);
    vec3 deep = mix(vec3(.001, .012, .009), vec3(.003, .06, .035), pale), bright = mix(vec3(.004, .07, .045), vec3(.05, .36, .2), pale);
    s.base = mix(deep, bright, clamp(band * .8 + fine * .2, 0., 1.));
    s.lacquer = 1.;
  }
  return vec3(0);
}`;
