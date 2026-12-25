const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/drums-CP7i-WVe.js","assets/pieces-53BgdOHW.js","assets/preload-helper-DP8Psk0L.js","assets/spin-CAVbnO11.js","assets/cover3d-SQ82LzPX.js","assets/weather-CKTq2FFS.js","assets/store-D6-Gav8y.js","assets/hooks-CDo_0mB8.js","assets/puzzle-types-C3Hvq8rW.js","assets/error-DwLpsZPe.js","assets/schema-D7q2J7dh-ZgELwGIg.js","assets/fsrs-6-Bt0f3F6X-CutOtfCW.js","assets/constants-YU7EeO-L-DlrzGcdf.js","assets/build-info-DfSNX2R2.js","assets/sound-D4gjINs1.js","assets/sounds-D1P-7DXb.js","assets/weather-CGOZC8cE.css"])))=>i.map(i=>d[i]);
import{a as e,n as t,r as n,t as r}from"./hooks-CDo_0mB8.js";import{i,t as a}from"./jsxRuntime-Dhol8tpt.js";import{n as o,r as s}from"./winter-C-2NLb_j.js";import{i as c}from"./feedback-KUDFzT39.js";import{t as l}from"./load-part-jdTFMaHC.js";import{t as u}from"./watch-size-Cf-09l7e.js";import{i as d,n as f}from"./fen-CRYzJ24p.js";import{a as p,c as m,d as ee,f as h,i as g,l as _,n as v,o as y,p as b,s as x,t as S,u as C}from"./camera-Da84ydu4.js";import{c as w,f as T,n as te,o as E,t as ne}from"./pieces-53BgdOHW.js";import{t as D}from"./spin-CAVbnO11.js";import{a as O,c as k,d as A,f as j,i as M,l as N,m as P,p as F,r as re,t as I,u as ie}from"./renderer-DIqt7Xvy.js";import{t as ae}from"./preload-helper-DP8Psk0L.js";function oe(e,t){let n={pieces:f(e),turnColor:t===`white`?`black`:`white`,premovable:{additionalPremoveRequirements:()=>!0}},r=new Map;for(let[e,i]of n.pieces){if(i.color!==t)continue;let a=d(n,e);a.length>0&&r.set(e,a)}return r}var L={knight:.7,castle:1.15,slide:.1};function R(e,t){let n=e.charCodeAt(0)-97-3.5,r=4.5-Number(e[1]);return t?[-n,-r]:[n,r]}function se(e,t,n){let[r,i]=(n?[-e,-t]:[e,t]).map(e=>Math.floor(e+4));if(!(r<0||r>7||i<0||i>7))return`${String.fromCharCode(97+r)}${8-i}`}function ce(e,t){let n=[];return(e.split(` `)[0]??``).split(`/`).forEach((e,r)=>{let i=0;for(let a of e){if(/\d/.test(a)){i+=Number(a);continue}let e=`${String.fromCharCode(97+i)}${8-r}`,o=a.toLowerCase();n.push({kind:o,white:a!==o,storm:e===t,square:e,from:e,hop:0,taken:!1}),i++}}),n}var le=(e,t,n)=>e.filter(({square:e})=>e!==n).map(e=>e.square===t?{...e,square:n,from:n}:e),z=(e,t)=>Math.hypot(e.charCodeAt(0)-t.charCodeAt(0),Number(e[1])-Number(t[1])),B=(e,t)=>e.kind===t.kind&&e.white===t.white&&e.storm===t.storm;function ue(e,t,n){let r=e.filter(({taken:e})=>!e),i=new Set,a=t.map(e=>{let t=r.find(t=>t.square===e.square&&B(t,e));return t&&i.add(t),t?{...e}:{...e,from:``}}),o=new Set(r.filter(e=>!i.has(e))),s=(e,t)=>{t&&o.delete(t),e.from=t?.square??e.square},c=a.filter(({from:e})=>e===``),l=n&&c.find(({square:e})=>e===n[1]);if(l){let e=[...o].find(({square:e,white:t})=>e===n[0]&&t===l.white);e&&s(l,e)}let u=c.filter(({from:e})=>e===``).flatMap(e=>[...o].filter(t=>B(e,t)).map(t=>({man:e,other:t,far:z(e.square,t.square)}))).sort((e,t)=>e.far-t.far);for(let{man:e,other:t}of u)e.from===``&&o.has(t)&&s(e,t);let d=c.find(({kind:e,from:t,square:n})=>e===`k`&&t!==``&&z(t,n)===2);for(let e of c)e.from===``&&(e.from=e.square),e.from!==e.square&&(e.hop=e.kind===`n`?L.knight:d&&e.kind===`r`&&e.white===d.white?L.castle:L.slide);let f=new Set(a.filter(({from:e,square:t})=>e===t).map(({square:e})=>e)),p=[...o].filter(({square:e})=>!f.has(e)).map(e=>({...e,from:e.square,hop:0,taken:!0}));return[...a,...p]}function de(e,t){let n=e=>e.filter(({taken:e})=>!e).map(({square:e,kind:t,white:n,storm:r})=>[e,t,n,r].join()).sort().join(` `);return n(e)===n(t)}var fe=e=>e.filter(({taken:e})=>!e).map(e=>({...e,from:e.square,hop:0})),pe=e=>e.some(({taken:e,from:t,square:n})=>e||t!==n);function me({square:e,from:t,hop:n,taken:r},i,a){let[o,s]=R(t,a),[c,l]=R(e,a),u=Math.min(1,Math.max(0,i)),d=u*u*(3-2*u),f=r?Math.min(1,Math.max(0,(.95-u)/.4)):1;return{x:o+(c-o)*d,y:n*Math.sin(Math.PI*d),z:s+(l-s)*d,size:f}}var V=24,H=.17,U=.25;function he({vertices:e},t){let n=e.reduce((e,{at:t})=>Math.max(e,t[1]),0)*t,r=Array(V).fill(H);for(let{at:i}of e){let e=Math.min(23,Math.floor(i[1]*t/n*V));r[e]=Math.max(r[e]??0,Math.hypot(i[0],i[2])*t)}return{height:n,radii:r}}function W({from:e,way:t},{x:n,y:r,z:i,outline:{height:a,radii:o}}){if(t[1]>-1e-4)return 1/0;for(let s=0;s<=48;s++){let c=a*(1-s/48),l=(c+r-e[1])/t[1],u=o[Math.min(o.length-1,Math.floor(c/a*o.length))]??0;if(Math.hypot(e[0]+t[0]*l-n,e[2]+t[2]*l-i)<u)return l}return 1/0}function ge(e,t,n){let r=t.map(({square:t,own:n,...r})=>({square:t,own:n,far:W(e,r)})).filter(({far:e})=>e<1/0).sort((e,t)=>e.far-t.far),i=r.findIndex(({own:e})=>!e),a=(i<0?r:r.slice(0,i+1)).map(({square:e})=>e),o=y(e),s=o&&se(...o,n);s&&i<0&&!a.includes(s)&&a.push(s);let c=s&&R(s,n),l=c&&Math.hypot(o[0]-c[0],o[1]-c[1])<U&&t.every(({square:e})=>e!==s);return{squares:a,piece:r.length>0,dot:l?s:void 0}}function _e({squares:e,piece:t,dot:n},r,i){let a=r&&i.get(r)||[];if(r&&n&&a.includes(n)&&!(e[0]&&a.includes(e[0])))return{from:r,to:n};if(r&&e[0]===r)return`drop`;for(let t of e){if(r&&a.includes(t))return{from:r,to:t};if(t!==r&&i.has(t))return{choose:t}}return r&&!t?`drop`:`nothing`}var G={last:1,chosen:2,target:4,prize:8,check:16,hint:32,ahead:64},K=.105,ve=.014,q=.14,J=`${M}
in vec3 at, up;
/** How much light arrives, and twice the number of the stuff. */
in float light;
/** Where the foot is, and its size. */
in vec4 spot;
/** Turned by this angle; 1 for White; the snow on it; how strongly it glows, less than 0 in red. */
in vec4 state;
uniform mat4 camera;
out vec3 wood, place, facing, straight;
out float open;
flat out int stuff;
flat out vec4 own;
flat out vec2 turned, foot;
void main() {
  turned = vec2(cos(state.x), sin(state.x));
  mat3 turn = mat3(turned.x, 0, -turned.y, 0, 1, 0, turned.y, 0, turned.x);
  wood = at;
  straight = up;
  facing = turn * up;
  stuff = int(light * .5 + .25);
  open = light - 2. * float(stuff);
  own = state;
  foot = spot.xz;
  // Snow makes thicker whatever looks up.
  float cap = state.z * smoothstep(.4, .9, up.y) * .035;
  place = turn * at * spot.w + vec3(0, cap, 0) + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`,Y=`
uniform float steep;
void snowed(inout Surface s, float amount, vec3 up, vec3 p) {
  if (amount <= 0.) return;
  float rough = noise(p * 9.) * .6 + noise(p * 23.) * .4 - .5;
  float edge = mix(1.05, .62, amount);
  float cover = smoothstep(edge - .1, edge + .1, up.y + rough * mix(.9, .35, amount));
  cover *= 1. - smoothstep(.86, .97, steep) * smoothstep(.22, .34, wood.y);
  s.base = mix(s.base, vec3(.62, .66, .72), cover);
  s.metal *= 1. - cover;
  s.lacquer *= 1. - cover;
}`,ye=`
/** By squares, from the far left corner: its marks, and how wide the foot is that stands there. */
uniform vec2 squares[64];
int squareOf(vec2 p) {
  vec2 cell = clamp(floor(p + 4.), 0., 7.);
  return int(cell.x + cell.y * 8.);
}
/** The dot of a square where the chosen piece can go: how much of its rim, and of its middle. */
vec2 dotAt(vec2 p) {
  float far = length(fract(p + 4.) - .5), fine = max(fwidth(p.x), fwidth(p.y)) * .8 + .002;
  if (max(abs(p.x), abs(p.y)) > 4. || (int(squares[squareOf(p)].x) & ${G.target}) == 0) return vec2(0);
  return smoothstep(vec2(.2, .165) + fine, vec2(.2, .165) - fine, vec2(far));
}`,X=(e=`void adorn(inout Surface s) {}`)=>`${M}
in vec3 wood, place, facing, straight;
in float open;
flat in int stuff;
flat in vec4 own;
flat in vec2 turned, foot;
uniform vec3 eye;
/** For Black and for White: the two colours of the wood, and how strong its pattern is. */
uniform vec3 early[2], late[2];
uniform float gain[2];
out vec4 colour;
${N}
${e}
${Y}
${ye}
void main() {
  int side = own.y > .5 ? 1 : 0;
  Surface s = varnished(wood, early[side], late[side], gain[side], straight);
  adorn(s);
  mat3 turn = mat3(turned.x, 0, -turned.y, 0, 1, 0, turned.y, 0, turned.x);
  vec3 n = normalize(turn * s.up), v = normalize(eye - place);
  snowed(s, own.z, n, place + wood);
  float seen = dot(n, KEY) > 0. ? lit(place + normalize(facing) * .02, .0035) : 0.;
  colour = vec4(shine(s, n, v, open, seen), 1);
  // A piece that is chosen has a bright edge, a king in check a red one, whatever stands behind it.
  colour.rgb = mix(colour.rgb, own.w < 0. ? vec3(1., .12, .06) : vec3(1., .83, .35), abs(own.w) * (.12 + .75 * pow(1. - max(dot(n, v), 0.), 2.)));
  // A tall piece hides the square behind it. A dot there shines through, but not through a piece that can be taken.
  vec3 way = place - eye;
  vec2 shown = dotAt(eye.xz - way.xz * eye.y / way.y);
  if ((int(squares[squareOf(foot)].x) & ${G.prize}) == 0) colour.rgb = mix(mix(colour.rgb, vec3(.95, .97, .93), .75 * shown.x), vec3(.45, .82, .55), .92 * shown.y);
}`,Z=`${ye}
/** Two feet that are on their way: place and width. */
uniform vec3 walking[2];
/** An arrow of a hint, from one place to another; nothing when both are the same. */
uniform vec4 arrow;
/** How far a place is from the arrow; less than 0 is inside. */
float toArrow(vec2 p) {
  vec2 way = arrow.zw - arrow.xy;
  float whole = length(way);
  if (whole < .1) return 9.;
  way /= whole;
  vec2 q = p - arrow.xy;
  float along = dot(q, way), side = abs(dot(q, vec2(-way.y, way.x)));
  float tip = whole - .08, neck = tip - .42;
  float shaft = max(side - .085, max(.32 - along, along - neck));
  float head = max((side - (tip - along) * .62) * .85, neck - along);
  return min(shaft, head);
}
/** Snow is 1 where the mark lies on snow, which is so bright that it needs more of the colour. */
vec3 marked(vec3 base, vec2 p, float snow) {
  vec2 q = fract(p + 4.) - .5;
  int marks = int(squares[squareOf(p)].x);
  float far = length(q), edge = max(abs(q.x), abs(q.y));
  float fine = max(fwidth(p.x), fwidth(p.y)) * .8 + .002;
  if ((marks & ${G.last}) != 0) base = mix(base, vec3(.62, .58, .03), .5 + .34 * snow);
  if ((marks & ${G.ahead}) != 0) base = mix(base, vec3(.08, .035, .34), .86 + .06 * snow);
  if ((marks & ${G.chosen}) != 0) base = mix(base, vec3(.1, .42, .1), .68 + .16 * snow);
  if ((marks & ${G.check}) != 0) base = mix(base, vec3(.9, .015, .01), .92 * smoothstep(.72, .3, far));
  vec2 target = dotAt(p);
  base = mix(mix(base, vec3(.9, .92, .8), .55 * target.x), vec3(.03, .22, .05), .95 * target.y);
  if ((marks & ${G.prize}) != 0) {
    float corner = smoothstep(-fine, fine, far - .47) * smoothstep(.5, .5 - 2. * fine, edge);
    base = mix(base, vec3(.03, .26, .05), .95 * corner);
  }
  if ((marks & ${G.hint}) != 0) base = mix(base, vec3(.02, .3, .05), .95 * smoothstep(.05 + fine, .05 - fine, abs(far - .44)));
  return mix(base, vec3(.02, .3, .05), .9 * smoothstep(fine, -fine, toArrow(p)));
}
/** Little light reaches the ground right beside a foot. */
float beside(vec2 p) {
  float foot = squares[squareOf(p)].y;
  float shade = foot > 0. ? exp(-max(length(fract(p + 4.) - .5) - foot, 0.) * 13.) : 0.;
  for (int i = 0; i < 2; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 13.));
  return 1. - .55 * shade;
}`,be=`${M}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`,xe=`${M}
in vec3 place, facing;
uniform vec3 eye;
/** The letters and numbers of the frame, one after the other, and 1 when Black sits in front. */
uniform sampler2D letters;
uniform float black;
out vec4 colour;
${N}
${Z}
/** A letter of the frame at q, measured from its middle in its own directions. */
float letter(vec2 q, float number) {
  vec2 at = q / .27 + .5;
  if (min(at.x, at.y) < 0. || max(at.x, at.y) > 1.) return 0.;
  return texture(letters, vec2((number + at.x) / 16., at.y)).r;
}
void main() {
  vec2 p = place.xz, side = abs(p);
  float out_ = max(side.x, side.y);
  vec2 cell = floor(p + 4.);
  bool dark = mod(cell.x + cell.y, 2.) > .5;
  float rough;
  vec3 n = normalize(facing), v = normalize(eye - place);
  // Every square is cut from another place of the plank, the dark ones across.
  vec3 cut = vec3(hash(vec3(cell, 1.)), hash(vec3(cell, 2.)), hash(vec3(cell, 3.))) * 5.;
  vec3 plankAt = dark ? vec3(p.y, p.x, 0) * .8 + cut : vec3(p.x, p.y, 0) * .8 + cut;
  bool frame = out_ > 4.;
  if (frame) plankAt = (side.x > side.y ? vec3(place.x, place.z, place.y) : vec3(place.z, place.x, place.y)) + 3.;
  float grain = plank(plankAt, rough);
  vec3 base = dark ? mix(vec3(.152, .061, .023), vec3(.085, .031, .012), grain) : mix(vec3(.43, .275, .135), vec3(.31, .18, .078), grain);
  if (frame) base = mix(vec3(.075, .03, .014), vec3(.034, .0135, .0075), grain);
  Surface s = Surface(base, vec3(0), n, .45 - .2 * rough, .12, grain);
  float fine = max(fwidth(p.x), fwidth(p.y));
  if (frame && n.y > .9) {
    // A thin line of light wood around the squares.
    float inlay = smoothstep(fine, 0., abs(out_ - 4.045) - .012);
    s.base = mix(s.base, vec3(.5, .34, .17), inlay);
    // Letters before and behind the board, numbers at its sides, each upright for whoever sits there.
    vec2 q = side.y > side.x ? vec2(fract(p.x + 4.) - .5, p.y) : vec2(p.x, fract(p.y + 4.) - .5);
    float ink = 0.;
    if (side.x < 4. && side.y > 4.) {
      float file = black > .5 ? 7. - cell.x : cell.x, back = sign(p.y);
      ink = letter(vec2(q.x, p.y - back * 4.24) * back, file);
    } else if (side.y < 4. && side.x > 4.) {
      float rank = black > .5 ? cell.y : 7. - cell.y, left = -sign(p.x);
      ink = letter(vec2(p.x + left * 4.24, q.y) * left, 8. + rank);
    }
    s.base = mix(s.base, vec3(.72, .58, .38), ink);
  } else if (!frame) {
    s.base = marked(s.base, p, 0.);
    // A fine dark joint between two squares.
    vec2 joint = abs(fract(p + .5) - .5);
    s.base *= mix(.72, 1., smoothstep(0., fine + .008, min(joint.x, joint.y)));
  }
  float seen = dot(n, KEY) > 0. ? lit(place + n * .02, .0045) : 0.;
  colour = vec4(shine(s, n, v, frame ? 1. : beside(p), seen), 1);
}`,Se=`
uniform sampler2D heights;
float snowAt(vec2 p) {
  vec2 rim = smoothstep(vec2(4.), vec2(4. - ${q}), abs(p));
  return texture(heights, p / 8. + .5).r * sqrt(rim.x * rim.y);
}`,Ce=`
vec3 snowOn(vec2 p) {
  vec2 q = fract(p + 4.), cell = floor(p + 4.);
  vec2 soft = smoothstep(vec2(.5), vec2(.47), abs(q - .5));
  float dark = mix(.5, mod(cell.x + cell.y, 2.), soft.x * soft.y);
  return marked(mix(vec3(.42, .45, .5), vec3(.17, .235, .34), dark), p, 1.);
}`,we=`${M}
in vec2 corner;
uniform mat4 camera;
out vec3 place;
${Se}
void main() {
  // The cloth is coarser than the heights: between its corners the banks would become splinters.
  vec3 e = vec2(.01, 0).xyy;
  float high = (snowAt(corner - e.xz) + snowAt(corner + e.xz) + snowAt(corner - e.zx) + snowAt(corner + e.zx)) / 4.;
  place = vec3(corner.x, max(high * ${K} - ${ve}, .002), corner.y);
  gl_Position = camera * vec4(place, 1);
}`,Te=`${M}
in vec3 place;
uniform vec3 eye;
out vec4 colour;
${N}
${Z}
${Se}
${Ce}
void main() {
  vec2 p = place.xz;
  float high = snowAt(p);
  // The wood is seen through thin snow, as on the usual board; but not at the rim, where all of it is white.
  float cover = smoothstep(.06, .42, texture(heights, p / 8. + .5).r);
  // What stands higher on the way to the light throws a shadow, on the snow and on the wood.
  float shade = 0.;
  for (int i = 1; i < 5; i++) {
    float far = .022 * float(i);
    shade = max(shade, smoothstep(0., .3, snowAt(p + normalize(KEY.xz) * far) - high - far * KEY.y / length(KEY.xz) / ${K}));
  }
  float onWood = .55 * shade * (1. - cover);
  if (cover + onWood < .01) discard;
  vec2 e = vec2(.014, 0);
  vec3 n = normalize(vec3(snowAt(p - e) - snowAt(p + e), 2. * e.x / ${K}, snowAt(p - e.yx) - snowAt(p + e.yx)));
  Surface s = Surface(snowOn(p), vec3(0), n, .0, .5, 0.);
  float seen = dot(n, KEY) > 0. ? lit(place + vec3(0, .02, 0), .0045) * (1. - .8 * shade) : 0.;
  // On the wood it is as warm as the shadows of the pieces: black would turn the light wood into olive.
  colour = vec4(shine(s, n, normalize(eye - place), beside(p), seen) * cover + vec3(.33, .17, .06) * onWood, cover + onWood);
}`,Ee=`${M}
in vec3 wood, place, facing;
uniform vec3 eye;
out vec4 colour;
${N}
${Z}
${Ce}
void main() {
  vec3 rough = vec3(noise(wood * 3. + place * 9.), noise(wood * 3. + place * 9. + 40.), noise(wood * 3. + place * 9. + 80.)) - .5;
  vec3 n = normalize(facing + rough * .9);
  Surface s = Surface(snowOn(place.xz), vec3(0), n, .0, .5, 0.);
  float seen = dot(n, KEY) > 0. ? lit(place + n * .02, .0035) : 0.;
  colour = vec4(shine(s, n, normalize(eye - place), beside(place.xz), seen), 1);
}`,De=`${M}
in vec2 corner;
uniform mat4 camera;
uniform float below;
out vec2 place;
void main() {
  place = corner * 7.;
  gl_Position = camera * vec4(place.x, below, place.y, 1);
}`,Oe=`${M}
in vec2 place;
uniform float edge;
out vec4 colour;
void main() {
  vec2 q = abs(place - vec2(.12, -.1)) - edge + .25;
  float far = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  colour = vec4(0, 0, 0, .55 * (1. - smoothstep(-.1, 1.35, far)));
}`,Q=240,ke=2048,$={point:7,copy:8},Ae=8;function je(){let e=(e,t,n)=>[0,1,2,3].flatMap(r=>Array.from({length:6},(i,a)=>{let o=(r+a/5)*Math.PI/2,[s,c]=[r===0||r===3?1:-1,r<2?1:-1];return[s*(e-t)+t*Math.cos(o),n,c*(e-t)+t*Math.sin(o)]})),[t,n,r]=[e(S-.05,.05,0),e(S,.1,-.05),e(S,.1,-g)],i=[0,1,0],a={vertices:[[0,0,0],...t].map(e=>({at:e,up:i,light:1})),triangles:t.flatMap((e,n)=>[0,1+(n+1)%t.length,1+n])},o=[r,n,t].map(e=>({points:e.slice().reverse(),light:1}));return E(a,w(o))}function Me(){let e=[[1.15,0,.1],[.1,.95,0],[-.1,0,.85],[-.9,.1,0],[0,0,-1.1],[0,-.7,0]].map(e=>({at:e,up:e.map(t=>t/Math.hypot(...e)),light:1}));return T(T({vertices:e,triangles:[0,1,2,2,1,3,3,1,4,4,1,0,2,5,0,3,5,2,4,5,3,0,5,4]}))}function Ne(e){let t=Math.min(1,Math.max(0,(4-Math.abs(e))/q));return t*t*(3-2*t)}function Pe(){let e=document.createElement(`canvas`);e.width=1024,e.height=64;let t=e.getContext(`2d`);return t&&(t.fillStyle=`#fff`,t.font=`600 60px system-ui, sans-serif`,t.textAlign=`center`,t.textBaseline=`middle`,[...`abcdefgh12345678`].forEach((e,n)=>t.fillText(e,n*64+32,34))),e}function Fe(){let e=re(O),t=[-1,1].flatMap(e=>[-1,1].flatMap(t=>[-.05,1.7].map(n=>[e*4.1,n,t*4.1]))),n=Array(16).fill(0);return[0,1,2].forEach(r=>{let i=e.map(e=>e[r]??0),a=t.map(e=>e.reduce((e,t,n)=>e+t*(i[n]??0),0)),[o,s]=[Math.min(...a),Math.max(...a)],c=(r===2?-2:2)/(s-o);i.forEach((e,t)=>n[t*4+r]=e*c),n[12+r]=-(o+s)/2*c}),n[15]=1,n}function Ie(e){let t=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!t)return;let n=[`at`,`up`,`light`,`spot`,`state`],r=j(t,J,X(),n),i=j(t,J,k,n),a=j(t,be,xe,[`at`,`up`]),o=j(t,De,Oe,[`corner`]),s=[r,i,a,o],c,l=A(t,ke);t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,Pe()),P(t);let u=(e,n,r)=>{let i=t.createVertexArray();t.bindVertexArray(i),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,e,t.STATIC_DRAW);let a=n.reduce((e,t)=>e+t,0)*4,o=0;return n.forEach((e,n)=>{t.enableVertexAttribArray(n),t.vertexAttribPointer(n,e,t.FLOAT,!1,a,o*4),o+=e}),r&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(r),t.STATIC_DRAW)),i},d=je(),f=u(new Float32Array(d.vertices.flatMap(({at:e,up:t})=>[...e,...t])),[3,3],d.triangles),p=u(new Float32Array([-1,-1,1,-1,-1,1,1,1]),[2]),m=new Map,ee=[],h=new Set,_=t.createBuffer(),v=Fe(),y,b=!1,x=!1,C=!0;t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE),t.clearColor(0,0,0,0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);let w=({use:e,place:n},r)=>{e(),t.uniformMatrix4fv(n(`camera`),!1,r.matrix),t.uniformMatrix4fv(n(`lamp`),!1,v),t.uniform3fv(n(`eye`),r.eye),t.uniform1f(n(`steep`),r.back[1]),y&&(t.uniform2fv(n(`squares`),y.squares),t.uniform3fv(n(`walking`),y.walking),t.uniform4fv(n(`arrow`),y.arrow))},T=(e,n)=>{h.add(e),Object.keys(n?.pictures??{}).forEach((n,r)=>t.uniform1i(e.place(n),3+r));for(let[r,i]of Object.entries(n?.values??{}))F(t,e.place(r),i);[`black`,`white`].forEach((n,r)=>{t.uniform3fv(e.place(`early[${r}]`),I[n].early),t.uniform3fv(e.place(`late[${r}]`),I[n].late),t.uniform1f(e.place(`gain[${r}]`),I[n].gain)})},te=e=>{for(let n of m.values())if(n.copies!==0){e(n),t.bindVertexArray(n.array),t.bindBuffer(t.ARRAY_BUFFER,_);for(let[e,r]of[3,4].entries())t.vertexAttribPointer(r,4,t.FLOAT,!1,$.copy*4,(n.first*$.copy+e*4)*4);t.drawElementsInstanced(t.TRIANGLES,n.count,t.UNSIGNED_INT,0,n.copies)}},E=(e,{vertices:n,triangles:r},i,a)=>{let o=new Float32Array(n.length*$.point);n.forEach(({at:e,up:t,light:n,stuff:r=0},i)=>o.set([...e,...t,n+2*r],i*$.point));let s=u(o,[3,3,1],r);for(let e of[3,4])t.enableVertexAttribArray(e),t.vertexAttribDivisor(e,1);m.set(e,{array:s,count:r.length,program:i,look:a,first:0,copies:0}),C=!0};return{ready(){if(t.isContextLost())return!1;for(;s[0]?.ready();)s[0].check(),s.shift();return s.length===0},has:e=>m.has(e),async shape(e,i,a){let o=a?j(t,J,X(a.code),n):r;if(a){for(;!o.ready();)await new Promise(e=>setTimeout(e,Ae));o.check()}Object.values(a?.pictures??{}).forEach((e,n)=>{t.activeTexture(t.TEXTURE3+n),ie(t,e)}),E(e,i,o,a)},side(e){b=e},stand(e){let n=[];for(let[t,r]of m){let i=e.filter(({shape:e})=>e===t).map(({x:e,y:t,z:n,size:r,turn:i,white:a,snow:o,glow:s})=>[e,t,n,r,i,+!!a,o,s]);t===`lump`&&x&&i.push(...ee.flat()),r.first=n.length/$.copy,r.copies=i.length,n.push(...i.flat())}t.bindBuffer(t.ARRAY_BUFFER,_),t.bufferData(t.ARRAY_BUFFER,new Float32Array(n),t.DYNAMIC_DRAW),C=!0},mark(e){y=e},winter(){if(c)return;t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texStorage2D(t.TEXTURE_2D,1,t.R16F,512,512),P(t);let e=new Float32Array(116162),r=new Uint32Array(1440*Q);for(let t=0;t<241;t++)for(let n=0;n<241;n++){let i=t*241+n;e.set([n/Q*8-4,t/Q*8-4],2*i),n<Q&&t<Q&&r.set([i,i+241,i+1,i+1,i+241,i+241+1],6*(t*Q+n))}let i=u(e,[2],r);c={program:j(t,we,Te,[`corner`]),array:i,count:r.length};let a=j(t,J,Ee,n);E(`lump`,Me(),a),s.push(c.program,a)},fall(e,n,r,i){ee[n*8+e]=i.map(({x:t,y:r,wide:i,on:a})=>{let[o,s]=[e-3.5+t,n-3.5+r],c=a*Math.sqrt(Ne(o)*Ne(s));return[o,Math.max(0,c*K-ve)+.2*i,s,i,99*t,1,0,0]}),t.activeTexture(t.TEXTURE2),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texSubImage2D(t.TEXTURE_2D,0,e*64,n*64,64,64,t.RED,t.FLOAT,r)},snowy(e){x=e},draw(n){t.isContextLost()||(t.bindVertexArray(null),C&&(C=!1,t.activeTexture(t.TEXTURE0),t.bindFramebuffer(t.FRAMEBUFFER,l),t.viewport(0,0,ke,ke),t.clear(t.DEPTH_BUFFER_BIT),i.use(),t.uniformMatrix4fv(i.place(`camera`),!1,v),t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(1.5,3),te(()=>void 0),t.disable(t.POLYGON_OFFSET_FILL)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),te(({program:e,look:t})=>{w(e,n),h.has(e)||T(e,t)}),w(a,n),t.uniform1i(a.place(`letters`),1),t.uniform1f(a.place(`black`),+!!b),t.bindVertexArray(f),t.drawElements(t.TRIANGLES,d.triangles.length,t.UNSIGNED_INT,0),t.enable(t.BLEND),x&&c&&(w(c.program,n),t.uniform1i(c.program.place(`heights`),2),t.bindVertexArray(c.array),t.drawElements(t.TRIANGLES,c.count,t.UNSIGNED_INT,0)),t.disable(t.CULL_FACE),w(o,n),t.uniform1f(o.place(`below`),-g),t.uniform1f(o.place(`edge`),S),t.bindVertexArray(p),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.enable(t.CULL_FACE),t.disable(t.BLEND))},free(){t.getExtension(`WEBGL_lose_context`)?.loseContext()}}}var Le=.72,Re={p:.42,n:.45,b:.5,r:.47,q:.55,k:.55},ze={p:0,n:.5,b:0,r:0,q:0,k:0},Be=D.yaw,Ve=260,He=380,Ue=110,We=.13,Ge=9,Ke=2.5,qe=2500,Je=3e3,Ye=e=>e*e*(3-2*e);function Xe(e,t,n){let r=window.matchMedia(`(prefers-reduced-motion: reduce)`),i=new AbortController,{signal:a}=i,o,s=new Map,c=new Map,l=({storm:e,kind:t})=>e&&o?.has(`storm`)?`storm`:t,d=e=>(Re[e.kind]+(l(e)===`storm`?.055:0))*Le,f=!1,g,y=[],S,w=0,T,E,D,O,k=x(t),A,j,M=[],N=0,P=!0,F=()=>e.height>0?e.width/e.height:1,re=(e,t)=>{let[n,r]=R(e,t);return n+3.5+(r+3.5)*8},I=()=>{let e=g?.snow?.ground;if(o?.snowy(e!==void 0&&A!==void 0),e&&A&&o&&g)for(let[t,n]of Object.entries(e)){let e=re(t,g.black),r=y.find(e=>e.square===t&&!e.taken),i=r?d(r):0;if(M[e]===`${n} ${i}`)continue;M[e]=`${n} ${i}`;let[a,s]=[e%8,Math.floor(e/8)];o.fall(a,s,A.heightsOf(a,s,n,64),A.lumpsOf(a,s,n,i))}},ie=({black:e,dests:t,lastMove:n,hint:r},i)=>{let a={squares:new Float32Array(128),walking:new Float32Array(6),arrow:new Float32Array(4)},o=(t,n)=>{let r=re(t,e)*2;a.squares[r]=(a.squares[r]??0)+n},s=0;for(let{man:t,x:n,z:r}of i){let i=d(t);t.from===t.square&&!t.taken?a.squares[re(t.square,e)*2+1]=i:!t.taken&&s<2&&a.walking.set([n,r,i],3*s++)}for(let e of n??[])o(e,G.last);if(S&&o(S,G.check),D)for(let e of[D.from,D.to])o(e,G.ahead);if(T){o(T.square,G.chosen);let e=new Set(y.map(({square:e})=>e));for(let n of t.get(T.square)??[])o(n,e.has(n)?G.prize:G.target)}if(r?.kind===`piece`&&o(r.square,G.hint),r?.kind===`move`){for(let e of[r.from,r.to])o(e,G.hint);a.arrow.set([...R(r.from,e),...R(r.to,e)])}return a},oe=e=>{if(!g||!o)return!1;let t=r.matches?1:(e-w)/Ve,n=T?r.matches?1:Math.min(1,(e-T.at)/Ue):0;t>=1&&pe(y)&&(y=fe(y));let{black:i,snow:a}=g,s=[],c=y.map(e=>{let{x:r,y:o,z:c,size:u}=me(e,t,i);s.push({man:e,x:r,z:c});let d=T?.square===e.square&&!e.taken,f=d?Ye(n):e.from===E&&e.from!==e.square?1-Ye(Math.min(1,t)):0,p=e.white!==i,m=l(e);return{shape:m,white:e.white,x:r,y:o+We*f,z:c,size:u*Le,turn:(m===`storm`?Be:ze[e.kind])+(p?0:Math.PI),snow:A&&a&&!e.taken&&e.from===e.square?a.pieces[e.square]??0:0,glow:e.square===S&&!e.taken&&!d?-1:f}});return t>.65&&I(),o.stand(c),o.mark(ie(g,s)),t<1||T!==void 0&&n<1},L=()=>{try{return o?.ready()??!1}catch(e){return X(`failed`,e),!1}},se=t=>{if(N=0,!o||!f||!g)return;if(!L())return z();let n=!1;if(O){let e=r.matches?1:Math.min(1,(t-O.at)/He);k=p(O.from,v,Ye(e)),n=e<1,n||(O=void 0)}P&&=oe(t),o.draw(b(k,F())),n||P?z():e.dataset.rest=JSON.stringify(k)},z=()=>{N!==0||a.aborted||(delete e.dataset.rest,N=requestAnimationFrame(se))},B=()=>{P=!0,z()},V=()=>{let t=Math.min(Ke,window.devicePixelRatio),[n,r]=[Math.round(e.clientWidth*t),Math.round(e.clientHeight*t)];n===0||r===0||n===e.width&&r===e.height||(e.width=n,e.height=r,f&&L()&&o?.draw(b(k,F())))},H=new Map,U,W=!1,K=({x:t,y:n})=>{let r=e.getBoundingClientRect();return[(t-r.left)/r.width,(n-r.top)/r.height]},ve=e=>{if(!g||!f)return;let{black:t,dests:r,early:i}=g,a=y.filter(({taken:e})=>!e).flatMap(e=>{let{square:n,white:r}=e,i=c.get(l(e)),[a,o]=R(n,t);return i?[{square:n,own:r!==t,x:a,y:n===T?.square?We:0,z:o,outline:i}]:[]}),o=_e(ge(C(b(k,F()),...K(e)),a,t),T?.square,r);(o!==`nothing`||D)&&(D=void 0,T=void 0,typeof o==`object`&&(`choose`in o?(T={square:o.choose,at:performance.now()},i||n.pick()):i?D=o:(E=o.from,n.move(o.from,o.to,!1))),B())},q=(t,n,r=!0)=>e.addEventListener(t,n,{signal:a,passive:r});q(`pointerdown`,t=>{t.button===0&&H.size!==2&&(e.setPointerCapture(t.pointerId),H.set(t.pointerId,{x:t.clientX,y:t.clientY}),U=H.size===1?{x:t.clientX,y:t.clientY}:void 0)}),q(`pointermove`,t=>{let n=H.get(t.pointerId);if(!n)return;let r={x:t.clientX,y:t.clientY};if(U&&Math.hypot(r.x-U.x,r.y-U.y)<Ge)return;let i=U??n;U=void 0,O=void 0;let a=[...H].find(([e])=>e!==t.pointerId)?.[1];if(H.set(t.pointerId,r),a){let[e,t]=[n,r].map(e=>Math.max(20,Math.hypot(e.x-a.x,e.y-a.y))),[i,o]=[n,r].map(e=>K({x:(e.x+a.x)/2,y:(e.y+a.y)/2}));k=m(k,F(),t/e,i,o)}else k=h(k,(r.x-i.x)/e.clientWidth,(r.y-i.y)/e.clientWidth);W=!0,z()});let J=(e,t)=>{H.delete(e.pointerId)&&(t&&U&&ve(U),U=void 0,H.size>0||!W||(W=!1,n.look(k)))};q(`pointerup`,e=>J(e,!0)),q(`pointercancel`,e=>J(e,!1));let Y;q(`wheel`,e=>{let t=K({x:e.clientX,y:e.clientY}),r=m(k,F(),Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),t,t);ee(r,k)||(e.preventDefault(),k=r,O=void 0,z(),clearTimeout(Y),Y=setTimeout(()=>n.look(k),300))},!1);let ye=()=>{if(o=Ie(e),o){M=[],A&&o.winter();for(let[e,{shape:t,look:n}]of s)be(e,t,n).then(B,console.error);g&&o.side(g.black),P=!0}},X=(e,t)=>{a.aborted||(t!==void 0&&console.error(t),n.tell(e))},Z;e.addEventListener(`webglcontextlost`,e=>{e.preventDefault();let t=()=>{Z=setTimeout(()=>document.hidden?t():X(`failed`,`The 3D board was lost`),qe)};clearTimeout(Z),t()},{signal:a}),e.addEventListener(`webglcontextrestored`,()=>{clearTimeout(Z);try{ye(),z()}catch(e){X(`failed`,e)}},{signal:a});let be=async(e,t,n)=>{s.set(e,n?{shape:t,look:n}:{shape:t}),c.set(e,he(t,Le));try{await o?.shape(e,t,n)}catch(t){throw s.delete(e),t}},xe=()=>new Promise(e=>setTimeout(e,0)),Se=!1,Ce=async()=>{let e=g?.storm;if(!e||Se)return;Se=!0;let t=y.find(({square:t})=>t===e.square)?.kind??`n`;try{let{stormOf:n}=await ae(async()=>{let{stormOf:e}=await import(`./drums-CP7i-WVe.js`);return{stormOf:e}},__vite__mapDeps([0,1,2,3])),{shape:r,look:i}=await n(t,e.number,`board`,ze[t]-Be);a.aborted||await be(`storm`,r,i)}catch(e){console.error(e)}};return u(e,V,a),document.addEventListener(`visibilitychange`,()=>document.hidden||z(),{signal:a}),(async()=>{if(ye(),!o)return X(`unsupported`);for(let e of ne){let t=await te(e,`board`);if(a.aborted)return;await be(e,t),await xe()}for(await Promise.race([Promise.all([Ce().then(B),j]),new Promise(e=>setTimeout(e,Je))]);!a.aborted&&!L();)await xe();a.aborted||(f=!0,V(),se(performance.now()),X(`ready`))})().catch(e=>X(`failed`,e)),{show(e){let t=g!==void 0&&g.black!==e.black,n=ce(e.fen,e.storm?.square),r=e.waiting?le(n,e.waiting.from,e.waiting.to):n;t&&(M=[]),!g||t?(o?.side(e.black),y=r):de(y,r)||(y=ue(y,r,e.lastMove),w=performance.now()),g=e;let i=e.fen.split(` `)[1]===`w`;S=e.check?r.find(e=>e.kind===`k`&&e.white===i)?.square:void 0,T&&!e.dests.has(T.square)&&(T=void 0),f&&Ce().then(B),B()},winter(e){j=e;let t=t=>{a.aborted||j!==e||(A=t,M=[],t&&o?.winter(),B())};e?e.then(t):t(void 0)},playAhead(){if(!D)return;let{from:e,to:t}=D;D=void 0,B(),g?.dests.get(e)?.includes(t)&&(E=void 0,n.move(e,t,!0))},forget(){D&&(D=void 0,B())},home(){clearTimeout(Y),W=!1,O={from:k,at:performance.now()},n.look(v),z()},placeOf(e,t=0){let[n,r]=R(e,g?.black??!1);return _(b(k,F()),[n,t,r])},close(){i.abort(),clearTimeout(Z),clearTimeout(Y),cancelAnimationFrame(N),o?.free()}}}var Ze=.45;function Qe(d){let{stage:f,shown:p,movableColor:m}=d,h=d.premove===!0&&m!==d.turnColor,g=e(()=>h&&m&&m!==`both`?oe(d.fen,m):d.dests,[h,d.fen,m,d.dests]),_=n(null),y=n(null),b=n(null),x=n(d);x.current=d;let S=s({...d,silent:d.silent||!p},e=>{e&&d.snow&&b.current?.step(d.snow,e=>f.current?.placeOf(e,Ze)??[0,0])});t(()=>{if(!y.current)return;let e=Xe(y.current,d.camera??v,{tell:e=>x.current.tell(e),pick:c,move(e,t,n){S.current=e+t,x.current.onMove(e,t,n)},look:e=>x.current.onLook(ee(e,v)?null:e)});return f.current=e,()=>{e.close(),f.current=null}},[]),t(()=>{f.current?.show({fen:d.fen,black:d.orientation===`black`,dests:g,early:h,lastMove:d.lastMove,check:d.inCheck,waiting:d.waiting,hint:d.hint,storm:d.storm,snow:d.snow})},[d.fen,d.orientation,g,h,d.waiting,d.storm,d.snow,d.hint&&JSON.stringify(d.hint)]),r(()=>{d.premove!==void 0&&(d.premove?m===d.turnColor&&f.current?.playAhead():f.current?.forget())},[d.fen,d.turnColor,m,d.syncKey,d.premove]);let C=()=>l(()=>ae(()=>import(`./cover3d-SQ82LzPX.js`),__vite__mapDeps([4,5,6,7,8,9,10,11,12,2,13,14,15,16]))).catch(()=>void 0),w=o();return t(()=>{if(w)return f.current?.winter(C()),()=>f.current?.winter(void 0)},[w]),r(()=>{if(!w||!p)return;let e=new AbortController;return C().then(t=>{!e.signal.aborted&&t&&_.current&&(b.current=t.openWeather(_.current,()=>_.current),u(_.current,b.current.place,e.signal))}),()=>{e.abort(),b.current?.free(),b.current=null}},[w,p]),a(`div`,{class:`board3d${p?``:` board3d-coming`}`,ref:_,children:a(`canvas`,{ref:y,role:`img`,"aria-label":i.board3d.label})})}export{Qe as Board3D};