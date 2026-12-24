function e(e,t,n,r){let i=e.getExtension(`KHR_parallel_shader_compile`),a=performance.now(),o=e.createProgram();for(let[r,i]of[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]]){let t=e.createShader(r);if(!t)throw Error(`No shader`);e.shaderSource(t,i),e.compileShader(t),e.attachShader(o,t)}r.forEach((t,n)=>e.bindAttribLocation(o,n,t)),e.linkProgram(o);let s=new Map;return{ready:()=>!i||e.getProgramParameter(o,i.COMPLETION_STATUS_KHR)===!0||performance.now()-a>5e3,check(){if(e.getProgramParameter(o,e.LINK_STATUS)||e.isContextLost())return;let t=e.getAttachedShaders(o)?.map(t=>e.getShaderInfoLog(t));throw Error(`Shader: ${e.getProgramInfoLog(o)} ${t?.join(` `)}`)},use:()=>e.useProgram(o),place:t=>(s.has(t)||s.set(t,e.getUniformLocation(o,t)),s.get(t)??null)}}function t(e){for(let t of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,t,e.LINEAR);for(let t of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,t,e.CLAMP_TO_EDGE)}function n(e,n){let r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,n,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),t(e);let i=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,i),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,r,0),i}function r(e,t,n){n.length===1?e.uniform1fv(t,n):n.length===2?e.uniform2fv(t,n):n.length===3?e.uniform3fv(t,n):e.uniform4fv(t,n)}function i(e,{size:[n,r],data:i}){let a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,e.R8,n,r,0,e.RED,e.UNSIGNED_BYTE,i),t(e),a}var a=`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
`,o=[-.5185,.7259,.4518],s=`const vec3 KEY = vec3(${o.join()});`,c=`${a}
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
}`,l=`${a}
void main() {}`,u=`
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
}`,d=`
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
}`,f=`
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
}`,p=`
${s}
${u}
${d}
${f}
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
}`,m=(e=`void adorn(inout Surface s) {}`)=>`${a}
in vec3 wood, place, facing, straight;
in float open;
flat in int stuff;
uniform vec3 eye;
uniform mat3 turn;
/** The two colours of the wood, light and dark, and how strong its pattern is. */
uniform vec3 early, late;
uniform float gain;
out vec4 colour;
${p}
${e}
void main() {
  Surface s = varnished(wood, early, late, gain, straight);
  adorn(s);
  if (wood.y < .0005) s = felt(wood, s.up);
  vec3 n = normalize(turn * s.up);
  float seen = dot(n, KEY) > 0. ? lit(place + normalize(facing) * .012, .014) : 0.;
  colour = vec4(shine(s, n, normalize(eye - place), open, seen), 1);
}`,h=`${a}
in vec2 corner;
uniform mat4 camera;
uniform float middle, reach;
out vec3 place;
void main() {
  place = vec3(corner.x * reach, -middle, corner.y * reach);
  gl_Position = camera * vec4(place, 1);
}`,g=`${a}
in vec3 place;
uniform float reach, foot, below;
out vec4 colour;
${u}
void main() {
  float far = length(place.xz);
  float hidden = 1. - lit(place + vec3(0, .004, 0), .01 + .035 * smoothstep(foot, reach, far));
  float close = exp(-max(far - foot, 0.) * 9.);
  float fade = 1. - smoothstep(reach * .35, reach * .95, far);
  colour = vec4(0, 0, 0, .5 * hidden * fade + .55 * close * (1. - .5 * hidden)) * below;
}`,_={white:{early:[.76,.555,.33],late:[.5,.3,.135],gain:.55},black:{early:[.021,.0095,.0058],late:[.0062,.0038,.003],gain:1}},v=26*Math.PI/180,y=1024;function b(e){let[t=0,n=0,r=1]=e,i=Math.hypot(t,r),a=[r/i,0,-t/i],o=[-t*n/i,i,-r*n/i];return[0,1,2].map(t=>[a[t]??0,o[t]??0,e[t]??0])}function x(t){let a=t.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!a)return;let s=(t,n,r=[`at`,`up`,`light`])=>{let i=e(a,t,n,r);return i.check(),i},u=new Map,d=e=>{let t=e?.name??``,n=u.get(t)??s(`#version 300 es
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
}`,m(e?.code));return u.set(t,n),n},f=d(),p=s(c,l),x=s(h,g,[`corner`]),S=n(a,y),C=a.createVertexArray(),w=a.createBuffer();a.bindVertexArray(C),a.bindBuffer(a.ARRAY_BUFFER,w),a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,a.createBuffer()),[3,3,1].forEach((e,t)=>{a.enableVertexAttribArray(t),a.vertexAttribPointer(t,e,a.FLOAT,!1,28,t*12)});let T=a.createVertexArray();a.bindVertexArray(T),a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0);let E=[],D=(e,t)=>{a.activeTexture(a.TEXTURE1+E.length),E.push({name:e,texture:i(a,t)}),a.activeTexture(a.TEXTURE0)};a.enable(a.DEPTH_TEST),a.enable(a.CULL_FACE),a.clearColor(0,0,0,0),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA);let O=0,[k,A,j]=[1,.5,1],M;return{show({vertices:e,triangles:t},n){f=d(n),M=n;for(let{texture:e}of E.splice(0))a.deleteTexture(e);for(let[e,t]of Object.entries(M?.pictures??{}))D(e,t);let r=new Float32Array(e.length*7),[i,o]=[0,0];A=0,e.forEach(({at:e,up:t,light:n,stuff:a=0},s)=>{r.set([...e,...t,n+2*a],s*7);let c=Math.hypot(e[0],e[2]);i=Math.max(i,e[1]),o=Math.max(o,c),e[1]===0&&(A=Math.max(A,c))}),k=i/2,j=Math.hypot(k,o),a.bindVertexArray(C),a.bindBuffer(a.ARRAY_BUFFER,w),a.bufferData(a.ARRAY_BUFFER,r,a.STATIC_DRAW),a.bufferData(a.ELEMENT_ARRAY_BUFFER,new Uint32Array(t),a.STATIC_DRAW),O=t.length},draw({yaw:e,pitch:n},i){if(O===0||a.isContextLost())return;let[s,c,l,u]=[Math.cos(e),Math.sin(e),Math.cos(n),Math.sin(n)],d=[s,0,-c,0,1,0,c,0,s],[m=[],h=[],g=[]]=b(o),w=[m,h,g].flatMap(([e=0,t=0,n=0])=>[e/j,t/j,-n/j/2.2,0]).concat(0,0,0,1),D=j/Math.sin(v/2),N=[0,u*D,l*D],[P,F]=[D-j*2.4,D+j*2.4],I=1/Math.tan(v/2),L=I*t.height/t.width,[R,z]=[(F+P)/(P-F),2*F*P/(P-F)],B=[L,0,0,0,0,I*l,R*u,-u,0,-I*u,R*l,-l,0,0,z-R*D,D],V=({use:e,place:t})=>{e(),a.uniformMatrix3fv(t(`turn`),!1,d),a.uniform1f(t(`middle`),k),a.uniformMatrix4fv(t(`lamp`),!1,w),a.uniformMatrix4fv(t(`camera`),!1,B)};a.bindFramebuffer(a.FRAMEBUFFER,S),a.viewport(0,0,y,y),a.clear(a.DEPTH_BUFFER_BIT),a.bindVertexArray(C),V(p),a.uniformMatrix4fv(p.place(`camera`),!1,w),a.drawElements(a.TRIANGLES,O,a.UNSIGNED_INT,0),a.bindFramebuffer(a.FRAMEBUFFER,null),a.viewport(0,0,t.width,t.height),a.clear(a.COLOR_BUFFER_BIT|a.DEPTH_BUFFER_BIT),V(f);let{early:H,late:U,gain:W}=_[i];a.uniform3fv(f.place(`eye`),N),a.uniform3fv(f.place(`early`),H),a.uniform3fv(f.place(`late`),U),a.uniform1f(f.place(`gain`),W);for(let[e,t]of Object.entries(M?.values??{}))r(a,f.place(e),t);E.forEach(({name:e},t)=>a.uniform1i(f.place(e),t+1)),a.drawElements(a.TRIANGLES,O,a.UNSIGNED_INT,0),n<=0||(a.enable(a.BLEND),a.bindVertexArray(T),V(x),a.uniform1f(x.place(`reach`),j*1.6),a.uniform1f(x.place(`foot`),A),a.uniform1f(x.place(`below`),Math.min(1,n*8)),a.disable(a.CULL_FACE),a.drawArrays(a.TRIANGLE_STRIP,0,4),a.enable(a.CULL_FACE),a.disable(a.BLEND))},free(){a.getExtension(`WEBGL_lose_context`)?.loseContext()}}}export{o as a,u as c,i as d,n as f,t as h,a as i,l,r as m,x as n,d as o,e as p,b as r,f as s,_ as t,p as u};