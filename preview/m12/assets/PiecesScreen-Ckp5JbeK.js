const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/drums-TsMegQpp.js","assets/spin-BwBL_kvn.js","assets/preload-helper-D78RlFjq.js"])))=>i.map(i=>d[i]);
import{a as e,c as t,i as n,n as r,s as i,t as a,u as o}from"./jsxRuntime-DW12X-zs.js";import{r as s}from"./build-info-CtBTLeoK.js";import{t as c}from"./Choice-DC2dW9Zl.js";import{a as l,c as u,i as d,l as f,n as p,o as m,r as h,s as g,t as _}from"./spin-BwBL_kvn.js";import{t as v}from"./preload-helper-D78RlFjq.js";var y=`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
`,b=`const vec3 KEY = vec3(-.5185, .7259, .4518);`,x=`${y}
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
}`,S=`${y}
void main() {}`,C=`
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
}`,w=`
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
}`,T=(e=`void adorn(inout Surface s) {}`)=>`${y}
in vec3 wood, place, facing, straight;
in float open;
flat in int stuff;
uniform vec3 eye;
uniform mat3 turn;
/** The two colours of the wood, light and dark, and how strong its pattern is. */
uniform vec3 early, late;
uniform float gain;
out vec4 colour;
${b}
${C}
${w}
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
  /** What scatters light, and what mirrors it like a metal. */
  vec3 base, metal;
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
  Surface s = Surface(base, vec3(0), normalize(straight), 1. - .3 * rough, .1, grain);
  adorn(s);
  if (wood.y < .0005) s = Surface(vec3(.012, .07, .035) * (.7 + .6 * noise(wood * 160.)), vec3(0), s.up, 0., 1., 0.);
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
  vec3 c = s.base * diffuse + clear * s.lacquer + dull * min(s.lacquer * 1.4, 1.) + metal;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1);
}`,E=`${y}
in vec2 corner;
uniform mat4 camera;
uniform float middle, reach;
out vec3 place;
void main() {
  place = vec3(corner.x * reach, -middle, corner.y * reach);
  gl_Position = camera * vec4(place, 1);
}`,D=`${y}
in vec3 place;
uniform float reach, foot, below;
out vec4 colour;
${C}
void main() {
  float far = length(place.xz);
  float hidden = 1. - lit(place + vec3(0, .004, 0), .01 + .035 * smoothstep(foot, reach, far));
  float close = exp(-max(far - foot, 0.) * 9.);
  float fade = 1. - smoothstep(reach * .35, reach * .95, far);
  colour = vec4(0, 0, 0, .5 * hidden * fade + .55 * close * (1. - .5 * hidden)) * below;
}`,O={white:{early:[.76,.555,.33],late:[.5,.3,.135],gain:.55},black:{early:[.021,.0095,.0058],late:[.0062,.0038,.003],gain:1}},k=26*Math.PI/180,A=1024,j=[-.5185,.7259,.4518];function M(e){let[t=0,n=0,r=1]=e,i=Math.hypot(t,r),a=[r/i,0,-t/i],o=[-t*n/i,i,-r*n/i];return[0,1,2].map(t=>[a[t]??0,o[t]??0,e[t]??0])}function N(e){let t=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!t)return;let n=(e,n)=>{let r=t.createProgram();for(let[i,a]of[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,n]]){let e=t.createShader(i);if(!e)throw Error(`No shader`);t.shaderSource(e,a),t.compileShader(e),t.attachShader(r,e)}if([`at`,`up`,`light`].forEach((e,n)=>t.bindAttribLocation(r,n,e)),t.bindAttribLocation(r,0,`corner`),t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS)&&!t.isContextLost()){let e=t.getAttachedShaders(r)?.map(e=>t.getShaderInfoLog(e));throw Error(`Shader: ${t.getProgramInfoLog(r)} ${e?.join(` `)}`)}let i=new Map;return{use:()=>t.useProgram(r),place:e=>(i.has(e)||i.set(e,t.getUniformLocation(r,e)),i.get(e)??null)}},r=new Map,i=e=>{let t=e?.name??``,i=r.get(t)??n(`#version 300 es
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
}`,T(e?.code));return r.set(t,i),i},a=i(),o=n(x,S),s=n(E,D),c=t.createTexture();t.bindTexture(t.TEXTURE_2D,c),t.texStorage2D(t.TEXTURE_2D,1,t.DEPTH_COMPONENT24,A,A),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);let l=t.createFramebuffer();t.bindFramebuffer(t.FRAMEBUFFER,l),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,c,0);let u=t.createVertexArray(),d=t.createBuffer();t.bindVertexArray(u),t.bindBuffer(t.ARRAY_BUFFER,d),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),[3,3,1].forEach((e,n)=>{t.enableVertexAttribArray(n),t.vertexAttribPointer(n,e,t.FLOAT,!1,28,n*12)});let f=t.createVertexArray();t.bindVertexArray(f),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);let p=[],m=(e,{size:[n,r],data:i})=>{let a=t.createTexture();p.push({name:e,texture:a}),t.activeTexture(t.TEXTURE0+p.length),t.bindTexture(t.TEXTURE_2D,a),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage2D(t.TEXTURE_2D,0,t.R8,n,r,0,t.RED,t.UNSIGNED_BYTE,i),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.activeTexture(t.TEXTURE0)};t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE),t.clearColor(0,0,0,0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);let h=0,[g,_,v]=[1,.5,1],y;return{show({vertices:e,triangles:n},r){a=i(r),y=r;for(let{texture:e}of p.splice(0))t.deleteTexture(e);for(let[e,t]of Object.entries(y?.pictures??{}))m(e,t);let o=new Float32Array(e.length*7),[s,c]=[0,0];_=0,e.forEach(({at:e,up:t,light:n,stuff:r=0},i)=>{o.set([...e,...t,n+2*r],i*7);let a=Math.hypot(e[0],e[2]);s=Math.max(s,e[1]),c=Math.max(c,a),e[1]===0&&(_=Math.max(_,a))}),g=s/2,v=Math.hypot(g,c),t.bindVertexArray(u),t.bindBuffer(t.ARRAY_BUFFER,d),t.bufferData(t.ARRAY_BUFFER,o,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(n),t.STATIC_DRAW),h=n.length},draw({yaw:n,pitch:r},i){if(h===0||t.isContextLost())return;let[c,d,m,b]=[Math.cos(n),Math.sin(n),Math.cos(r),Math.sin(r)],x=[c,0,-d,0,1,0,d,0,c],[S=[],C=[],w=[]]=M(j),T=[S,C,w].flatMap(([e=0,t=0,n=0])=>[e/v,t/v,-n/v/2.2,0]).concat(0,0,0,1),E=v/Math.sin(k/2),D=[0,b*E,m*E],[N,P]=[E-v*2.4,E+v*2.4],F=1/Math.tan(k/2),I=F*e.height/e.width,[L,R]=[(P+N)/(N-P),2*P*N/(N-P)],z=[I,0,0,0,0,F*m,L*b,-b,0,-F*b,L*m,-m,0,0,R-L*E,E],B=({use:e,place:n})=>{e(),t.uniformMatrix3fv(n(`turn`),!1,x),t.uniform1f(n(`middle`),g),t.uniformMatrix4fv(n(`lamp`),!1,T),t.uniformMatrix4fv(n(`camera`),!1,z)};t.bindFramebuffer(t.FRAMEBUFFER,l),t.viewport(0,0,A,A),t.clear(t.DEPTH_BUFFER_BIT),t.bindVertexArray(u),B(o),t.uniformMatrix4fv(o.place(`camera`),!1,T),t.drawElements(t.TRIANGLES,h,t.UNSIGNED_INT,0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),B(a);let{early:V,late:H,gain:U}=O[i];t.uniform3fv(a.place(`eye`),D),t.uniform3fv(a.place(`early`),V),t.uniform3fv(a.place(`late`),H),t.uniform1f(a.place(`gain`),U);for(let[e,n]of Object.entries(y?.values??{})){let r=a.place(e);n.length===1?t.uniform1fv(r,n):n.length===2?t.uniform2fv(r,n):n.length===3?t.uniform3fv(r,n):t.uniform4fv(r,n)}p.forEach(({name:e},n)=>t.uniform1i(a.place(e),n+1)),t.drawElements(t.TRIANGLES,h,t.UNSIGNED_INT,0),r<=0||(t.enable(t.BLEND),t.bindVertexArray(f),B(s),t.uniform1f(s.place(`reach`),v*1.6),t.uniform1f(s.place(`foot`),_),t.uniform1f(s.place(`below`),Math.min(1,r*8)),t.disable(t.CULL_FACE),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.enable(t.CULL_FACE),t.disable(t.BLEND))},free(){t.getExtension(`WEBGL_lose_context`)?.loseContext()}}}function P(e,t,n){let r=new ResizeObserver(t);r.observe(e),n.addEventListener(`abort`,()=>r.disconnect());let i=()=>{window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(`change`,()=>{t(),i()},{once:!0,signal:n})};i()}async function F(e,t){if(t===void 0)return{shape:await f(e)};let{stormOf:n}=await v(async()=>{let{stormOf:e}=await import(`./drums-TsMegQpp.js`);return{stormOf:e}},__vite__mapDeps([0,1,2]));return n(e,t)}var I={ArrowLeft:[-2.5,0],ArrowRight:[2.5,0],ArrowUp:[0,-1.5],ArrowDown:[0,1.5]};function L(e,t){let n=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,r=new AbortController,i,a,o,s=`white`,c=`white`,u=n?_:d(),f,v=[],y=0,b=0,x=e=>{b>0&&f===void 0&&(u=h(u,Math.min(.05,(e-b)/1e3))),i?.draw(u,s);let t=f===void 0&&!l(u);b=t?e:0,y=t?requestAnimationFrame(x):0},S=()=>{y===0&&a&&(y=requestAnimationFrame(x))},C=()=>{try{i=N(e)}catch(e){console.error(e)}a&&i?.show(a.shape,a.look)},w=(t,n)=>e.addEventListener(t,n,{signal:r.signal});w(`pointerdown`,t=>{f===void 0&&t.button===0&&(f=t.pointerId,e.setPointerCapture(f),v=[{x:t.clientX,y:t.clientY,at:t.timeStamp}],u={..._,yaw:u.yaw,pitch:u.pitch})}),w(`pointermove`,t=>{let n=v[v.length-1];t.pointerId===f&&n&&(u=p(u,t.clientX-n.x,t.clientY-n.y,e.clientWidth),v=[...v.slice(-15),{x:t.clientX,y:t.clientY,at:t.timeStamp}],S())});let T=(t,n)=>{t.pointerId===f&&(f=void 0,n&&(u=g(u,v,t.timeStamp,e.clientWidth)),S())};return w(`pointerup`,e=>T(e,!n)),w(`pointercancel`,e=>T(e,!1)),w(`keydown`,e=>{let t=I[e.key];t&&(e.preventDefault(),u=m(u,...t,n),S())}),e.addEventListener(`webglcontextlost`,e=>e.preventDefault(),{signal:r.signal}),e.addEventListener(`webglcontextrestored`,()=>{C(),S()},{signal:r.signal}),C(),i?P(e,()=>{let t=Math.min(3,window.devicePixelRatio),[n,r]=[Math.round(e.clientWidth*t),Math.round(e.clientHeight*t)];n===0||n===e.width&&r===e.height||(e.width=n,e.height=r,i?.draw(u,s))},r.signal):t(`unsupported`),{show(e,n,l){let u=[e,l].join();c=n,!i||u===o?(s=c,S()):(o=u,F(e,l).then(e=>{r.signal.aborted||o!==u||(i?.show(e.shape,e.look),s=c,a=e,S(),t(`ready`))}).catch(e=>{console.error(e),r.signal.aborted||o!==u||(o=void 0,t(`failed`))}))},close(){r.abort(),cancelAnimationFrame(y),i?.free()}}}var R={p:`pawn`,n:`knight`,b:`bishop`,r:`rook`,q:`queen`,k:`king`};function z({piece:s,colour:c,number:l,help:u}){let d=i(null),f=i(void 0),[p,m]=t(`loading`),h={piece:n.pieces.names[s],colour:n.pieces.colours[c]};return e(()=>{if(!d.current)return;let e=L(d.current,m);return f.current=e,()=>e.close()},[]),e(()=>f.current?.show(s,c,l),[s,c,l]),a(o,{children:[a(`div`,{class:`piece-stage piece-stage-${c}`,"data-pieces":`classic`,children:[p===`unsupported`?a(`span`,{class:`piece-still ${c} ${R[s]}`,role:`img`,"aria-label":r(n.pieces.still,h)}):a(`canvas`,{ref:d,class:`piece-canvas`,role:`img`,"aria-label":r(n.pieces.label,h),tabIndex:0,"data-state":p}),(p===`loading`||p===`failed`)&&a(`p`,{class:`piece-message`,role:`status`,children:p===`failed`?n.pieces.failed:n.loading})]}),a(`p`,{class:`hint-text pieces-help`,children:p===`unsupported`?n.pieces.unsupported:u})]})}var B=[`white`,`black`],V=147;function H(){let[e,i]=t(`n`),[o,l]=t(`white`),[d,f]=t(!1);return a(`div`,{class:`screen list-screen pieces-screen${s?` pieces-trial`:``}`,children:[a(`h1`,{class:`screen-title`,children:n.pieces.title}),a(z,{piece:e,colour:o,number:d?V:void 0,help:d?r(n.pieces.stormHelp,{number:V}):n.pieces.help}),s&&a(`label`,{class:`toggle`,children:[a(`input`,{type:`checkbox`,checked:d,onChange:e=>f(e.currentTarget.checked)}),a(`span`,{children:n.pieces.storm})]}),a(c,{label:n.pieces.choosePiece,names:u,texts:n.pieces.names,chosen:e,choose:i,kind:`pieces-choice`}),a(c,{label:n.pieces.chooseColour,names:B,texts:n.pieces.colours,chosen:o,choose:l,kind:`choice-row`})]})}export{H as PiecesScreen};