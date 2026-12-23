const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/looks-B4uCdGjH.js","assets/spin-Cx0mPEXm.js","assets/preload-helper-D78RlFjq.js"])))=>i.map(i=>d[i]);
import{a as e,c as t,i as n,n as r,s as i,t as a}from"./jsxRuntime-z1qqyCnE.js";import{r as o}from"./build-info-CtBTLeoK.js";import{a as s,c,i as l,n as u,o as d,r as f,s as p,t as m}from"./spin-Cx0mPEXm.js";import{t as h}from"./preload-helper-D78RlFjq.js";var g=`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
precision highp usampler3D;
`,_=`const vec3 KEY = vec3(-.5185, .7259, .4518);`,v=`${g}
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
}`,y=`${g}
void main() {}`,b=`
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
}`,x=(e=`void adorn(inout Surface s) {}`)=>`${g}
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
${b}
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
}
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
}
struct Surface {
  /** What scatters light, what mirrors it like a metal, and light of its own. */
  vec3 base, metal, glow;
  /** Its direction, before the piece is turned. */
  vec3 up;
  /** How strong the clear lacquer mirrors, and how blurred the mirror of the metal is. */
  float lacquer, blur;
  /** The pattern of the wood: 0 is light, 1 is dark. */
  float grain;
};
${e}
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
void main() {
  float rough;
  float grain = plank(wood, rough);
  vec3 base = mix(early, late, grain) * (1. - .14 * rough) * gain;
  Surface s = Surface(base, vec3(0), vec3(0), normalize(straight), 1. - .3 * rough, .1, grain);
  adorn(s);
  if (wood.y < .0005) s = Surface(vec3(.012, .07, .035) * (.7 + .6 * noise(wood * 160.)), vec3(0), vec3(0), s.up, 0., 1., 0.);
  vec3 n = normalize(turn * s.up), v = normalize(eye - place);
  float shade = open * open * (3. - 2. * open);
  float key = max(dot(n, KEY), 0.);
  float seen = key > 0. ? lit(place + normalize(facing) * .012, .014) : 0.;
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
  vec3 c = s.base * diffuse + clear * s.lacquer + dull * min(s.lacquer * 1.4, 1.) + metal + s.glow;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1);
}`,S=`${g}
in vec2 corner;
uniform mat4 camera;
uniform float middle, reach;
out vec3 place;
void main() {
  place = vec3(corner.x * reach, -middle, corner.y * reach);
  gl_Position = camera * vec4(place, 1);
}`,C=`${g}
in vec3 place;
uniform float reach, foot, below;
/** Light that the piece throws on the table: where, and which. */
uniform vec2 spot;
uniform vec3 glow;
out vec4 colour;
${b}
void main() {
  float far = length(place.xz);
  float hidden = 1. - lit(place + vec3(0, .004, 0), .01 + .035 * smoothstep(foot, reach, far));
  float close = exp(-max(far - foot, 0.) * 9.);
  float fade = 1. - smoothstep(reach * .35, reach * .95, far);
  float spill = exp(-dot(place.xz - spot, place.xz - spot) * 14.);
  colour = vec4(glow * spill, .5 * hidden * fade + .55 * close * (1. - .5 * hidden)) * below;
}`,w={white:{early:[.76,.555,.33],late:[.5,.3,.135],gain:.55},black:{early:[.021,.0095,.0058],late:[.0062,.0038,.003],gain:1}},T=26*Math.PI/180,E=1024,D=[-.5185,.7259,.4518];function O(e){let[t=0,n=0,r=1]=e,i=Math.hypot(t,r),a=[r/i,0,-t/i],o=[-t*n/i,i,-r*n/i];return[0,1,2].map(t=>[a[t]??0,o[t]??0,e[t]??0])}function k(e){let t=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!t)return;let n=(e,n)=>{let r=t.createProgram();for(let[i,a]of[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,n]]){let e=t.createShader(i);if(!e)throw Error(`No shader`);t.shaderSource(e,a),t.compileShader(e),t.attachShader(r,e)}if([`at`,`up`,`light`].forEach((e,n)=>t.bindAttribLocation(r,n,e)),t.bindAttribLocation(r,0,`corner`),t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS)&&!t.isContextLost()){let e=t.getAttachedShaders(r)?.map(e=>t.getShaderInfoLog(e));throw Error(`Shader: ${t.getProgramInfoLog(r)} ${e?.join(` `)}`)}let i=new Map;return{use:()=>t.useProgram(r),place:e=>(i.has(e)||i.set(e,t.getUniformLocation(r,e)),i.get(e)??null)}},r=new Map,i=e=>{let t=e?.name??``,i=r.get(t)??n(`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
precision highp usampler3D;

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
}`,x(e?.code));return r.set(t,i),i},a=i(),o=n(v,y),s=n(S,C),c=t.createTexture();t.bindTexture(t.TEXTURE_2D,c),t.texStorage2D(t.TEXTURE_2D,1,t.DEPTH_COMPONENT24,E,E),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);let l=t.createFramebuffer();t.bindFramebuffer(t.FRAMEBUFFER,l),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,c,0);let u=t.createVertexArray(),d=t.createBuffer();t.bindVertexArray(u),t.bindBuffer(t.ARRAY_BUFFER,d),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),[3,3,1].forEach((e,n)=>{t.enableVertexAttribArray(n),t.vertexAttribPointer(n,e,t.FLOAT,!1,28,n*12)});let f=t.createVertexArray();t.bindVertexArray(f),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);let p=[],m=(e,n)=>{let r=n.kind===`cells`?t.TEXTURE_3D:t.TEXTURE_2D,i=t.createTexture();p.push({name:e,target:r,texture:i}),t.activeTexture(t.TEXTURE0+p.length),t.bindTexture(r,i),t.pixelStorei(t.UNPACK_ALIGNMENT,1);let[a,o,s=1]=n.size;n.kind===`grey`?t.texImage2D(r,0,t.R8,a,o,0,t.RED,t.UNSIGNED_BYTE,n.data):n.kind===`row`?t.texImage2D(r,0,t.RGBA32F,a,o,0,t.RGBA,t.FLOAT,n.data):t.texImage3D(r,0,t.RGBA16UI,a,o,s,0,t.RGBA_INTEGER,t.UNSIGNED_SHORT,n.data);let c=n.kind===`grey`?t.LINEAR:t.NEAREST;t.texParameteri(r,t.TEXTURE_MIN_FILTER,c),t.texParameteri(r,t.TEXTURE_MAG_FILTER,c),t.texParameteri(r,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(r,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.activeTexture(t.TEXTURE0)};t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE),t.clearColor(0,0,0,0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);let h=0,[g,_,b]=[1,.5,1],k;return{show({vertices:e,triangles:n},r){k=r,a=i(k);for(let{texture:e}of p.splice(0))t.deleteTexture(e);for(let[e,t]of Object.entries(k?.pictures??{}))m(e,t);let o=new Float32Array(e.length*7),[s,c]=[0,0];_=0,e.forEach(({at:e,up:t,light:n,stuff:r=0},i)=>{o.set([...e,...t,n+2*r],i*7);let a=Math.hypot(e[0],e[2]);s=Math.max(s,e[1]),c=Math.max(c,a),e[1]===0&&(_=Math.max(_,a))}),g=s/2,b=Math.hypot(g,c),t.bindVertexArray(u),t.bindBuffer(t.ARRAY_BUFFER,d),t.bufferData(t.ARRAY_BUFFER,o,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(n),t.STATIC_DRAW),h=n.length},draw({yaw:n,pitch:r},i){if(h===0||t.isContextLost())return;let[c,d,m,v]=[Math.cos(n),Math.sin(n),Math.cos(r),Math.sin(r)],y=[c,0,-d,0,1,0,d,0,c],[x=[],S=[],C=[]]=O(D),A=[x,S,C].flatMap(([e=0,t=0,n=0])=>[e/b,t/b,-n/b/2.2,0]).concat(0,0,0,1),j=b/Math.sin(T/2),M=[0,v*j,m*j],[N,P]=[j-b*2.4,j+b*2.4],F=1/Math.tan(T/2),I=F*e.height/e.width,[L,R]=[(P+N)/(N-P),2*P*N/(N-P)],z=[I,0,0,0,0,F*m,L*v,-v,0,-F*v,L*m,-m,0,0,R-L*j,j],B=({use:e,place:n})=>{e(),t.uniformMatrix3fv(n(`turn`),!1,y),t.uniform1f(n(`middle`),g),t.uniformMatrix4fv(n(`lamp`),!1,A),t.uniformMatrix4fv(n(`camera`),!1,z)};t.bindFramebuffer(t.FRAMEBUFFER,l),t.viewport(0,0,E,E),t.clear(t.DEPTH_BUFFER_BIT),t.bindVertexArray(u),B(o),t.uniformMatrix4fv(o.place(`camera`),!1,A),t.drawElements(t.TRIANGLES,h,t.UNSIGNED_INT,0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),B(a);let{early:V,late:H,gain:U}=w[i];t.uniform3fv(a.place(`eye`),M),t.uniform3fv(a.place(`early`),V),t.uniform3fv(a.place(`late`),H),t.uniform1f(a.place(`gain`),U);for(let[e,n]of Object.entries(k?.values??{})){let r=a.place(e);n.length===1?t.uniform1fv(r,n):n.length===2?t.uniform2fv(r,n):n.length===3?t.uniform3fv(r,n):t.uniform4fv(r,n)}if(p.forEach(({name:e},n)=>t.uniform1i(a.place(e),n+1)),t.drawElements(t.TRIANGLES,h,t.UNSIGNED_INT,0),r<=0)return;t.enable(t.BLEND),t.bindVertexArray(f),B(s),t.uniform1f(s.place(`reach`),b*1.6),t.uniform1f(s.place(`foot`),_),t.uniform1f(s.place(`below`),Math.min(1,r*8));let{at:[W,,G],colour:K}=k?.spill??{at:[0,0,0],colour:[0,0,0]};t.uniform2f(s.place(`spot`),c*W+d*G,c*G-d*W),t.uniform3fv(s.place(`glow`),K),t.disable(t.CULL_FACE),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.enable(t.CULL_FACE),t.disable(t.BLEND)},free(){t.getExtension(`WEBGL_lose_context`)?.loseContext()}}}async function A(e,t){if(!t)return{shape:await c(e)};let{stormOf:n}=await h(async()=>{let{stormOf:e}=await import(`./looks-B4uCdGjH.js`);return{stormOf:e}},__vite__mapDeps([0,1,2]));return n(e,t.storm,t.number)}var j={ArrowLeft:[-2.5,0],ArrowRight:[2.5,0],ArrowUp:[0,-1.5],ArrowDown:[0,1.5]};function M(e,t){let n=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,r=new AbortController,i,a,o,c=`white`,p=n?m:l(),h,g=[],_=0,v=0,y=e=>{v>0&&h===void 0&&(p=f(p,Math.min(.05,(e-v)/1e3))),i?.draw(p,c);let t=h===void 0&&!s(p);v=t?e:0,_=t?requestAnimationFrame(y):0},b=()=>{_===0&&a&&(_=requestAnimationFrame(y))},x=()=>{try{i=k(e)}catch(e){console.error(e)}a&&i?.show(a.shape,a.look)},S=(t,n)=>e.addEventListener(t,n,{signal:r.signal});S(`pointerdown`,t=>{h===void 0&&t.button===0&&(h=t.pointerId,e.setPointerCapture(h),g=[{x:t.clientX,y:t.clientY,at:t.timeStamp}],p={...m,yaw:p.yaw,pitch:p.pitch})}),S(`pointermove`,t=>{let n=g[g.length-1];t.pointerId===h&&n&&(p=u(p,t.clientX-n.x,t.clientY-n.y,e.clientWidth),g=[...g.slice(-15),{x:t.clientX,y:t.clientY,at:t.timeStamp}],b())});let C=(t,n)=>{t.pointerId===h&&(h=void 0,n&&(p=d(p,g,t.timeStamp,e.clientWidth)),b())};S(`pointerup`,e=>C(e,!n)),S(`pointercancel`,e=>C(e,!1)),S(`keydown`,e=>{let t=j[e.key];t&&(e.preventDefault(),p={...p,yawSpeed:p.yawSpeed+t[0],pitchSpeed:p.pitchSpeed+t[1],glide:m.glide},b())}),e.addEventListener(`webglcontextlost`,e=>e.preventDefault(),{signal:r.signal}),e.addEventListener(`webglcontextrestored`,()=>{x(),b()},{signal:r.signal});let w=new ResizeObserver(()=>{let t=Math.min(3,window.devicePixelRatio),[n,r]=[Math.round(e.clientWidth*t),Math.round(e.clientHeight*t)];n===0||n===e.width&&r===e.height||(e.width=n,e.height=r,i?.draw(p,c))});return x(),i?w.observe(e):t(`failed`),{show(e,n,s){let l=[e,s?.storm,s?.number].join();!i||l===o?(c=n,b()):(o=l,A(e,s).then(e=>{r.signal.aborted||o!==l||(c=n,a=e,i?.show(e.shape,e.look),b(),t(`ready`))},e=>{console.error(e),o===l&&t(`failed`)}))},close(){r.abort(),w.disconnect(),cancelAnimationFrame(_),i?.free()}}}function N({piece:r,colour:o,counter:s,label:c}){let l=i(null),u=i(void 0),[d,f]=t(`loading`);return e(()=>{if(!l.current)return;let e=M(l.current,f);return u.current=e,()=>e.close()},[]),e(()=>u.current?.show(r,o,s),[r,o,s?.storm,s?.number]),a(`div`,{class:`piece-stage piece-stage-${o}`,children:[a(`canvas`,{ref:l,class:`piece-canvas`,role:`img`,"aria-label":c,tabIndex:0,"data-state":d}),d!==`ready`&&a(`p`,{class:`piece-message`,role:`status`,children:d===`failed`?n.pieces.failed:n.loading})]})}var P=[`white`,`black`],F=[`none`,`bolt`,`drums`,`cyclone`],I=147;function L({label:e,names:t,texts:n,chosen:r,choose:i,kind:o}){return a(`div`,{class:o,role:`radiogroup`,"aria-label":e,children:t.map(e=>a(`button`,{type:`button`,role:`radio`,"aria-checked":e===r,class:`button${e===r?` button-chosen`:``}`,onClick:()=>i(e),children:n[e]},e))})}function R(){let[e,i]=t(`n`),[s,c]=t(`white`),[l,u]=t(`none`),d=l===`none`?void 0:{storm:l,number:I};return a(`div`,{class:`screen list-screen pieces-screen${o?` pieces-trial`:``}`,children:[a(`h1`,{class:`screen-title`,children:n.pieces.title}),a(N,{piece:e,colour:s,counter:d,label:r(n.pieces.label,{piece:n.pieces.names[e],colour:n.pieces.colours[s]})}),a(`p`,{class:`hint-text pieces-help`,children:d?r(n.pieces.stormHelp,{number:I}):n.pieces.help}),o&&a(L,{label:n.pieces.chooseStorm,names:F,texts:n.pieces.storms,chosen:l,choose:u,kind:`pieces-looks`}),a(L,{label:n.pieces.choosePiece,names:p,texts:n.pieces.names,chosen:e,choose:i,kind:`pieces-choice`}),a(L,{label:n.pieces.chooseColour,names:P,texts:n.pieces.colours,chosen:s,choose:c,kind:`choice-row`})]})}export{R as PiecesScreen};