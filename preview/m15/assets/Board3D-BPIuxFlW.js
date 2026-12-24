const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/drums-B6inPr6V.js","assets/spin-BrAboiTt.js","assets/preload-helper-BUKFn7hl.js","assets/cover3d-lREjF_pF.js","assets/weather-BBAJMSBz.js","assets/store-DwNA2638.js","assets/hooks-CDo_0mB8.js","assets/puzzle-types-C3Hvq8rW.js","assets/error-DwLpsZPe.js","assets/schema-D7q2J7dh-ZgELwGIg.js","assets/fsrs-6-Bt0f3F6X-CutOtfCW.js","assets/constants-YU7EeO-L-DlrzGcdf.js","assets/build-info-DwnfbH00.js","assets/sound-D4gjINs1.js","assets/sounds-D1P-7DXb.js","assets/weather-CGOZC8cE.css"])))=>i.map(i=>d[i]);
import{n as e,r as t,t as n}from"./hooks-CDo_0mB8.js";import{i as r,t as i}from"./jsxRuntime-9Z4UKRcQ.js";import{i as a,n as o,r as s}from"./winter-BYTo5RGn.js";import{a as c}from"./move-sound-JyknHouT.js";import{t as l}from"./watch-size-Cf-09l7e.js";import{_ as u,c as d,d as f,l as p,p as m,t as h}from"./spin-BrAboiTt.js";import{a as g,c as _,d as v,f as y,i as b,l as x,o as S,r as C,s as w,t as T,u as E}from"./renderer-DYAOoKqW.js";import{t as ee}from"./preload-helper-BUKFn7hl.js";var D={yaw:0,pitch:.9,zoom:1,x:0,z:0},O={lowest:.42,highest:Math.PI/2,farthest:1,nearest:3},k=4.44,te=.3,A=1.42,j=3.6,M=Math.tan(11*Math.PI/180),N=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],P=(e,t,n)=>Math.min(n,Math.max(t,e)),F=[-1,1].flatMap(e=>[-1,1].flatMap(t=>[[e*k,0,t*k],[e*k,-.3,t*k],[e*j,A,t*j]]));function ne(e,t,n,r){let i=16,a=[0,0];for(let o=0;o<8;o++){let[o,s,c,l]=[1/0,-1/0,1/0,-1/0];for(let a of F){let u=(i-N(a,n))*M,[d,f]=[N(a,e)/u/r,N(a,t)/u];[o,s,c,l]=[Math.min(o,d),Math.max(s,d),Math.min(c,f),Math.max(l,f)]}a=[-(o+s)/2,-(c+l)/2],i*=Math.max(s-o,l-c)/2/.985}return{away:i,shift:a}}function I({yaw:e,pitch:t,zoom:n,x:r,z:i},a){let[o,s,c,l]=[Math.cos(e),Math.sin(e),Math.cos(t),Math.sin(t)],u=[o,0,-s],d=[-l*s,c,-l*o],f=[c*s,l,c*o],{away:p,shift:m}=ne(u,d,f,a),h=p/n,g=[r+f[0]*h,f[1]*h,i+f[2]*h],[_,v]=[Math.max(.2,h-8),h+8],[y,b]=[1/M/a,1/M],[x,S]=[(v+_)/(v-_),-2*v*_/(v-_)],C={right:-N(g,u),up:-N(g,d),back:-N(g,f)},w=(e,t,n,r=0)=>[y*e-m[0]*n,b*t-m[1]*n,-x*n+r,-n];return{matrix:[...[0,1,2].flatMap(e=>w(u[e]??0,d[e]??0,f[e]??0)),...w(C.right,C.up,C.back,S)],eye:g,right:u,up:d,back:f,aspect:a,shift:m}}function re({matrix:e},[t,n,r]){let i=i=>(e[i]??0)*t+(e[i+4]??0)*n+(e[i+8]??0)*r+(e[i+12]??0);return[.5+i(0)/i(3)/2,.5-i(1)/i(3)/2]}function ie({eye:e,right:t,up:n,back:r,aspect:i,shift:a},o,s){let c=(2*o-1-a[0])*i*M,l=(1-2*s-a[1])*M;return{from:e,way:[0,1,2].map(e=>(t[e]??0)*c+(n[e]??0)*l-(r[e]??0))}}function L({from:e,way:t}){if(t[1]>-1e-4)return;let n=-e[1]/t[1];return[e[0]+t[0]*n,e[2]+t[2]*n]}function R({yaw:e,pitch:t,zoom:n,x:r,z:i}){let a=P(n,O.farthest,O.nearest),o=k*(1-1/a);return{yaw:e-2*Math.PI*Math.round(e/(2*Math.PI)),pitch:P(t,O.lowest,O.highest),zoom:a,x:P(r,-o,o),z:P(i,-o,o)}}var z=Math.PI,B=1.7,ae=(e,t,n)=>R({...e,yaw:e.yaw-t*z,pitch:e.pitch+n*B});function oe(e,t,n,r,i){let a=R({...e,zoom:e.zoom*n}),o=L(ie(I(e,t),...r)),s=L(ie(I(a,t),...i));return!o||!s?a:R({...a,x:a.x+o[0]-s[0],z:a.z+o[1]-s[1]})}var se=(e,t)=>Math.abs(e.yaw-t.yaw)+Math.abs(e.pitch-t.pitch)+Math.abs(e.zoom-t.zoom)+Math.abs(e.x-t.x)+Math.abs(e.z-t.z)<.01,ce=(e,t,n)=>{let r=(e,t)=>e+(t-e)*n;return{yaw:r(e.yaw,t.yaw),pitch:r(e.pitch,t.pitch),zoom:r(e.zoom,t.zoom),x:r(e.x,t.x),z:r(e.z,t.z)}},V={knight:.7,castle:1.15,slide:.1};function H(e,t){let n=e.charCodeAt(0)-97-3.5,r=4.5-Number(e[1]);return t?[-n,-r]:[n,r]}function le(e,t,n){let[r,i]=(n?[-e,-t]:[e,t]).map(e=>Math.floor(e+4));if(!(r<0||r>7||i<0||i>7))return`${String.fromCharCode(97+r)}${8-i}`}function ue(e,t){let n=[];return(e.split(` `)[0]??``).split(`/`).forEach((e,r)=>{let i=0;for(let a of e){if(/\d/.test(a)){i+=Number(a);continue}let e=`${String.fromCharCode(97+i)}${8-r}`,o=a.toLowerCase();n.push({kind:o,white:a!==o,storm:e===t,square:e,from:e,hop:0,taken:!1}),i++}}),n}var de=(e,t,n)=>e.filter(({square:e})=>e!==n).map(e=>e.square===t?{...e,square:n,from:n}:e),U=(e,t)=>Math.hypot(e.charCodeAt(0)-t.charCodeAt(0),Number(e[1])-Number(t[1])),W=(e,t)=>e.kind===t.kind&&e.white===t.white&&e.storm===t.storm;function fe(e,t,n){let r=e.filter(({taken:e})=>!e),i=new Set,a=t.map(e=>{let t=r.find(t=>t.square===e.square&&W(t,e));return t&&i.add(t),t?{...e}:{...e,from:``}}),o=new Set(r.filter(e=>!i.has(e))),s=(e,t)=>{t&&o.delete(t),e.from=t?.square??e.square},c=a.filter(({from:e})=>e===``),l=n&&c.find(({square:e})=>e===n[1]);if(l){let e=[...o].find(({square:e,white:t})=>e===n[0]&&t===l.white);e&&s(l,e)}let u=c.filter(({from:e})=>e===``).flatMap(e=>[...o].filter(t=>W(e,t)).map(t=>({man:e,other:t,far:U(e.square,t.square)}))).sort((e,t)=>e.far-t.far);for(let{man:e,other:t}of u)e.from===``&&o.has(t)&&s(e,t);let d=c.find(({kind:e,from:t,square:n})=>e===`k`&&t!==``&&U(t,n)===2);for(let e of c)e.from===``&&(e.from=e.square),e.from!==e.square&&(e.hop=e.kind===`n`?V.knight:d&&e.kind===`r`&&e.white===d.white?V.castle:V.slide);let f=new Set(a.filter(({from:e,square:t})=>e===t).map(({square:e})=>e)),p=[...o].filter(({square:e})=>!f.has(e)).map(e=>({...e,from:e.square,hop:0,taken:!0}));return[...a,...p]}function pe(e,t){let n=e=>e.filter(({taken:e})=>!e).map(({square:e,kind:t,white:n,storm:r})=>[e,t,n,r].join()).sort().join(` `);return n(e)===n(t)}var me=e=>e.filter(({taken:e})=>!e).map(e=>({...e,from:e.square,hop:0})),he=e=>e.some(({taken:e,from:t,square:n})=>e||t!==n);function ge({square:e,from:t,hop:n,taken:r},i,a){let[o,s]=H(t,a),[c,l]=H(e,a),u=Math.min(1,Math.max(0,i)),d=u*u*(3-2*u),f=r?Math.min(1,Math.max(0,(.95-u)/.4)):1;return{x:o+(c-o)*d,y:n*Math.sin(Math.PI*d),z:s+(l-s)*d,size:f}}var G=24,_e=.17,K=.25;function ve({vertices:e},t){let n=e.reduce((e,{at:t})=>Math.max(e,t[1]),0)*t,r=Array(G).fill(_e);for(let{at:i}of e){let e=Math.min(23,Math.floor(i[1]*t/n*G));r[e]=Math.max(r[e]??0,Math.hypot(i[0],i[2])*t)}return{height:n,radii:r}}function q({from:e,way:t},{x:n,y:r,z:i,outline:{height:a,radii:o}}){if(t[1]>-1e-4)return 1/0;for(let s=0;s<=48;s++){let c=a*(1-s/48),l=(c+r-e[1])/t[1],u=o[Math.min(o.length-1,Math.floor(c/a*o.length))]??0;if(Math.hypot(e[0]+t[0]*l-n,e[2]+t[2]*l-i)<u)return l}return 1/0}function ye(e,t,n){let r=t.map(({square:t,own:n,...r})=>({square:t,own:n,far:q(e,r)})).filter(({far:e})=>e<1/0).sort((e,t)=>e.far-t.far),i=r.findIndex(({own:e})=>!e),a=(i<0?r:r.slice(0,i+1)).map(({square:e})=>e),o=L(e),s=o&&le(...o,n);s&&i<0&&!a.includes(s)&&a.push(s);let c=s&&H(s,n),l=c&&Math.hypot(o[0]-c[0],o[1]-c[1])<K&&t.every(({square:e})=>e!==s);return{squares:a,piece:r.length>0,dot:l?s:void 0}}function be({squares:e,piece:t,dot:n},r,i){let a=r&&i.get(r)||[];if(r&&n&&a.includes(n)&&!(e[0]&&a.includes(e[0])))return{from:r,to:n};if(r&&e[0]===r)return`drop`;for(let t of e){if(r&&a.includes(t))return{from:r,to:t};if(t!==r&&i.has(t))return{choose:t}}return r&&!t?`drop`:`nothing`}var J={last:1,chosen:2,target:4,prize:8,check:16,hint:32},Y=.105,X=.014,Z=`${b}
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
}`,xe=`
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
}`,Se=`
/** By squares, from the far left corner: its marks, and how wide the foot is that stands there. */
uniform vec2 squares[64];
int squareOf(vec2 p) {
  vec2 cell = clamp(floor(p + 4.), 0., 7.);
  return int(cell.x + cell.y * 8.);
}
/** The dot of a square where the chosen piece can go: how much of its rim, and of its middle. */
vec2 dotAt(vec2 p) {
  float far = length(fract(p + 4.) - .5), fine = max(fwidth(p.x), fwidth(p.y)) * .8 + .002;
  if (max(abs(p.x), abs(p.y)) > 4. || (int(squares[squareOf(p)].x) & ${J.target}) == 0) return vec2(0);
  return smoothstep(vec2(.2, .165) + fine, vec2(.2, .165) - fine, vec2(far));
}`,Ce=(e=`void adorn(inout Surface s) {}`)=>`${b}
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
${w}
${e}
${xe}
${Se}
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
  if ((int(squares[squareOf(foot)].x) & ${J.prize}) == 0) colour.rgb = mix(mix(colour.rgb, vec3(.95, .97, .93), .75 * shown.x), vec3(.45, .82, .55), .92 * shown.y);
}`,we=`${Se}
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
  if ((marks & ${J.last}) != 0) base = mix(base, vec3(.62, .58, .03), .5 + .34 * snow);
  if ((marks & ${J.chosen}) != 0) base = mix(base, vec3(.1, .42, .1), .68 + .16 * snow);
  if ((marks & ${J.check}) != 0) base = mix(base, vec3(.9, .015, .01), .92 * smoothstep(.72, .3, far));
  vec2 target = dotAt(p);
  base = mix(mix(base, vec3(.9, .92, .8), .55 * target.x), vec3(.03, .22, .05), .95 * target.y);
  if ((marks & ${J.prize}) != 0) {
    float corner = smoothstep(-fine, fine, far - .47) * smoothstep(.5, .5 - 2. * fine, edge);
    base = mix(base, vec3(.03, .26, .05), .95 * corner);
  }
  if ((marks & ${J.hint}) != 0) base = mix(base, vec3(.02, .3, .05), .95 * smoothstep(.05 + fine, .05 - fine, abs(far - .44)));
  return mix(base, vec3(.02, .3, .05), .9 * smoothstep(fine, -fine, toArrow(p)));
}
/** Little light reaches the ground right beside a foot. */
float beside(vec2 p) {
  float foot = squares[squareOf(p)].y;
  float shade = foot > 0. ? exp(-max(length(fract(p + 4.) - .5) - foot, 0.) * 13.) : 0.;
  for (int i = 0; i < 2; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 13.));
  return 1. - .55 * shade;
}`,Te=`${b}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`,Ee=`${b}
in vec3 place, facing;
uniform vec3 eye;
/** The letters and numbers of the frame, one after the other, and 1 when Black sits in front. */
uniform sampler2D letters;
uniform float black;
out vec4 colour;
${w}
${we}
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
}`,De=`
uniform sampler2D heights;
float snowAt(vec2 p) {
  vec2 rim = smoothstep(vec2(4.), vec2(3.86), abs(p));
  return texture(heights, p / 8. + .5).r * sqrt(rim.x * rim.y);
}`,Oe=`
vec3 snowOn(vec2 p) {
  vec2 q = fract(p + 4.), cell = floor(p + 4.);
  vec2 soft = smoothstep(vec2(.5), vec2(.47), abs(q - .5));
  float dark = mix(.5, mod(cell.x + cell.y, 2.), soft.x * soft.y);
  return marked(mix(vec3(.42, .45, .5), vec3(.17, .235, .34), dark), p, 1.);
}`,ke=`${b}
in vec2 corner;
uniform mat4 camera;
out vec3 place;
${De}
void main() {
  // The cloth is coarser than the heights: between its corners the banks would become splinters.
  vec3 e = vec2(.01, 0).xyy;
  float high = (snowAt(corner - e.xz) + snowAt(corner + e.xz) + snowAt(corner - e.zx) + snowAt(corner + e.zx)) / 4.;
  place = vec3(corner.x, max(high * ${Y} - ${X}, .002), corner.y);
  gl_Position = camera * vec4(place, 1);
}`,Ae=`${b}
in vec3 place;
uniform vec3 eye;
out vec4 colour;
${w}
${we}
${De}
${Oe}
void main() {
  vec2 p = place.xz;
  float high = snowAt(p);
  // The wood is seen through thin snow, as on the usual board.
  float cover = smoothstep(.06, .42, high);
  // What stands higher on the way to the light throws a shadow, on the snow and on the wood.
  float shade = 0.;
  for (int i = 1; i < 5; i++) {
    float far = .022 * float(i);
    shade = max(shade, smoothstep(0., .3, snowAt(p + normalize(KEY.xz) * far) - high - far * KEY.y / length(KEY.xz) / ${Y}));
  }
  float onWood = .55 * shade * (1. - cover);
  if (cover + onWood < .01) discard;
  vec2 e = vec2(.014, 0);
  vec3 n = normalize(vec3(snowAt(p - e) - snowAt(p + e), 2. * e.x / ${Y}, snowAt(p - e.yx) - snowAt(p + e.yx)));
  Surface s = Surface(snowOn(p), vec3(0), n, .0, .5, 0.);
  float seen = dot(n, KEY) > 0. ? lit(place + vec3(0, .02, 0), .0045) * (1. - .8 * shade) : 0.;
  colour = vec4(shine(s, n, normalize(eye - place), beside(p), seen) * cover, cover + onWood);
}`,je=`${b}
in vec3 wood, place, facing;
uniform vec3 eye;
out vec4 colour;
${w}
${we}
${Oe}
void main() {
  vec3 rough = vec3(noise(wood * 3. + place * 9.), noise(wood * 3. + place * 9. + 40.), noise(wood * 3. + place * 9. + 80.)) - .5;
  vec3 n = normalize(facing + rough * .9);
  Surface s = Surface(snowOn(place.xz), vec3(0), n, .0, .5, 0.);
  float seen = dot(n, KEY) > 0. ? lit(place + n * .02, .0035) : 0.;
  colour = vec4(shine(s, n, normalize(eye - place), beside(place.xz), seen), 1);
}`,Me=`${b}
in vec2 corner;
uniform mat4 camera;
uniform float below;
out vec2 place;
void main() {
  place = corner * 7.;
  gl_Position = camera * vec4(place.x, below, place.y, 1);
}`,Ne=`${b}
in vec2 place;
uniform float edge;
out vec4 colour;
void main() {
  vec2 q = abs(place - vec2(.12, -.1)) - edge + .25;
  float far = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  colour = vec4(0, 0, 0, .55 * (1. - smoothstep(-.1, 1.35, far)));
}`,Q=240,Pe=2048,$={point:7,copy:8},Fe=8;function Ie(){let e=(e,t,n)=>[0,1,2,3].flatMap(r=>Array.from({length:6},(i,a)=>{let o=(r+a/5)*Math.PI/2,[s,c]=[r===0||r===3?1:-1,r<2?1:-1];return[s*(e-t)+t*Math.cos(o),n,c*(e-t)+t*Math.sin(o)]})),[t,n,r]=[e(k-.05,.05,0),e(k,.1,-.05),e(k,.1,-te)],i=[0,1,0],a={vertices:[[0,0,0],...t].map(e=>({at:e,up:i,light:1})),triangles:t.flatMap((e,n)=>[0,1+(n+1)%t.length,1+n])},o=[r,n,t].map(e=>({points:e.slice().reverse(),light:1}));return f(a,m(o))}function Le(){let e=[[1.15,0,.1],[.1,.95,0],[-.1,0,.85],[-.9,.1,0],[0,0,-1.1],[0,-.7,0]].map(e=>({at:e,up:e.map(t=>t/Math.hypot(...e)),light:1}));return u(u({vertices:e,triangles:[0,1,2,2,1,3,3,1,4,4,1,0,2,5,0,3,5,2,4,5,3,0,5,4]}))}function Re(){let e=document.createElement(`canvas`);e.width=1024,e.height=64;let t=e.getContext(`2d`);return t&&(t.fillStyle=`#fff`,t.font=`600 60px system-ui, sans-serif`,t.textAlign=`center`,t.textBaseline=`middle`,[...`abcdefgh12345678`].forEach((e,n)=>t.fillText(e,n*64+32,34))),e}function ze(){let e=C(g),t=[-1,1].flatMap(e=>[-1,1].flatMap(t=>[-.05,1.7].map(n=>[e*4.1,n,t*4.1]))),n=Array(16).fill(0);return[0,1,2].forEach(r=>{let i=e.map(e=>e[r]??0),a=t.map(e=>e.reduce((e,t,n)=>e+t*(i[n]??0),0)),[o,s]=[Math.min(...a),Math.max(...a)],c=(r===2?-2:2)/(s-o);i.forEach((e,t)=>n[t*4+r]=e*c),n[12+r]=-(o+s)/2*c}),n[15]=1,n}function Be(e){let t=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!t)return;let n=[`at`,`up`,`light`,`spot`,`state`],r=E(t,Z,Ce(),n),i=E(t,Z,S,n),a=E(t,Te,Ee,[`at`,`up`]),o=E(t,Me,Ne,[`corner`]),s=[r,i,a,o],c,l=x(t,Pe);t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,Re()),y(t);let u=(e,n,r)=>{let i=t.createVertexArray();t.bindVertexArray(i),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,e,t.STATIC_DRAW);let a=n.reduce((e,t)=>e+t,0)*4,o=0;return n.forEach((e,n)=>{t.enableVertexAttribArray(n),t.vertexAttribPointer(n,e,t.FLOAT,!1,a,o*4),o+=e}),r&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(r),t.STATIC_DRAW)),i},d=Ie(),f=u(new Float32Array(d.vertices.flatMap(({at:e,up:t})=>[...e,...t])),[3,3],d.triangles),p=u(new Float32Array([-1,-1,1,-1,-1,1,1,1]),[2]),m=new Map,h=[],g=new Set,b=t.createBuffer(),C=ze(),w,ee=!1,D=!1,O=!0;t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE),t.clearColor(0,0,0,0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);let A=({use:e,place:n},r)=>{e(),t.uniformMatrix4fv(n(`camera`),!1,r.matrix),t.uniformMatrix4fv(n(`lamp`),!1,C),t.uniform3fv(n(`eye`),r.eye),t.uniform1f(n(`steep`),r.back[1]),w&&(t.uniform2fv(n(`squares`),w.squares),t.uniform3fv(n(`walking`),w.walking),t.uniform4fv(n(`arrow`),w.arrow))},j=(e,n)=>{g.add(e),Object.keys(n?.pictures??{}).forEach((n,r)=>t.uniform1i(e.place(n),3+r));for(let[r,i]of Object.entries(n?.values??{}))v(t,e.place(r),i);[`black`,`white`].forEach((n,r)=>{t.uniform3fv(e.place(`early[${r}]`),T[n].early),t.uniform3fv(e.place(`late[${r}]`),T[n].late),t.uniform1f(e.place(`gain[${r}]`),T[n].gain)})},M=e=>{for(let n of m.values())if(n.copies!==0){e(n),t.bindVertexArray(n.array),t.bindBuffer(t.ARRAY_BUFFER,b);for(let[e,r]of[3,4].entries())t.vertexAttribPointer(r,4,t.FLOAT,!1,$.copy*4,(n.first*$.copy+e*4)*4);t.drawElementsInstanced(t.TRIANGLES,n.count,t.UNSIGNED_INT,0,n.copies)}},N=(e,{vertices:n,triangles:r},i,a)=>{let o=new Float32Array(n.length*$.point);n.forEach(({at:e,up:t,light:n,stuff:r=0},i)=>o.set([...e,...t,n+2*r],i*$.point));let s=u(o,[3,3,1],r);for(let e of[3,4])t.enableVertexAttribArray(e),t.vertexAttribDivisor(e,1);m.set(e,{array:s,count:r.length,program:i,look:a,first:0,copies:0}),O=!0};return{ready(){if(t.isContextLost())return!1;for(;s[0]?.ready();)s[0].check(),s.shift();return s.length===0},has:e=>m.has(e),async shape(e,i,a){let o=a?E(t,Z,Ce(a.code),n):r;if(a){for(;!o.ready();)await new Promise(e=>setTimeout(e,Fe));o.check()}Object.values(a?.pictures??{}).forEach((e,n)=>{t.activeTexture(t.TEXTURE3+n),_(t,e)}),N(e,i,o,a)},side(e){ee=e},stand(e){let n=[];for(let[t,r]of m){let i=e.filter(({shape:e})=>e===t).map(({x:e,y:t,z:n,size:r,turn:i,white:a,snow:o,glow:s})=>[e,t,n,r,i,+!!a,o,s]);t===`lump`&&D&&i.push(...h.flat()),r.first=n.length/$.copy,r.copies=i.length,n.push(...i.flat())}t.bindBuffer(t.ARRAY_BUFFER,b),t.bufferData(t.ARRAY_BUFFER,new Float32Array(n),t.DYNAMIC_DRAW),O=!0},mark(e){w=e},winter(){if(c)return;t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texStorage2D(t.TEXTURE_2D,1,t.R16F,512,512),y(t);let e=new Float32Array(116162),r=new Uint32Array(1440*Q);for(let t=0;t<241;t++)for(let n=0;n<241;n++){let i=t*241+n;e.set([n/Q*8-4,t/Q*8-4],2*i),n<Q&&t<Q&&r.set([i,i+241,i+1,i+1,i+241,i+241+1],6*(t*Q+n))}let i=u(e,[2],r);c={program:E(t,ke,Ae,[`corner`]),array:i,count:r.length};let a=E(t,Z,je,n);N(`lump`,Le(),a),s.push(c.program,a)},fall(e,n,r,i){h[n*8+e]=i.map(({x:t,y:r,wide:i,on:a})=>{let o=Math.max(0,a*Y-X)+.2*i;return[e-3.5+t,o,n-3.5+r,i,99*t,1,0,0]}),t.activeTexture(t.TEXTURE2),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texSubImage2D(t.TEXTURE_2D,0,e*64,n*64,64,64,t.RED,t.FLOAT,r)},snowy(e){D=e},draw(n){t.isContextLost()||(t.bindVertexArray(null),O&&(O=!1,t.activeTexture(t.TEXTURE0),t.bindFramebuffer(t.FRAMEBUFFER,l),t.viewport(0,0,Pe,Pe),t.clear(t.DEPTH_BUFFER_BIT),i.use(),t.uniformMatrix4fv(i.place(`camera`),!1,C),t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(1.5,3),M(()=>void 0),t.disable(t.POLYGON_OFFSET_FILL)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),M(({program:e,look:t})=>{A(e,n),g.has(e)||j(e,t)}),A(a,n),t.uniform1i(a.place(`letters`),1),t.uniform1f(a.place(`black`),+!!ee),t.bindVertexArray(f),t.drawElements(t.TRIANGLES,d.triangles.length,t.UNSIGNED_INT,0),t.enable(t.BLEND),D&&c&&(A(c.program,n),t.uniform1i(c.program.place(`heights`),2),t.bindVertexArray(c.array),t.drawElements(t.TRIANGLES,c.count,t.UNSIGNED_INT,0)),t.disable(t.CULL_FACE),A(o,n),t.uniform1f(o.place(`below`),-te),t.uniform1f(o.place(`edge`),k),t.bindVertexArray(p),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.enable(t.CULL_FACE),t.disable(t.BLEND))},free(){t.getExtension(`WEBGL_lose_context`)?.loseContext()}}}var Ve=.72,He={p:.42,n:.45,b:.5,r:.47,q:.55,k:.55},Ue={p:0,n:.5,b:0,r:0,q:0,k:0},We=h.yaw,Ge=260,Ke=380,qe=110,Je=.13,Ye=9,Xe=2.5,Ze=2500,Qe=3e3,$e=e=>e*e*(3-2*e);function et(e,t,n){let r=window.matchMedia(`(prefers-reduced-motion: reduce)`),i=new AbortController,{signal:a}=i,o,s=new Map,c=new Map,u=({storm:e,kind:t})=>e&&o?.has(`storm`)?`storm`:t,f=!1,m,h=[],g,_=0,v,y,b,x=R(t),S,C,w=[],T=0,E=!0,O=()=>e.height>0?e.width/e.height:1,k=(e,t)=>{let[n,r]=H(e,t);return n+3.5+(r+3.5)*8},te=()=>{let e=m?.snow?.ground;if(o?.snowy(e!==void 0&&S!==void 0),e&&S&&o&&m)for(let[t,n]of Object.entries(e)){let e=k(t,m.black);if(w[e]===n)continue;w[e]=n;let[r,i]=[e%8,Math.floor(e/8)];o.fall(r,i,S.heightsOf(r,i,n,64),S.lumpsOf(r,i,n))}},A=({black:e,dests:t,lastMove:n,hint:r},i)=>{let a={squares:new Float32Array(128),walking:new Float32Array(6),arrow:new Float32Array(4)},o=(t,n)=>{let r=k(t,e)*2;a.squares[r]=(a.squares[r]??0)+n},s=0;for(let{man:t,x:n,z:r}of i){let i=(He[t.kind]+(u(t)===`storm`?.055:0))*Ve;t.from===t.square&&!t.taken?a.squares[k(t.square,e)*2+1]=i:!t.taken&&s<2&&a.walking.set([n,r,i],3*s++)}for(let e of n??[])o(e,J.last);if(g&&o(g,J.check),v){o(v.square,J.chosen);let e=new Set(h.map(({square:e})=>e));for(let n of t.get(v.square)??[])o(n,e.has(n)?J.prize:J.target)}if(r?.kind===`piece`&&o(r.square,J.hint),r?.kind===`move`){for(let e of[r.from,r.to])o(e,J.hint);a.arrow.set([...H(r.from,e),...H(r.to,e)])}return a},j=e=>{if(!m||!o)return!1;let t=r.matches?1:(e-_)/Ge,n=v?r.matches?1:Math.min(1,(e-v.at)/qe):0;t>=1&&he(h)&&(h=me(h));let{black:i,snow:a}=m,s=[],c=h.map(e=>{let{x:r,y:o,z:c,size:l}=ge(e,t,i);s.push({man:e,x:r,z:c});let d=v?.square===e.square&&!e.taken,f=d?$e(n):e.from===y&&e.from!==e.square?1-$e(Math.min(1,t)):0,p=e.white!==i,m=u(e);return{shape:m,white:e.white,x:r,y:o+Je*f,z:c,size:l*Ve,turn:(m===`storm`?We:Ue[e.kind])+(p?0:Math.PI),snow:S&&a&&!e.taken&&e.from===e.square?a.pieces[e.square]??0:0,glow:e.square===g&&!e.taken&&!d?-1:f}});return t>.65&&te(),o.stand(c),o.mark(A(m,s)),t<1||v!==void 0&&n<1},M=()=>{try{return o?.ready()??!1}catch(e){return K(`failed`,e),!1}},N=t=>{if(T=0,!o||!f||!m)return;if(!M())return P();let n=!1;if(b){let e=r.matches?1:Math.min(1,(t-b.at)/Ke);x=ce(b.from,D,$e(e)),n=e<1,n||(b=void 0)}E&&=j(t),o.draw(I(x,O())),n||E?P():e.dataset.rest=JSON.stringify(x)},P=()=>{T!==0||a.aborted||(delete e.dataset.rest,T=requestAnimationFrame(N))},F=()=>{E=!0,P()},ne=()=>{let t=Math.min(Xe,window.devicePixelRatio),[n,r]=[Math.round(e.clientWidth*t),Math.round(e.clientHeight*t)];n===0||r===0||n===e.width&&r===e.height||(e.width=n,e.height=r,f&&M()&&o?.draw(I(x,O())))},L=new Map,z,B=!1,V=({x:t,y:n})=>{let r=e.getBoundingClientRect();return[(t-r.left)/r.width,(n-r.top)/r.height]},le=e=>{if(!m||!f)return;let{black:t,dests:r}=m,i=h.filter(({taken:e})=>!e).flatMap(e=>{let{square:n,white:r}=e,i=c.get(u(e)),[a,o]=H(n,t);return i?[{square:n,own:r!==t,x:a,y:n===v?.square?Je:0,z:o,outline:i}]:[]}),a=be(ye(ie(I(x,O()),...V(e)),i,t),v?.square,r);a!==`nothing`&&(v=void 0,a!==`drop`&&(`choose`in a?(v={square:a.choose,at:performance.now()},n.pick()):(y=a.from,n.move(a.from,a.to))),F())},U=(t,n,r=!0)=>e.addEventListener(t,n,{signal:a,passive:r});U(`pointerdown`,t=>{t.button===0&&L.size!==2&&(e.setPointerCapture(t.pointerId),L.set(t.pointerId,{x:t.clientX,y:t.clientY}),z=L.size===1?{x:t.clientX,y:t.clientY}:void 0)}),U(`pointermove`,t=>{let n=L.get(t.pointerId);if(!n)return;let r={x:t.clientX,y:t.clientY};if(z&&Math.hypot(r.x-z.x,r.y-z.y)<Ye)return;let i=z??n;z=void 0,b=void 0;let a=[...L].find(([e])=>e!==t.pointerId)?.[1];if(L.set(t.pointerId,r),a){let[e,t]=[n,r].map(e=>Math.max(20,Math.hypot(e.x-a.x,e.y-a.y))),[i,o]=[n,r].map(e=>V({x:(e.x+a.x)/2,y:(e.y+a.y)/2}));x=oe(x,O(),t/e,i,o)}else x=ae(x,(r.x-i.x)/e.clientWidth,(r.y-i.y)/e.clientWidth);B=!0,P()});let W=(e,t)=>{L.delete(e.pointerId)&&(t&&z&&le(z),z=void 0,L.size>0||!B||(B=!1,n.look(x)))};U(`pointerup`,e=>W(e,!0)),U(`pointercancel`,e=>W(e,!1));let G;U(`wheel`,e=>{let t=V({x:e.clientX,y:e.clientY}),r=oe(x,O(),Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),t,t);se(r,x)||(e.preventDefault(),x=r,b=void 0,P(),clearTimeout(G),G=setTimeout(()=>n.look(x),300))},!1);let _e=()=>{if(o=Be(e),o){w=[],S&&o.winter();for(let[e,{shape:t,look:n}]of s)Y(e,t,n).then(F,console.error);m&&o.side(m.black),E=!0}},K=(e,t)=>{a.aborted||(t!==void 0&&console.error(t),n.tell(e))},q;e.addEventListener(`webglcontextlost`,e=>{e.preventDefault();let t=()=>{q=setTimeout(()=>document.hidden?t():K(`failed`,`The 3D board was lost`),Ze)};clearTimeout(q),t()},{signal:a}),e.addEventListener(`webglcontextrestored`,()=>{clearTimeout(q);try{_e(),P()}catch(e){K(`failed`,e)}},{signal:a});let Y=async(e,t,n)=>{s.set(e,n?{shape:t,look:n}:{shape:t}),c.set(e,ve(t,Ve));try{await o?.shape(e,t,n)}catch(t){throw s.delete(e),t}},X=()=>new Promise(e=>setTimeout(e,0)),Z=!1,xe=async()=>{let e=m?.storm;if(!e||Z)return;Z=!0;let t=h.find(({square:t})=>t===e.square)?.kind??`n`;try{let{stormOf:n}=await ee(async()=>{let{stormOf:e}=await import(`./drums-B6inPr6V.js`);return{stormOf:e}},__vite__mapDeps([0,1,2])),{shape:r,look:i}=await n(t,e.number,`board`,Ue[t]-We);a.aborted||await Y(`storm`,r,i)}catch(e){console.error(e)}};return l(e,ne,a),document.addEventListener(`visibilitychange`,()=>document.hidden||P(),{signal:a}),(async()=>{if(_e(),!o)return K(`unsupported`);for(let e of d){let t=await p(e,`board`);if(a.aborted)return;await Y(e,t),await X()}for(await Promise.race([Promise.all([xe().then(F),C]),new Promise(e=>setTimeout(e,Qe))]);!a.aborted&&!M();)await X();a.aborted||(f=!0,ne(),N(performance.now()),K(`ready`))})().catch(e=>K(`failed`,e)),{show(e){let t=m!==void 0&&m.black!==e.black,n=ue(e.fen,e.storm?.square),r=e.waiting?de(n,e.waiting.from,e.waiting.to):n;t&&(w=[]),!m||t?(o?.side(e.black),h=r):pe(h,r)||(h=fe(h,r,e.lastMove),_=performance.now()),m=e;let i=e.fen.split(` `)[1]===`w`;g=e.check?r.find(e=>e.kind===`k`&&e.white===i)?.square:void 0,v&&!e.dests.has(v.square)&&(v=void 0),f&&xe().then(F),F()},winter(e){C=e;let t=t=>{a.aborted||C!==e||(S=t,w=[],t&&o?.winter(),F())};e?e.then(t):t(void 0)},home(){clearTimeout(G),B=!1,b={from:x,at:performance.now()},n.look(D),P()},placeOf(e,t=0){let[n,r]=H(e,m?.black??!1);return re(I(x,O()),[n,t,r])},close(){i.abort(),clearTimeout(q),clearTimeout(G),cancelAnimationFrame(T),o?.free()}}}var tt=.45;function nt(u){let{stage:d,shown:f}=u,p=t(null),m=t(null),h=t(null),g=t(u);g.current=u;let _=a({...u,silent:u.silent||!f},e=>{e&&u.snow&&h.current?.step(u.snow,e=>d.current?.placeOf(e,tt)??[0,0])});e(()=>{if(!m.current)return;let e=et(m.current,u.camera??D,{tell:e=>g.current.tell(e),pick:c,move(e,t){_.current=e+t,g.current.onMove(e,t)},look:e=>g.current.onLook(se(e,D)?null:e)});return d.current=e,()=>{e.close(),d.current=null}},[]),e(()=>{d.current?.show({fen:u.fen,black:u.orientation===`black`,dests:u.dests,lastMove:u.lastMove,check:u.inCheck,waiting:u.waiting,hint:u.hint,storm:u.storm,snow:u.snow})},[u.fen,u.orientation,u.dests,u.waiting,u.storm,u.snow,u.hint&&JSON.stringify(u.hint)]);let v=()=>s(()=>ee(()=>import(`./cover3d-lREjF_pF.js`),__vite__mapDeps([3,4,5,6,7,8,9,10,11,2,12,13,14,15]))).catch(()=>void 0),y=o();return e(()=>{if(y)return d.current?.winter(v()),()=>d.current?.winter(void 0)},[y]),n(()=>{if(!y||!f)return;let e=new AbortController;return v().then(t=>{!e.signal.aborted&&t&&p.current&&(h.current=t.openWeather(p.current,()=>p.current),l(p.current,h.current.place,e.signal))}),()=>{e.abort(),h.current?.free(),h.current=null}},[y,f]),i(`div`,{class:`board3d${f?``:` board3d-coming`}`,ref:p,children:i(`canvas`,{ref:m,role:`img`,"aria-label":r.board3d.label})})}export{nt as Board3D};