import{_ as e,c as t,d as n,f as r,g as i,h as a,l as o,m as s,p as c,t as l,u,v as d,y as f}from"./spin-Cx0mPEXm.js";var p=.27,m=.055,h=[-Math.sin(l.yaw),0,Math.cos(l.yaw)],g=[Math.cos(l.yaw),0,Math.sin(l.yaw)],_=e=>`vec3(${e.map(e=>e.toFixed(5)).join()})`,v=`const vec3 FRONT = ${_(h)}, SIDE = ${_(g)};`,y=({vertices:e})=>e.reduce((e,{at:[t,n,r]})=>n===0?Math.max(e,Math.hypot(t,r)):e,0);function b(e,t,n,r=0){let[i,a]=[Math.cos(t/e),Math.sin(t/e)],o=e+r;return[o*(h[0]*i+g[0]*a),n,o*(h[2]*i+g[2]*a)]}function x(e,t,n){let o=y(e),s=o+m,l=Array.from({length:12},(e,t)=>[o+.012,.28200000000000003+t*.02]),u=a(t,c(`M0 0${n(s)}L0 ${p}`,96,.05,l));return{shape:r(u,i(e,[0,p,0])),radius:s}}function S({vertices:e,triangles:t},n,r){let i=e.map(({at:[e,t,n]})=>r(Math.hypot(e,n),t)),a={vertices:e.slice(),triangles:[]},o=new Map;for(let r=0;r<t.length;r+=3){let s=t.slice(r,r+3),c=s.every(e=>i[e]);for(let t of s)c&&!o.has(t)&&o.set(t,a.vertices.push({...e[t],stuff:n})-1),a.triangles.push(c?o.get(t)??0:t)}return a}var C={0:`M.3 .93C.49 .93 .53 .74 .53 .5C.53 .26 .49 .07 .3 .07C.11 .07 .07 .26 .07 .5C.07 .74 .11 .93 .3 .93`,1:`M.14 .75L.35 .93L.35 .07`,2:`M.08 .7C.08 .85 .17 .93 .3 .93C.44 .93 .52 .84 .52 .71C.52 .5 .3 .38 .08 .07L.54 .07`,3:`M.09 .79C.13 .88 .2 .93 .3 .93C.42 .93 .5 .85 .5 .73C.5 .61 .41 .53 .27 .53C.44 .53 .53 .43 .53 .3C.53 .16 .43 .07 .3 .07C.17 .07 .09 .14 .07 .26`,4:`M.42 .07L.42 .93L.05 .3L.57 .3`,5:`M.49 .93L.14 .93L.11 .54C.17 .59 .23 .61 .3 .61C.44 .61 .53 .5 .53 .34C.53 .17 .43 .07 .29 .07C.18 .07 .1 .13 .07 .23`,6:`M.48 .84C.44 .9 .39 .93 .32 .93C.15 .93 .07 .75 .07 .42C.07 .19 .15 .07 .3 .07C.44 .07 .53 .17 .53 .32C.53 .47 .44 .57 .31 .57C.2 .57 .11 .5 .07 .38`,7:`M.07 .93L.53 .93C.36 .66 .26 .4 .23 .07`,8:`M.3 .54C.41 .54 .49 .62 .49 .735C.49 .85 .41 .93 .3 .93C.19 .93 .11 .85 .11 .735C.11 .62 .19 .54 .3 .54C.44 .54 .53 .44 .53 .305C.53 .16 .43 .07 .3 .07C.17 .07 .07 .16 .07 .305C.07 .44 .16 .54 .3 .54`,9:`M.12 .16C.16 .1 .21 .07 .28 .07C.45 .07 .53 .25 .53 .58C.53 .81 .45 .93 .3 .93C.16 .93 .07 .83 .07 .68C.07 .53 .16 .43 .29 .43C.4 .43 .49 .5 .53 .62`},w={0:`M.2 .93L.53 .93L.53 .22L.4 .07L.07 .07L.07 .78L.2 .93`,1:`M.12 .72L.33 .93L.33 .07`,2:`M.07 .8L.2 .93L.53 .93L.53 .62L.07 .28L.07 .07L.53 .07`,3:`M.07 .93L.53 .93L.26 .56L.53 .42L.53 .2L.4 .07L.07 .07`,4:`M.44 .07L.44 .5M.28 .93L.07 .3L.56 .3`,5:`M.53 .93L.09 .93L.07 .55L.4 .6L.53 .45L.53 .2L.4 .07L.07 .07`,6:`M.42 .93L.07 .46L.07 .2L.2 .07L.4 .07L.53 .2L.53 .4L.4 .52L.12 .52`,7:`M.07 .93L.53 .93L.27 .5L.44 .5L.17 .04`,8:`M.2 .93L.42 .93L.5 .82L.5 .66L.37 .53L.2 .53L.09 .66L.09 .82L.2 .93M.2 .53L.07 .38L.07 .2L.2 .07L.4 .07L.53 .2L.53 .38L.37 .53`,9:`M.18 .07L.53 .54L.53 .8L.4 .93L.2 .93L.07 .8L.07 .6L.2 .48L.48 .48`},T=.3,E=.74,D=.3;function O(t,n,r,i=96){let a=[];[...t].forEach((t,r)=>{let i;for(let{at:o,before:s}of e(n[t]??``,.2)){let e=s[0]===0&&s[1]===0,t=[T+r*E+o[0],T+o[1]];!e&&i&&a.push([...i,...t]),i=t}});let o=2*T+(t.length-1)*E+.6,s=1.6,c=Math.round(i*o/s),l=new Float32Array(c*i).fill(9),[u,d]=[i/s,r+D];for(let[e=0,t=0,n=0,r=0]of a){let[a,o]=[n-e,r-t],s=a*a+o*o||1,[f,p]=[Math.min(i,Math.ceil((Math.max(t,r)+d)*u)),Math.min(c,Math.ceil((Math.max(e,n)+d)*u))];for(let i=Math.max(0,Math.floor((Math.min(t,r)-d)*u));i<f;i++)for(let r=Math.max(0,Math.floor((Math.min(e,n)-d)*u));r<p;r++){let[n,d]=[(r+.5)/u-e,(i+.5)/u-t],f=Math.min(1,Math.max(0,(n*a+d*o)/s)),p=Math.sqrt((n-a*f)**2+(d-o*f)**2),m=i*c+r;p<(l[m]??0)&&(l[m]=p)}}return{width:c,height:i,data:Uint8Array.from(l,e=>Math.round(128+127*Math.min(1,Math.max(-1,(e-r)/D)))),wide:o,high:s}}var k=[-.72,-.04,-.72],A=.04,j=[36,60,36],M=.1;function ee(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var N=class{cell;points=[];wide;first;next=[];constructor(e){this.cell=e,this.wide=j.map(t=>Math.ceil(t*A/e)+2),this.first=new Int32Array(this.wide[0]*this.wide[1]*this.wide[2]).fill(-1)}index(e,t,n){let[r,i,a]=[e-k[0],t-k[1],n-k[2]].map(e=>Math.floor(e/this.cell)+1);return(a*this.wide[1]+i)*this.wide[0]+r}add([e,t,n]){let r=this.index(e,t,n);this.next.push(this.first[r]??-1),this.first[r]=this.points.push(e,t,n)/3-1}around([e,t,n],r){let i=this.index(e,t,n);for(let a=-1;a<=1;a++)for(let o=-1;o<=1;o++)for(let s=-1;s<=1;s++){let c=this.first[i+(a*this.wide[1]+o)*this.wide[0]+s]??-1;for(;c>=0;c=this.next[c]??-1){let[i,a,o]=[(this.points[c*3]??0)-e,(this.points[c*3+1]??0)-t,(this.points[c*3+2]??0)-n],s=Math.sqrt(i*i+a*a+o*o);if(s<this.cell&&r(c,s))return!0}}return!1}};function te({vertices:e,triangles:t},n,r,i){let a=n=>e[t[n]??0],o=new Float64Array(t.length/3),s=0;for(let e=0;e<o.length;e++){let[t,n,r]=[a(e*3).at,a(e*3+1).at,a(e*3+2).at];s+=Math.hypot(...u(f(n,t),f(r,t))),o[e]=s}let c=new N(r),l=[];for(let e=0;e<n;e++){let e=i()*s,[t,n]=[0,o.length-1];for(;t<n;){let r=t+n>>1;(o[r]??0)<e?t=r+1:n=r}let[r,u,d]=[a(t*3),a(t*3+1),a(t*3+2)],f=Math.sqrt(i()),[p,m]=[f*i(),f],h=e=>r.at[e]+(u.at[e]-r.at[e])*(m-p)+(d.at[e]-r.at[e])*p,g=[h(0),h(1),h(2)];c.around(g,()=>!0)||(c.add(g),l.push({at:g,up:r.up,light:Math.min(r.light,u.light,d.light)}))}return l}function ne(e,t,r,i){let a=new N(r);for(let{at:t}of e)a.add(t);let o=e.map(({light:e})=>(.35+2.4*i()**2)*(1.6-.6*e)),s=new Float64Array(e.length).fill(1/0),c=new Int32Array(e.length).fill(-1),l=[],u=[],d=(e,t)=>{let n=u.push([e,t])-1;for(let r=n-1>>1;n>0&&(u[r]?.[0]??0)>e;r=n-1>>1)u[n]=u[r],u[n=r]=[e,t]},f=()=>{let[e,t]=[u[0],u.pop()];if(!t||u.length===0)return e;let n=0;for(;;){let[e,r]=[2*n+1,2*n+2],i=(u[r]?.[0]??1/0)<(u[e]?.[0]??1/0)?r:e;if((u[i]?.[0]??1/0)>=t[0])break;u[n]=u[i],n=i}return u[n]=t,e};for(let e of t)s[e]=0,d(0,e);for(let t=f();t;t=f()){let[r,i]=t;if(r>(s[i]??0))continue;l.push(i);let{at:u,up:f}=e[i];a.around(u,(t,a)=>{let l=e[t];if(a===0||n(f,l.up)<-.3)return;let p=r+a*(o[t]??1)*(1.25-.5*(l.at[1]-u[1])/a);p>=(s[t]??0)||(s[t]=p,c[t]=i,d(p,t))})}return{before:c,order:l}}function re(e,{roots:t,free:n,wish:r,branches:i,seed:a}){let o=ee(a),s=te(e,14e3,.022,o).filter(({at:e})=>!n(e)),{before:c,order:l}=ne(s,t.map(e=>{let t=0;return s.forEach(({at:n},r)=>{Math.hypot(...f(n,e))<Math.hypot(...f(s[t].at,e))&&(t=r)}),t}),.054,o),u=[l.reduce((e,t)=>(s[t]?.at[1]??0)>(s[e]?.at[1]??0)?t:e,l[0]??0)];for(let e=0;u.length<i&&e<i*60;e++){let e=l[Math.floor(o()*l.length)]??0;o()<r(s[e].at)&&u.push(e)}let d=new Float32Array(s.length);for(let e of u)d[e]=(d[e]??0)+1;for(let e of l.slice().reverse()){let t=c[e]??-1;t>=0&&(d[t]=(d[t]??0)+(d[e]??0))}let p=e=>.0012+.0032*(d[e]??0)**.5,m=l.filter(e=>(d[e]??0)>0&&(c[e]??-1)>=0),h=new Float32Array(Math.max(1,m.length)*8);return m.forEach((e,t)=>{let n=c[e]??0;h.set([...s[n].at,Math.min(p(n),p(e)*1.25),...s[e].at,p(e)],t*8)}),{lines:h,cells:ie(h,m.length)}}function ie(e,t){let[n,r,i]=j,a=new Uint16Array(n*r*i*4),o=new Float32Array(n*r*i*4).fill(.14);for(let i=0;i<t;i++){let[t=0,s=0,c=0,l=0,u=0,d=0,f=0]=e.subarray(i*8,i*8+8),[p,m,h]=[u-t,d-s,f-c],g=p*p+m*m+h*h||1,_=(e,t,n)=>Math.max(0,Math.floor((Math.min(e,t)-M-k[n])/A)),v=(e,t,n)=>Math.min(j[n]-1,Math.floor((Math.max(e,t)+M-k[n])/A));for(let e=_(c,f,2);e<=v(c,f,2);e++)for(let f=_(s,d,1);f<=v(s,d,1);f++)for(let d=_(t,u,0);d<=v(t,u,0);d++){let[u,_,v]=[k[0]+(d+.5)*A-t,k[1]+(f+.5)*A-s,k[2]+(e+.5)*A-c],y=Math.min(1,Math.max(0,(u*p+_*m+v*h)/g)),b=Math.hypot(u-p*y,_-m*y,v-h*y)-l,x=i+1,S=((e*r+f)*n+d)*4;for(let e=S;e<S+4;e++){let t=o[e]??0;b>=t||([o[e],b]=[b,t],[a[e],x]=[x,a[e]??0])}}}return{size:j,data:a}}var P=.165,ae=`
${v}
uniform usampler3D cells;
uniform sampler2D lines, digits;
/** The radius of the base, the height of the middle of the digits, and the size of a digit. */
uniform vec3 wall;
/** The size of the picture of the digits, in digits. */
uniform vec2 area;
/** How far the edge of the stroke is, along the surface, less than 0 inside; and half its thickness there. */
vec2 stroke(vec3 p, vec3 up) {
  uvec4 near = texelFetch(cells, ivec3((p - vec3(${k.join()})) / ${A}), 0);
  vec2 found = vec2(${M}, 0);
  for (int i = 0; i < 4; i++) {
    int line = int(near[i]) - 1;
    if (line < 0) break;
    vec4 a = texelFetch(lines, ivec2(0, line), 0), b = texelFetch(lines, ivec2(1, line), 0);
    vec3 way = b.xyz - a.xyz, q = p - a.xyz;
    vec3 flatWay = way - up * dot(way, up), flatQ = q - up * dot(q, up);
    float share = clamp(dot(flatQ, flatWay) / max(dot(flatWay, flatWay), 1e-6), 0., 1.);
    // What is on the other side of a thin part is not near.
    if (abs(dot(q - way * share, up)) > .03) continue;
    float thick = mix(a.w, b.w, share), far = length(flatQ - flatWay * share) - thick;
    if (far < found.x) found = vec2(far, thick);
  }
  return found;
}
float number(vec3 p) {
  vec2 q = vec2(atan(dot(p, SIDE), dot(p, FRONT)) * wall.x, p.y - wall.y) / wall.z / area + .5;
  if (q != clamp(q, 0., 1.)) return 1.;
  return (texture(digits, q).r * 255. - 128.) / 127. * ${D} * wall.z;
}
void adorn(inout Surface s) {
  vec2 found = stroke(wood, s.up);
  if (stuff == 1) {
    // Rock.
    float rough = noise(wood * 34.) * .6 + noise(wood * 90.) * .4;
    s.base = mix(vec3(.007, .008, .012), vec3(.03, .034, .044), rough * rough);
    s.lacquer = .5 * rough;
    float digit = abs(s.up.y) < .7 ? number(wood) : 1.;
    if (digit < found.x) found = vec2(digit, .012);
  }
  float far = found.x, wide = .015 + 2.4 * found.y;
  // Burnt wood, then the resin: white in the middle and blue at the edge.
  float burnt = smoothstep(wide, wide * .2, far + wide * (noise(wood * 45.) * .7 + noise(wood * 130.) * .5 - .6));
  s.base *= mix(vec3(1), vec3(.03, .016, .01), burnt);
  s.lacquer *= 1. - .9 * burnt;
  float edge = max(fwidth(far) * .7, 1e-4);
  // Light wood would turn violet in the blue light: there the glow stays close to the stroke.
  bool light = stuff == 0 && early.r > .2;
  s.glow = mix(vec3(.16, .4, 1.6), vec3(3.4, 4.6, 6.), smoothstep(.0005, -.0075, far)) * smoothstep(edge, -edge, far)
    + vec3(.05, .17, .8) * exp(-max(far, 0.) * (light ? 230. : 70.)) + (light ? vec3(.004, .02, .11) * burnt : vec3(0));
}`;function oe(e,t){let{shape:n,radius:r}=x(e,1,e=>`L${e-.02} 0L${e} .02L${e} ${p-.025}L${e-.025} ${p}`),{width:i,height:a,data:o,wide:s,high:c}=O(t,w,.062),l=p/2,u=(s-.6)/2*P+.03,[d,f]=[b(r,0,0),b(r,Math.PI*r,0)],{lines:m,cells:h}=re(n,{roots:[b(r,0,p-.012),b(r,-u,l),b(r,u,l)],free:([e,t,n])=>t<.012||t<.27-.022&&Math.hypot(e-d[0],n-d[2])<u-.005,wish:([e,t,n])=>(t>.39?1:.25)*(Math.hypot(e-f[0],n-f[2])<r*1.1?.35:1),branches:34,seed:7});return{shape:n,look:{name:`bolt`,code:ae,values:{wall:[r,l,P],area:[s,c]},pictures:{cells:{kind:`cells`,size:h.size,data:h.data},lines:{kind:`row`,size:[2,m.length/8],data:m},digits:{kind:`grey`,size:[i,a],data:o}},spill:{at:b(r+.06,0,0),colour:[.02,.07,.3]}}}}var[F,I,L]=[1,2,3],R=.2,z=[h[0]*Math.cos(R),Math.sin(R),h[2]*Math.cos(R)],se=[-h[0]*Math.sin(R),Math.cos(R),-h[2]*Math.sin(R)],B=.166,V=.204,ce=.208,le=`
${v}
const vec3 OVER = ${_(se)};
uniform sampler2D digits;
uniform vec2 area;
/** The middle of the shield, and the size of a digit there. */
uniform vec4 eyeOf;
void silver(inout Surface s) {
  s = Surface(vec3(.02), vec3(.86, .88, .93), vec3(0), s.up, 0., .14, 0.);
}
/** How fast a value changes along the surface. */
float slope(float value) {
  vec3 a = dFdx(wood), b = dFdy(wood);
  float x = dFdx(value), y = dFdy(value), e = dot(a, a), g = dot(b, b), h = dot(a, b);
  return sqrt(max((g * x * x - 2. * h * x * y + e * y * y) / max(e * g - h * h, 1e-14), 0.));
}
void adorn(inout Surface s) {
  vec3 q = wood - eyeOf.xyz;
  if (stuff == ${F}) silver(s);
  else if (stuff == ${I}) {
    vec2 flat_ = vec2(dot(q, SIDE), dot(q, OVER));
    float r = length(flat_), way = atan(flat_.y, flat_.x);
    // Clear blue enamel over waves cut into silver.
    float wave = way * 36. + log(max(r, .004)) * 34.;
    float fine = smoothstep(2.4, .5, fwidth(wave));
    vec3 across = (SIDE * -sin(way) + OVER * cos(way)) * cos(wave) * .28 * fine;
    s = Surface(vec3(.004, .012, .05), vec3(.05, .16, .62) * (1.1 - .5 * r / ${B}), vec3(0), normalize(s.up + across), .8, .3, 0.);
    vec2 place = flat_ / eyeOf.w / area + .5;
    if (place == clamp(place, 0., 1.)) {
      float far = (texture(digits, place).r * 255. - 128.) / 127. * ${D} * eyeOf.w;
      float edge = max(fwidth(far) * .7, 1e-5);
      s.base = mix(s.base, vec3(.8, .82, .84), smoothstep(edge, -edge, far));
      s.metal *= smoothstep(-edge, edge, far);
      s.base *= mix(.25, 1., smoothstep(.001, .006, abs(far - .001)));
    }
  } else {
    if (stuff == ${L}) s = Surface(vec3(.003, .009, .035), vec3(.02, .055, .2), vec3(0), s.up, 1., .25, 0.);
    float r = length(q), air = 2.2 * log(r) + 8. * r + 2.1 * noise(wood * 2.4 + 4.) + .8 * noise(wood * 5.);
    float line = floor(air + .5), thick = mod(line, 4.) == 0. ? .0075 : .0032;
    float far = abs(air - line) / max(slope(air), 1.) - thick;
    float edge = max(fwidth(far) * .7, 1e-5), inside = smoothstep(edge, -edge, far);
    // Silver in dark wood and in enamel, blue steel in light wood, and a dark line around it.
    bool light = stuff == 0 && early.r > .2;
    Surface wire = Surface(light ? vec3(.003, .008, .03) : vec3(.05), light ? vec3(.08, .19, .6) : vec3(.86, .88, .93), vec3(0), s.up, light ? .4 : 0., .16, 0.);
    s.base = mix(s.base * mix(.3, 1., smoothstep(0., .004, far)), wire.base, inside);
    s.metal = mix(s.metal, wire.metal, inside);
    s.lacquer = mix(s.lacquer, wire.lacquer, inside);
    s.blur = mix(s.blur, wire.blur, inside);
  }
}`;function ue(e,t){let{shape:n,radius:i}=x(e,L,e=>`L${e-.01} 0L${e} .01L${e} .03L${e-.012} .034L${e-.012} ${p-.034}L${e} ${p-.03}L${e} ${p-.012}L${e-.012} ${p}`),o=S(n,F,(e,t)=>e>i-.0121&&t>.0099&&t<.2701&&(t<.0341||t>.27-.0341)),s=c(`M0 0L0.19399999999999998 0Q${V} 0 ${V} .01L${V} .06C${V} .085 0.17 .085 0.168 .068L${B} .06C${B*.7} .068 ${B*.3} .072 0 .072`,96,.02),l=S(a(F,s),I,(e,t)=>e<=.1661&&t>.05),f=b(i,0,ce,-.045),{width:m,height:h,data:_,wide:v,high:y}=O(t,C,.07),w=Math.min(.14,.275/(v-.6));return{shape:r(o,d(l,[g,z,u(g,z)],f)),look:{name:`cyclone`,code:le,values:{eyeOf:[...f,w],area:[v,y]},pictures:{digits:{kind:`grey`,size:[m,h],data:_}}}}}var[H,U,W,G]=[1,2,3,4],K=4,q=.116,J=.235,Y=.122,X=2*Math.PI*J/10,Z=[.23600000000000002,.081],de=.038,Q=p/2,fe=`
${v}
uniform sampler2D digits;
uniform vec2 area;
uniform float radius;
/** What the drums show, from the left. */
uniform vec4 shown;
void brass(inout Surface s) {
  float worn = noise(wood * 23.);
  s = Surface(vec3(.05, .026, .006), mix(vec3(.92, .64, .27), vec3(.82, .5, .17), worn), vec3(0), s.up, 0., .16, 0.);
}
void adorn(inout Surface s) {
  float turned = atan(dot(wood, SIDE), dot(wood, FRONT));
  if (stuff == ${H}) {
    // Mahogany.
    s.base = mix(vec3(.062, .0135, .007), vec3(.017, .0042, .0028), s.grain);
  } else if (stuff == ${U}) brass(s);
  else if (stuff == ${G}) {
    brass(s);
    float wave = turned * 90.;
    float fine = smoothstep(1.8, .3, fwidth(wave));
    vec3 side = normalize(vec3(wood.z, 0, -wood.x));
    s.up = normalize(s.up + side * cos(wave) * .5 * fine);
    s.metal *= mix(.8, .35 + .75 * smoothstep(-1., .3, sin(wave)), fine);
    s.blur = .3;
  } else if (stuff == ${W}) {
    float along = turned * radius / ${q} + ${(K/2).toFixed(1)};
    int k = clamp(int(along), 0, 3);
    float x = (along - float(k) - .5) * ${q};
    float down = -asin(clamp((wood.y - ${Q+.008}) / ${J}, -1., 1.)) * ${J};
    float at = shown[k] + down / ${X.toFixed(5)};
    float cell = floor(at + .5);
    vec2 q = vec2(clamp(x / ${Y}, -.4, .4) + mod(cell, 10.) * ${E} + ${(T+.3).toFixed(3)}, ${(T+.5).toFixed(3)} - (at - cell) * ${X.toFixed(5)} / ${Y});
    float far = (texture(digits, q / area).r * 255. - 128.) / 127. * ${D} * ${Y};
    float edge = max(fwidth(far) * .7, 1e-5);
    vec3 enamel = vec3(.74, .66, .5) * (.93 + .12 * noise(wood * 40.));
    s.base = mix(enamel, vec3(.012, .013, .02), smoothstep(edge, -edge, far));
    // The gap to the next drum.
    s.base *= smoothstep(${(q/2).toFixed(4)}, ${(q/2-.007).toFixed(4)}, abs(x));
    s.lacquer = .9;
  }
}`;function $(e,[t,n],r,i){let a=[];return[[t-r,n-r],[r-t,n-r],[r-t,r-n],[t-r,r-n]].forEach(([e,i],o)=>{for(let t=0;t<=5;t++){let n=(o+t/5)*Math.PI/2;a.push([e+r*Math.cos(n),i+r*Math.sin(n)])}if(o%2==0)for(let i=1;i<14;i++)a.push([(e>0?1:-1)*(t-r)*(1-i/7),o?-n:n])}),a.map(([t,n])=>b(e,t,Q+n,i))}function pe(e){let t=Array.from({length:K},(t,n)=>{let r=(n+.5-K/2)*q,i=o(b(1,r/e,0),[0,0,0]),a=b(1,r/e+Math.PI/2,0),s={vertices:[],triangles:[]};for(let t=0;t<=14;t++){let n=(t/14-.5)*2*Math.asin((Z[1]+.012)/J),r=o([0,Q+J*Math.sin(n),0],i,e-.004-J*(1-Math.cos(n))),c=o([0,Math.sin(n),0],i,Math.cos(n)),l=1-.75*Math.abs(t/14-.5)**1.5*2.8;for(let e of[-1,1])s.vertices.push({at:o(r,a,e*q/2),up:c,light:l});t>0&&s.triangles.push(t*2-2,t*2-1,t*2,t*2,t*2-1,t*2+1)}return s});return a(W,r(...t))}var me={p:[[.24,.284],[.615,.645]],n:[[.24,.284],[.4,.44]],b:[[.24,.284],[.685,.725],[1.43,1.7]],r:[[.24,.284],[.765,.805]],q:[[.24,.284],[.825,.865],[.995,1.035],[1.36,1.8]],k:[[.24,.284],[.825,.865],[.995,1.035],[1.455,2]]};function he(e,t,n){let{shape:i,radius:c}=x(S(e,U,(e,t)=>me[n].some(([e,n])=>t>e-1e-6&&t<n+1e-6)),H,e=>`L${e-.012} 0L${e} .012L${e} .046L${e-.014} .05L${e-.014} ${p-.05}L${e} ${p-.046}L${e} ${p-.012}L${e-.012} ${p}`),[l,u]=[.0119,p-.0119],d=S(i,G,(e,t)=>e>c-.001&&t>l&&t<u&&(t<.047||t>.27-.047)),f=b(c,0,0),m={vertices:d.vertices,triangles:[]};for(let e=0;e<d.triangles.length;e+=3){let t=d.triangles.slice(e,e+3),n=t.reduce((e,t)=>o(e,d.vertices[t].at,1/3),[0,0,0]),r=t.every(e=>{let{at:t}=d.vertices[e];return Math.hypot(t[0],t[2])>c-.02&&t[1]<.26}),i=2*c*Math.asin(Math.min(1,Math.hypot(n[0]-f[0],n[2]-f[2])/2/c));r&&i<Z[0]+.016&&Math.abs(n[1]-Q)<Z[1]+.03||m.triangles.push(...t)}let h=[Z[0]+de,Z[1]+de*.8],g=([e,t],n)=>[e-n,t-n],_=s([{points:$(c,h,.035,-.03),light:.5},{points:$(c,h,.035,.022),light:1},{points:$(c,g(h,.009),.028,.031),light:1},{points:$(c,g(Z,-.008),.022,.031),light:1},{points:$(c,Z,.014,.023),light:.8},{points:$(c,Z,.014,-.03),light:.2}]),{width:v,height:y,data:w,wide:T,high:E}=O(`0123456789`,C,.078,80),D=[...t.padStart(K,`0`)].slice(-4).map(Number);return{shape:r(m,a(U,_),pe(c)),look:{name:`drums`,code:fe,values:{radius:[c],area:[T,E],shown:D.map((e,t)=>e+([.03,-.02,.015,-.035][t]??0))},pictures:{digits:{kind:`grey`,size:[v,y],data:w}}}}}var ge={bolt:oe,drums:he,cyclone:ue},_e=async(e,n,r)=>ge[n](await t(e),String(Math.min(9999,r)),e);export{_e as stormOf};