import{n as e}from"./pieces-C1zthkHV.js";import{a as t,c as n,d as r,o as i,p as a,s as o,t as s,u as c}from"./shape-DM_C_iaq.js";import{t as l}from"./spin-CAVbnO11.js";var u=.27,d=.055,f=[-Math.sin(l.yaw),0,Math.cos(l.yaw)],p=[Math.cos(l.yaw),0,Math.sin(l.yaw)],m=e=>`vec3(${e.map(e=>e.toFixed(5)).join()})`,h=`const vec3 FRONT = ${m(f)}, SIDE = ${m(p)};`,g=({vertices:e})=>e.reduce((e,{at:[t,n,r]})=>n===0?Math.max(e,Math.hypot(t,r)):e,0);function _(e,t,n,r=0){let[i,a]=[Math.cos(t/e),Math.sin(t/e)],o=e+r;return[o*(f[0]*i+p[0]*a),n,o*(f[2]*i+p[2]*a)]}function v(e,r,a){let o=g(e),s=o+d,l=Array.from({length:12},(e,t)=>[o+.012,.28200000000000003+t*.02]),f=n(r,i(`M0 0${a(s)}L0 ${u}`,96,.05,l));return{shape:t(f,c(e,[0,u,0])),radius:s}}function y({vertices:e,triangles:t},n,r){let i=e.map(({at:[e,t,n]})=>r(Math.hypot(e,n),t)),a={vertices:e.slice(),triangles:[]},o=new Map;for(let r=0;r<t.length;r+=3){let s=t.slice(r,r+3),c=s.every(e=>i[e]);for(let t of s)c&&!o.has(t)&&o.set(t,a.vertices.push({...e[t],stuff:n})-1),a.triangles.push(c?o.get(t)??0:t)}return a}var b={0:`M.3 .93C.49 .93 .53 .74 .53 .5C.53 .26 .49 .07 .3 .07C.11 .07 .07 .26 .07 .5C.07 .74 .11 .93 .3 .93`,1:`M.14 .75L.35 .93L.35 .07`,2:`M.08 .7C.08 .85 .17 .93 .3 .93C.44 .93 .52 .84 .52 .71C.52 .5 .3 .38 .08 .07L.54 .07`,3:`M.09 .79C.13 .88 .2 .93 .3 .93C.42 .93 .5 .85 .5 .73C.5 .61 .41 .53 .27 .53C.44 .53 .53 .43 .53 .3C.53 .16 .43 .07 .3 .07C.17 .07 .09 .14 .07 .26`,4:`M.42 .07L.42 .93L.05 .3L.57 .3`,5:`M.49 .93L.14 .93L.11 .54C.17 .59 .23 .61 .3 .61C.44 .61 .53 .5 .53 .34C.53 .17 .43 .07 .29 .07C.18 .07 .1 .13 .07 .23`,6:`M.48 .84C.44 .9 .39 .93 .32 .93C.15 .93 .07 .75 .07 .42C.07 .19 .15 .07 .3 .07C.44 .07 .53 .17 .53 .32C.53 .47 .44 .57 .31 .57C.2 .57 .11 .5 .07 .38`,7:`M.07 .93L.53 .93C.36 .66 .26 .4 .23 .07`,8:`M.3 .54C.41 .54 .49 .62 .49 .735C.49 .85 .41 .93 .3 .93C.19 .93 .11 .85 .11 .735C.11 .62 .19 .54 .3 .54C.44 .54 .53 .44 .53 .305C.53 .16 .43 .07 .3 .07C.17 .07 .07 .16 .07 .305C.07 .44 .16 .54 .3 .54`,9:`M.12 .16C.16 .1 .21 .07 .28 .07C.45 .07 .53 .25 .53 .58C.53 .81 .45 .93 .3 .93C.16 .93 .07 .83 .07 .68C.07 .53 .16 .43 .29 .43C.4 .43 .49 .5 .53 .62`},x=.3,S=.74,C=.3;function w(e,t,n){let i=[];[...e].forEach((e,t)=>{let n;for(let{at:a,before:o}of r(b[e]??``,.2)){let e=o[0]===0&&o[1]===0,r=[x+t*S+a[0],x+a[1]];!e&&n&&i.push([...n,...r]),n=r}});let a=2*x+(e.length-1)*S+.6,o=1.6,s=Math.round(n*a/o),c=new Float32Array(s*n).fill(9),[l,u]=[n/o,t+C];for(let[e=0,t=0,r=0,a=0]of i){let[i,o]=[r-e,a-t],d=i*i+o*o||1,[f,p]=[Math.min(n,Math.ceil((Math.max(t,a)+u)*l)),Math.min(s,Math.ceil((Math.max(e,r)+u)*l))];for(let n=Math.max(0,Math.floor((Math.min(t,a)-u)*l));n<f;n++)for(let a=Math.max(0,Math.floor((Math.min(e,r)-u)*l));a<p;a++){let[r,u]=[(a+.5)/l-e,(n+.5)/l-t],f=Math.min(1,Math.max(0,(r*i+u*o)/d)),p=Math.sqrt((r-i*f)**2+(u-o*f)**2),m=n*s+a;p<(c[m]??0)&&(c[m]=p)}}return{width:s,height:n,data:Uint8Array.from(c,e=>Math.round(128+127*Math.min(1,Math.max(-1,(e-t)/C)))),wide:a,high:o}}var[T,E,D,O]=[1,2,3,4],k=4,A=.116,j=.235,M=.122,N=2*Math.PI*j/10,P=[.23600000000000002,.081],F=.038,I=u/2,L=`
${h}
uniform sampler2D digits;
uniform vec2 area;
uniform float radius;
/** What the drums show, from the left. */
uniform vec4 shown;
void brass(inout Surface s) {
  float worn = noise(wood * 23.);
  s = Surface(vec3(.05, .026, .006), mix(vec3(.92, .64, .27), vec3(.82, .5, .17), worn), s.up, 0., .16, 0.);
}
void adorn(inout Surface s) {
  float turned = atan(dot(wood, SIDE), dot(wood, FRONT));
  if (stuff == ${T}) {
    // Mahogany.
    s.base = mix(vec3(.062, .0135, .007), vec3(.017, .0042, .0028), s.grain);
  } else if (stuff == ${E}) brass(s);
  else if (stuff == ${O}) {
    brass(s);
    float wave = turned * 90.;
    float fine = smoothstep(1.8, .3, fwidth(wave));
    vec3 side = normalize(vec3(wood.z, 0, -wood.x));
    s.up = normalize(s.up + side * cos(wave) * .5 * fine);
    s.metal *= mix(.8, .35 + .75 * smoothstep(-1., .3, sin(wave)), fine);
    s.blur = .3;
  } else if (stuff == ${D}) {
    float along = turned * radius / ${A} + ${(k/2).toFixed(1)};
    int k = clamp(int(along), 0, 3);
    float x = (along - float(k) - .5) * ${A};
    float down = -asin(clamp((wood.y - ${I+.008}) / ${j}, -1., 1.)) * ${j};
    float at = shown[k] + down / ${N.toFixed(5)};
    float cell = floor(at + .5);
    vec2 q = vec2(clamp(x / ${M}, -.4, .4) + mod(cell, 10.) * ${S} + ${(x+.3).toFixed(3)}, ${(x+.5).toFixed(3)} - (at - cell) * ${N.toFixed(5)} / ${M});
    float far = (texture(digits, q / area).r * 255. - 128.) / 127. * ${C} * ${M};
    float edge = max(fwidth(far) * .7, 1e-5);
    vec3 enamel = vec3(.74, .66, .5) * (.93 + .12 * noise(wood * 40.));
    s.base = mix(enamel, vec3(.012, .013, .02), smoothstep(edge, -edge, far));
    // The gap to the next drum.
    s.base *= smoothstep(${(A/2).toFixed(4)}, ${(A/2-.007).toFixed(4)}, abs(x));
    s.lacquer = .9;
  }
}`;function R(e,[t,n],r,i){let a=[];return[[t-r,n-r],[r-t,n-r],[r-t,r-n],[t-r,r-n]].forEach(([e,i],o)=>{for(let t=0;t<=5;t++){let n=(o+t/5)*Math.PI/2;a.push([e+r*Math.cos(n),i+r*Math.sin(n)])}if(o%2==0)for(let i=1;i<14;i++)a.push([(e>0?1:-1)*(t-r)*(1-i/7),o?-n:n])}),a.map(([t,n])=>_(e,t,I+n,i))}function z(e){let r=Array.from({length:k},(t,n)=>{let r=(n+.5-k/2)*A,i=s(_(1,r/e,0),[0,0,0]),a=_(1,r/e+Math.PI/2,0),o={vertices:[],triangles:[]};for(let t=0;t<=14;t++){let n=(t/14-.5)*2*Math.asin((P[1]+.012)/j),r=s([0,I+j*Math.sin(n),0],i,e-.004-j*(1-Math.cos(n))),c=s([0,Math.sin(n),0],i,Math.cos(n)),l=1-.75*Math.abs(t/14-.5)**1.5*2.8;for(let e of[-1,1])o.vertices.push({at:s(r,a,e*A/2),up:c,light:l});t>0&&o.triangles.push(t*2-2,t*2-1,t*2,t*2,t*2-1,t*2+1)}return o});return n(D,t(...r))}var B={p:[[.24,.284],[.615,.645]],n:[[.24,.284],[.4,.44]],b:[[.24,.284],[.685,.725],[1.43,1.7]],r:[[.24,.284],[.765,.805]],q:[[.24,.284],[.825,.865],[.995,1.035],[1.36,1.8]],k:[[.24,.284],[.825,.865],[.995,1.035],[1.455,2]]},V=e=>[...String(Math.min(9999,e)).padStart(k,`0`)].map((e,t)=>Number(e)+([.03,-.02,.015,-.035][t]??0));async function H(r,i,c=`near`,l=0){let{shape:d,radius:f}=v(y(a(await e(r,c),l),E,(e,t)=>B[r].some(([e,n])=>t>e-1e-6&&t<n+1e-6)),T,e=>`L${e-.012} 0L${e} .012L${e} .046L${e-.014} .05L${e-.014} ${u-.05}L${e} ${u-.046}L${e} ${u-.012}L${e-.012} ${u}`),[p,m]=[.0119,u-.0119],h=y(d,O,(e,t)=>e>f-.001&&t>p&&t<m&&(t<.047||t>.27-.047)),g=_(f,0,0),b={vertices:h.vertices,triangles:[]};for(let e=0;e<h.triangles.length;e+=3){let t=h.triangles.slice(e,e+3),n=t.reduce((e,t)=>s(e,h.vertices[t].at,1/3),[0,0,0]),r=t.every(e=>{let{at:t}=h.vertices[e];return Math.hypot(t[0],t[2])>f-.02&&t[1]<.26}),i=2*f*Math.asin(Math.min(1,Math.hypot(n[0]-g[0],n[2]-g[2])/2/f));r&&i<P[0]+.016&&Math.abs(n[1]-I)<P[1]||b.triangles.push(...t)}let x=[P[0]+F,P[1]+F*.8],S=([e,t],n)=>[e-n,t-n],C=o([{points:R(f,x,.035,-.03),light:.5},{points:R(f,x,.035,.022),light:1},{points:R(f,S(x,.009),.028,.031),light:1},{points:R(f,S(P,-.008),.022,.031),light:1},{points:R(f,P,.014,.023),light:.8},{points:R(f,P,.014,-.03),light:.2}]),{width:D,height:k,data:A,wide:j,high:M}=w(`0123456789`,.078,80);return{shape:t(b,n(E,C),z(f)),look:{name:`drums`,code:L,values:{radius:[f],area:[j,M],shown:V(i)},pictures:{digits:{size:[D,k],data:A}}}}}export{V as shownOf,H as stormOf};