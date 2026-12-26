import{t as e}from"./preload-helper-DP8Psk0L.js";import{a as t,c as n,n as r,o as i,p as a,r as o,s,t as c,u as l}from"./shape-DM_C_iaq.js";import{i as u,u as d}from"./camera-Da84ydu4.js";import{n as f,r as p}from"./pieces-C1zthkHV.js";import{d as m,f as h,i as g,m as _,o as v,p as ee,r as y,s as b}from"./renderer-Dp9Xk_er.js";var[te,ne]=[2.1,.3],[x,S]=[950,2100],re=105,C=e=>e*e*(3-2*e);function w(e,t){let n=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)},r=new Float32Array(t);for(let i=0;i<t;i++){let t=t=>{let[r,a]=[i%e/8*t,Math.floor(i/e)/8*t],[o,s]=[Math.floor(r),Math.floor(a)],[c,l]=[C(r-o),C(a-s)],u=e=>n(o,e)*(1-c)+n(o+1,e)*c;return u(s)*(1-l)+u(s+1)*l};r[i]=.65*t(1.3)+.35*t(2.9)}return r}function T(e,t){let[n,r,i]=[e*t,e*8,e*t*8*8],a=new Uint8Array(i*4),[o,s,c]=[new Float32Array(i),new Float32Array(i),new Float32Array(i)],l=new Float64Array(i),[u,d]=[new Float32Array(i),new Float32Array(i)],f=w(r,i),p=new Float32Array(n).fill(-1),m=[],h=new Uint8Array(i),g=(e,t,n,r)=>{a[e*4]=Math.round(Math.min(255,t*200)),a[e*4+1]=Math.round(255*n),a[e*4+2]=Math.round(128+127*r*(u[e]??0)),a[e*4+3]=Math.round(128+127*r*(d[e]??0))},_=e=>{o[e]=c[e]??0,h[e]=0,g(e,o[e]??0,0,0)},v=(e,t,n,r)=>{let[i,a,o]=[1/0,0,0];for(let{places:n,pace:s=re}of r)for(let r of n){let n=Math.hypot(e-r.x,t-r.z),c=r.at+Math.max(0,n-.6)*s;c<i&&([i,a,o]=[c,(e-r.x)/(n||1),(t-r.z)/(n||1)])}return i===1/0?[n,0,0]:[i,a,o]},ee=(e,t,n,r,i)=>{for(let n of i){let r=Math.hypot(e-n.x,t-n.z);if(r<6)return[n.at+250+Math.max(0,5-r)*130,(e-n.x)/(r||1),(t-n.z)/(r||1)]}let[a,o,s]=[n,0,0];for(let{places:n}of r){let[r,i]=[6,-1];for(let a of n){let n=Math.hypot(e-a.x,t-a.z);n<r&&([r,i]=[n,a.at+200])}let c=n.at(-1);if(!c||i<=a)continue;let l=Math.hypot(e-c.x,t-c.z)||1;[a,o,s]=[i,(e-c.x)/l,(t-c.z)/l]}return[a,o,s]};return{data:a,settle(i,a,g=[],_=[]){let y=(n,r)=>i[Math.min(t-1,Math.max(0,r))*e+Math.min(e-1,Math.max(0,n))]??0,b=(n,r)=>p[Math.min(t-1,Math.max(0,r))*e+Math.min(e-1,Math.max(0,n))]??0;for(let p=0;p<n;p++){let[n,x]=[p%e,Math.floor(p/e)],S=[],[re,C]=[!0,!1];for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let r=y(n+t,x+e);S.push([t,e,r]),r!==i[p]&&(re=!1),r!==b(n+t,x+e)&&(C=!0)}if(C)for(let y=0;y<64;y++){let[b,C]=[(y%8+.5)/8,(Math.floor(y/8)+.5)/8],w=i[p]??0,T=(x*8+Math.floor(y/8))*r+n*8+y%8;if(!re)for(let[e,t,n]of S)w=Math.min(w,n+te*Math.max(0,Math.hypot(Math.max(e-b,0,b-e-1),Math.max(t-C,0,C-t-1))-ne*(f[T]??0)));if(w=Math.fround(w),c[T]===w)continue;c[T]=w,s[T]=o[T]??0;let[E,D]=[n+b-e/2,x+C-t/2],O=w<(o[T]??0),[ie,ae,k]=O?v(E,D,a,g):ee(E,D,a,g,_);l[T]=ie+(f[T]??0)*(O?170:420),u[T]=ae,d[T]=k,h[T]||m.push(T),h[T]=1}}p.set(i)},blow(e){if(m.length===0)return!1;let t=!1;return m=m.filter(n=>{let[r,i]=[s[n]??0,c[n]??0],a=i<r,u=(e-(l[n]??0))/(a?x:S);if(u<=0)return!0;if(t=!0,u>=1)return _(n),!1;let d=4*u*(1-u)*Math.sqrt(Math.abs(i-r))*(a?1:.6),f=r+(i-r)*C(u),p=a?.26*r*C(Math.min(1,u*5))*(1-C(Math.min(1,u*2))):0,m=a?i>.05?4*u*(1-u):1-(1-u)*(1-u):1-C(u);return o[n]=f+p,g(n,f+p,d,m),!0}),t},jump(){for(let e of m)_(e);m=[]},get moves(){return m.length>0},at:t=>{let n=(Math.floor(t/e)*8+4)*r+t%e*8+4;return o[n]??0}}}function E(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var D=(e,t)=>(e%t+t)%t;function O(e,t,n,r){let i=n?t:1,a=Array.from({length:t*t*i},()=>[r(),r(),n?r():0]),o=new Float32Array(e*e*(n?e:1)),s=[-1,0,1];for(let r=0;r<(n?e:1);r++)for(let c=0;c<e;c++)for(let l=0;l<e;l++){let[u,d,f]=[l/e*t,c/e*t,n?r/e*t:0],[p,m,h]=[Math.floor(u),Math.floor(d),Math.floor(f)],g=9;for(let e of n?s:[0])for(let n of s)for(let r of s){let o=a[(D(h+e,i)*t+D(m+n,t))*t+D(p+r,t)],s=(p+r+o[0]-u)**2+(m+n+o[1]-d)**2+(h+e+o[2]-f)**2;s<g&&(g=s)}o[(r*e+c)*e+l]=Math.min(1,Math.sqrt(g))}return o}function ie(){let e=E(7),t=Array.from({length:44},()=>{let t=2+17*e()**1.6,n=(e()+e()+e()-1.5)*2.1+.6,[r,i]=[Math.round(t*Math.cos(n)),Math.round(t*Math.sin(n))];return{kx:r,ky:i,high:1/Math.max(1,Math.hypot(r,i))**1.15,at:e()*2*Math.PI}}).filter(({kx:e,ky:t})=>e!==0||t!==0),n=65536,[r,i,a]=[new Float32Array(n),new Float32Array(n),new Float32Array(n)];for(let{kx:e,ky:n,high:o,at:s}of t){let t=(e,t)=>Array.from({length:256},(n,r)=>{let i=2*Math.PI*e*r/256+t;return[Math.sin(i),Math.cos(i)]}),[c,l]=[t(e,s),t(n,0)];for(let t=0;t<256;t++){let[s,u]=l[t];for(let l=0;l<256;l++){let[d,f]=c[l],p=t*256+l,m=o*(f*u-d*s);r[p]=(r[p]??0)+o*(d*u+f*s),i[p]=(i[p]??0)+e*m,a[p]=(a[p]??0)+n*m}}}let[o,s]=[O(256,9,!1,e),O(256,21,!1,e)],c=e=>Math.sqrt(e.reduce((e,t)=>e+t*t,0)/n),[l,u]=[c(r)*6,Math.max(c(i),c(a))*6],d=new Uint8Array(n*4),f=e=>Math.min(255,Math.max(0,Math.round(e*255)));for(let e=0;e<n;e++)d[e*4]=f(.5+(i[e]??0)/u),d[e*4+1]=f(.5+(a[e]??0)/u),d[e*4+2]=f(.5+(r[e]??0)/l),d[e*4+3]=f(.62*(o[e]??0)+.42*(s[e]??0));return d}function ae(){let e=E(11),t=[4,8,14].map(t=>O(40,t,!0,e)),n=new Uint8Array(40**3);for(let e=0;e<n.length;e++){let[r=0,i=0,a=0]=t.map(t=>1-(t[e]??0));n[e]=Math.min(255,Math.max(0,Math.round((r*.6+i*.28+a*.14)*255)))}return n}var k={piece:0,lightWood:1,wood:2,darkWood:3,cloth:4,stone:5,rock:6,iron:7,leaf:8,darkLeaf:9,roof:10,bark:11,flower:12,blackCloth:13,gold:14,mountain:15,ice:16,flesh:17,pale:18,coal:19},A={sea:0,land:1,mountain:2,castle:3,bridge:4,island:5,wood:6},j={"~":0,".":1,"^":2,"#":3,"=":4,i:5,t:6},M=-.15,oe=.17,se=.9;function ce(e){return{width:e[0]?.length??0,height:e.length,kinds:e.flatMap(e=>[...e].map(e=>j[e]??0))}}var le=e=>e===A.sea||e===A.bridge,ue=({width:e,height:t},n)=>[n%e+.5-e/2,Math.floor(n/e)+.5-t/2];function de({width:e,height:t},n,r){let[i,a]=[Math.floor(n+e/2),Math.floor(r+t/2)];return i<0||a<0||i>=e||a>=t?-1:a*e+i}var N=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},P=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function F(e,t){let[n,r]=[Math.floor(e),Math.floor(t)],[i,a]=[N(0,1,e-n),N(0,1,t-r)],o=P(n,r)*(1-i)+P(n+1,r)*i,s=P(n,r+1)*(1-i)+P(n+1,r+1)*i;return o*(1-a)+s*a}function fe(e,t,n){let r=1e9,i=Float32Array.from(e,e=>e?0:r),a=Math.max(t,n),[o,s,c]=[new Float64Array(a),new Int32Array(a),new Float64Array(a+1)],l=(e,t,n)=>{for(let a=0;a<n;a++)o[a]=i[e+a*t]??r;let a=0;[c[0],c[1]]=[-1/0,1/0];let l=(e,t)=>((o[e]??0)+e*e-(o[t]??0)-t*t)/(2*e-2*t);for(let e=1;e<n;e++){let t=l(e,s[a]??0);for(;t<=(c[a]??0);)t=l(e,s[--a]??0);s[++a]=e,[c[a],c[a+1]]=[t,1/0]}for(let r=0,a=0;r<n;r++){for(;(c[a+1]??0)<r;)a++;let n=s[a]??0;i[e+r*t]=(r-n)**2+(o[n]??0)}};for(let e=0;e<t;e++)l(e,t,n);for(let e=0;e<n;e++)l(e*t,1,t);return i.map(Math.sqrt)}function pe(e,t=[],n=32){let[r,i]=[e.width*n,e.height*n],a=r*i,o=(t,n)=>{let[r,i]=[Math.min(e.width-1,Math.max(0,Math.floor(t))),Math.min(e.height-1,Math.max(0,Math.floor(n)))];return+!le(e.kinds[i*e.width+r]??0)},s=Array.from({length:16},(e,t)=>[Math.cos(t*Math.PI/8),Math.sin(t*Math.PI/8)]),c=e.kinds.map((t,n)=>{let[r,i]=[n%e.width,Math.floor(n/e.width)],a=o(r,i);return[-1,0,1].every(e=>[-1,0,1].every(t=>o(r+t,i+e)===a))}),l=new Uint8Array(a);for(let t=0;t<i;t++)for(let i=0;i<r;i++){let a=Math.floor(t/n)*e.width+Math.floor(i/n);if(c[a]){l[t*r+i]=+!le(e.kinds[a]??0);continue}let[u,d]=[(i+.5)/n,(t+.5)/n],[f,p]=[u+.11*(F(u*2.6,d*2.6)-.5),d+.11*(F(u*2.6+9,d*2.6+5)-.5)],m=2*o(f,p);for(let[e,t]of s)m+=o(f+.17*e,p+.17*t)+o(f+.34*e,p+.34*t);l[t*r+i]=+(m>15.4)}let[u,d]=[fe(l,r,i),fe(l.map(e=>1-e),r,i)],f=e.kinds.map(()=>[]);for(let n of t){let[t,r]=[n.x+e.width/2,n.z+e.height/2],i=n.radius+se;for(let a=Math.max(0,Math.floor(r-i));a<=Math.min(e.height-1,Math.floor(r+i));a++)for(let r=Math.max(0,Math.floor(t-i));r<=Math.min(e.width-1,Math.floor(t+i));r++)f[a*e.width+r]?.push(n)}let p=new Float32Array(a*4);for(let t=0;t<a;t++){let[i,a]=[(t%r+.5)/n,(Math.floor(t/r)+.5)/n],o=(l[t]?(d[t]??0)-.5:.5-(u[t]??0))/n,s=F(i*7,a*7)-.5,c=M*(1-N(-.015,oe,o)),m=-.2-.62*N(0,1.5,-o)+.07*s*N(0,.3,-o),[h,g]=[i-e.width/2,a-e.height/2],[_,v]=[1,-o];for(let t of f[Math.floor(a)*e.width+Math.floor(i)]??[]){let e=Math.hypot(t.x-h,t.z-g)-t.radius;_*=1-t.shade*Math.exp(-Math.max(0,e)*11),t.foam&&(v=Math.min(v,e))}p[t*4]=o>0?c+.012*s*N(0,.1,o)*(1-N(oe,.3,o)):Math.min(m,M),p[t*4+1]=_,p[t*4+2]=o,p[t*4+3]=v}return{width:r,height:i,data:p}}var I=9;function me(e,t){let n={vertices:[],triangles:[]},r=(t,n)=>t>=0&&n>=0&&t<e.width&&n<e.height&&e.kinds[n*e.width+t]===A.mountain,i=[];for(let t=0;t<e.height;t++)for(let n=0;n<e.width;n++){if(!r(n,t))continue;let e=e=>P(n*5.3+e,t*7.7-e),a=(r,a,o,s)=>{i.push({x:n+.5+r,z:t+.5+a,high:o,steep:s,turn:e(i.length)*6.28})};a(.16*(e(1)-.5),.16*(e(2)-.5),.98+.34*e(3),2.35);let o=e(4)*6.28;a(.25*Math.cos(o),.25*Math.sin(o),.5+.22*e(5),2.6),a(-.27*Math.cos(o+.7),-.27*Math.sin(o+.7),.36+.2*e(6),2.5),r(n+1,t)&&a(.5,.1*(e(7)-.5),.72,2),r(n,t+1)&&a(.1*(e(8)-.5),.5,.72,2)}let a=new Map,o=(e,t)=>{let n=`${Math.floor(e)} ${Math.floor(t)}`,r=a.get(n);if(!r){let[o,s]=[Math.floor(e)+.5,Math.floor(t)+.5];a.set(n,r=i.filter(e=>Math.max(Math.abs(e.x-o),Math.abs(e.z-s))<1.6))}return r},s=(e,t)=>{let n=-.3;for(let r of o(e,t)){let[i,a]=[e-r.x,t-r.z],o=Math.atan2(a,i)+r.turn,s=Math.hypot(i,a)*(1+.2*Math.sin(3*o)+.13*Math.sin(7*o+1));n=Math.max(n,r.high-r.steep*s)}return n+.09*(F(e*9,t*9)-.5)},c=new Map,l=(t,n)=>{let r=`${t} ${n}`,i=c.get(r);if(i)return i;let[a,o]=[(t+.62*(P(t,n)-.5))/I,(n+.62*(P(n,t+40)-.5))/I],l=[a-e.width/2,Math.max(-.08,s(a,o)),o-e.height/2];return c.set(r,l),l},u=(t,r,i)=>{if(Math.max(t[1],r[1],i[1])<=-.04)return;let[a,o]=[r,i].map(e=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]]),c=[a[1]*o[2]-a[2]*o[1],a[2]*o[0]-a[0]*o[2],a[0]*o[1]-a[1]*o[0]],l=Math.hypot(...c)||1,u=c.map(e=>e/l),d=n.vertices.length;for(let a of[t,r,i]){let[t,r]=[a[0]+e.width/2,a[2]+e.height/2],i=[0,1,2,3,4,5].reduce((e,n)=>e+s(t+.17*Math.cos(n*1.047),r+.17*Math.sin(n*1.047)),0)/6,o=Math.min(1,Math.max(.25,.82+1.6*(a[1]-i-.1)))*(.62+.38*N(0,.35,a[1]));n.vertices.push({at:a,up:u,light:o,stuff:k.mountain})}n.triangles.push(d,d+1,d+2)};for(let n=0;n<e.height;n++)for(let i=0;i<e.width;i++)if(!(!r(i,n)||t!==void 0&&t!==n*e.width+i))for(let e=n*I;e<(n+1)*I;e++)for(let t=i*I;t<(i+1)*I;t++){let[n,r,i,a]=[l(t,e),l(t+1,e),l(t,e+1),l(t+1,e+1)];(t+e)%2==0?(u(n,i,a),u(n,a,r)):(u(n,i,r),u(r,i,a))}return n}var L={last:1,chosen:2,target:4,prize:8,use:16,maybe:32,crown:64,foe:128,danger:256,arms:512,spot:1024,grip:2048},R={walking:4,hulls:6},z=e=>Number.isInteger(e)?`${e}.`:String(e),he=`
uniform vec3 eye, sun, sunlight, sky, floor_, rim, mirror;
uniform float exposure, time;
uniform vec2 size;`,B=`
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
}`,V=.95,ge=`
precision highp sampler3D;
/** How much fog lies on every place; of haze also how torn it is, and how far it has been pushed. */
uniform sampler2D veil;
uniform sampler3D billow;
/** The colour of the haze, as the screen shows it; the last number is 0 when there are thick clouds instead. */
uniform vec4 haze;
/** How thick, 1 at rest, how torn, and the push, in cells. */
vec4 hazeAt(vec2 p) {
  vec4 v = textureLod(veil, p / size + .5, 0.);
  return vec4(v.r * ${z(255/200)}, v.g, (v.ba * 255. - 128.) / 127. * 1.1);
}
/** Lumps of about half a cell, around .5. The cube of billows is cut askew, or one would see it repeat. */
float lumpOf(vec3 p, float fine) {
  float n = textureLod(billow, vec3(p.x * .23 + p.z * .11 + time * .008, p.y * .33 - time * .006, p.z * .21 - p.x * .13 + time * .005) * fine, 0.).r;
  return clamp((n - .487) * 2.2 + .5, 0., 1.);
}`,H=`
${he}
${B}
${v}
${b}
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
${ge}
/**
 * The land in the haze is paler. The haze has a depth: three looks on the way up to the eye, so its lumps shift against the
 * ground when the map moves, and its edge is a slope. It lies low: summits stand out of it. clear is how much of it a mark drives away.
 */
vec3 misty(vec3 c, vec3 p, float clear) {
  if (haze.w < .5) return c;
  vec3 up = (eye - p) / max(eye.y - p.y, .5);
  float deep = max(${z(V)} - p.y, .1), sum = 0., pale = 0.;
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
}`,U=`
uniform float swell;
/** The slow swell of the sea; show.ts has the same for the ships. */
float swellAt(vec2 p) {
  return swell * (sin(p.x * 2.1 + p.y * 1.3 + time * 1.1) + sin(p.y * 2.4 - p.x * 1.2 + time * 1.4) + .6 * sin(p.x * 3.7 + p.y * .6 - time * 1.9));
}`,W=`
uniform sampler2D ground, cells;
/** Height, light, the way to the coast (more than 0 on land), the way to the nearest foam. */
vec4 groundAt(vec2 p) { return textureLod(ground, p / size + .5, 0.); }
/** What the cell is, how wide the foot is that stands there, its marks, how burnt it is. */
vec4 cellAt(vec2 p) {
  return texelFetch(cells, ivec2(clamp(floor(p + size * .5), vec2(0), size - 1.)), 0);
}`,_e=`
/** So much of the haze is driven away where something is marked. */
const float CLEAR = .55;
uniform vec3 walking[${R.walking}];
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
  if ((marks & ${L.foe}) != 0) base = mix(base, vec3(.62, .05, .03) * bright, .3 + .4 * smoothstep(.36, .5, edge));
  if ((marks & ${L.arms}) != 0) base = mix(base, vec3(.42, .02, .1) * bright, .22 + .55 * smoothstep(.36, .5, edge));
  if ((marks & ${L.spot}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .8 * smoothstep(fine, -fine, abs(edge - .455) - .018));
  if ((marks & ${L.last}) != 0) base = mix(base, vec3(.72, .47, .1) * bright, .16 + .5 * smoothstep(.3, .5, edge));
  if ((marks & ${L.chosen}) != 0) base = mix(base, vec3(.95, .62, .12) * bright, .3 + .6 * smoothstep(fine, -fine, abs(edge - .455) - .022));
  if ((marks & ${L.target}) != 0) base = disc(base, far, wide, fine, vec3(.05, .3, .09), bright);
  if ((marks & ${L.use}) != 0) base = disc(base, far, wide * 1.15, fine, vec3(.9, .3, .02), bright);
  if ((marks & ${L.maybe}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .9 * smoothstep(fine, -fine, abs(far - wide * 1.2) - band * .8));
  if ((marks & ${L.crown}) != 0) base = disc(base, far * (1. - .24 * cos(5. * atan(q.x, -q.y))), wide * 1.35, fine, vec3(.95, .6, .1), bright);
  if ((marks & ${L.prize}) != 0) base = mix(base, vec3(.85, .06, .03) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${L.grip}) != 0) base = mix(base, vec3(.95, .36, .02) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${L.danger}) != 0) {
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
  for (int i = 0; i < ${R.walking}; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 12.));
  return 1. - .6 * shade;
}`,ve=`${g}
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
  if (stuff == ${k.flesh} || stuff == ${k.pale}) {
    // An arm of the kraken gropes about, its tip most of all.
    float free_ = lean.w * p.y * p.y;
    p.x += free_ * .16 * sin(time * 1.5 + seed + p.y * 2.4);
    p.z += free_ * .12 * sin(time * 1.1 + seed * 1.7 + p.y * 1.9);
  } else if (lean.w > 0.) {
    // The trunk bends a little, the leaves tremble.
    float gust = .6 + .4 * sin(time * .53 + spot.x * .5);
    p.xz += lean.w * p.y * p.y * gust * vec2(.16 + .1 * sin(time * 1.5 + seed), .07 * sin(time * 1.15 + seed * 2.));
    if (stuff == ${k.leaf} || stuff == ${k.darkLeaf}) p += lean.w * .012 * sin(time * 3.1 + at.zxy * 24. + seed);
  }
  if (stuff == ${k.cloth} || stuff == ${k.blackCloth}) {
    p += up * spot.w * .035 * (sin(time * 2.6 + at.y * 9. + at.x * 7. + seed) + .5 * sin(time * 4.3 + at.y * 15. - at.x * 11.));
  }
  facing = tipped(turn * up, lean.xy);
  place = tipped(turn * p, lean.xy) + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`,ye=`${g}
in vec3 wood;
in float gone;
${v}
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
}`,be=`${g}
in vec3 wood, place, facing, straight;
in float open, gone;
flat in int stuff;
flat in vec4 own, extra;
flat in vec2 turned;
${H}
${W}
${_e}
uniform vec3 white, white2, black, black2, whiteCloth, blackCloth, whiteRoof, blackRoof, rock, snow, stone, leaf, darkLeaf, timber, grass;
out vec4 colour;
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
  vec3 n = normalize(facing), v = normalize(eye - place);
  bool light = own.y > .5 && own.y < 1.5, nobody = own.y > 1.5;
  float rough, glow = 0.;
  Surface s = Surface(vec3(.5), n, 0., 0., 0.);
  if (stuff == ${k.piece}) {
    float grain = plank(wood, rough);
    s.base = nobody ? mix(vec3(.17, .013, .011), vec3(.045, .005, .005), grain) * (1. - .14 * rough) : mix(light ? white : black, light ? white2 : black2, grain) * (1. - .14 * rough) * (light ? .62 : 1.);
    s.gloss = 1. - .3 * rough;
  } else if (stuff <= ${k.darkWood} || stuff == ${k.bark}) {
    // Planks: fine fibres along the thing, and every one a little different.
    vec3 q = wood * 9.;
    float fibre = noise(q * vec3(9., 2.2, 1.6) + own.z * 9.) * .6 + noise(q * vec3(22., 5., 4.)) * .4;
    s.base = timber * (stuff == ${k.lightWood} ? 1.55 : stuff == ${k.wood} ? 1. : .5) * (.72 + .56 * fibre);
    if (stuff == ${k.bark}) s.base = timber * vec3(.62, .66, .72) * (.55 + .8 * noise(wood * vec3(30., 9., 30.)));
    else s.gloss = .22;
  } else if (stuff == ${k.cloth}) {
    s.base = (light ? whiteCloth : nobody ? vec3(.021, .019, .022) : blackCloth) * (.86 + .2 * noise(wood * vec3(26., 70., 26.)));
    s.through = .8;
  } else if (stuff == ${k.blackCloth}) {
    s.base = (nobody ? vec3(.021, .019, .022) : blackCloth) * (.8 + .4 * noise(wood * 50.));
    s.through = .4;
  } else if (stuff == ${k.stone}) {
    // Blocks of stone with joints, each with a tone of its own.
    vec3 q = wood * vec3(1, 1, 1) * 13.;
    float row = floor(q.y * .9);
    vec2 cell = vec2(floor((abs(straight.x) > abs(straight.z) ? q.z : q.x) * .55 + mod(row, 2.) * .5), row);
    s.base = stone * (light ? vec3(1) : vec3(.42, .4, .45)) * (.8 + .28 * hash(vec3(cell, 3.)) + .22 * (noise(wood * 45.) - .5));
    s.gloss = .06;
  } else if (stuff == ${k.rock}) {
    s.base = rock * (.68 + .7 * noise(wood * 11. + own.z * 7.)) * (.9 + .25 * noise(wood * 38.));
    s.base = mix(s.base, grass * .9, .65 * smoothstep(.72, .95, n.y + .25 * (noise(wood * 17.) - .5)));
  } else if (stuff == ${k.iron}) {
    s.base = vec3(.2, .205, .22) * (.7 + .5 * noise(wood * 30.));
    s.gloss = .5;
    s.metal = .55;
  } else if (stuff == ${k.gold}) {
    s.base = vec3(.95, .6, .19);
    s.gloss = .8;
    s.metal = .9;
  } else if (stuff == ${k.leaf} || stuff == ${k.darkLeaf}) {
    vec3 tone = stuff == ${k.leaf} ? leaf : darkLeaf;
    float luck = noise(wood * 6. + own.z * 31.);
    s.base = tone * mix(vec3(.72, .8, .8), vec3(1.42, 1.24, .95), luck) * (.86 + .28 * own.z);
    s.through = .75;
    s.gloss = .1;
  } else if (stuff == ${k.roof}) {
    float tile = fract(wood.y * 34. + .3 * noise(wood * 60.));
    s.base = (light ? whiteRoof : blackRoof) * (.7 + .45 * tile) * (.85 + .3 * noise(wood * 40.));
    s.gloss = .3;
  } else if (stuff == ${k.flower}) {
    s.base = mix(vec3(.75, .16, .1), vec3(.85, .66, .16), step(.5, own.z));
    s.through = .6;
  } else if (stuff == ${k.ice}) {
    s.base = vec3(.42, .66, .82) * (.8 + .4 * noise(wood * 12.));
    s.through = .9;
    s.gloss = .9;
  } else if (stuff == ${k.flesh}) {
    // The skin of the kraken: wet, with pale spots.
    float spots = smoothstep(.55, .85, noise(wood * 15. + own.z * 5.));
    s.base = mix(vec3(.045, .006, .02), vec3(.1, .014, .035), noise(wood * 5.)) * (.7 + .6 * noise(wood * 34.));
    s.base = mix(s.base, vec3(.2, .06, .06), .6 * spots);
    s.gloss = .8;
    s.through = .12;
  } else if (stuff == ${k.pale}) {
    s.base = vec3(.36, .19, .17) * (.8 + .3 * noise(wood * 40.));
    s.gloss = .6;
  } else if (stuff == ${k.coal}) {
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
}`,xe=`${g}
in vec2 corner;
uniform mat4 camera;
uniform vec2 size;
${W}
out vec3 place;
void main() {
  // Under water nothing is seen of it: the water draws its bed itself.
  place = vec3(corner.x, max(groundAt(corner).x, ${z(M-.06)}), corner.y);
  gl_Position = camera * vec4(place, 1);
}`,Se=`${g}
in vec3 place;
${H}
${W}
${_e}
uniform vec3 grass, grass2, sand, rock, floorStone;
uniform float squares;
out vec4 colour;
void main() {
  vec2 p = place.xz, e = vec2(.03, 0);
  vec4 here = groundAt(p), cell = cellAt(p);
  if (here.x < ${z(M-.055)}) discard;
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
  if (kind == ${A.island}) dry *= .55 * smoothstep(.3, .5, wide + here.z);
  base = mix(beach, base, dry);
  // Wet sand is darker.
  base *= mix(.52, 1., smoothstep(${z(M)}, ${z(M*.45)}, here.x + .01 * small));
  float bump = .25;
  if (kind == ${A.castle}) {
    vec2 tile = fract(q * 3. + .5) - .5;
    vec2 number = floor(q * 3. + .5) + at * 3.;
    float joint = smoothstep(.5, .455, max(abs(tile.x), abs(tile.y)));
    vec3 paved = floorStone * mix(1.12, .62, even) * (.86 + .24 * hash(vec3(number, 5.)) + .16 * (small - .5)) * mix(.5, 1., joint);
    base = mix(base, paved, smoothstep(.02, .06, here.z));
    bump = .1;
  } else if (kind == ${A.mountain}) base = mix(base, rock * (.6 + .6 * small), .75 * smoothstep(.0, .12, here.z));
  base = mix(base, vec3(.02, .016, .013) * (.6 + small), cell.w * smoothstep(.55, .28, length(q) + .3 * (small - .5)));
  // The lines between the cells.
  float line = smoothstep(fine + .012, .004, .5 - max(abs(q.x), abs(q.y)));
  base *= 1. - .28 * line;
  base = walled(marked(base, p, int(cell.z + .5), 1.), p, 1.);
  n = normalize(n + bump * vec3(noise(vec3(p * 38., 7.)) - .5, 0, noise(vec3(p * 38., 9.)) - .5));
  float seen = lit(place + vec3(0, .012, 0), .0042);
  Surface s = Surface(base, n, 0., 0., 0.);
  colour = vec4(misty(shown(shine(s, normalize(eye - place), here.y * beside(p, cell.y), seen)), place, cell.z > .5 ? CLEAR : 0.), 1);
}`,Ce=`${g}
in vec2 corner;
uniform mat4 camera;
uniform float time;
uniform vec2 size;
${U}
out vec3 place;
void main() {
  vec2 rim = smoothstep(vec2(0), vec2(.35), size * .5 - abs(corner));
  place = vec3(corner.x, ${z(M)} + swellAt(corner) * rim.x * rim.y, corner.y);
  gl_Position = camera * vec4(place, 1);
}`,we=`${g}
in vec3 place;
${H}
${W}
${_e}
uniform sampler2D ripple;
uniform vec3 swallow, deep, foam, sand, rock;
uniform float rough, glitter, lace, squares;
/** Ships: the place, and the way they look, as long as they are. */
uniform vec4 hulls[${R.hulls}];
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
  float down = max(${z(M)} - here.x, 0.);
  vec3 into = refract(-v, n, .75);
  vec2 bed = p + into.xz / max(-into.y, .3) * down;
  vec4 below = groundAt(bed);
  down = max(${z(M)} - below.x, 0.);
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
  for (int i = 0; i < ${R.hulls}; i++) {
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
}`,Te=`${g}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`,Ee=`${g}
in vec3 place, facing;
${H}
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
  float open = place.y < ${z(M+.03)} && over < .02 ? .5 : 1.;
  colour = vec4(shown(shine(s, v, open, seen)), 1);
}`,De=`${g}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 1, 1);
}`,Oe=`${g}
in vec2 at;
${H}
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
}`,ke=1.02,G=.34,Ae=`${g}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 0, 1);
}`,je=`
uniform sampler2D depths;
/** The nearest and the farthest distance that is drawn. */
uniform vec2 range;
float farAt(vec2 uv) {
  float z = 2. * textureLod(depths, uv, 0.).r - 1.;
  return 2. * range.x * range.y / (range.y + range.x - z * (range.y - range.x));
}`,Me=`${g}
in vec2 at;
${he}
${je}
${ge}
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
  float middle = ${z(1.36/2)}, half_ = ${z(.6799999999999999/2)};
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
  vec3 low = vec3(-size.x * .5, haze.w > .5 && rolls < .5 ? ${z(G)} : ${z(M-.02)}, -size.y * .5), high = vec3(size.x * .5, ${z(ke)}, size.y * .5);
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
}`,Ne=`${g}
in vec2 at;
${je}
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
}`,Pe=`${g}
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
}`,Fe=`${g}
in vec2 at;
flat in vec4 own;
out vec4 colour;
void main() {
  float far = length(at);
  float hides = own.a * smoothstep(1., .25, far);
  if (hides < .004) discard;
  colour = vec4(own.rgb * (1. - .25 * (at.x - at.y) * .5) * hides, hides);
}`,Ie=7,K=16,Le={land:16,water:8},q=8,Re=2,J={depth:0,ground:1,cells:2,ripple:3,billow:4,veil:5,letters:6,colours:7,depths:8,clouds:9},ze=.44,Be=2.6,Ve=[11.7,9.7];function He(e,n){let r=(t,r,i)=>[0,1,2,3].flatMap(a=>Array.from({length:6},(o,s)=>{let c=(a+s/5)*Math.PI/2,[l,u]=[a===0||a===3?1:-1,a<2?1:-1];return[l*(e+t-r)+r*Math.cos(c),i,u*(n+t-r)+r*Math.sin(c)]})),i=.035,a=[r(ze,.12,-u),r(ze,.12,-.015),r(.39,.07,i)],o=[r(.03,.001,i),r(0,.001,.0050000000000000044),r(0,.001,M-.12)],c=e=>s(e.map(e=>({points:e.slice().reverse(),light:1}))),l={vertices:[],triangles:[]},[d,f]=[a[2]??[],o[0]??[]];for(let e of[...d,...f])l.vertices.push({at:e,up:[0,1,0],light:1});return d.forEach((e,t)=>{let[n,r]=[(t+1)%d.length,d.length];l.triangles.push(t,r+t,n,n,r+t,r+n)}),t(c(a),c(o),l)}function Ue(e,t){let n=document.createElement(`canvas`);n.width=512,n.height=512;let r=n.getContext(`2d`);return r&&(r.fillStyle=`#fff`,r.textAlign=`center`,r.textBaseline=`middle`,[...Array.from({length:e},(e,t)=>String.fromCharCode(97+t)),...Array.from({length:t},(e,t)=>`${t+1}`)].forEach((e,t)=>{r.font=`600 ${e.length>1?44:56}px Georgia, "Noto Serif", serif`,r.fillText(e,t%8*64+32,Math.floor(t/8)*64+34)})),n}function We(e,t,n){let r=y(e),i=[-1,1].flatMap(e=>[-1,1].flatMap(r=>[-.2,Be].map(i=>[e*t,i,r*n]))),a=Array(16).fill(0),o=[1,1];return[0,1,2].forEach(e=>{let t=r.map(t=>t[e]??0),n=i.map(e=>e.reduce((e,n,r)=>e+n*(t[r]??0),0)),[s,c]=[Math.min(...n),Math.max(...n)];e<2&&(o[e]=c-s);let l=(e===2?-2:2)/(c-s);t.forEach((t,n)=>a[n*4+e]=t*l),a[12+e]=-(s+c)/2*l}),a[15]=1,{matrix:a,spans:o}}function Ge(e){let t=(t,n)=>d(e,t,n).way,[n,r,i]=[t(.5,.5),t(1,.5),t(.5,0)];return[...n,...r.map((e,t)=>e-(n[t]??0)),...i.map((e,t)=>e-(n[t]??0))]}function Ke({matrix:e,back:t}){let n=t.reduce((e,n,r)=>Math.abs(n)>Math.abs(t[e]??0)?r:e,0),[r,i]=[-(e[n*4+2]??0)/(t[n]??1),(e[14]??0)-(e[15]??0)*(e[n*4+2]??0)/(e[n*4+3]??1)];return[-i/(r+1),-i/(r-1)]}var qe=(e,t)=>Array.from({length:t},(t,n)=>e[n]??0);function Je(e,t,{shadow:n=2048,fine:r=32,haze:i}={}){let a=e.getContext(`webgl2`,{antialias:!1,depth:!1,alpha:!1,powerPreference:`high-performance`});if(!a)return;let{width:o,height:s}=t,[c,l]=[o/2,s/2],d=Math.min(n,a.getParameter(a.MAX_TEXTURE_SIZE)),f=[`at`,`up`,`light`,`spot`,`state`,`lean`,`more`],p=(e,t,n)=>h(a,e,t,n),g={thing:p(ve,be,f),shadow:p(ve,ye,f),land:p(xe,Se,[`corner`]),water:p(Ce,we,[`corner`]),frame:p(Te,Ee,[`at`,`up`]),table:p(De,Oe,[`corner`]),cloud:p(Ae,Me,[`corner`]),whole:p(Ae,Ne,[`corner`]),puff:p(Pe,Fe,[`corner`,`spot`,`tone`])},v=Object.values(g),y=(e,t=a.TEXTURE_2D)=>{let n=a.createTexture();return a.activeTexture(a.TEXTURE0+e),a.bindTexture(t,n),n};a.activeTexture(a.TEXTURE0);let b=m(a,d),te=()=>{for(let e of[a.TEXTURE_MIN_FILTER,a.TEXTURE_MAG_FILTER])a.texParameteri(a.TEXTURE_2D,e,a.NEAREST);for(let e of[a.TEXTURE_WRAP_S,a.TEXTURE_WRAP_T])a.texParameteri(a.TEXTURE_2D,e,a.CLAMP_TO_EDGE)},ne=(e,t)=>{a.texParameteri(e,a.TEXTURE_MIN_FILTER,t),a.texParameteri(e,a.TEXTURE_MAG_FILTER,a.LINEAR);for(let t of[a.TEXTURE_WRAP_S,a.TEXTURE_WRAP_T,a.TEXTURE_WRAP_R])a.texParameteri(e,t,a.REPEAT)};a.pixelStorei(a.UNPACK_ALIGNMENT,1),y(J.ripple),a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,256,256,0,a.RGBA,a.UNSIGNED_BYTE,ie()),a.generateMipmap(a.TEXTURE_2D),ne(a.TEXTURE_2D,a.LINEAR_MIPMAP_LINEAR),y(J.billow,a.TEXTURE_3D),a.texImage3D(a.TEXTURE_3D,0,a.R8,40,40,40,0,a.RED,a.UNSIGNED_BYTE,ae()),ne(a.TEXTURE_3D,a.LINEAR),y(J.veil);let x=new Uint8Array(o*s*q*q);i?a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,o*q,s*q,0,a.RGBA,a.UNSIGNED_BYTE,new Uint8Array(x.length*4)):a.texImage2D(a.TEXTURE_2D,0,a.R8,o*q,s*q,0,a.RED,a.UNSIGNED_BYTE,x),_(a),y(J.letters),a.texImage2D(a.TEXTURE_2D,0,a.R8,a.RED,a.UNSIGNED_BYTE,Ue(o,s)),_(a),y(J.ground),_(a),y(J.cells);let S=new Float32Array(o*s*4);t.kinds.forEach((e,t)=>S[t*4]=e),a.texImage2D(a.TEXTURE_2D,0,a.RGBA32F,o,s,0,a.RGBA,a.FLOAT,S),te();let[re,C,w]=[a.createFramebuffer(),a.createFramebuffer(),a.createFramebuffer()],[T,E,D]=[y(J.colours),y(J.depths),y(J.clouds)],[O,k]=[a.createRenderbuffer(),a.createRenderbuffer()],[A,j]=[0,0],M=Math.min(4,a.getParameter(a.MAX_SAMPLES)),oe=()=>{if(e.width===A&&e.height===j)return;[A,j]=[e.width,e.height];let t=[Math.ceil(A/Re),Math.ceil(j/Re)];a.activeTexture(a.TEXTURE0+J.colours),a.bindTexture(a.TEXTURE_2D,T),a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,A,j,0,a.RGBA,a.UNSIGNED_BYTE,null),te(),a.activeTexture(a.TEXTURE0+J.depths),a.bindTexture(a.TEXTURE_2D,E),a.texImage2D(a.TEXTURE_2D,0,a.DEPTH_COMPONENT24,A,j,0,a.DEPTH_COMPONENT,a.UNSIGNED_INT,null),te(),a.activeTexture(a.TEXTURE0+J.clouds),a.bindTexture(a.TEXTURE_2D,D),a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,...t,0,a.RGBA,a.UNSIGNED_BYTE,null),_(a);for(let[e,t,n]of[[O,a.RGBA8,a.COLOR_ATTACHMENT0],[k,a.DEPTH_COMPONENT24,a.DEPTH_ATTACHMENT]])a.bindRenderbuffer(a.RENDERBUFFER,e),a.renderbufferStorageMultisample(a.RENDERBUFFER,M,t,A,j),a.bindFramebuffer(a.FRAMEBUFFER,re),a.framebufferRenderbuffer(a.FRAMEBUFFER,n,a.RENDERBUFFER,e);a.bindFramebuffer(a.FRAMEBUFFER,C),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,T,0),a.framebufferTexture2D(a.FRAMEBUFFER,a.DEPTH_ATTACHMENT,a.TEXTURE_2D,E,0),a.bindFramebuffer(a.FRAMEBUFFER,w),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,D,0)},se=(e,t,n)=>{let r=a.createVertexArray();a.bindVertexArray(r),a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,e,a.STATIC_DRAW);let i=t.reduce((e,t)=>e+t,0)*4,o=0;return t.forEach((e,t)=>{a.enableVertexAttribArray(t),a.vertexAttribPointer(t,e,a.FLOAT,!1,i,o*4),o+=e}),n&&(a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ELEMENT_ARRAY_BUFFER,new Uint32Array(n),a.STATIC_DRAW)),r},ce=(e,t)=>{for(let n=e;n<e+t;n++)a.enableVertexAttribArray(n),a.vertexAttribDivisor(n,1)},ue=e=>{let n=[],r=new Map,i=(e,t)=>{let i=t*48*(o*48+1)+e,a=r.get(i);return a===void 0&&(a=n.push(e/48-c,t/48-l)/2-1,r.set(i,a)),a},a=t.kinds.map((t,n)=>{let r=e(n),[a,s]=[n%o,Math.floor(n/o)],c=[],l=48/(r||1);for(let e=0;e<r;e++)for(let t=0;t<r;t++){let[n,r]=[a*48+t*l,s*48+e*l],[o,u,d,f]=[i(n,r),i(n+l,r),i(n,r+l),i(n+l,r+l)];c.push(o,d,u,u,d,f)}return c});return{array:se(new Float32Array(n),[2],[]),corners:a,count:0}},de=new Uint8Array(o*s).fill(1),N=e=>{if(!e)return;let t=e.corners.filter((e,t)=>de[t]),n=new Uint32Array(t.reduce((e,{length:t})=>e+t,0)),r=0;for(let e of t)n.set(e,r),r+=e.length;a.bindVertexArray(e.array),a.bufferData(a.ELEMENT_ARRAY_BUFFER,n,a.DYNAMIC_DRAW),e.count=n.length},P,F,fe=He(c,l),I=se(new Float32Array(fe.vertices.flatMap(({at:e,up:t})=>[...e,...t])),[3,3],fe.triangles),me=new Float32Array([-1,-1,1,-1,-1,1,1,1]),L=se(me,[2]),z=a.createBuffer(),he=se(me,[2]);ce(1,2);let B=new Map,V=new Float32Array(K*256),ge=e=>{for(let e of B.values())e.list.length=0;let t=0;for(let n of e){let e=B.get(n.shape);e&&(e.list.push(n),t++)}t*K>V.length&&(V=new Float32Array(t*K*2));let n=0;for(let e of B.values()){e.first=n/K;for(let{x:t,y:r,z:i,size:a,turn:o,white:s,nobody:c,seed:l,glow:u=0,tip:d,gone:f=0,bend:p=0,tired:m=0,ice:h=0,shine:g=0,deck:_}of e.list)V[n]=t,V[n+1]=r,V[n+2]=i,V[n+3]=a,V[n+4]=o,V[n+5]=c?2:+!!s,V[n+6]=l,V[n+7]=u,V[n+8]=d?.[0]??0,V[n+9]=d?.[1]??0,V[n+10]=f,V[n+11]=p,V[n+12]=m,V[n+13]=h,V[n+14]=g,V[n+15]=+!!_,n+=K}a.bindBuffer(a.ARRAY_BUFFER,z),a.bufferData(a.ARRAY_BUFFER,V.subarray(0,n),a.DYNAMIC_DRAW)},H=()=>{a.bindBuffer(a.ARRAY_BUFFER,z);for(let{array:e,count:t,list:n,first:r}of B.values())if(n.length!==0){a.bindVertexArray(e);for(let e of[0,1,2,3])a.vertexAttribPointer(3+e,4,a.FLOAT,!1,64,(r*K+e*4)*4);a.drawElementsInstanced(a.TRIANGLES,t,a.UNSIGNED_INT,0,n.length)}},U=!1,W=!1,_e=new Float32Array(o*s),ke=``,G=[],je=[1,1],Je=!1;a.enable(a.DEPTH_TEST),a.enable(a.CULL_FACE),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA);let Y=(e,{view:t,style:n,time:r,walking:c,hulls:l,beast:u,walls:d})=>{e.use();let{place:f}=e;a.uniformMatrix4fv(f(`camera`),!1,t.matrix),a.uniformMatrix4fv(f(`lamp`),!1,G),a.uniform2fv(f(`spread`),je),a.uniform3fv(f(`eye`),t.eye),a.uniform1f(f(`time`),r),a.uniform2f(f(`size`),o,s),a.uniform3fv(f(`walking`),qe(c,R.walking*3)),a.uniform4fv(f(`hulls`),qe(l,R.hulls*4)),a.uniform4fv(f(`beast`),qe(u??[],4)),a.uniform4fv(f(`walls`),d?[...d.slice(0,3),1]:[0,0,0,0]),a.uniform2fv(f(`range`),Ke(t)),a.uniform4fv(f(`haze`),i?[...i,1]:[0,0,0,0]);for(let[e,t]of Object.entries(J))a.uniform1i(f(e),t);for(let[e,t]of Object.entries(n)){let n=f(e===`floor`?`floor_`:e);n&&ee(a,n,typeof t==`number`?[t]:t)}},Ye=e=>{let[t,n,r,i]=[1,-1,1,-1];for(let[a,o]of e)for(let e=0;e<8;e++){let s=[a+(e&1?1:-1),e&2?Be:-.4,o+(e&4?1:-1)],[c,l]=[0,1].map(e=>s.reduce((t,n,r)=>t+n*(G[r*4+e]??0),G[12+e]??0));[t,n,r,i]=[Math.min(t,c),Math.max(n,c),Math.min(r,l),Math.max(i,l)]}let a=e=>Math.min(d,Math.max(0,Math.round((e*.5+.5)*d))),[o,s]=[Math.max(0,a(t)-2),Math.max(0,a(r)-2)];return[o,s,Math.max(0,a(n)+2-o),Math.max(0,a(i)+2-s)]},Xe=(e,t)=>{let{stirred:n}=t,r=Je&&n!==void 0;if(r&&n.length===0)return;a.bindVertexArray(null),a.bindFramebuffer(a.FRAMEBUFFER,b),a.viewport(0,0,d,d);let i=e;if(r){let t=Ye(n);a.enable(a.SCISSOR_TEST),a.scissor(...t);let[r,o,s,c]=t,[l,u]=[e=>e/d*2-1,e=>e/d*2],[f,p,m,h]=[l(r),l(o),l(r)+u(s),l(o)+u(c)];i=e.filter(({x:e,y:t,z:n,wide:r=1.2})=>{let[i,a]=[0,1].map(r=>e*(G[r]??0)+(t+.6)*(G[4+r]??0)+n*(G[8+r]??0)+(G[12+r]??0)),[o,s]=[2*r/Ze[0],2*r/Ze[1]];return i+o>f&&i-o<m&&a+s>p&&a-s<h})}a.clear(a.DEPTH_BUFFER_BIT),ge(i),Y(g.shadow,t),a.uniformMatrix4fv(g.shadow.place(`camera`),!1,G),a.enable(a.POLYGON_OFFSET_FILL),a.polygonOffset(1.5,3),H(),a.disable(a.POLYGON_OFFSET_FILL),a.disable(a.SCISSOR_TEST),Je=!0},Ze=[1,1];return{ready(){if(a.isContextLost())return!1;for(;v[0]?.ready();)v[0].check(),v.shift();return v.length===0},shape(e,{vertices:t,triangles:n}){let r=new Float32Array(t.length*Ie);t.forEach(({at:e,up:t,light:n,stuff:i=0},a)=>{r.set(e,a*Ie),r.set(t,a*Ie+3),r[a*Ie+6]=n+2*i});let i=se(r,[3,3,1],n);ce(3,4),B.set(e,{array:i,count:n.length,list:[],first:0})},ground(e){let n=pe(t,e,r);a.activeTexture(a.TEXTURE0+J.ground),a.pixelStorei(a.UNPACK_ALIGNMENT,4),a.texImage2D(a.TEXTURE_2D,0,a.RGBA16F,n.width,n.height,0,a.RGBA,a.FLOAT,n.data);let i=new Uint8Array(o*s),c=new Uint8Array(o*s).fill(1);for(let e=0;e<n.height;e++)for(let t=0;t<n.width;t++){let a=(e*n.width+t)*4,l=n.data[a]??0,u=Math.abs(l)>.0015&&l>-.21,d=(n.data[a+2]??0)<.2;if(u||d)for(let n of[-1,1])for(let a of[-1,1]){let[l,f]=[Math.floor((t+a)/r),Math.floor((e+n)/r)];l<0||f<0||l>=o||f>=s||(u&&(i[f*o+l]=1),d&&(c[f*o+l]=0))}}P=ue(e=>i[e]?Le.land:+!le(t.kinds[e]??0)),F=ue(e=>c[e]?0:Le.water),N(P),N(F)},fog(e){let t=(e,t,n)=>e[Math.min(s-1,Math.max(0,n))*o+Math.min(o-1,Math.max(0,t))]??0,n=new Uint8Array(o*s);U=!1;for(let r=0;r<s;r++)for(let i=0;i<o;i++){let a=[],[s,c,l]=[1,0,!1];for(let n=-1;n<=1;n++)for(let o=-1;o<=1;o++){let u=t(e,i+o,r+n);a.push([o,n,u]),[s,c,l]=[Math.min(s,u),Math.max(c,u),l||u!==t(_e,i+o,r+n)]}if(s<.99&&(n[r*o+i]=1),c>.01&&(U=!0),l)for(let n=0;n<q;n++)for(let l=0;l<q;l++){let[u,d]=[(l+.5)/q,(n+.5)/q],f=t(e,i,r);if(s!==c)for(let[e,t,n]of a)f=Math.min(f,n+2.1*Math.hypot(Math.max(e-u,0,u-e-1),Math.max(t-d,0,d-t-1)));x[(r*q+n)*o*q+i*q+l]=Math.round(255*Math.min(1,Math.max(0,f)))}}_e.set(e),a.activeTexture(a.TEXTURE0+J.veil),a.pixelStorei(a.UNPACK_ALIGNMENT,1),a.texSubImage2D(a.TEXTURE_2D,0,0,0,o*q,s*q,a.RED,a.UNSIGNED_BYTE,x),n.some((e,t)=>e!==de[t])&&(de=n,N(P),N(F))},haze(e){[U,W]=[!1,!1];for(let t=0;t<e.length;t+=4)(e[t]??0)>120&&(U=!0),e[t+1]&&(W=!0);U||=W,a.activeTexture(a.TEXTURE0+J.veil),a.pixelStorei(a.UNPACK_ALIGNMENT,4),a.texSubImage2D(a.TEXTURE_2D,0,0,0,o*q,s*q,a.RGBA,a.UNSIGNED_BYTE,e)},draw(t,n){if(a.isContextLost()||!P||!F||e.width===0||e.height===0)return;let{view:r,style:i,feet:d,marks:f,burnt:p}=n;oe();for(let e=0;e<o*s;e++)S[e*4+1]=d[e]??0,S[e*4+2]=f[e]??0,S[e*4+3]=p?.[e]??0;a.activeTexture(a.TEXTURE0+J.cells),a.pixelStorei(a.UNPACK_ALIGNMENT,4),a.texSubImage2D(a.TEXTURE_2D,0,0,0,o,s,a.RGBA,a.FLOAT,S);let m=i.sun.join();if(m!==ke){ke=m;let e=Math.hypot(...i.sun);i.sun=i.sun.map(t=>t/e),{matrix:G,spans:Ze}=We(i.sun,c+.15,l+.15),je=[Ve[0]/Ze[0],Ve[1]/Ze[1]],Je=!1}Xe(t,n),a.bindFramebuffer(a.FRAMEBUFFER,re),a.viewport(0,0,A,j),a.clear(a.COLOR_BUFFER_BIT|a.DEPTH_BUFFER_BIT);let{matrix:h,aspect:_}=r,[v,ee]=[Math.hypot(h[0]??0,h[4]??0,h[8]??0),Math.hypot(h[1]??0,h[5]??0,h[9]??0)];ge(_>0?t.filter(({x:e,y:t,z:n,wide:r=1.2})=>{let i=r=>(h[r]??0)*e+(h[r+4]??0)*(t+.5)+(h[r+8]??0)*n+(h[r+12]??0),a=i(3)+r;return Math.abs(i(0))<a+r*v&&Math.abs(i(1))<a+r*ee}):t),Y(g.thing,n),H(),Y(g.frame,n),a.bindVertexArray(I),a.drawElements(a.TRIANGLES,fe.triangles.length,a.UNSIGNED_INT,0),Y(g.land,n),a.bindVertexArray(P.array),a.drawElements(a.TRIANGLES,P.count,a.UNSIGNED_INT,0),Y(g.water,n),a.bindVertexArray(F.array),a.drawElements(a.TRIANGLES,F.count,a.UNSIGNED_INT,0),Y(g.table,n),a.uniform1f(g.table.place(`below`),-u),a.uniform2f(g.table.place(`edge`),c+ze,l+ze);let y=Ge(r);a.uniform3fv(g.table.place(`corners`),y),a.bindVertexArray(L),a.depthFunc(a.LEQUAL),a.drawArrays(a.TRIANGLE_STRIP,0,4),a.depthFunc(a.LESS),a.depthMask(!1),(e=>{if(e.length!==0){a.enable(a.BLEND),Y(g.puff,n),a.uniform3fv(g.puff.place(`across`),r.right),a.uniform3fv(g.puff.place(`over`),r.up),a.bindVertexArray(he),a.bindBuffer(a.ARRAY_BUFFER,z),a.bufferData(a.ARRAY_BUFFER,new Float32Array(e.flatMap(({at:e,size:t,colour:n,strength:r})=>[...e,t,...n,r])),a.DYNAMIC_DRAW);for(let e of[0,1])a.vertexAttribPointer(1+e,4,a.FLOAT,!1,32,e*16);a.drawArraysInstanced(a.TRIANGLE_STRIP,0,4,e.length),a.disable(a.BLEND)}})(n.puffs),a.bindFramebuffer(a.READ_FRAMEBUFFER,re),a.bindFramebuffer(a.DRAW_FRAMEBUFFER,C),a.depthMask(!0),a.blitFramebuffer(0,0,A,j,0,0,A,j,a.COLOR_BUFFER_BIT,a.NEAREST),a.blitFramebuffer(0,0,A,j,0,0,A,j,a.DEPTH_BUFFER_BIT,a.NEAREST),a.invalidateFramebuffer(a.READ_FRAMEBUFFER,[a.COLOR_ATTACHMENT0,a.DEPTH_ATTACHMENT]),a.disable(a.DEPTH_TEST);let b=[Math.ceil(A/Re),Math.ceil(j/Re)];U&&(a.bindFramebuffer(a.FRAMEBUFFER,w),a.viewport(0,0,...b),Y(g.cloud,n),a.uniform3fv(g.cloud.place(`corners`),y),a.uniform1f(g.cloud.place(`rolls`),+!!W),a.bindVertexArray(L),a.drawArrays(a.TRIANGLE_STRIP,0,4)),a.bindFramebuffer(a.FRAMEBUFFER,null),a.viewport(0,0,A,j),Y(g.whole,n),a.uniform2f(g.whole.place(`coarse`),...U?b:[0,0]),a.bindVertexArray(L),a.drawArrays(a.TRIANGLE_STRIP,0,4),a.enable(a.DEPTH_TEST)},free(){a.getExtension(`WEBGL_lose_context`)?.loseContext()}}}async function Y(e){let t=Uint8Array.from(atob(e),e=>e.charCodeAt(0)),n=new Blob([t]).stream().pipeThrough(new DecompressionStream(`deflate-raw`));return new Uint8Array(await new Response(n).arrayBuffer())}async function Ye(){let{props:t}=await e(async()=>{let{props:e}=await import(`./chess2-props-Cby_wjKw.js`);return{props:e}},[]),n=await Promise.all(Object.entries(t).map(async([e,{data:t,...n}])=>{let{points:r,normals:i,light:a,triangles:o}=p(n,await Y(t));return[e,{vertices:Array.from(a,(e,t)=>{let n=Math.floor(e/2+.02);return{at:[r[t*3]??0,r[t*3+1]??0,r[t*3+2]??0],up:[i[t*3]??0,i[t*3+1]??0,i[t*3+2]??0],light:e-2*n,stuff:n}}),triangles:[...o]}]}));return new Map(n)}var Xe=[`study`,`lagoon`,`dusk`],Ze={study:{sun:[-.5185,.7259,.4518],sunlight:[3.3,3,2.6],sky:[.5,.52,.56],floor:[.19,.155,.13],rim:[.5,.52,.58],exposure:1,swallow:[7.5,2.3,1.7],deep:[.004,.05,.068],mirror:[.62,.68,.74],foam:[.74,.79,.8],swell:.011,rough:.5,glitter:.8,lace:.75,grass:[.112,.136,.047],grass2:[.05,.073,.027],sand:[.44,.32,.18],rock:[.2,.185,.17],snow:[.72,.73,.74],floorStone:[.225,.195,.16],stone:[.4,.365,.31],leaf:[.06,.105,.028],darkLeaf:[.027,.06,.022],timber:[.26,.13,.058],squares:1,white:[.78,.54,.3],white2:[.5,.28,.115],black:[.024,.011,.0068],black2:[.0072,.0044,.0035],whiteCloth:[.72,.65,.52],blackCloth:[.05,.043,.046],whiteRoof:[.055,.12,.26],blackRoof:[.25,.025,.018],frame:[.05,.022,.0115],frame2:[.018,.0085,.0055],inlay:[.62,.42,.16],table:[.034,.042,.04],table2:[.009,.012,.012],cloud:[.78,.77,.75],cloudShade:[.27,.29,.33],lamps:0},lagoon:{sun:[-.42,.82,.39],sunlight:[3.5,3.25,2.8],sky:[.42,.56,.74],floor:[.24,.225,.19],rim:[.4,.5,.62],exposure:.74,swallow:[5.2,.75,.42],deep:[.002,.15,.24],mirror:[.6,.82,1],foam:[.95,.98,1],swell:.014,rough:.62,glitter:1.2,lace:1,grass:[.165,.265,.045],grass2:[.078,.162,.027],sand:[.66,.5,.29],rock:[.36,.33,.3],snow:[.86,.89,.92],floorStone:[.4,.335,.26],stone:[.66,.6,.5],leaf:[.11,.27,.035],darkLeaf:[.05,.16,.035],timber:[.42,.22,.095],squares:1.05,white:[.88,.68,.43],white2:[.62,.41,.21],black:[.07,.022,.01],black2:[.024,.008,.005],whiteCloth:[.9,.87,.8],blackCloth:[.26,.022,.02],whiteRoof:[.05,.22,.42],blackRoof:[.42,.05,.025],frame:[.4,.23,.105],frame2:[.24,.12,.05],inlay:[.95,.88,.72],table:[.21,.3,.33],table2:[.075,.15,.19],cloud:[1,1,1],cloudShade:[.42,.55,.68],lamps:0},dusk:{sun:[-.76,.44,-.34],sunlight:[4.6,2.35,.95],sky:[.21,.24,.45],floor:[.12,.08,.1],rim:[.22,.3,.62],exposure:1.05,swallow:[6,2.6,1.3],deep:[.008,.022,.07],mirror:[.95,.42,.26],foam:[.78,.66,.68],swell:.017,rough:.8,glitter:2,lace:.85,grass:[.105,.12,.055],grass2:[.055,.069,.042],sand:[.41,.27,.17],rock:[.19,.155,.17],snow:[.66,.6,.66],floorStone:[.27,.225,.21],stone:[.36,.295,.28],leaf:[.085,.11,.035],darkLeaf:[.035,.06,.035],timber:[.23,.108,.055],squares:1.1,white:[.83,.72,.56],white2:[.68,.54,.38],black:[.012,.011,.017],black2:[.0045,.0042,.0075],whiteCloth:[.8,.7,.56],blackCloth:[.085,.02,.05],whiteRoof:[.07,.08,.27],blackRoof:[.26,.03,.05],frame:[.026,.018,.02],frame2:[.01,.0072,.0095],inlay:[.85,.52,.17],table:[.026,.0165,.034],table2:[.0055,.0055,.014],cloud:[1,.66,.5],cloudShade:[.17,.155,.29],lamps:1}};function Qe(e,t,n){let r=(e,t)=>e+(t-e)*n;return Object.fromEntries(Object.keys(e).map(n=>{let[i,a]=[e[n],t[n]];return[n,typeof i==`number`?r(i,a):i.map((e,t)=>r(e,a[t]??0))]}))}var $e=[`bastion`,`thunderer`,`petrel`,`siren`,`mockingbird`,`frost`],et={bastion:`r`,thunderer:`r`,petrel:`n`,siren:`n`,mockingbird:`b`,frost:`b`},{sin:tt,cos:nt,PI:X,hypot:rt}=Math,Z=({vertices:e,triangles:t},n)=>{let[r,i]=[nt(n),tt(n)],a=([e,t,n])=>[e,r*t-i*n,i*t+r*n];return{vertices:e.map(e=>({...e,at:a(e.at),up:a(e.up)})),triangles:t}},it=(e,t)=>a(Z(a(e,X/2),t),-X/2),at=({vertices:e,triangles:t},n)=>({vertices:e.map(e=>{let t=e.up.map((e,t)=>e/n[t]),r=rt(...t)||1;return{...e,at:e.at.map((e,t)=>e*n[t]),up:t.map(e=>e/r)}}),triangles:t}),Q=(e,t=20)=>i(e,t,.12),$=e=>n(k.gold,e);function ot(e,t,n=0){let r={vertices:[],triangles:[]},i=(e,t,n)=>[t*nt(e*X/3),n,t*tt(e*X/3)],a=(...e)=>{let[n,i,a]=e,[o,s]=[c(i,n,-1),c(a,n,-1)],l=[o[1]*s[2]-o[2]*s[1],o[2]*s[0]-o[0]*s[2],o[0]*s[1]-o[1]*s[0]],u=rt(...l)||1,d=r.vertices.length;for(let n of e)r.vertices.push({at:n,up:[l[0]/u,l[1]/u,l[2]/u],light:.55+.45*Math.min(1,n[1]/t+.3)});for(let t=1;t+1<e.length;t++)r.triangles.push(d,d+t,d+t+1)},o=t*.62;for(let n=0;n<6;n++)a(i(n,e*.7,0),i(n,e,o),i(n+1,e,o),i(n+1,e*.7,0)),a(i(n,e,o),[0,t,0],i(n+1,e,o));return Z(r,n)}function st(e,t,n){let r=e.vertices.slice(),i=new Map,a=e.triangles.slice();for(let e=0;e<a.length;e+=3){let o=a.slice(e,e+3);o.some(e=>(r[e]?.at[1]??0)<t)||o.forEach((t,o)=>{let s=i.get(t)??r.push({...r[t],stuff:n})-1;i.set(t,s),a[e+o]=s})}return{vertices:r,triangles:a}}var ct=(e,t,n)=>Array.from({length:e},(r,i)=>a(n(i),t+i/e*2*X));function lt(){let e=$(o(`M.2 .21Q.1 .17 0 .235Q-.1 .17 -.2 .21C-.215 .02 -.16 -.16 0 -.28C.16 -.16 .215 .02 .2 .21`,[0,0],.03,.014)),n=o(`M.034 .034L.034 .15L-.034 .15L-.034 .034L-.125 .034L-.125 -.034L-.034 -.034L-.034 -.18L.034 -.18L.034 -.034L.125 -.034L.125 .034L.034 .034`,[0,0],.048,.01),r=l(Z(t(e,n),-.07),[0,.6,.275]);return t(...ct(4,X/4,()=>r))}function ut(){let e=n(k.iron,Q(`M0 -.12C.1 -.12 .17 -.06 .17 .02L.155 .42Q.155 .44 .175 .45L.19 .47L.19 .55Q.19 .57 .17 .57L.125 .57Q.115 .57 .115 .55L.105 .2L0 .2`,28)),r=[.07,.36].map(e=>$(Q(`M.15 ${e-.03}L.178 ${e-.025}Q.19 ${e} .178 ${e+.025}L.15 ${e+.03}`,28))),i=$(o(`M.075 .25L-.115 -.045L-.02 -.045L-.075 -.25L.115 .05L.02 .05L.075 .25`,[0,0],.03,.01));return t(l(Z(t(e,...r),-.62),[0,1.04,.06]),...ct(4,X/4,()=>l(Z(i,-.07),[0,.59,.25])))}var dt=(e,t,n,r)=>it(o(`M${n*.5} 0C${n} ${e*.4} ${n*.9} ${e*.85} 0 ${e}C${-n*.9} ${e*.85} ${-n} ${e*.4} ${-n*.5} 0L${n*.5} 0`,[0,0],r,r*.5),t);function ft(){let e=[.62,.64,.58,.48,.36];return $(t(...e.map((e,t)=>l(dt(e,.12+.33*t,.085,.018),[0,-.02*t,t%2*.008])),...e.slice(0,4).map((e,t)=>l(dt(e*.55,.28+.33*t,.08,.034),[0,-.02*t,t%2*.008]))))}function pt(){let e=Q(`M0 0L.028 0L.034 .04L.024 .06L.03 .3C.036 .42 .07 .5 .155 .56Q.165 .575 .15 .58C.075 .53 .05 .46 .035 .38L0 .36`,26),n=Q(`M.02 .2L.044 .205Q.052 .22 .044 .235L.02 .24`,20);return $(t(l(Z(t(e,n),-1),[0,.99,-.3]),...[[1.33,.13,.2,.55],[1.16,.2,.24,1],[.97,.22,.24,1.3],[.79,.2,.2,1.55]].map(([e,t,n,r])=>l(a(dt(n,r,.09,.02),X/2),[0,e,t]))))}function mt(){let e=Z(at(Q(r(0,.13),22),[.86,.9,1.5]),.35),n=l(Q(r(0,.095),20),[0,.15,-.17]),i=l(Z(Q(`M0 0L.038 0L0 .13`,12),-1.75),[0,.145,-.24]),o=l(Z(dt(.32,0,.075,.02),1.25),[0,-.02,.12]),s=e=>l(a(dt(.34,1.75,.095,.022),X/2+e*1.2),[e,.07,-.1]);return $(l(a(t(e,n,i,o,s(.115),s(-.115)),.95),[0,1.66,0]))}function ht(){return n(k.ice,t(l(ot(.055,.32),[0,1.5,0]),...ct(9,.2,e=>l(ot(.06,e%2==0?.42:.3,-.85),[0,.72,-.13]))))}var gt={bastion:lt,thunderer:ut,petrel:()=>t(l(a(ft(),X/2+.55),[.12,.74,.06]),l(a(ft(),X/2-.55),[-.12,.74,.06])),siren:pt,mockingbird:mt,frost:ht},_t=new Map;function vt(e){let n=_t.get(e);if(n)return n;let r=f(et[e],`board`).then(n=>t(e===`frost`?st(n,.79,k.ice):n,gt[e]()));return _t.set(e,r),r.catch(()=>_t.delete(e)),r}export{me as C,T as E,ue as S,k as T,A as _,it as a,le as b,Q as c,Xe as d,Qe as f,L as g,Je as h,$ as i,vt as l,ze as m,$e as n,at as o,Ye as p,ot as r,Z as s,et as t,Ze as u,M as v,F as w,ce as x,de as y};