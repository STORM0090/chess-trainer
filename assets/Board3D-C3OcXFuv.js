const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/drums-CExaZ2km.js","assets/spin-oFBqcnL4.js","assets/preload-helper-BBbcoIQf.js","assets/cover3d-BKEGeVEB.js","assets/weather-BxR1ZNvw.js","assets/store-DB_HzkS6.js","assets/puzzle-types-BaxbDBGP.js","assets/error-DwLpsZPe.js","assets/schema-D7q2J7dh-ZgELwGIg.js","assets/fsrs-6-Bt0f3F6X-CutOtfCW.js","assets/constants-YU7EeO-L-DlrzGcdf.js","assets/sound-D4gjINs1.js","assets/sounds-D1P-7DXb.js","assets/weather-CGOZC8cE.css"])))=>i.map(i=>d[i]);
import{c as e,o as t,s as n,u as r}from"./puzzle-types-BaxbDBGP.js";import{i,t as a}from"./jsxRuntime-CVw8ILKf.js";import{c as o,i as s,n as c,o as l,r as u}from"./winter-BctM1jSK.js";import{a as d}from"./move-sound-DwzCU_BP.js";import{t as f}from"./watch-size-Cf-09l7e.js";import{_ as p,c as m,d as h,l as g,p as _,t as v}from"./spin-oFBqcnL4.js";import{a as y,c as b,i as x,l as S,n as C,o as ee,r as te,s as ne,t as re}from"./men-mwY8vw9h.js";import{a as w,c as T,d as E,f as ie,i as D,l as ae,o as O,r as k,s as A,t as j,u as M}from"./renderer-grjKIPLr.js";import{t as oe}from"./preload-helper-BBbcoIQf.js";function N(e,t){let n={pieces:l(e),turnColor:t===`white`?`black`:`white`,premovable:{additionalPremoveRequirements:()=>!0}},r=new Map;for(let[e,i]of n.pieces){if(i.color!==t)continue;let a=o(n,e);a.length>0&&r.set(e,a)}return r}var se={yaw:0,pitch:.9,zoom:1,x:0,z:0},P={lowest:.42,highest:Math.PI/2,farthest:1,nearest:3},F=4.44,I=.3,ce=1.42,le=3.6,L=Math.tan(11*Math.PI/180),R=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],z=(e,t,n)=>Math.min(n,Math.max(t,e)),ue=[-1,1].flatMap(e=>[-1,1].flatMap(t=>[[e*F,0,t*F],[e*F,-.3,t*F],[e*le,ce,t*le]]));function B(e,t,n,r){let i=16,a=[0,0];for(let o=0;o<8;o++){let[o,s,c,l]=[1/0,-1/0,1/0,-1/0];for(let a of ue){let u=(i-R(a,n))*L,[d,f]=[R(a,e)/u/r,R(a,t)/u];[o,s,c,l]=[Math.min(o,d),Math.max(s,d),Math.min(c,f),Math.max(l,f)]}a=[-(o+s)/2,-(c+l)/2],i*=Math.max(s-o,l-c)/2/.985}return{away:i,shift:a}}function V({yaw:e,pitch:t,zoom:n,x:r,z:i},a){let[o,s,c,l]=[Math.cos(e),Math.sin(e),Math.cos(t),Math.sin(t)],u=[o,0,-s],d=[-l*s,c,-l*o],f=[c*s,l,c*o],{away:p,shift:m}=B(u,d,f,a),h=p/n,g=[r+f[0]*h,f[1]*h,i+f[2]*h],[_,v]=[Math.max(.2,h-8),h+8],[y,b]=[1/L/a,1/L],[x,S]=[(v+_)/(v-_),-2*v*_/(v-_)],C={right:-R(g,u),up:-R(g,d),back:-R(g,f)},ee=(e,t,n,r=0)=>[y*e-m[0]*n,b*t-m[1]*n,-x*n+r,-n];return{matrix:[...[0,1,2].flatMap(e=>ee(u[e]??0,d[e]??0,f[e]??0)),...ee(C.right,C.up,C.back,S)],eye:g,right:u,up:d,back:f,aspect:a,shift:m}}function de({matrix:e},[t,n,r]){let i=i=>(e[i]??0)*t+(e[i+4]??0)*n+(e[i+8]??0)*r+(e[i+12]??0);return[.5+i(0)/i(3)/2,.5-i(1)/i(3)/2]}function fe({eye:e,right:t,up:n,back:r,aspect:i,shift:a},o,s){let c=(2*o-1-a[0])*i*L,l=(1-2*s-a[1])*L;return{from:e,way:[0,1,2].map(e=>(t[e]??0)*c+(n[e]??0)*l-(r[e]??0))}}function H({from:e,way:t}){if(t[1]>-1e-4)return;let n=-e[1]/t[1];return[e[0]+t[0]*n,e[2]+t[2]*n]}function pe({yaw:e,pitch:t,zoom:n,x:r,z:i}){let a=z(n,P.farthest,P.nearest),o=F*(1-1/a);return{yaw:e-2*Math.PI*Math.round(e/(2*Math.PI)),pitch:z(t,P.lowest,P.highest),zoom:a,x:z(r,-o,o),z:z(i,-o,o)}}var me=Math.PI,U=1.7,he=(e,t,n)=>pe({...e,yaw:e.yaw-t*me,pitch:e.pitch+n*U});function ge(e,t,n,r,i){let a=pe({...e,zoom:e.zoom*n}),o=H(fe(V(e,t),...r)),s=H(fe(V(a,t),...i));return!o||!s?a:pe({...a,x:a.x+o[0]-s[0],z:a.z+o[1]-s[1]})}var _e=(e,t)=>Math.abs(e.yaw-t.yaw)+Math.abs(e.pitch-t.pitch)+Math.abs(e.zoom-t.zoom)+Math.abs(e.x-t.x)+Math.abs(e.z-t.z)<.01,ve=(e,t,n)=>{let r=(e,t)=>e+(t-e)*n;return{yaw:r(e.yaw,t.yaw),pitch:r(e.pitch,t.pitch),zoom:r(e.zoom,t.zoom),x:r(e.x,t.x),z:r(e.z,t.z)}},W=24,G=.17,ye=.25;function be({vertices:e},t){let n=e.reduce((e,{at:t})=>Math.max(e,t[1]),0)*t,r=Array(W).fill(G);for(let{at:i}of e){let e=Math.min(23,Math.floor(i[1]*t/n*W));r[e]=Math.max(r[e]??0,Math.hypot(i[0],i[2])*t)}return{height:n,radii:r}}function xe({from:e,way:t},{x:n,y:r,z:i,outline:{height:a,radii:o}}){if(t[1]>-1e-4)return 1/0;for(let s=0;s<=48;s++){let c=a*(1-s/48),l=(c+r-e[1])/t[1],u=o[Math.min(o.length-1,Math.floor(c/a*o.length))]??0;if(Math.hypot(e[0]+t[0]*l-n,e[2]+t[2]*l-i)<u)return l}return 1/0}function Se(e,t,n){let r=t.map(({square:t,own:n,...r})=>({square:t,own:n,far:xe(e,r)})).filter(({far:e})=>e<1/0).sort((e,t)=>e.far-t.far),i=r.findIndex(({own:e})=>!e),a=(i<0?r:r.slice(0,i+1)).map(({square:e})=>e),o=H(e),s=o&&S(...o,n);s&&i<0&&!a.includes(s)&&a.push(s);let c=s&&b(s,n),l=c&&Math.hypot(o[0]-c[0],o[1]-c[1])<ye&&t.every(({square:e})=>e!==s);return{squares:a,piece:r.length>0,dot:l?s:void 0}}function Ce({squares:e,piece:t,dot:n},r,i){let a=r&&i.get(r)||[];if(r&&n&&a.includes(n)&&!(e[0]&&a.includes(e[0])))return{from:r,to:n};if(r&&e[0]===r)return`drop`;for(let t of e){if(r&&a.includes(t))return{from:r,to:t};if(t!==r&&i.has(t))return{choose:t}}return r&&!t?`drop`:`nothing`}var K={last:1,chosen:2,target:4,prize:8,check:16,hint:32,ahead:64,storm:128},q=.105,we=.014,J=.14,Y=`${D}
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
}`,X=`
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
}`,Z=`
/** By squares, from the far left corner: its marks, and how wide the foot is that stands there. */
uniform vec2 squares[64];
int squareOf(vec2 p) {
  vec2 cell = clamp(floor(p + 4.), 0., 7.);
  return int(cell.x + cell.y * 8.);
}
/** The dot of a square where the chosen piece can go: how much of its rim, and of its middle. */
vec2 dotAt(vec2 p) {
  float far = length(fract(p + 4.) - .5), fine = max(fwidth(p.x), fwidth(p.y)) * .8 + .002;
  if (max(abs(p.x), abs(p.y)) > 4. || (int(squares[squareOf(p)].x) & ${K.target}) == 0) return vec2(0);
  return smoothstep(vec2(.2, .165) + fine, vec2(.2, .165) - fine, vec2(far));
}`,Q=(e=`void adorn(inout Surface s) {}`)=>`${D}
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
${A}
${e}
${X}
${Z}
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
  if ((int(squares[squareOf(foot)].x) & ${K.prize}) == 0) colour.rgb = mix(mix(colour.rgb, vec3(.95, .97, .93), .75 * shown.x), vec3(.45, .82, .55), .92 * shown.y);
}`,Te=`${Z}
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
  if ((marks & ${K.last}) != 0) base = mix(base, vec3(.62, .58, .03), .5 + .34 * snow);
  if ((marks & ${K.ahead}) != 0) base = mix(base, vec3(.08, .035, .34), .86 + .06 * snow);
  if ((marks & ${K.chosen}) != 0) base = mix(base, vec3(.1, .42, .1), .68 + .16 * snow);
  if ((marks & ${K.check}) != 0) base = mix(base, vec3(.9, .015, .01), .92 * smoothstep(.72, .3, far));
  vec2 target = dotAt(p);
  base = mix(mix(base, vec3(.9, .92, .8), .55 * target.x), vec3(.03, .22, .05), .95 * target.y);
  if ((marks & ${K.prize}) != 0) {
    float corner = smoothstep(-fine, fine, far - .47) * smoothstep(.5, .5 - 2. * fine, edge);
    base = mix(base, vec3(.03, .26, .05), .95 * corner);
  }
  if ((marks & ${K.hint}) != 0) base = mix(base, vec3(.02, .3, .05), .95 * smoothstep(.05 + fine, .05 - fine, abs(far - .44)));
  if ((marks & ${K.storm}) != 0) {
    // The sign of StormTrack, in the near right corner: there no piece of its own square hides it.
    float sign_ = length(q - .365);
    base = mix(base, vec3(.012, .009, .004), smoothstep(.115 + fine, .115 - fine, sign_));
    base = mix(base, vec3(.62, .115, .004), smoothstep(.09 + fine, .09 - fine, sign_));
  }
  return mix(base, vec3(.02, .3, .05), .9 * smoothstep(fine, -fine, toArrow(p)));
}
/** Little light reaches the ground right beside a foot. */
float beside(vec2 p) {
  float foot = squares[squareOf(p)].y;
  float shade = foot > 0. ? exp(-max(length(fract(p + 4.) - .5) - foot, 0.) * 13.) : 0.;
  for (int i = 0; i < 2; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 13.));
  return 1. - .55 * shade;
}`,Ee=`${D}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`,De=`${D}
in vec3 place, facing;
uniform vec3 eye;
/** The letters and numbers of the frame, one after the other, and 1 when Black sits in front. */
uniform sampler2D letters;
uniform float black;
out vec4 colour;
${A}
${Te}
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
}`,Oe=`
uniform sampler2D heights;
float snowAt(vec2 p) {
  vec2 rim = smoothstep(vec2(4.), vec2(4. - ${J}), abs(p));
  return texture(heights, p / 8. + .5).r * sqrt(rim.x * rim.y);
}`,ke=`
vec3 snowOn(vec2 p) {
  vec2 q = fract(p + 4.), cell = floor(p + 4.);
  vec2 soft = smoothstep(vec2(.5), vec2(.47), abs(q - .5));
  float dark = mix(.5, mod(cell.x + cell.y, 2.), soft.x * soft.y);
  return marked(mix(vec3(.42, .45, .5), vec3(.17, .235, .34), dark), p, 1.);
}`,Ae=`${D}
in vec2 corner;
uniform mat4 camera;
out vec3 place;
${Oe}
void main() {
  // The cloth is coarser than the heights: between its corners the banks would become splinters.
  vec3 e = vec2(.01, 0).xyy;
  float high = (snowAt(corner - e.xz) + snowAt(corner + e.xz) + snowAt(corner - e.zx) + snowAt(corner + e.zx)) / 4.;
  place = vec3(corner.x, max(high * ${q} - ${we}, .002), corner.y);
  gl_Position = camera * vec4(place, 1);
}`,je=`${D}
in vec3 place;
uniform vec3 eye;
out vec4 colour;
${A}
${Te}
${Oe}
${ke}
void main() {
  vec2 p = place.xz;
  float high = snowAt(p);
  // The wood is seen through thin snow, as on the usual board; but not at the rim, where all of it is white.
  float cover = smoothstep(.06, .42, texture(heights, p / 8. + .5).r);
  // What stands higher on the way to the light throws a shadow, on the snow and on the wood.
  float shade = 0.;
  for (int i = 1; i < 5; i++) {
    float far = .022 * float(i);
    shade = max(shade, smoothstep(0., .3, snowAt(p + normalize(KEY.xz) * far) - high - far * KEY.y / length(KEY.xz) / ${q}));
  }
  float onWood = .55 * shade * (1. - cover);
  if (cover + onWood < .01) discard;
  vec2 e = vec2(.014, 0);
  vec3 n = normalize(vec3(snowAt(p - e) - snowAt(p + e), 2. * e.x / ${q}, snowAt(p - e.yx) - snowAt(p + e.yx)));
  Surface s = Surface(snowOn(p), vec3(0), n, .0, .5, 0.);
  float seen = dot(n, KEY) > 0. ? lit(place + vec3(0, .02, 0), .0045) * (1. - .8 * shade) : 0.;
  // On the wood it is as warm as the shadows of the pieces: black would turn the light wood into olive.
  colour = vec4(shine(s, n, normalize(eye - place), beside(p), seen) * cover + vec3(.33, .17, .06) * onWood, cover + onWood);
}`,Me=`${D}
in vec3 wood, place, facing;
uniform vec3 eye;
out vec4 colour;
${A}
${Te}
${ke}
void main() {
  vec3 rough = vec3(noise(wood * 3. + place * 9.), noise(wood * 3. + place * 9. + 40.), noise(wood * 3. + place * 9. + 80.)) - .5;
  vec3 n = normalize(facing + rough * .9);
  Surface s = Surface(snowOn(place.xz), vec3(0), n, .0, .5, 0.);
  float seen = dot(n, KEY) > 0. ? lit(place + n * .02, .0035) : 0.;
  colour = vec4(shine(s, n, normalize(eye - place), beside(place.xz), seen), 1);
}`,Ne=`${D}
in vec2 corner;
uniform mat4 camera;
uniform float below;
out vec2 place;
void main() {
  place = corner * 7.;
  gl_Position = camera * vec4(place.x, below, place.y, 1);
}`,Pe=`${D}
in vec2 place;
uniform float edge;
out vec4 colour;
void main() {
  vec2 q = abs(place - vec2(.12, -.1)) - edge + .25;
  float far = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  colour = vec4(0, 0, 0, .55 * (1. - smoothstep(-.1, 1.35, far)));
}`,$=240,Fe=2048,Ie={point:7,copy:8},Le=8;function Re(){let e=(e,t,n)=>[0,1,2,3].flatMap(r=>Array.from({length:6},(i,a)=>{let o=(r+a/5)*Math.PI/2,[s,c]=[r===0||r===3?1:-1,r<2?1:-1];return[s*(e-t)+t*Math.cos(o),n,c*(e-t)+t*Math.sin(o)]})),[t,n,r]=[e(F-.05,.05,0),e(F,.1,-.05),e(F,.1,-I)],i=[0,1,0],a={vertices:[[0,0,0],...t].map(e=>({at:e,up:i,light:1})),triangles:t.flatMap((e,n)=>[0,1+(n+1)%t.length,1+n])},o=[r,n,t].map(e=>({points:e.slice().reverse(),light:1}));return h(a,_(o))}function ze(){let e=[[1.15,0,.1],[.1,.95,0],[-.1,0,.85],[-.9,.1,0],[0,0,-1.1],[0,-.7,0]].map(e=>({at:e,up:e.map(t=>t/Math.hypot(...e)),light:1}));return p(p({vertices:e,triangles:[0,1,2,2,1,3,3,1,4,4,1,0,2,5,0,3,5,2,4,5,3,0,5,4]}))}function Be(e){let t=Math.min(1,Math.max(0,(4-Math.abs(e))/J));return t*t*(3-2*t)}function Ve(){let e=document.createElement(`canvas`);e.width=1024,e.height=64;let t=e.getContext(`2d`);return t&&(t.fillStyle=`#fff`,t.font=`600 60px system-ui, sans-serif`,t.textAlign=`center`,t.textBaseline=`middle`,[...`abcdefgh12345678`].forEach((e,n)=>t.fillText(e,n*64+32,34))),e}function He(){let e=k(w),t=[-1,1].flatMap(e=>[-1,1].flatMap(t=>[-.05,1.7].map(n=>[e*4.1,n,t*4.1]))),n=Array(16).fill(0);return[0,1,2].forEach(r=>{let i=e.map(e=>e[r]??0),a=t.map(e=>e.reduce((e,t,n)=>e+t*(i[n]??0),0)),[o,s]=[Math.min(...a),Math.max(...a)],c=(r===2?-2:2)/(s-o);i.forEach((e,t)=>n[t*4+r]=e*c),n[12+r]=-(o+s)/2*c}),n[15]=1,n}function Ue(e){let t=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!t)return;let n=[`at`,`up`,`light`,`spot`,`state`],r=M(t,Y,Q(),n),i=M(t,Y,O,n),a=M(t,Ee,De,[`at`,`up`]),o=M(t,Ne,Pe,[`corner`]),s=[r,i,a,o],c,l=ae(t,Fe);t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,Ve()),ie(t);let u=(e,n,r)=>{let i=t.createVertexArray();t.bindVertexArray(i),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,e,t.STATIC_DRAW);let a=n.reduce((e,t)=>e+t,0)*4,o=0;return n.forEach((e,n)=>{t.enableVertexAttribArray(n),t.vertexAttribPointer(n,e,t.FLOAT,!1,a,o*4),o+=e}),r&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(r),t.STATIC_DRAW)),i},d=Re(),f=u(new Float32Array(d.vertices.flatMap(({at:e,up:t})=>[...e,...t])),[3,3],d.triangles),p=u(new Float32Array([-1,-1,1,-1,-1,1,1,1]),[2]),m=new Map,h=[],g=new Set,_=t.createBuffer(),v=He(),y,b=!1,x=!1,S=!0;t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE),t.clearColor(0,0,0,0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);let C=({use:e,place:n},r)=>{e(),t.uniformMatrix4fv(n(`camera`),!1,r.matrix),t.uniformMatrix4fv(n(`lamp`),!1,v),t.uniform3fv(n(`eye`),r.eye),t.uniform1f(n(`steep`),r.back[1]),y&&(t.uniform2fv(n(`squares`),y.squares),t.uniform3fv(n(`walking`),y.walking),t.uniform4fv(n(`arrow`),y.arrow))},ee=(e,n)=>{g.add(e),Object.keys(n?.pictures??{}).forEach((n,r)=>t.uniform1i(e.place(n),3+r));for(let[r,i]of Object.entries(n?.values??{}))E(t,e.place(r),i);[`black`,`white`].forEach((n,r)=>{t.uniform3fv(e.place(`early[${r}]`),j[n].early),t.uniform3fv(e.place(`late[${r}]`),j[n].late),t.uniform1f(e.place(`gain[${r}]`),j[n].gain)})},te=e=>{for(let n of m.values())if(n.copies!==0){e(n),t.bindVertexArray(n.array),t.bindBuffer(t.ARRAY_BUFFER,_);for(let[e,r]of[3,4].entries())t.vertexAttribPointer(r,4,t.FLOAT,!1,Ie.copy*4,(n.first*Ie.copy+e*4)*4);t.drawElementsInstanced(t.TRIANGLES,n.count,t.UNSIGNED_INT,0,n.copies)}},ne=(e,{vertices:n,triangles:r},i,a)=>{let o=new Float32Array(n.length*Ie.point);n.forEach(({at:e,up:t,light:n,stuff:r=0},i)=>o.set([...e,...t,n+2*r],i*Ie.point));let s=u(o,[3,3,1],r);for(let e of[3,4])t.enableVertexAttribArray(e),t.vertexAttribDivisor(e,1);m.set(e,{array:s,count:r.length,program:i,look:a,first:0,copies:0}),S=!0};return{ready(){if(t.isContextLost())return!1;for(;s[0]?.ready();)s[0].check(),s.shift();return s.length===0},has:e=>m.has(e),retell(e,t){let n=m.get(e);n?.look&&(Object.assign(n.look.values,t),g.delete(n.program))},async shape(e,i,a){let o=a?M(t,Y,Q(a.code),n):r;if(a){for(;!o.ready();)await new Promise(e=>setTimeout(e,Le));o.check()}Object.values(a?.pictures??{}).forEach((e,n)=>{t.activeTexture(t.TEXTURE3+n),T(t,e)}),ne(e,i,o,a)},side(e){b=e},stand(e){let n=[];for(let[t,r]of m){let i=e.filter(({shape:e})=>e===t).map(({x:e,y:t,z:n,size:r,turn:i,white:a,snow:o,glow:s})=>[e,t,n,r,i,+!!a,o,s]);t===`lump`&&x&&i.push(...h.flat()),r.first=n.length/Ie.copy,r.copies=i.length,n.push(...i.flat())}t.bindBuffer(t.ARRAY_BUFFER,_),t.bufferData(t.ARRAY_BUFFER,new Float32Array(n),t.DYNAMIC_DRAW),S=!0},mark(e){y=e},winter(){if(c)return;t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texStorage2D(t.TEXTURE_2D,1,t.R16F,512,512),ie(t);let e=new Float32Array(116162),r=new Uint32Array(1440*$);for(let t=0;t<241;t++)for(let n=0;n<241;n++){let i=t*241+n;e.set([n/$*8-4,t/$*8-4],2*i),n<$&&t<$&&r.set([i,i+241,i+1,i+1,i+241,i+241+1],6*(t*$+n))}let i=u(e,[2],r);c={program:M(t,Ae,je,[`corner`]),array:i,count:r.length};let a=M(t,Y,Me,n);ne(`lump`,ze(),a),s.push(c.program,a)},fall(e,n,r,i){h[n*8+e]=i.map(({x:t,y:r,wide:i,on:a})=>{let[o,s]=[e-3.5+t,n-3.5+r],c=a*Math.sqrt(Be(o)*Be(s));return[o,Math.max(0,c*q-we)+.2*i,s,i,99*t,1,0,0]}),t.activeTexture(t.TEXTURE2),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texSubImage2D(t.TEXTURE_2D,0,e*64,n*64,64,64,t.RED,t.FLOAT,r)},snowy(e){x=e},draw(n){t.isContextLost()||(t.bindVertexArray(null),S&&(S=!1,t.activeTexture(t.TEXTURE0),t.bindFramebuffer(t.FRAMEBUFFER,l),t.viewport(0,0,Fe,Fe),t.clear(t.DEPTH_BUFFER_BIT),i.use(),t.uniformMatrix4fv(i.place(`camera`),!1,v),t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(1.5,3),te(()=>void 0),t.disable(t.POLYGON_OFFSET_FILL)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),te(({program:e,look:t})=>{C(e,n),g.has(e)||ee(e,t)}),C(a,n),t.uniform1i(a.place(`letters`),1),t.uniform1f(a.place(`black`),+!!b),t.bindVertexArray(f),t.drawElements(t.TRIANGLES,d.triangles.length,t.UNSIGNED_INT,0),t.enable(t.BLEND),x&&c&&(C(c.program,n),t.uniform1i(c.program.place(`heights`),2),t.bindVertexArray(c.array),t.drawElements(t.TRIANGLES,c.count,t.UNSIGNED_INT,0)),t.disable(t.CULL_FACE),C(o,n),t.uniform1f(o.place(`below`),-I),t.uniform1f(o.place(`edge`),F),t.bindVertexArray(p),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.enable(t.CULL_FACE),t.disable(t.BLEND))},free(){t.getExtension(`WEBGL_lose_context`)?.loseContext()}}}var We=.72,Ge={p:.42,n:.45,b:.5,r:.47,q:.55,k:.55},Ke={p:0,n:.5,b:0,r:0,q:0,k:0},qe=v.yaw,Je=260,Ye=380,Xe=110,Ze=900,Qe=.13,$e=9,et=2.5,tt=2500,nt=3e3,rt=e=>e*e*(3-2*e);function it(e,t,n){let r=window.matchMedia(`(prefers-reduced-motion: reduce)`),i=new AbortController,{signal:a}=i,o,s=new Map,c=new Map,l=({storm:e,kind:t})=>e&&t===u&&o?.has(`storm`)?`storm`:t,u,d,p,h,_,v=e=>(Ge[e.kind]+(l(e)===`storm`?.055:0))*We,S=!1,w,T=[],E,ie=0,D,ae,O,k,A=pe(t),j,M,N=[],P=0,F=!0,I=()=>e.height>0?e.width/e.height:1,ce=(e,t)=>{let[n,r]=b(e,t);return n+3.5+(r+3.5)*8},le=()=>{let e=w?.snow?.ground;if(o?.snowy(e!==void 0&&j!==void 0),e&&j&&o&&w)for(let[t,n]of Object.entries(e)){let e=ce(t,w.black),r=T.find(e=>e.square===t&&!e.taken),i=r?v(r):0;if(N[e]===`${n} ${i}`)continue;N[e]=`${n} ${i}`;let[a,s]=[e%8,Math.floor(e/8)];o.fall(a,s,j.heightsOf(a,s,n,64),j.lumpsOf(a,s,n,i))}},L=({black:e,dests:t,lastMove:n,hint:r,storm:i},a)=>{let o={squares:new Float32Array(128),walking:new Float32Array(6),arrow:new Float32Array(4)},s=(t,n)=>{let r=ce(t,e)*2;o.squares[r]=(o.squares[r]??0)+n},c=0;for(let{man:t,x:n,z:r}of a){let i=v(t);t.from===t.square&&!t.taken?o.squares[ce(t.square,e)*2+1]=i:!t.taken&&c<2&&o.walking.set([n,r,i],3*c++)}for(let e of n??[])s(e,K.last);if(i&&s(i.square,K.storm),E&&s(E,K.check),O)for(let e of[O.from,O.to])s(e,K.ahead);if(D){s(D.square,K.chosen);let e=new Set(T.map(({square:e})=>e));for(let n of t.get(D.square)??[])s(n,e.has(n)?K.prize:K.target)}if(r?.kind===`piece`&&s(r.square,K.hint),r?.kind===`move`){for(let e of[r.from,r.to])s(e,K.hint);o.arrow.set([...b(r.from,e),...b(r.to,e)])}return o},R=e=>{if(!w||!o)return!1;let t=r.matches?1:(e-ie)/Je,n=D?r.matches?1:Math.min(1,(e-D.at)/Xe):0;t>=1&&te(T)&&(T=ne(T));let{black:i,snow:a}=w,s=[],c=T.map(e=>{let{x:r,y:o,z:c,size:u}=y(e,t,i);s.push({man:e,x:r,z:c});let d=D?.square===e.square&&!e.taken,f=d?rt(n):e.from===ae&&e.from!==e.square?1-rt(Math.min(1,t)):0,p=e.white!==i,m=l(e);return{shape:m,white:e.white,x:r,y:o+Qe*f,z:c,size:u*We,turn:(m===`storm`?qe:Ke[e.kind])+(p?0:Math.PI),snow:j&&a&&!e.taken&&e.from===e.square?a.pieces[e.square]??0:0,glow:e.square===E&&!e.taken&&!d?-1:f}});return t>.65&&le(),o.stand(c),o.mark(L(w,s)),t<1||D!==void 0&&n<1},z=()=>{try{return o?.ready()??!1}catch(e){return X(`failed`,e),!1}},ue=t=>{if(P=0,!o||!S||!w)return;if(!z())return B();let n=!1;if(k){let e=r.matches?1:Math.min(1,(t-k.at)/Ye);A=ve(k.from,se,rt(e)),n=e<1,n||(k=void 0)}if(h){let{from:e,to:i,at:a}=h,s=r.matches?1:Math.min(1,Math.max(0,(t-a)/Ze));o.retell(`storm`,{shown:i.map((t,n)=>(e[n]??0)+(t-(e[n]??0))*rt(s))}),s===1?h=void 0:n=!0}F&&=R(t),o.draw(V(A,I())),n||F?B():e.dataset.rest=JSON.stringify(A)},B=()=>{P!==0||a.aborted||(delete e.dataset.rest,P=requestAnimationFrame(ue))},H=()=>{F=!0,B()},me=()=>{let t=Math.min(et,window.devicePixelRatio),[n,r]=[Math.round(e.clientWidth*t),Math.round(e.clientHeight*t)];n===0||r===0||n===e.width&&r===e.height||(e.width=n,e.height=r,S&&z()&&o?.draw(V(A,I())))},U=new Map,W,G=!1,ye=({x:t,y:n})=>{let r=e.getBoundingClientRect();return[(t-r.left)/r.width,(n-r.top)/r.height]},xe=e=>{if(!w||!S)return;let{black:t,dests:r,early:i}=w,a=T.filter(({taken:e})=>!e).flatMap(e=>{let{square:n,white:r}=e,i=c.get(l(e)),[a,o]=b(n,t);return i?[{square:n,own:r!==t,x:a,y:n===D?.square?Qe:0,z:o,outline:i}]:[]}),o=Ce(Se(fe(V(A,I()),...ye(e)),a,t),D?.square,r);(o!==`nothing`||O)&&(O=void 0,D=void 0,typeof o==`object`&&(`choose`in o?(D={square:o.choose,at:performance.now()},i||n.pick()):i?O=o:(ae=o.from,n.move(o.from,o.to,!1))),H())},q=(t,n,r=!0)=>e.addEventListener(t,n,{signal:a,passive:r});q(`pointerdown`,t=>{t.button===0&&U.size!==2&&(e.setPointerCapture(t.pointerId),U.set(t.pointerId,{x:t.clientX,y:t.clientY}),W=U.size===1?{x:t.clientX,y:t.clientY}:void 0)}),q(`pointermove`,t=>{let n=U.get(t.pointerId);if(!n)return;let r={x:t.clientX,y:t.clientY};if(W&&Math.hypot(r.x-W.x,r.y-W.y)<$e)return;let i=W??n;W=void 0,k=void 0;let a=[...U].find(([e])=>e!==t.pointerId)?.[1];if(U.set(t.pointerId,r),a){let[e,t]=[n,r].map(e=>Math.max(20,Math.hypot(e.x-a.x,e.y-a.y))),[i,o]=[n,r].map(e=>ye({x:(e.x+a.x)/2,y:(e.y+a.y)/2}));A=ge(A,I(),t/e,i,o)}else A=he(A,(r.x-i.x)/e.clientWidth,(r.y-i.y)/e.clientWidth);G=!0,B()});let we=(e,t)=>{U.delete(e.pointerId)&&(t&&W&&xe(W),W=void 0,U.size>0||!G||(G=!1,n.look(A)))};q(`pointerup`,e=>we(e,!0)),q(`pointercancel`,e=>we(e,!1));let J;q(`wheel`,e=>{let t=ye({x:e.clientX,y:e.clientY}),r=ge(A,I(),Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),t,t);_e(r,A)||(e.preventDefault(),A=r,k=void 0,B(),clearTimeout(J),J=setTimeout(()=>n.look(A),300))},!1);let Y=()=>{if(o=Ue(e),o){N=[],j&&o.winter();for(let[e,{shape:t,look:n}]of s)Q(e,t,n).then(H,console.error);w&&o.side(w.black),F=!0}},X=(e,t)=>{a.aborted||(t!==void 0&&console.error(t),n.tell(e))},Z;e.addEventListener(`webglcontextlost`,e=>{e.preventDefault();let t=()=>{Z=setTimeout(()=>document.hidden?t():X(`failed`,`The 3D board was lost`),tt)};clearTimeout(Z),t()},{signal:a}),e.addEventListener(`webglcontextrestored`,()=>{clearTimeout(Z);try{Y(),B()}catch(e){X(`failed`,e)}},{signal:a});let Q=async(e,t,n)=>{s.set(e,n?{shape:t,look:n}:{shape:t}),c.set(e,be(t,We));try{await o?.shape(e,t,n)}catch(t){throw s.delete(e),t}},Te=()=>new Promise(e=>setTimeout(e,0)),Ee=async()=>{let e=w?.storm,t=e&&T.find(({square:t,taken:n})=>t===e.square&&!n)?.kind;if(e&&t&&t!==d){d=t;try{let{stormOf:n,shownOf:r}=await oe(async()=>{let{stormOf:e,shownOf:t}=await import(`./drums-CExaZ2km.js`);return{stormOf:e,shownOf:t}},__vite__mapDeps([0,1,2])),{shape:i,look:o}=await n(t,e.number,`board`,Ke[t]-qe);if(a.aborted||d!==t||(await Q(`storm`,i,o),d!==t))return;u=t,_=r,p=e.number,h=void 0,De()}catch(e){console.error(e)}}},De=()=>{let e=w?.storm?.number;if(e===void 0||p===void 0||!_||e===p)return;let t=_(p),n=_(e).map((e,n)=>Math.round(e)<Math.round(t[n]??0)?e+10:e);p=e,h={from:t,to:n,at:performance.now()}};return f(e,me,a),document.addEventListener(`visibilitychange`,()=>document.hidden||B(),{signal:a}),(async()=>{if(Y(),!o)return X(`unsupported`);for(let e of m){let t=await g(e,`board`);if(a.aborted)return;await Q(e,t),await Te()}for(await Promise.race([Promise.all([Ee().then(H),M]),new Promise(e=>setTimeout(e,nt))]);!a.aborted&&!z();)await Te();a.aborted||(S=!0,me(),ue(performance.now()),X(`ready`))})().catch(e=>X(`failed`,e)),{show(e){let t=w!==void 0&&w.black!==e.black,n=x(e.fen,e.storm?.square),r=e.waiting?C(n,e.waiting.from,e.waiting.to):n;t&&(N=[]),!w||t?(o?.side(e.black),T=r):ee(T,r)||(T=re(T,r,e.lastMove),ie=performance.now()),w=e;let i=e.fen.split(` `)[1]===`w`;E=e.check?r.find(e=>e.kind===`k`&&e.white===i)?.square:void 0,D&&!e.dests.has(D.square)&&(D=void 0),De(),S&&Ee().then(H),H()},winter(e){M=e;let t=t=>{a.aborted||M!==e||(j=t,N=[],t&&o?.winter(),H())};e?e.then(t):t(void 0)},playAhead(){if(!O)return;let{from:e,to:t}=O;O=void 0,H(),w?.dests.get(e)?.includes(t)&&(ae=void 0,n.move(e,t,!0))},forget(){O&&(O=void 0,H())},home(){clearTimeout(J),G=!1,k={from:A,at:performance.now()},n.look(se),B()},placeOf(e,t=0){let[n,r]=b(e,w?.black??!1);return de(V(A,I()),[n,t,r])},close(){i.abort(),clearTimeout(Z),clearTimeout(J),cancelAnimationFrame(P),o?.free()}}}var at=.45;function ot(o){let{stage:l,shown:p,movableColor:m}=o,h=o.premove===!0&&m!==o.turnColor,g=r(()=>h&&m&&m!==`both`?N(o.fen,m):o.dests,[h,o.fen,m,o.dests]),_=e(null),v=e(null),y=e(null),b=e(o);b.current=o;let x=s({...o,silent:o.silent||!p},e=>{e&&o.snow&&y.current?.step(o.snow,e=>l.current?.placeOf(e,at)??[0,0])});n(()=>{if(!v.current)return;let e=it(v.current,o.camera??se,{tell:e=>b.current.tell(e),pick:d,move(e,t,n){x.current=e+t,b.current.onMove(e,t,n)},look:e=>b.current.onLook(_e(e,se)?null:e)});return l.current=e,()=>{e.close(),l.current=null}},[]),n(()=>{l.current?.show({fen:o.fen,black:o.orientation===`black`,dests:g,early:h,lastMove:o.lastMove,check:o.inCheck,waiting:o.waiting,hint:o.hint,storm:o.storm,snow:o.snow})},[o.fen,o.orientation,g,h,o.waiting,o.storm,o.snow,o.hint&&JSON.stringify(o.hint)]),t(()=>{o.premove!==void 0&&(o.premove?m===o.turnColor&&l.current?.playAhead():l.current?.forget())},[o.fen,o.turnColor,m,o.syncKey,o.premove]);let S=()=>u(()=>oe(()=>import(`./cover3d-BKEGeVEB.js`),__vite__mapDeps([3,4,5,6,7,8,9,10,2,11,12,13]))).catch(()=>void 0),C=c();return n(()=>{if(C)return l.current?.winter(S()),()=>l.current?.winter(void 0)},[C]),t(()=>{if(!C||!p)return;let e=new AbortController;return S().then(t=>{!e.signal.aborted&&t&&_.current&&(y.current=t.openWeather(_.current,()=>_.current),f(_.current,y.current.place,e.signal))}),()=>{e.abort(),y.current?.free(),y.current=null}},[C,p]),a(`div`,{class:`board3d${p?``:` board3d-coming`}`,ref:_,children:a(`canvas`,{ref:v,role:`img`,"aria-label":i.board3d.label})})}export{ot as Board3D};