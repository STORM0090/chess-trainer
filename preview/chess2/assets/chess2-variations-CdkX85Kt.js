import{t as e}from"./preload-helper-DP8Psk0L.js";import{i as t,u as n}from"./camera-Da84ydu4.js";import{a as r,c as i,i as a,l as o,m as s,n as c,o as l,p as u,r as d,s as f,u as p}from"./pieces-53BgdOHW.js";import{d as m,f as h,i as g,m as _,o as v,p as ee,r as y,s as te}from"./renderer-DIqt7Xvy.js";function b(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var x=(e,t)=>(e%t+t)%t;function S(e,t,n,r){let i=n?t:1,a=Array.from({length:t*t*i},()=>[r(),r(),n?r():0]),o=new Float32Array(e*e*(n?e:1)),s=[-1,0,1];for(let r=0;r<(n?e:1);r++)for(let c=0;c<e;c++)for(let l=0;l<e;l++){let[u,d,f]=[l/e*t,c/e*t,n?r/e*t:0],[p,m,h]=[Math.floor(u),Math.floor(d),Math.floor(f)],g=9;for(let e of n?s:[0])for(let n of s)for(let r of s){let o=a[(x(h+e,i)*t+x(m+n,t))*t+x(p+r,t)],s=(p+r+o[0]-u)**2+(m+n+o[1]-d)**2+(h+e+o[2]-f)**2;s<g&&(g=s)}o[(r*e+c)*e+l]=Math.min(1,Math.sqrt(g))}return o}function ne(){let e=b(7),t=Array.from({length:44},()=>{let t=2+17*e()**1.6,n=(e()+e()+e()-1.5)*2.1+.6,[r,i]=[Math.round(t*Math.cos(n)),Math.round(t*Math.sin(n))];return{kx:r,ky:i,high:1/Math.max(1,Math.hypot(r,i))**1.15,at:e()*2*Math.PI}}).filter(({kx:e,ky:t})=>e!==0||t!==0),n=65536,[r,i,a]=[new Float32Array(n),new Float32Array(n),new Float32Array(n)];for(let{kx:e,ky:n,high:o,at:s}of t){let t=(e,t)=>Array.from({length:256},(n,r)=>{let i=2*Math.PI*e*r/256+t;return[Math.sin(i),Math.cos(i)]}),[c,l]=[t(e,s),t(n,0)];for(let t=0;t<256;t++){let[s,u]=l[t];for(let l=0;l<256;l++){let[d,f]=c[l],p=t*256+l,m=o*(f*u-d*s);r[p]=(r[p]??0)+o*(d*u+f*s),i[p]=(i[p]??0)+e*m,a[p]=(a[p]??0)+n*m}}}let[o,s]=[S(256,9,!1,e),S(256,21,!1,e)],c=e=>Math.sqrt(e.reduce((e,t)=>e+t*t,0)/n),[l,u]=[c(r)*6,Math.max(c(i),c(a))*6],d=new Uint8Array(n*4),f=e=>Math.min(255,Math.max(0,Math.round(e*255)));for(let e=0;e<n;e++)d[e*4]=f(.5+(i[e]??0)/u),d[e*4+1]=f(.5+(a[e]??0)/u),d[e*4+2]=f(.5+(r[e]??0)/l),d[e*4+3]=f(.62*(o[e]??0)+.42*(s[e]??0));return d}function re(){let e=b(11),t=[4,8,14].map(t=>S(40,t,!0,e)),n=new Uint8Array(40**3);for(let e=0;e<n.length;e++){let[r=0,i=0,a=0]=t.map(t=>1-(t[e]??0));n[e]=Math.min(255,Math.max(0,Math.round((r*.6+i*.28+a*.14)*255)))}return n}var C={piece:0,lightWood:1,wood:2,darkWood:3,cloth:4,stone:5,rock:6,iron:7,leaf:8,darkLeaf:9,roof:10,bark:11,flower:12,blackCloth:13,gold:14,mountain:15,ice:16,flesh:17,pale:18,coal:19},w={sea:0,land:1,mountain:2,castle:3,bridge:4,island:5,wood:6},ie={"~":0,".":1,"^":2,"#":3,"=":4,i:5,t:6},T=-.15,ae=.17,oe=.9;function se(e){return{width:e[0]?.length??0,height:e.length,kinds:e.flatMap(e=>[...e].map(e=>ie[e]??0))}}var ce=e=>e===w.sea||e===w.bridge,le=({width:e,height:t},n)=>[n%e+.5-e/2,Math.floor(n/e)+.5-t/2];function ue({width:e,height:t},n,r){let[i,a]=[Math.floor(n+e/2),Math.floor(r+t/2)];return i<0||a<0||i>=e||a>=t?-1:a*e+i}var E=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},D=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function O(e,t){let[n,r]=[Math.floor(e),Math.floor(t)],[i,a]=[E(0,1,e-n),E(0,1,t-r)],o=D(n,r)*(1-i)+D(n+1,r)*i,s=D(n,r+1)*(1-i)+D(n+1,r+1)*i;return o*(1-a)+s*a}function de(e,t,n){let r=1e9,i=Float32Array.from(e,e=>e?0:r),a=Math.max(t,n),[o,s,c]=[new Float64Array(a),new Int32Array(a),new Float64Array(a+1)],l=(e,t,n)=>{for(let a=0;a<n;a++)o[a]=i[e+a*t]??r;let a=0;[c[0],c[1]]=[-1/0,1/0];let l=(e,t)=>((o[e]??0)+e*e-(o[t]??0)-t*t)/(2*e-2*t);for(let e=1;e<n;e++){let t=l(e,s[a]??0);for(;t<=(c[a]??0);)t=l(e,s[--a]??0);s[++a]=e,[c[a],c[a+1]]=[t,1/0]}for(let r=0,a=0;r<n;r++){for(;(c[a+1]??0)<r;)a++;let n=s[a]??0;i[e+r*t]=(r-n)**2+(o[n]??0)}};for(let e=0;e<t;e++)l(e,t,n);for(let e=0;e<n;e++)l(e*t,1,t);return i.map(Math.sqrt)}function fe(e,t=[],n=32){let[r,i]=[e.width*n,e.height*n],a=r*i,o=(t,n)=>{let[r,i]=[Math.min(e.width-1,Math.max(0,Math.floor(t))),Math.min(e.height-1,Math.max(0,Math.floor(n)))];return+!ce(e.kinds[i*e.width+r]??0)},s=Array.from({length:16},(e,t)=>[Math.cos(t*Math.PI/8),Math.sin(t*Math.PI/8)]),c=e.kinds.map((t,n)=>{let[r,i]=[n%e.width,Math.floor(n/e.width)],a=o(r,i);return[-1,0,1].every(e=>[-1,0,1].every(t=>o(r+t,i+e)===a))}),l=new Uint8Array(a);for(let t=0;t<i;t++)for(let i=0;i<r;i++){let a=Math.floor(t/n)*e.width+Math.floor(i/n);if(c[a]){l[t*r+i]=+!ce(e.kinds[a]??0);continue}let[u,d]=[(i+.5)/n,(t+.5)/n],[f,p]=[u+.11*(O(u*2.6,d*2.6)-.5),d+.11*(O(u*2.6+9,d*2.6+5)-.5)],m=2*o(f,p);for(let[e,t]of s)m+=o(f+.17*e,p+.17*t)+o(f+.34*e,p+.34*t);l[t*r+i]=+(m>15.4)}let[u,d]=[de(l,r,i),de(l.map(e=>1-e),r,i)],f=e.kinds.map(()=>[]);for(let n of t){let[t,r]=[n.x+e.width/2,n.z+e.height/2],i=n.radius+oe;for(let a=Math.max(0,Math.floor(r-i));a<=Math.min(e.height-1,Math.floor(r+i));a++)for(let r=Math.max(0,Math.floor(t-i));r<=Math.min(e.width-1,Math.floor(t+i));r++)f[a*e.width+r]?.push(n)}let p=new Float32Array(a*4);for(let t=0;t<a;t++){let[i,a]=[(t%r+.5)/n,(Math.floor(t/r)+.5)/n],o=(l[t]?(d[t]??0)-.5:.5-(u[t]??0))/n,s=O(i*7,a*7)-.5,c=T*(1-E(-.015,ae,o)),m=-.2-.62*E(0,1.5,-o)+.07*s*E(0,.3,-o),[h,g]=[i-e.width/2,a-e.height/2],[_,v]=[1,-o];for(let t of f[Math.floor(a)*e.width+Math.floor(i)]??[]){let e=Math.hypot(t.x-h,t.z-g)-t.radius;_*=1-t.shade*Math.exp(-Math.max(0,e)*11),t.foam&&(v=Math.min(v,e))}p[t*4]=o>0?c+.012*s*E(0,.1,o)*(1-E(ae,.3,o)):Math.min(m,T),p[t*4+1]=_,p[t*4+2]=o,p[t*4+3]=v}return{width:r,height:i,data:p}}var k=9;function pe(e,t){let n={vertices:[],triangles:[]},r=(t,n)=>t>=0&&n>=0&&t<e.width&&n<e.height&&e.kinds[n*e.width+t]===w.mountain,i=[];for(let t=0;t<e.height;t++)for(let n=0;n<e.width;n++){if(!r(n,t))continue;let e=e=>D(n*5.3+e,t*7.7-e),a=(r,a,o,s)=>{i.push({x:n+.5+r,z:t+.5+a,high:o,steep:s,turn:e(i.length)*6.28})};a(.16*(e(1)-.5),.16*(e(2)-.5),.98+.34*e(3),2.35);let o=e(4)*6.28;a(.25*Math.cos(o),.25*Math.sin(o),.5+.22*e(5),2.6),a(-.27*Math.cos(o+.7),-.27*Math.sin(o+.7),.36+.2*e(6),2.5),r(n+1,t)&&a(.5,.1*(e(7)-.5),.72,2),r(n,t+1)&&a(.1*(e(8)-.5),.5,.72,2)}let a=new Map,o=(e,t)=>{let n=`${Math.floor(e)} ${Math.floor(t)}`,r=a.get(n);if(!r){let[o,s]=[Math.floor(e)+.5,Math.floor(t)+.5];a.set(n,r=i.filter(e=>Math.max(Math.abs(e.x-o),Math.abs(e.z-s))<1.6))}return r},s=(e,t)=>{let n=-.3;for(let r of o(e,t)){let[i,a]=[e-r.x,t-r.z],o=Math.atan2(a,i)+r.turn,s=Math.hypot(i,a)*(1+.2*Math.sin(3*o)+.13*Math.sin(7*o+1));n=Math.max(n,r.high-r.steep*s)}return n+.09*(O(e*9,t*9)-.5)},c=new Map,l=(t,n)=>{let r=`${t} ${n}`,i=c.get(r);if(i)return i;let[a,o]=[(t+.62*(D(t,n)-.5))/k,(n+.62*(D(n,t+40)-.5))/k],l=[a-e.width/2,Math.max(-.08,s(a,o)),o-e.height/2];return c.set(r,l),l},u=(t,r,i)=>{if(Math.max(t[1],r[1],i[1])<=-.04)return;let[a,o]=[r,i].map(e=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]]),c=[a[1]*o[2]-a[2]*o[1],a[2]*o[0]-a[0]*o[2],a[0]*o[1]-a[1]*o[0]],l=Math.hypot(...c)||1,u=c.map(e=>e/l),d=n.vertices.length;for(let a of[t,r,i]){let[t,r]=[a[0]+e.width/2,a[2]+e.height/2],i=[0,1,2,3,4,5].reduce((e,n)=>e+s(t+.17*Math.cos(n*1.047),r+.17*Math.sin(n*1.047)),0)/6,o=Math.min(1,Math.max(.25,.82+1.6*(a[1]-i-.1)))*(.62+.38*E(0,.35,a[1]));n.vertices.push({at:a,up:u,light:o,stuff:C.mountain})}n.triangles.push(d,d+1,d+2)};for(let n=0;n<e.height;n++)for(let i=0;i<e.width;i++)if(!(!r(i,n)||t!==void 0&&t!==n*e.width+i))for(let e=n*k;e<(n+1)*k;e++)for(let t=i*k;t<(i+1)*k;t++){let[n,r,i,a]=[l(t,e),l(t+1,e),l(t,e+1),l(t+1,e+1)];(t+e)%2==0?(u(n,i,a),u(n,a,r)):(u(n,i,r),u(r,i,a))}return n}var A={last:1,chosen:2,target:4,prize:8,use:16,maybe:32,crown:64,foe:128,danger:256,arms:512,spot:1024,grip:2048},j={walking:4,hulls:6},M=e=>Number.isInteger(e)?`${e}.`:String(e),N=`
uniform vec3 eye, sun, sunlight, sky, floor_, rim, mirror;
uniform float exposure, time;
uniform vec2 size;`,P=`
${N}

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
}
${v}
${te}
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
/** For every place: how much cloud lies on it, and how much of the mist over land that is known but not seen now. */
uniform sampler2D veil;
/** What is only remembered is pale and dim. */
vec3 misty(vec3 c, vec2 p) {
  float mist = textureLod(veil, p / size + .5, 0.).g;
  return mix(c, mix(vec3(dot(c, vec3(.3, .55, .15))), c, .42) * vec3(.5, .54, .6) + vec3(.03, .036, .046), mist);
}`,F=`
uniform float swell;
/** The slow swell of the sea; show.ts has the same for the ships. */
float swellAt(vec2 p) {
  return swell * (sin(p.x * 2.1 + p.y * 1.3 + time * 1.1) + sin(p.y * 2.4 - p.x * 1.2 + time * 1.4) + .6 * sin(p.x * 3.7 + p.y * .6 - time * 1.9));
}`,I=`
uniform sampler2D ground, cells;
/** Height, light, the way to the coast (more than 0 on land), the way to the nearest foam. */
vec4 groundAt(vec2 p) { return textureLod(ground, p / size + .5, 0.); }
/** What the cell is, how wide the foot is that stands there, its marks, how burnt it is. */
vec4 cellAt(vec2 p) {
  return texelFetch(cells, ivec2(clamp(floor(p + size * .5), vec2(0), size - 1.)), 0);
}`,L=`
uniform vec3 walking[${j.walking}];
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
  if ((marks & ${A.foe}) != 0) base = mix(base, vec3(.62, .05, .03) * bright, .3 + .4 * smoothstep(.36, .5, edge));
  if ((marks & ${A.arms}) != 0) base = mix(base, vec3(.42, .02, .1) * bright, .22 + .55 * smoothstep(.36, .5, edge));
  if ((marks & ${A.spot}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .8 * smoothstep(fine, -fine, abs(edge - .455) - .018));
  if ((marks & ${A.last}) != 0) base = mix(base, vec3(.72, .47, .1) * bright, .16 + .5 * smoothstep(.3, .5, edge));
  if ((marks & ${A.chosen}) != 0) base = mix(base, vec3(.95, .62, .12) * bright, .3 + .6 * smoothstep(fine, -fine, abs(edge - .455) - .022));
  if ((marks & ${A.target}) != 0) base = disc(base, far, wide, fine, vec3(.05, .3, .09), bright);
  if ((marks & ${A.use}) != 0) base = disc(base, far, wide * 1.15, fine, vec3(.9, .3, .02), bright);
  if ((marks & ${A.maybe}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .9 * smoothstep(fine, -fine, abs(far - wide * 1.2) - band * .8));
  if ((marks & ${A.crown}) != 0) base = disc(base, far * (1. - .24 * cos(5. * atan(q.x, -q.y))), wide * 1.35, fine, vec3(.95, .6, .1), bright);
  if ((marks & ${A.prize}) != 0) base = mix(base, vec3(.85, .06, .03) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${A.grip}) != 0) base = mix(base, vec3(.95, .36, .02) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${A.danger}) != 0) {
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
  for (int i = 0; i < ${j.walking}; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 12.));
  return 1. - .6 * shade;
}`,me=`${g}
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
  if (stuff == ${C.flesh} || stuff == ${C.pale}) {
    // An arm of the kraken gropes about, its tip most of all.
    float free_ = lean.w * p.y * p.y;
    p.x += free_ * .16 * sin(time * 1.5 + seed + p.y * 2.4);
    p.z += free_ * .12 * sin(time * 1.1 + seed * 1.7 + p.y * 1.9);
  } else if (lean.w > 0.) {
    // The trunk bends a little, the leaves tremble.
    float gust = .6 + .4 * sin(time * .53 + spot.x * .5);
    p.xz += lean.w * p.y * p.y * gust * vec2(.16 + .1 * sin(time * 1.5 + seed), .07 * sin(time * 1.15 + seed * 2.));
    if (stuff == ${C.leaf} || stuff == ${C.darkLeaf}) p += lean.w * .012 * sin(time * 3.1 + at.zxy * 24. + seed);
  }
  if (stuff == ${C.cloth} || stuff == ${C.blackCloth}) {
    p += up * spot.w * .035 * (sin(time * 2.6 + at.y * 9. + at.x * 7. + seed) + .5 * sin(time * 4.3 + at.y * 15. - at.x * 11.));
  }
  facing = tipped(turn * up, lean.xy);
  place = tipped(turn * p, lean.xy) + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`,he=`${g}
in vec3 wood;
in float gone;
${v}
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
}`,ge=`${g}
in vec3 wood, place, facing, straight;
in float open, gone;
flat in int stuff;
flat in vec4 own, extra;
flat in vec2 turned;
${P}
${I}
${L}
uniform vec3 white, white2, black, black2, whiteCloth, blackCloth, whiteRoof, blackRoof, rock, snow, stone, leaf, darkLeaf, timber, grass;
out vec4 colour;
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
  vec3 n = normalize(facing), v = normalize(eye - place);
  bool light = own.y > .5 && own.y < 1.5, nobody = own.y > 1.5;
  float rough, glow = 0.;
  Surface s = Surface(vec3(.5), n, 0., 0., 0.);
  if (stuff == ${C.piece}) {
    float grain = plank(wood, rough);
    s.base = nobody ? mix(vec3(.17, .013, .011), vec3(.045, .005, .005), grain) * (1. - .14 * rough) : mix(light ? white : black, light ? white2 : black2, grain) * (1. - .14 * rough) * (light ? .62 : 1.);
    s.gloss = 1. - .3 * rough;
  } else if (stuff <= ${C.darkWood} || stuff == ${C.bark}) {
    // Planks: fine fibres along the thing, and every one a little different.
    vec3 q = wood * 9.;
    float fibre = noise(q * vec3(9., 2.2, 1.6) + own.z * 9.) * .6 + noise(q * vec3(22., 5., 4.)) * .4;
    s.base = timber * (stuff == ${C.lightWood} ? 1.55 : stuff == ${C.wood} ? 1. : .5) * (.72 + .56 * fibre);
    if (stuff == ${C.bark}) s.base = timber * vec3(.62, .66, .72) * (.55 + .8 * noise(wood * vec3(30., 9., 30.)));
    else s.gloss = .22;
  } else if (stuff == ${C.cloth}) {
    s.base = (light ? whiteCloth : nobody ? vec3(.021, .019, .022) : blackCloth) * (.86 + .2 * noise(wood * vec3(26., 70., 26.)));
    s.through = .8;
  } else if (stuff == ${C.blackCloth}) {
    s.base = (nobody ? vec3(.021, .019, .022) : blackCloth) * (.8 + .4 * noise(wood * 50.));
    s.through = .4;
  } else if (stuff == ${C.stone}) {
    // Blocks of stone with joints, each with a tone of its own.
    vec3 q = wood * vec3(1, 1, 1) * 13.;
    float row = floor(q.y * .9);
    vec2 cell = vec2(floor((abs(straight.x) > abs(straight.z) ? q.z : q.x) * .55 + mod(row, 2.) * .5), row);
    s.base = stone * (light ? vec3(1) : vec3(.42, .4, .45)) * (.8 + .28 * hash(vec3(cell, 3.)) + .22 * (noise(wood * 45.) - .5));
    s.gloss = .06;
  } else if (stuff == ${C.rock}) {
    s.base = rock * (.68 + .7 * noise(wood * 11. + own.z * 7.)) * (.9 + .25 * noise(wood * 38.));
    s.base = mix(s.base, grass * .9, .65 * smoothstep(.72, .95, n.y + .25 * (noise(wood * 17.) - .5)));
  } else if (stuff == ${C.iron}) {
    s.base = vec3(.2, .205, .22) * (.7 + .5 * noise(wood * 30.));
    s.gloss = .5;
    s.metal = .55;
  } else if (stuff == ${C.gold}) {
    s.base = vec3(.95, .6, .19);
    s.gloss = .8;
    s.metal = .9;
  } else if (stuff == ${C.leaf} || stuff == ${C.darkLeaf}) {
    vec3 tone = stuff == ${C.leaf} ? leaf : darkLeaf;
    float luck = noise(wood * 6. + own.z * 31.);
    s.base = tone * mix(vec3(.72, .8, .8), vec3(1.42, 1.24, .95), luck) * (.86 + .28 * own.z);
    s.through = .75;
    s.gloss = .1;
  } else if (stuff == ${C.roof}) {
    float tile = fract(wood.y * 34. + .3 * noise(wood * 60.));
    s.base = (light ? whiteRoof : blackRoof) * (.7 + .45 * tile) * (.85 + .3 * noise(wood * 40.));
    s.gloss = .3;
  } else if (stuff == ${C.flower}) {
    s.base = mix(vec3(.75, .16, .1), vec3(.85, .66, .16), step(.5, own.z));
    s.through = .6;
  } else if (stuff == ${C.ice}) {
    s.base = vec3(.42, .66, .82) * (.8 + .4 * noise(wood * 12.));
    s.through = .9;
    s.gloss = .9;
  } else if (stuff == ${C.flesh}) {
    // The skin of the kraken: wet, with pale spots.
    float spots = smoothstep(.55, .85, noise(wood * 15. + own.z * 5.));
    s.base = mix(vec3(.045, .006, .02), vec3(.1, .014, .035), noise(wood * 5.)) * (.7 + .6 * noise(wood * 34.));
    s.base = mix(s.base, vec3(.2, .06, .06), .6 * spots);
    s.gloss = .8;
    s.through = .12;
  } else if (stuff == ${C.pale}) {
    s.base = vec3(.36, .19, .17) * (.8 + .3 * noise(wood * 40.));
    s.gloss = .6;
  } else if (stuff == ${C.coal}) {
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
  c = misty(c, place.xz);
  // A piece that is chosen has a bright edge, whatever stands behind it.
  c = mix(c, own.w < 0. ? vec3(1., .12, .06) : vec3(1., .83, .35), abs(own.w) * (.12 + .75 * pow(1. - max(dot(n, v), 0.), 2.)));
  colour = vec4(c, 1);
}`,_e=`${g}
in vec2 corner;
uniform mat4 camera;
uniform vec2 size;
${I}
out vec3 place;
void main() {
  // Under water nothing is seen of it: the water draws its bed itself.
  place = vec3(corner.x, max(groundAt(corner).x, ${M(T-.06)}), corner.y);
  gl_Position = camera * vec4(place, 1);
}`,ve=`${g}
in vec3 place;
${P}
${I}
${L}
uniform vec3 grass, grass2, sand, rock, floorStone;
uniform float squares;
out vec4 colour;
void main() {
  vec2 p = place.xz, e = vec2(.03, 0);
  vec4 here = groundAt(p), cell = cellAt(p);
  if (here.x < ${M(T-.055)}) discard;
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
  if (kind == ${w.island}) dry *= .55 * smoothstep(.3, .5, wide + here.z);
  base = mix(beach, base, dry);
  // Wet sand is darker.
  base *= mix(.52, 1., smoothstep(${M(T)}, ${M(T*.45)}, here.x + .01 * small));
  float bump = .25;
  if (kind == ${w.castle}) {
    vec2 tile = fract(q * 3. + .5) - .5;
    vec2 number = floor(q * 3. + .5) + at * 3.;
    float joint = smoothstep(.5, .455, max(abs(tile.x), abs(tile.y)));
    vec3 paved = floorStone * mix(1.12, .62, even) * (.86 + .24 * hash(vec3(number, 5.)) + .16 * (small - .5)) * mix(.5, 1., joint);
    base = mix(base, paved, smoothstep(.02, .06, here.z));
    bump = .1;
  } else if (kind == ${w.mountain}) base = mix(base, rock * (.6 + .6 * small), .75 * smoothstep(.0, .12, here.z));
  base = mix(base, vec3(.02, .016, .013) * (.6 + small), cell.w * smoothstep(.55, .28, length(q) + .3 * (small - .5)));
  // The lines between the cells.
  float line = smoothstep(fine + .012, .004, .5 - max(abs(q.x), abs(q.y)));
  base *= 1. - .28 * line;
  base = walled(marked(base, p, int(cell.z + .5), 1.), p, 1.);
  n = normalize(n + bump * vec3(noise(vec3(p * 38., 7.)) - .5, 0, noise(vec3(p * 38., 9.)) - .5));
  float seen = lit(place + vec3(0, .012, 0), .0042);
  Surface s = Surface(base, n, 0., 0., 0.);
  colour = vec4(misty(shown(shine(s, normalize(eye - place), here.y * beside(p, cell.y), seen)), p), 1);
}`,ye=`${g}
in vec2 corner;
uniform mat4 camera;
uniform float time;
uniform vec2 size;
${F}
out vec3 place;
void main() {
  vec2 rim = smoothstep(vec2(0), vec2(.35), size * .5 - abs(corner));
  place = vec3(corner.x, ${M(T)} + swellAt(corner) * rim.x * rim.y, corner.y);
  gl_Position = camera * vec4(place, 1);
}`,be=`${g}
in vec3 place;
${P}
${I}
${L}
uniform sampler2D ripple;
uniform vec3 swallow, deep, foam, sand, rock;
uniform float rough, glitter, lace, squares;
/** Ships: the place, and the way they look, as long as they are. */
uniform vec4 hulls[${j.hulls}];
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
  float down = max(${M(T)} - here.x, 0.);
  vec3 into = refract(-v, n, .75);
  vec2 bed = p + into.xz / max(-into.y, .3) * down;
  vec4 below = groundAt(bed);
  down = max(${M(T)} - below.x, 0.);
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
  for (int i = 0; i < ${j.hulls}; i++) {
    float span = length(hulls[i].zw);
    if (span < .01) continue;
    vec2 way = hulls[i].zw / span, off = p - hulls[i].xy;
    vec2 local = vec2(dot(off, way), dot(off, vec2(-way.y, way.x)));
    float hull = length(vec2(local.x * .5, local.y)) - .2;
    float ring = smoothstep(.11, 0., abs(hull - .03));
    float wake = (span - 1.) * smoothstep(.0, -.3, local.x) * smoothstep(-1.9, -.4, local.x) * smoothstep(.07, .0, abs(abs(local.y) - .1 + local.x * .16) - .02);
    white = max(white, max(ring * smoothstep(.4, .7, net + ring * .2), clamp(wake, 0., 1.) * smoothstep(.45, .8, net + .06)) * .9);
    c *= 1. - .45 * smoothstep(.16, -.05, hull);
  }
  // A few white caps out at sea.
  white = max(white, smoothstep(.74, .83, a.z + .16 * (b.z - .5)) * smoothstep(.5, .8, net) * smoothstep(.4, .9, here.w) * .7);
  white = clamp(white * lace, 0., 1.);
  Surface s = Surface(foam, normalize(vec3(-slope.x, 1.6, -slope.y)), 0., 0., .3);
  c = mix(c, shine(s, v, here.y, seen), white * .92);
  colour = vec4(misty(shown(c), p), 1);
}`,xe=`${g}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`,Se=`${g}
in vec3 place, facing;
${P}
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
  float open = place.y < ${M(T+.03)} && over < .02 ? .5 : 1.;
  colour = vec4(shown(shine(s, v, open, seen)), 1);
}`,Ce=`${g}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 1, 1);
}`,we=`${g}
in vec2 at;
${P}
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
}`,Te=1.02,Ee=`${g}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 0, 1);
}`,R=`
uniform sampler2D depths;
/** The nearest and the farthest distance that is drawn. */
uniform vec2 range;
float farAt(vec2 uv) {
  float z = 2. * textureLod(depths, uv, 0.).r - 1.;
  return 2. * range.x * range.y / (range.y + range.x - z * (range.y - range.x));
}`,De=`${g}
in vec2 at;
precision highp sampler3D;
${N}
${R}
uniform sampler3D billow;
uniform sampler2D veil;
uniform vec3 cloud, cloudShade, corners[3];
out vec4 colour;
float thick(vec3 p) {
  vec2 hidden = textureLod(veil, p.xz / size + .5, 0.).rg;
  if (hidden.x + hidden.y <= .02) return 0.;
  vec3 drift = vec3(time * .021, time * -.004, time * .012);
  float big = textureLod(billow, p * vec3(.31, .4, .31) + drift, 0.).r;
  float cover = smoothstep(.3, .98, hidden.x + .5 * (big - .62));
  if (cover + hidden.y <= 0.) return 0.;
  float small = textureLod(billow, p * vec3(1.05, 1.2, 1.05) + drift * 2.3 + .4, 0.).r;
  // Towards the frame the clouds get lower, like a cushion.
  float rim = min(size.x * .5 - abs(p.x), size.y * .5 - abs(p.z));
  float high = cover * (.3 + 1.02 * big) * mix(.42, 1., smoothstep(0., .6, rim));
  float full = clamp((high - p.y - .12) * 3.4 + (small - .55) * 1.7, 0., 1.) * smoothstep(0., .35, cover);
  // Mist creeps over the ground that nobody sees now.
  float creeps = .13 * hidden.y * clamp((.05 + .42 * hidden.y * big - p.y) * 6. + (small - .55) * 1.5, 0., 1.);
  return max(full, creeps);
}
void main() {
  vec3 way = corners[0] + corners[1] * at.x + corners[2] * at.y;
  way += vec3(lessThan(abs(way), vec3(1e-5))) * 1e-5;
  vec3 low = vec3(-size.x * .5, ${M(T-.02)}, -size.y * .5), high = vec3(size.x * .5, ${M(Te)}, size.y * .5);
  vec3 one = (low - eye) / way, two = (high - eye) / way, near_ = min(one, two), far_ = max(one, two);
  float first = max(max(near_.x, near_.y), near_.z), last = min(min(far_.x, far_.y), far_.z), stands = farAt(at * .5 + .5);
  bool falls = last < stands && far_.y <= min(far_.x, far_.z);
  last = min(last, stands);
  colour = vec4(0);
  if (last <= first) return;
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
}`,Oe=`${g}
in vec2 at;
${R}
uniform sampler2D colours, clouds;
/** Points of the picture of the clouds; 0 when there are none. */
uniform vec2 coarse;
out vec4 colour;
void main() {
  vec2 uv = at * .5 + .5;
  vec3 c = textureLod(colours, uv, 0.).rgb;
  if (coarse.x > 0.) {
    float here = farAt(uv), all = 0.;
    vec2 spot = uv * coarse - .5, corner = floor(spot), part = spot - corner;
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
}`,ke=`${g}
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
}`,Ae=`${g}
in vec2 at;
flat in vec4 own;
out vec4 colour;
void main() {
  float far = length(at);
  float hides = own.a * smoothstep(1., .25, far);
  if (hides < .004) discard;
  colour = vec4(own.rgb * (1. - .25 * (at.x - at.y) * .5) * hides, hides);
}`,je=7,z=16,Me={land:16,water:8},B=8,Ne=2,V={depth:0,ground:1,cells:2,ripple:3,billow:4,veil:5,letters:6,colours:7,depths:8,clouds:9},H=.44,Pe=2.6,Fe=[11.7,9.7];function Ie(e,n){let r=(t,r,i)=>[0,1,2,3].flatMap(a=>Array.from({length:6},(o,s)=>{let c=(a+s/5)*Math.PI/2,[l,u]=[a===0||a===3?1:-1,a<2?1:-1];return[l*(e+t-r)+r*Math.cos(c),i,u*(n+t-r)+r*Math.sin(c)]})),a=.035,o=[r(H,.12,-t),r(H,.12,-.015),r(.39,.07,a)],s=[r(.03,.001,a),r(0,.001,.0050000000000000044),r(0,.001,T-.12)],c=e=>i(e.map(e=>({points:e.slice().reverse(),light:1}))),u={vertices:[],triangles:[]},[d,f]=[o[2]??[],s[0]??[]];for(let e of[...d,...f])u.vertices.push({at:e,up:[0,1,0],light:1});return d.forEach((e,t)=>{let[n,r]=[(t+1)%d.length,d.length];u.triangles.push(t,r+t,n,n,r+t,r+n)}),l(c(o),c(s),u)}function Le(e,t){let n=document.createElement(`canvas`);n.width=512,n.height=512;let r=n.getContext(`2d`);return r&&(r.fillStyle=`#fff`,r.textAlign=`center`,r.textBaseline=`middle`,[...Array.from({length:e},(e,t)=>String.fromCharCode(97+t)),...Array.from({length:t},(e,t)=>`${t+1}`)].forEach((e,t)=>{r.font=`600 ${e.length>1?44:56}px Georgia, "Noto Serif", serif`,r.fillText(e,t%8*64+32,Math.floor(t/8)*64+34)})),n}function Re(e,t,n){let r=y(e),i=[-1,1].flatMap(e=>[-1,1].flatMap(r=>[-.2,Pe].map(i=>[e*t,i,r*n]))),a=Array(16).fill(0),o=[1,1];return[0,1,2].forEach(e=>{let t=r.map(t=>t[e]??0),n=i.map(e=>e.reduce((e,n,r)=>e+n*(t[r]??0),0)),[s,c]=[Math.min(...n),Math.max(...n)];e<2&&(o[e]=c-s);let l=(e===2?-2:2)/(c-s);t.forEach((t,n)=>a[n*4+e]=t*l),a[12+e]=-(s+c)/2*l}),a[15]=1,{matrix:a,spans:o}}function ze(e){let t=(t,r)=>n(e,t,r).way,[r,i,a]=[t(.5,.5),t(1,.5),t(.5,0)];return[...r,...i.map((e,t)=>e-(r[t]??0)),...a.map((e,t)=>e-(r[t]??0))]}function Be({matrix:e,back:t}){let n=t.reduce((e,n,r)=>Math.abs(n)>Math.abs(t[e]??0)?r:e,0),[r,i]=[-(e[n*4+2]??0)/(t[n]??1),(e[14]??0)-(e[15]??0)*(e[n*4+2]??0)/(e[n*4+3]??1)];return[-i/(r+1),-i/(r-1)]}var Ve=(e,t)=>Array.from({length:t},(t,n)=>e[n]??0);function He(e,n,{shadow:r=2048,fine:i=32,over:a=!1}={}){let o=e.getContext(`webgl2`,{antialias:!1,depth:!1,alpha:!1,powerPreference:`high-performance`});if(!o)return;let{width:s,height:c}=n,[l,u]=[s/2,c/2],d=Math.min(r,o.getParameter(o.MAX_TEXTURE_SIZE)),f=[`at`,`up`,`light`,`spot`,`state`,`lean`,`more`],p=(e,t,n)=>h(o,e,t,n),g={thing:p(me,ge,f),shadow:p(me,he,f),land:p(_e,ve,[`corner`]),water:p(ye,be,[`corner`]),frame:p(xe,Se,[`at`,`up`]),table:p(Ce,we,[`corner`]),cloud:p(Ee,De,[`corner`]),whole:p(Ee,Oe,[`corner`]),puff:p(ke,Ae,[`corner`,`spot`,`tone`])},v=Object.values(g),y=(e,t=o.TEXTURE_2D)=>{let n=o.createTexture();return o.activeTexture(o.TEXTURE0+e),o.bindTexture(t,n),n};o.activeTexture(o.TEXTURE0);let te=m(o,d),b=()=>{for(let e of[o.TEXTURE_MIN_FILTER,o.TEXTURE_MAG_FILTER])o.texParameteri(o.TEXTURE_2D,e,o.NEAREST);for(let e of[o.TEXTURE_WRAP_S,o.TEXTURE_WRAP_T])o.texParameteri(o.TEXTURE_2D,e,o.CLAMP_TO_EDGE)},x=(e,t)=>{o.texParameteri(e,o.TEXTURE_MIN_FILTER,t),o.texParameteri(e,o.TEXTURE_MAG_FILTER,o.LINEAR);for(let t of[o.TEXTURE_WRAP_S,o.TEXTURE_WRAP_T,o.TEXTURE_WRAP_R])o.texParameteri(e,t,o.REPEAT)};o.pixelStorei(o.UNPACK_ALIGNMENT,1),y(V.ripple),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,256,256,0,o.RGBA,o.UNSIGNED_BYTE,ne()),o.generateMipmap(o.TEXTURE_2D),x(o.TEXTURE_2D,o.LINEAR_MIPMAP_LINEAR),y(V.billow,o.TEXTURE_3D),o.texImage3D(o.TEXTURE_3D,0,o.R8,40,40,40,0,o.RED,o.UNSIGNED_BYTE,re()),x(o.TEXTURE_3D,o.LINEAR),y(V.veil);let S=new Uint8Array(s*c*B*B*2);o.texImage2D(o.TEXTURE_2D,0,o.RG8,s*B,c*B,0,o.RG,o.UNSIGNED_BYTE,S),_(o),y(V.letters),o.texImage2D(o.TEXTURE_2D,0,o.R8,o.RED,o.UNSIGNED_BYTE,Le(s,c)),_(o),y(V.ground),_(o),y(V.cells);let C=new Float32Array(s*c*4);n.kinds.forEach((e,t)=>C[t*4]=e),o.texImage2D(o.TEXTURE_2D,0,o.RGBA32F,s,c,0,o.RGBA,o.FLOAT,C),b();let[w,ie,T]=[o.createFramebuffer(),o.createFramebuffer(),o.createFramebuffer()],[ae,oe,se]=[y(V.colours),y(V.depths),y(V.clouds)],[le,ue]=[o.createRenderbuffer(),o.createRenderbuffer()],[E,D]=[0,0],O=Math.min(4,o.getParameter(o.MAX_SAMPLES)),de=()=>{if(e.width===E&&e.height===D)return;[E,D]=[e.width,e.height];let t=[Math.ceil(E/Ne),Math.ceil(D/Ne)];o.activeTexture(o.TEXTURE0+V.colours),o.bindTexture(o.TEXTURE_2D,ae),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,E,D,0,o.RGBA,o.UNSIGNED_BYTE,null),b(),o.activeTexture(o.TEXTURE0+V.depths),o.bindTexture(o.TEXTURE_2D,oe),o.texImage2D(o.TEXTURE_2D,0,o.DEPTH_COMPONENT24,E,D,0,o.DEPTH_COMPONENT,o.UNSIGNED_INT,null),b(),o.activeTexture(o.TEXTURE0+V.clouds),o.bindTexture(o.TEXTURE_2D,se),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,...t,0,o.RGBA,o.UNSIGNED_BYTE,null),b();for(let[e,t,n]of[[le,o.RGBA8,o.COLOR_ATTACHMENT0],[ue,o.DEPTH_COMPONENT24,o.DEPTH_ATTACHMENT]])o.bindRenderbuffer(o.RENDERBUFFER,e),o.renderbufferStorageMultisample(o.RENDERBUFFER,O,t,E,D),o.bindFramebuffer(o.FRAMEBUFFER,w),o.framebufferRenderbuffer(o.FRAMEBUFFER,n,o.RENDERBUFFER,e);o.bindFramebuffer(o.FRAMEBUFFER,ie),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,ae,0),o.framebufferTexture2D(o.FRAMEBUFFER,o.DEPTH_ATTACHMENT,o.TEXTURE_2D,oe,0),o.bindFramebuffer(o.FRAMEBUFFER,T),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,se,0)},k=(e,t,n)=>{let r=o.createVertexArray();o.bindVertexArray(r),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,e,o.STATIC_DRAW);let i=t.reduce((e,t)=>e+t,0)*4,a=0;return t.forEach((e,t)=>{o.enableVertexAttribArray(t),o.vertexAttribPointer(t,e,o.FLOAT,!1,i,a*4),a+=e}),n&&(o.bindBuffer(o.ELEMENT_ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ELEMENT_ARRAY_BUFFER,new Uint32Array(n),o.STATIC_DRAW)),r},pe=(e,t)=>{for(let n=e;n<e+t;n++)o.enableVertexAttribArray(n),o.vertexAttribDivisor(n,1)},A=e=>{let t=[],r=new Map,i=(e,n)=>{let i=n*48*(s*48+1)+e,a=r.get(i);return a===void 0&&(a=t.push(e/48-l,n/48-u)/2-1,r.set(i,a)),a},a=n.kinds.map((t,n)=>{let r=e(n),[a,o]=[n%s,Math.floor(n/s)],c=[],l=48/(r||1);for(let e=0;e<r;e++)for(let t=0;t<r;t++){let[n,r]=[a*48+t*l,o*48+e*l],[s,u,d,f]=[i(n,r),i(n+l,r),i(n,r+l),i(n+l,r+l)];c.push(s,d,u,u,d,f)}return c});return{array:k(new Float32Array(t),[2],[]),corners:a,count:0}},M=new Uint8Array(s*c).fill(1),N=e=>{if(!e)return;let t=e.corners.filter((e,t)=>M[t]),n=new Uint32Array(t.reduce((e,{length:t})=>e+t,0)),r=0;for(let e of t)n.set(e,r),r+=e.length;o.bindVertexArray(e.array),o.bufferData(o.ELEMENT_ARRAY_BUFFER,n,o.DYNAMIC_DRAW),e.count=n.length},P,F,I=Ie(l,u),L=k(new Float32Array(I.vertices.flatMap(({at:e,up:t})=>[...e,...t])),[3,3],I.triangles),Te=new Float32Array([-1,-1,1,-1,-1,1,1,1]),R=k(Te,[2]),He=o.createBuffer(),Ue=k(Te,[2]);pe(1,2);let U=new Map,W=new Float32Array(z*256),We=e=>{for(let e of U.values())e.list.length=0;let t=0;for(let n of e){let e=U.get(n.shape);e&&(e.list.push(n),t++)}t*z>W.length&&(W=new Float32Array(t*z*2));let n=0;for(let e of U.values()){e.first=n/z;for(let{x:t,y:r,z:i,size:a,turn:o,white:s,nobody:c,seed:l,glow:u=0,tip:d,gone:f=0,bend:p=0,tired:m=0,ice:h=0,shine:g=0,deck:_}of e.list)W[n]=t,W[n+1]=r,W[n+2]=i,W[n+3]=a,W[n+4]=o,W[n+5]=c?2:+!!s,W[n+6]=l,W[n+7]=u,W[n+8]=d?.[0]??0,W[n+9]=d?.[1]??0,W[n+10]=f,W[n+11]=p,W[n+12]=m,W[n+13]=h,W[n+14]=g,W[n+15]=+!!_,n+=z}o.bindBuffer(o.ARRAY_BUFFER,He),o.bufferData(o.ARRAY_BUFFER,W.subarray(0,n),o.DYNAMIC_DRAW)},Ge=()=>{o.bindBuffer(o.ARRAY_BUFFER,He);for(let{array:e,count:t,list:n,first:r}of U.values())if(n.length!==0){o.bindVertexArray(e);for(let e of[0,1,2,3])o.vertexAttribPointer(3+e,4,o.FLOAT,!1,64,(r*z+e*4)*4);o.drawElementsInstanced(o.TRIANGLES,t,o.UNSIGNED_INT,0,n.length)}},G=!1,K=new Float32Array(s*c*2),Ke=``,q=[],J=[1,1],Y=!1;o.enable(o.DEPTH_TEST),o.enable(o.CULL_FACE),o.blendFunc(o.ONE,o.ONE_MINUS_SRC_ALPHA);let X=(e,{view:t,style:n,time:r,walking:i,hulls:a,beast:l,walls:u})=>{e.use();let{place:d}=e;o.uniformMatrix4fv(d(`camera`),!1,t.matrix),o.uniformMatrix4fv(d(`lamp`),!1,q),o.uniform2fv(d(`spread`),J),o.uniform3fv(d(`eye`),t.eye),o.uniform1f(d(`time`),r),o.uniform2f(d(`size`),s,c),o.uniform3fv(d(`walking`),Ve(i,j.walking*3)),o.uniform4fv(d(`hulls`),Ve(a,j.hulls*4)),o.uniform4fv(d(`beast`),Ve(l??[],4)),o.uniform4fv(d(`walls`),u?[...u.slice(0,3),1]:[0,0,0,0]),o.uniform2fv(d(`range`),Be(t));for(let[e,t]of Object.entries(V))o.uniform1i(d(e),t);for(let[e,t]of Object.entries(n)){let n=d(e===`floor`?`floor_`:e);n&&ee(o,n,typeof t==`number`?[t]:t)}},qe=e=>{let[t,n,r,i]=[1,-1,1,-1];for(let[a,o]of e)for(let e=0;e<8;e++){let s=[a+(e&1?1:-1),e&2?Pe:-.4,o+(e&4?1:-1)],[c,l]=[0,1].map(e=>s.reduce((t,n,r)=>t+n*(q[r*4+e]??0),q[12+e]??0));[t,n,r,i]=[Math.min(t,c),Math.max(n,c),Math.min(r,l),Math.max(i,l)]}let a=e=>Math.min(d,Math.max(0,Math.round((e*.5+.5)*d))),[o,s]=[Math.max(0,a(t)-2),Math.max(0,a(r)-2)];return[o,s,Math.max(0,a(n)+2-o),Math.max(0,a(i)+2-s)]},Je=(e,t)=>{let{stirred:n}=t,r=Y&&n!==void 0;if(r&&n.length===0)return;o.bindVertexArray(null),o.bindFramebuffer(o.FRAMEBUFFER,te),o.viewport(0,0,d,d);let i=e;if(r){let t=qe(n);o.enable(o.SCISSOR_TEST),o.scissor(...t);let[r,a,s,c]=t,[l,u]=[e=>e/d*2-1,e=>e/d*2],[f,p,m,h]=[l(r),l(a),l(r)+u(s),l(a)+u(c)];i=e.filter(({x:e,y:t,z:n,wide:r=1.2})=>{let[i,a]=[0,1].map(r=>e*(q[r]??0)+(t+.6)*(q[4+r]??0)+n*(q[8+r]??0)+(q[12+r]??0)),[o,s]=[2*r/Z[0],2*r/Z[1]];return i+o>f&&i-o<m&&a+s>p&&a-s<h})}o.clear(o.DEPTH_BUFFER_BIT),We(i),X(g.shadow,t),o.uniformMatrix4fv(g.shadow.place(`camera`),!1,q),o.enable(o.POLYGON_OFFSET_FILL),o.polygonOffset(1.5,3),Ge(),o.disable(o.POLYGON_OFFSET_FILL),o.disable(o.SCISSOR_TEST),Y=!0},Z=[1,1];return{ready(){if(o.isContextLost())return!1;for(;v[0]?.ready();)v[0].check(),v.shift();return v.length===0},shape(e,{vertices:t,triangles:n}){let r=new Float32Array(t.length*je);t.forEach(({at:e,up:t,light:n,stuff:i=0},a)=>{r.set(e,a*je),r.set(t,a*je+3),r[a*je+6]=n+2*i});let i=k(r,[3,3,1],n);pe(3,4),U.set(e,{array:i,count:n.length,list:[],first:0})},ground(e){let t=fe(n,e,i);o.activeTexture(o.TEXTURE0+V.ground),o.pixelStorei(o.UNPACK_ALIGNMENT,4),o.texImage2D(o.TEXTURE_2D,0,o.RGBA16F,t.width,t.height,0,o.RGBA,o.FLOAT,t.data);let r=new Uint8Array(s*c),a=new Uint8Array(s*c).fill(1);for(let e=0;e<t.height;e++)for(let n=0;n<t.width;n++){let o=(e*t.width+n)*4,l=t.data[o]??0,u=Math.abs(l)>.0015&&l>-.21,d=(t.data[o+2]??0)<.2;if(u||d)for(let t of[-1,1])for(let o of[-1,1]){let[l,f]=[Math.floor((n+o)/i),Math.floor((e+t)/i)];l<0||f<0||l>=s||f>=c||(u&&(r[f*s+l]=1),d&&(a[f*s+l]=0))}}P=A(e=>r[e]?Me.land:+!ce(n.kinds[e]??0)),F=A(e=>a[e]?0:Me.water),N(P),N(F)},fog(e,t){let n=(e,t,n)=>e?.[Math.min(c-1,Math.max(0,n))*s+Math.min(s-1,Math.max(0,t))]??0,r=new Uint8Array(s*c),i=(r,i)=>{let[a,o]=[Math.min(s-1,Math.max(0,r)),Math.min(c-1,Math.max(0,i))];return K[(o*s+a)*2]!==n(e,a,o)||K[(o*s+a)*2+1]!==n(t,a,o)};G=!1;for(let o=0;o<c;o++)for(let c=0;c<s;c++){let l=[],[u,d,f,p]=[1,0,1,0];for(let r=-1;r<=1;r++)for(let i=-1;i<=1;i++){let[a,s]=[n(e,c+i,o+r),n(t,c+i,o+r)];l.push([i,r,a,s]),[u,d,f,p]=[Math.min(u,a),Math.max(d,a),Math.min(f,s),Math.max(p,s)]}if(u<.99&&(r[o*s+c]=1),(d>.01||p>.01)&&(G=!0),!l.some(([e,t])=>i(c+e,o+t)))continue;let[m,h]=[u===d,f===p];for(let t=0;t<B;t++)for(let r=0;r<B;r++){let[i,p]=[(r+.5)/B,(t+.5)/B],[g,_]=[a?d:u,f];if(!m||!h){[g,_]=[a?0:n(e,c,o),0];let t=0;for(let[e,n,r,o]of l){let s=Math.hypot(Math.max(e-i,0,i-e-1),Math.max(n-p,0,p-n-1));g=a?Math.max(g,r-s*2.3):Math.min(g,r+s*2.1);let[c,l]=[Math.max(0,1-Math.abs(e+.5-i)),Math.max(0,1-Math.abs(n+.5-p))];_+=o*c*l,t+=c*l}_/=t||1}let v=((o*B+t)*s*B+c*B+r)*2;S[v]=Math.round(255*Math.min(1,Math.max(0,g))),S[v+1]=Math.round(255*_)}}for(let n=0;n<s*c;n++)K[n*2]=e[n]??0,K[n*2+1]=t?.[n]??0;o.activeTexture(o.TEXTURE0+V.veil),o.pixelStorei(o.UNPACK_ALIGNMENT,1),o.texSubImage2D(o.TEXTURE_2D,0,0,0,s*B,c*B,o.RG,o.UNSIGNED_BYTE,S),r.some((e,t)=>e!==M[t])&&(M=r,N(P),N(F))},draw(n,r){if(o.isContextLost()||!P||!F||e.width===0||e.height===0)return;let{view:i,style:a,feet:d,marks:f,burnt:p}=r;de();for(let e=0;e<s*c;e++)C[e*4+1]=d[e]??0,C[e*4+2]=f[e]??0,C[e*4+3]=p?.[e]??0;o.activeTexture(o.TEXTURE0+V.cells),o.pixelStorei(o.UNPACK_ALIGNMENT,4),o.texSubImage2D(o.TEXTURE_2D,0,0,0,s,c,o.RGBA,o.FLOAT,C);let m=a.sun.join();if(m!==Ke){Ke=m;let e=Math.hypot(...a.sun);a.sun=a.sun.map(t=>t/e),{matrix:q,spans:Z}=Re(a.sun,l+.15,u+.15),J=[Fe[0]/Z[0],Fe[1]/Z[1]],Y=!1}Je(n,r),o.bindFramebuffer(o.FRAMEBUFFER,w),o.viewport(0,0,E,D),o.clear(o.COLOR_BUFFER_BIT|o.DEPTH_BUFFER_BIT);let{matrix:h,aspect:_}=i,[v,ee]=[Math.hypot(h[0]??0,h[4]??0,h[8]??0),Math.hypot(h[1]??0,h[5]??0,h[9]??0)];We(_>0?n.filter(({x:e,y:t,z:n,wide:r=1.2})=>{let i=r=>(h[r]??0)*e+(h[r+4]??0)*(t+.5)+(h[r+8]??0)*n+(h[r+12]??0),a=i(3)+r;return Math.abs(i(0))<a+r*v&&Math.abs(i(1))<a+r*ee}):n),X(g.thing,r),Ge(),X(g.frame,r),o.bindVertexArray(L),o.drawElements(o.TRIANGLES,I.triangles.length,o.UNSIGNED_INT,0),X(g.land,r),o.bindVertexArray(P.array),o.drawElements(o.TRIANGLES,P.count,o.UNSIGNED_INT,0),X(g.water,r),o.bindVertexArray(F.array),o.drawElements(o.TRIANGLES,F.count,o.UNSIGNED_INT,0),X(g.table,r),o.uniform1f(g.table.place(`below`),-t),o.uniform2f(g.table.place(`edge`),l+H,u+H);let y=ze(i);o.uniform3fv(g.table.place(`corners`),y),o.bindVertexArray(R),o.depthFunc(o.LEQUAL),o.drawArrays(o.TRIANGLE_STRIP,0,4),o.depthFunc(o.LESS),o.depthMask(!1);let te=e=>{if(e.length!==0){o.enable(o.BLEND),X(g.puff,r),o.uniform3fv(g.puff.place(`across`),i.right),o.uniform3fv(g.puff.place(`over`),i.up),o.bindVertexArray(Ue),o.bindBuffer(o.ARRAY_BUFFER,He),o.bufferData(o.ARRAY_BUFFER,new Float32Array(e.flatMap(({at:e,size:t,colour:n,strength:r})=>[...e,t,...n,r])),o.DYNAMIC_DRAW);for(let e of[0,1])o.vertexAttribPointer(1+e,4,o.FLOAT,!1,32,e*16);o.drawArraysInstanced(o.TRIANGLE_STRIP,0,4,e.length),o.disable(o.BLEND)}};te(r.puffs.filter(({above:e})=>!e)),o.bindFramebuffer(o.READ_FRAMEBUFFER,w),o.bindFramebuffer(o.DRAW_FRAMEBUFFER,ie),o.depthMask(!0),o.blitFramebuffer(0,0,E,D,0,0,E,D,o.COLOR_BUFFER_BIT,o.NEAREST),o.blitFramebuffer(0,0,E,D,0,0,E,D,o.DEPTH_BUFFER_BIT,o.NEAREST),o.invalidateFramebuffer(o.READ_FRAMEBUFFER,[o.COLOR_ATTACHMENT0,o.DEPTH_ATTACHMENT]),o.disable(o.DEPTH_TEST);let b=[Math.ceil(E/Ne),Math.ceil(D/Ne)];G&&(o.bindFramebuffer(o.FRAMEBUFFER,T),o.viewport(0,0,...b),X(g.cloud,r),o.uniform3fv(g.cloud.place(`corners`),y),o.bindVertexArray(R),o.drawArrays(o.TRIANGLE_STRIP,0,4)),o.bindFramebuffer(o.FRAMEBUFFER,null),o.viewport(0,0,E,D),X(g.whole,r),o.uniform2f(g.whole.place(`coarse`),...G?b:[0,0]),o.bindVertexArray(R),o.drawArrays(o.TRIANGLE_STRIP,0,4),te(r.puffs.filter(({above:e})=>e)),o.enable(o.DEPTH_TEST)},free(){o.getExtension(`WEBGL_lose_context`)?.loseContext()}}}async function Ue(e){let t=Uint8Array.from(atob(e),e=>e.charCodeAt(0)),n=new Blob([t]).stream().pipeThrough(new DecompressionStream(`deflate-raw`));return new Uint8Array(await new Response(n).arrayBuffer())}async function U(){let{props:t}=await e(async()=>{let{props:e}=await import(`./chess2-props-Cby_wjKw.js`);return{props:e}},[]),n=await Promise.all(Object.entries(t).map(async([e,{data:t,...n}])=>{let{points:r,normals:i,light:a,triangles:o}=s(n,await Ue(t));return[e,{vertices:Array.from(a,(e,t)=>{let n=Math.floor(e/2+.02);return{at:[r[t*3]??0,r[t*3+1]??0,r[t*3+2]??0],up:[i[t*3]??0,i[t*3+1]??0,i[t*3+2]??0],light:e-2*n,stuff:n}}),triangles:[...o]}]}));return new Map(n)}var W=[`study`,`lagoon`,`dusk`],We={study:{sun:[-.5185,.7259,.4518],sunlight:[3.3,3,2.6],sky:[.5,.52,.56],floor:[.19,.155,.13],rim:[.5,.52,.58],exposure:1,swallow:[7.5,2.3,1.7],deep:[.004,.05,.068],mirror:[.62,.68,.74],foam:[.74,.79,.8],swell:.011,rough:.5,glitter:.8,lace:.75,grass:[.112,.136,.047],grass2:[.05,.073,.027],sand:[.44,.32,.18],rock:[.2,.185,.17],snow:[.72,.73,.74],floorStone:[.225,.195,.16],stone:[.4,.365,.31],leaf:[.06,.105,.028],darkLeaf:[.027,.06,.022],timber:[.26,.13,.058],squares:1,white:[.78,.54,.3],white2:[.5,.28,.115],black:[.024,.011,.0068],black2:[.0072,.0044,.0035],whiteCloth:[.72,.65,.52],blackCloth:[.05,.043,.046],whiteRoof:[.055,.12,.26],blackRoof:[.25,.025,.018],frame:[.05,.022,.0115],frame2:[.018,.0085,.0055],inlay:[.62,.42,.16],table:[.034,.042,.04],table2:[.009,.012,.012],cloud:[.78,.77,.75],cloudShade:[.27,.29,.33],lamps:0},lagoon:{sun:[-.42,.82,.39],sunlight:[3.5,3.25,2.8],sky:[.42,.56,.74],floor:[.24,.225,.19],rim:[.4,.5,.62],exposure:.74,swallow:[5.2,.75,.42],deep:[.002,.15,.24],mirror:[.6,.82,1],foam:[.95,.98,1],swell:.014,rough:.62,glitter:1.2,lace:1,grass:[.165,.265,.045],grass2:[.078,.162,.027],sand:[.66,.5,.29],rock:[.36,.33,.3],snow:[.86,.89,.92],floorStone:[.4,.335,.26],stone:[.66,.6,.5],leaf:[.11,.27,.035],darkLeaf:[.05,.16,.035],timber:[.42,.22,.095],squares:1.05,white:[.88,.68,.43],white2:[.62,.41,.21],black:[.07,.022,.01],black2:[.024,.008,.005],whiteCloth:[.9,.87,.8],blackCloth:[.26,.022,.02],whiteRoof:[.05,.22,.42],blackRoof:[.42,.05,.025],frame:[.4,.23,.105],frame2:[.24,.12,.05],inlay:[.95,.88,.72],table:[.21,.3,.33],table2:[.075,.15,.19],cloud:[1,1,1],cloudShade:[.42,.55,.68],lamps:0},dusk:{sun:[-.76,.44,-.34],sunlight:[4.6,2.35,.95],sky:[.21,.24,.45],floor:[.12,.08,.1],rim:[.22,.3,.62],exposure:1.05,swallow:[6,2.6,1.3],deep:[.008,.022,.07],mirror:[.95,.42,.26],foam:[.78,.66,.68],swell:.017,rough:.8,glitter:2,lace:.85,grass:[.105,.12,.055],grass2:[.055,.069,.042],sand:[.41,.27,.17],rock:[.19,.155,.17],snow:[.66,.6,.66],floorStone:[.27,.225,.21],stone:[.36,.295,.28],leaf:[.085,.11,.035],darkLeaf:[.035,.06,.035],timber:[.23,.108,.055],squares:1.1,white:[.83,.72,.56],white2:[.68,.54,.38],black:[.012,.011,.017],black2:[.0045,.0042,.0075],whiteCloth:[.8,.7,.56],blackCloth:[.085,.02,.05],whiteRoof:[.07,.08,.27],blackRoof:[.26,.03,.05],frame:[.026,.018,.02],frame2:[.01,.0072,.0095],inlay:[.85,.52,.17],table:[.026,.0165,.034],table2:[.0055,.0055,.014],cloud:[1,.66,.5],cloudShade:[.17,.155,.29],lamps:1}};function Ge(e,t,n){let r=(e,t)=>e+(t-e)*n;return Object.fromEntries(Object.keys(e).map(n=>{let[i,a]=[e[n],t[n]];return[n,typeof i==`number`?r(i,a):i.map((e,t)=>r(e,a[t]??0))]}))}var G=[`bastion`,`thunderer`,`petrel`,`siren`,`mockingbird`,`frost`],K={bastion:`r`,thunderer:`r`,petrel:`n`,siren:`n`,mockingbird:`b`,frost:`b`},{sin:Ke,cos:q,PI:J,hypot:Y}=Math,X=({vertices:e,triangles:t},n)=>{let[r,i]=[q(n),Ke(n)],a=([e,t,n])=>[e,r*t-i*n,i*t+r*n];return{vertices:e.map(e=>({...e,at:a(e.at),up:a(e.up)})),triangles:t}},qe=(e,t)=>u(X(u(e,J/2),t),-J/2),Je=({vertices:e,triangles:t},n)=>({vertices:e.map(e=>{let t=e.up.map((e,t)=>e/n[t]),r=Y(...t)||1;return{...e,at:e.at.map((e,t)=>e*n[t]),up:t.map(e=>e/r)}}),triangles:t}),Z=(e,t=20)=>f(e,t,.12),Q=e=>o(C.gold,e);function Ye(e,t,n=0){let r={vertices:[],triangles:[]},i=(e,t,n)=>[t*q(e*J/3),n,t*Ke(e*J/3)],a=(...e)=>{let[n,i,a]=e,[o,s]=[d(i,n,-1),d(a,n,-1)],c=[o[1]*s[2]-o[2]*s[1],o[2]*s[0]-o[0]*s[2],o[0]*s[1]-o[1]*s[0]],l=Y(...c)||1,u=r.vertices.length;for(let n of e)r.vertices.push({at:n,up:[c[0]/l,c[1]/l,c[2]/l],light:.55+.45*Math.min(1,n[1]/t+.3)});for(let t=1;t+1<e.length;t++)r.triangles.push(u,u+t,u+t+1)},o=t*.62;for(let n=0;n<6;n++)a(i(n,e*.7,0),i(n,e,o),i(n+1,e,o),i(n+1,e*.7,0)),a(i(n,e,o),[0,t,0],i(n+1,e,o));return X(r,n)}function Xe(e,t,n){let r=e.vertices.slice(),i=new Map,a=e.triangles.slice();for(let e=0;e<a.length;e+=3){let o=a.slice(e,e+3);o.some(e=>(r[e]?.at[1]??0)<t)||o.forEach((t,o)=>{let s=i.get(t)??r.push({...r[t],stuff:n})-1;i.set(t,s),a[e+o]=s})}return{vertices:r,triangles:a}}var Ze=(e,t,n)=>Array.from({length:e},(r,i)=>u(n(i),t+i/e*2*J));function Qe(){let e=Q(r(`M.2 .21Q.1 .17 0 .235Q-.1 .17 -.2 .21C-.215 .02 -.16 -.16 0 -.28C.16 -.16 .215 .02 .2 .21`,[0,0],.03,.014)),t=r(`M.034 .034L.034 .15L-.034 .15L-.034 .034L-.125 .034L-.125 -.034L-.034 -.034L-.034 -.18L.034 -.18L.034 -.034L.125 -.034L.125 .034L.034 .034`,[0,0],.048,.01),n=p(X(l(e,t),-.07),[0,.6,.275]);return l(...Ze(4,J/4,()=>n))}function $e(){let e=o(C.iron,Z(`M0 -.12C.1 -.12 .17 -.06 .17 .02L.155 .42Q.155 .44 .175 .45L.19 .47L.19 .55Q.19 .57 .17 .57L.125 .57Q.115 .57 .115 .55L.105 .2L0 .2`,28)),t=[.07,.36].map(e=>Q(Z(`M.15 ${e-.03}L.178 ${e-.025}Q.19 ${e} .178 ${e+.025}L.15 ${e+.03}`,28))),n=Q(r(`M.075 .25L-.115 -.045L-.02 -.045L-.075 -.25L.115 .05L.02 .05L.075 .25`,[0,0],.03,.01));return l(p(X(l(e,...t),-.62),[0,1.04,.06]),...Ze(4,J/4,()=>p(X(n,-.07),[0,.59,.25])))}var $=(e,t,n,i)=>qe(r(`M${n*.5} 0C${n} ${e*.4} ${n*.9} ${e*.85} 0 ${e}C${-n*.9} ${e*.85} ${-n} ${e*.4} ${-n*.5} 0L${n*.5} 0`,[0,0],i,i*.5),t);function et(){let e=[.62,.64,.58,.48,.36];return Q(l(...e.map((e,t)=>p($(e,.12+.33*t,.085,.018),[0,-.02*t,t%2*.008])),...e.slice(0,4).map((e,t)=>p($(e*.55,.28+.33*t,.08,.034),[0,-.02*t,t%2*.008]))))}function tt(){let e=Z(`M0 0L.028 0L.034 .04L.024 .06L.03 .3C.036 .42 .07 .5 .155 .56Q.165 .575 .15 .58C.075 .53 .05 .46 .035 .38L0 .36`,26),t=Z(`M.02 .2L.044 .205Q.052 .22 .044 .235L.02 .24`,20);return Q(l(p(X(l(e,t),-1),[0,.99,-.3]),...[[1.33,.13,.2,.55],[1.16,.2,.24,1],[.97,.22,.24,1.3],[.79,.2,.2,1.55]].map(([e,t,n,r])=>p(u($(n,r,.09,.02),J/2),[0,e,t]))))}function nt(){let e=X(Je(Z(a(0,.13),22),[.86,.9,1.5]),.35),t=p(Z(a(0,.095),20),[0,.15,-.17]),n=p(X(Z(`M0 0L.038 0L0 .13`,12),-1.75),[0,.145,-.24]),r=p(X($(.32,0,.075,.02),1.25),[0,-.02,.12]),i=e=>p(u($(.34,1.75,.095,.022),J/2+e*1.2),[e,.07,-.1]);return Q(p(u(l(e,t,n,r,i(.115),i(-.115)),.95),[0,1.66,0]))}function rt(){return o(C.ice,l(p(Ye(.055,.32),[0,1.5,0]),...Ze(9,.2,e=>p(Ye(.06,e%2==0?.42:.3,-.85),[0,.72,-.13]))))}var it={bastion:Qe,thunderer:$e,petrel:()=>l(p(u(et(),J/2+.55),[.12,.74,.06]),p(u(et(),J/2-.55),[-.12,.74,.06])),siren:tt,mockingbird:nt,frost:rt},at=new Map;function ot(e){let t=at.get(e);if(t)return t;let n=c(K[e],`board`).then(t=>l(e===`frost`?Xe(t,.79,C.ice):t,it[e]()));return at.set(e,n),n.catch(()=>at.delete(e)),n}export{pe as C,le as S,C as T,w as _,qe as a,ce as b,Z as c,W as d,Ge as f,A as g,He as h,Q as i,ot as l,H as m,G as n,Je as o,U as p,Ye as r,X as s,K as t,We as u,T as v,O as w,se as x,ue as y};