import{n as e}from"./storm-BI7B0_nf.js";var t=5e3;function n(e,n,r,i){let a=e.getExtension(`KHR_parallel_shader_compile`),o=performance.now(),s=e.createProgram();for(let[t,i]of[[e.VERTEX_SHADER,n],[e.FRAGMENT_SHADER,r]]){let n=e.createShader(t);if(!n)throw Error(`No shader`);e.shaderSource(n,i),e.compileShader(n),e.attachShader(s,n)}i.forEach((t,n)=>e.bindAttribLocation(s,n,t)),e.linkProgram(s);let c=new Map;return{ready:()=>!a||e.getProgramParameter(s,a.COMPLETION_STATUS_KHR)===!0||performance.now()-o>t,check(){if(e.getProgramParameter(s,e.LINK_STATUS)||e.isContextLost())return;let t=e.getAttachedShaders(s)?.map(t=>e.getShaderInfoLog(t));throw Error(`Shader: ${e.getProgramInfoLog(s)} ${t?.join(` `)}`)},use:()=>e.useProgram(s),place:t=>(c.has(t)||c.set(t,e.getUniformLocation(s,t)),c.get(t)??null)}}function r(e){for(let t of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,t,e.LINEAR);for(let t of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,t,e.CLAMP_TO_EDGE)}function i(e,t){let n=e.createTexture();e.bindTexture(e.TEXTURE_2D,n),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,t,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),r(e);let i=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,i),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,n,0),i}function a(e,t,n){n.length===1?e.uniform1fv(t,n):n.length===2?e.uniform2fv(t,n):n.length===3?e.uniform3fv(t,n):e.uniform4fv(t,n)}function o(e,{size:[t,n],data:i}){let a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,e.R8,t,n,0,e.RED,e.UNSIGNED_BYTE,i),r(e),a}var s=t=>e.indexOf(t),c=`
uniform int skin;
/** 1 for White, 0 for Black. */
uniform float pale;
float vein(vec3 p, float thin) { return pow(1. - abs(2. * noise(p) - 1.), thin); }
vec3 clad(inout Surface s, vec3 n, vec3 v) {
  if (skin == 0 || stuff != 0) return vec3(0);
  vec3 p = wood;
  if (skin == ${s(`marble`)}) {
    vec3 q = p * 2.6 + 1.7 * vec3(noise(p * 2.1), noise(p * 2.3 + 5.), noise(p * 1.9 + 9.));
    float veins = min(vein(q, 16.) + .55 * vein(q * 2.3 + 3., 26.), 1.), cloud = noise(p * 1.7 + 2.);
    s.base = pale > .5
      ? mix(mix(vec3(.6, .59, .57), vec3(.44, .445, .46), cloud), vec3(.13, .135, .16), veins * .8)
      : mix(vec3(.012, .012, .015) + .01 * cloud, vec3(.42, .38, .3), veins * .75);
    s.lacquer = 1.;
  } else if (skin == ${s(`gold`)}) {
    float worn = noise(p * 19.);
    s.base = mix(vec3(.02, .017, .015), vec3(.07, .036, .006), pale);
    s.metal = mix(vec3(.2, .17, .15), vec3(1., .7, .26), pale) * (.94 + .1 * worn);
    s.lacquer = 0.;
    s.blur = .11 + .05 * worn;
  } else if (skin == ${s(`neon`)}) {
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
}`,l=`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
`,u=[-.5185,.7259,.4518],d=`const vec3 KEY = vec3(${u.join()});`,f=`${l}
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
}`,p=`${l}
void main() {}`,m=`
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
}`,h=`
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
}`,g=`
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
}`,_=`
${d}
${m}
${h}
${g}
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
}`,v=(e=`void adorn(inout Surface s) {}`)=>`${l}
in vec3 wood, place, facing, straight;
in float open;
flat in int stuff;
uniform vec3 eye;
uniform mat3 turn;
/** The two colours of the wood, light and dark, and how strong its pattern is. */
uniform vec3 early, late;
uniform float gain;
out vec4 colour;
${_}
${e}
${c}
void main() {
  Surface s = varnished(wood, early, late, gain, straight);
  vec3 toEye = normalize(eye - place);
  vec3 glow = clad(s, normalize(turn * s.up), toEye);
  adorn(s);
  if (wood.y < .0005) s = felt(wood, s.up);
  vec3 n = normalize(turn * s.up);
  float seen = dot(n, KEY) > 0. ? lit(place + normalize(facing) * .012, .014) : 0.;
  colour = vec4(min(shine(s, n, toEye, open, seen) + glow, 1.), 1);
}`,y=`${l}
in vec2 corner;
uniform mat4 camera;
uniform float middle, reach;
out vec3 place;
void main() {
  place = vec3(corner.x * reach, -middle, corner.y * reach);
  gl_Position = camera * vec4(place, 1);
}`,b=`${l}
in vec3 place;
uniform float reach, foot, below;
out vec4 colour;
${m}
void main() {
  float far = length(place.xz);
  float hidden = 1. - lit(place + vec3(0, .004, 0), .01 + .035 * smoothstep(foot, reach, far));
  float close = exp(-max(far - foot, 0.) * 9.);
  float fade = 1. - smoothstep(reach * .35, reach * .95, far);
  colour = vec4(0, 0, 0, .5 * hidden * fade + .55 * close * (1. - .5 * hidden)) * below;
}`,x={white:{early:[.76,.555,.33],late:[.5,.3,.135],gain:.55},black:{early:[.021,.0095,.0058],late:[.0062,.0038,.003],gain:1}},S=26*Math.PI/180,C=1024;function w(e){let[t=0,n=0,r=1]=e,i=Math.hypot(t,r),a=[r/i,0,-t/i],o=[-t*n/i,i,-r*n/i];return[0,1,2].map(t=>[a[t]??0,o[t]??0,e[t]??0])}function T(e){let t=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!t)return;let r=(e,r,i=[`at`,`up`,`light`])=>{let a=n(t,e,r,i);return a.check(),a},c=new Map,l=e=>{let t=e?.name??``,n=c.get(t)??r(`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;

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
}`,v(e?.code));return c.set(t,n),n},d=l(),m=r(f,p),h=r(y,b,[`corner`]),g=i(t,C),_=t.createVertexArray(),T=t.createBuffer();t.bindVertexArray(_),t.bindBuffer(t.ARRAY_BUFFER,T),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),[3,3,1].forEach((e,n)=>{t.enableVertexAttribArray(n),t.vertexAttribPointer(n,e,t.FLOAT,!1,28,n*12)});let E=t.createVertexArray();t.bindVertexArray(E),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);let D=[],O=(e,n)=>{t.activeTexture(t.TEXTURE1+D.length),D.push({name:e,texture:o(t,n)}),t.activeTexture(t.TEXTURE0)};t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE),t.clearColor(0,0,0,0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);let k=0,[A,j,M]=[1,.5,1],N;return{show({vertices:e,triangles:n},r){d=l(r),N=r;for(let{texture:e}of D.splice(0))t.deleteTexture(e);for(let[e,t]of Object.entries(N?.pictures??{}))O(e,t);let i=new Float32Array(e.length*7),[a,o]=[0,0];j=0,e.forEach(({at:e,up:t,light:n,stuff:r=0},s)=>{i.set([...e,...t,n+2*r],s*7);let c=Math.hypot(e[0],e[2]);a=Math.max(a,e[1]),o=Math.max(o,c),e[1]===0&&(j=Math.max(j,c))}),A=a/2,M=Math.hypot(A,o),t.bindVertexArray(_),t.bindBuffer(t.ARRAY_BUFFER,T),t.bufferData(t.ARRAY_BUFFER,i,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(n),t.STATIC_DRAW),k=n.length},draw({yaw:n,pitch:r},{colour:i,skin:o}){if(k===0||t.isContextLost())return;let[c,l,f,p]=[Math.cos(n),Math.sin(n),Math.cos(r),Math.sin(r)],v=[c,0,-l,0,1,0,l,0,c],[y=[],b=[],T=[]]=w(u),O=[y,b,T].flatMap(([e=0,t=0,n=0])=>[e/M,t/M,-n/M/2.2,0]).concat(0,0,0,1),P=M/Math.sin(S/2),F=[0,p*P,f*P],[I,L]=[P-M*2.4,P+M*2.4],R=1/Math.tan(S/2),z=R*e.height/e.width,[B,V]=[(L+I)/(I-L),2*L*I/(I-L)],H=[z,0,0,0,0,R*f,B*p,-p,0,-R*p,B*f,-f,0,0,V-B*P,P],U=({use:e,place:n})=>{e(),t.uniformMatrix3fv(n(`turn`),!1,v),t.uniform1f(n(`middle`),A),t.uniformMatrix4fv(n(`lamp`),!1,O),t.uniformMatrix4fv(n(`camera`),!1,H)};t.bindFramebuffer(t.FRAMEBUFFER,g),t.viewport(0,0,C,C),t.clear(t.DEPTH_BUFFER_BIT),t.bindVertexArray(_),U(m),t.uniformMatrix4fv(m.place(`camera`),!1,O),t.drawElements(t.TRIANGLES,k,t.UNSIGNED_INT,0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),U(d);let{early:W,late:G,gain:K}=x[i];t.uniform3fv(d.place(`eye`),F),t.uniform3fv(d.place(`early`),W),t.uniform3fv(d.place(`late`),G),t.uniform1f(d.place(`gain`),K),t.uniform1i(d.place(`skin`),s(o)),t.uniform1f(d.place(`pale`),+(i===`white`));for(let[e,n]of Object.entries(N?.values??{}))a(t,d.place(e),n);D.forEach(({name:e},n)=>t.uniform1i(d.place(e),n+1)),t.drawElements(t.TRIANGLES,k,t.UNSIGNED_INT,0),r<=0||(t.enable(t.BLEND),t.bindVertexArray(E),U(h),t.uniform1f(h.place(`reach`),M*1.6),t.uniform1f(h.place(`foot`),j),t.uniform1f(h.place(`below`),Math.min(1,r*8)),t.disable(t.CULL_FACE),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.enable(t.CULL_FACE),t.disable(t.BLEND))},free(){t.getExtension(`WEBGL_lose_context`)?.loseContext()}}}export{u as a,p as c,i as d,n as f,l as i,_ as l,r as m,T as n,h as o,a as p,w as r,g as s,x as t,o as u};