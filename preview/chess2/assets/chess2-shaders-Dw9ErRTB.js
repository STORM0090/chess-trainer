import{t as e}from"./preload-helper-DP8Psk0L.js";import{a as t,c as n,d as r,h as i,i as a,m as o,n as s,r as c,s as l,u}from"./pieces-BZOJ0vnD.js";import{i as d,o as f,s as p}from"./renderer-Dp9Xk_er.js";var m={piece:0,lightWood:1,wood:2,darkWood:3,cloth:4,stone:5,rock:6,iron:7,leaf:8,darkLeaf:9,roof:10,bark:11,flower:12,blackCloth:13,gold:14,mountain:15,ice:16,flesh:17,pale:18,coal:19,inlay:20,mitre:21},{sin:h,cos:g,PI:_,hypot:v}=Math,y=({vertices:e,triangles:t},n)=>{let[r,i]=[g(n),h(n)],a=([e,t,n])=>[e,r*t-i*n,i*t+r*n];return{vertices:e.map(e=>({...e,at:a(e.at),up:a(e.up)})),triangles:t}},b=(e,t)=>o(y(o(e,_/2),t),-_/2),x=({vertices:e,triangles:t},n)=>({vertices:e.map(e=>{let t=e.up.map((e,t)=>e/n[t]),r=v(...t)||1;return{...e,at:e.at.map((e,t)=>e*n[t]),up:t.map(e=>e/r)}}),triangles:t}),S=(e,t=20)=>n(e,t,.12),C=e=>u(m.gold,e);function w(e,t){let n=e.vertices.slice(),r=e.triangles.slice(),i=new Map;for(let a=0;a<r.length;a+=3){let o=r.slice(a,a+3),[s,c]=[[0,0,0],[0,0,0]];for(let t of o)for(let n of[0,1,2])s[n]+=(e.vertices[t]?.at[n]??0)/3,c[n]+=(e.vertices[t]?.up[n]??0)/3;let l=t(s,c);l!==void 0&&o.forEach((e,t)=>{let o=`${e} ${l}`,s=i.get(o)??n.push({...n[e],stuff:l})-1;i.set(o,s),r[a+t]=s})}return{vertices:n,triangles:r}}var T=([e,,t])=>Math.hypot(e,t),E=(e,t)=>([,n])=>n>e&&n<t?m.inlay:void 0,D=(e,t)=>{let n=[];for(let r=0;r<e.triangles.length;r+=3){let i=e.triangles.slice(r,r+3);i.every(n=>(e.vertices[n]?.at[1]??0)>t)||n.push(...i)}return{vertices:e.vertices,triangles:n}},O=`M.052 .052L.088 .205Q0 .23 -.088 .205L-.052 .052L-.19 .085Q-.212 0 -.19 -.085L-.052 -.052L-.075 -.21L.075 -.21L.052 -.052L.19 -.085Q.212 0 .19 .085L.052 .052`,k={p:e=>w(e,E(.612,.72)),n:e=>w(e,(e,t)=>e[1]>.68&&Math.abs(e[0])<.075&&t[2]>.25&&e[2]>-.06?m.inlay:E(.39,.455)(e,t)),b:e=>w(e,e=>e[1]>1.445?m.inlay:e[1]>.8?m.mitre:E(.68,.79)(e,e)),r:e=>w(e,(e,t)=>e[1]>.95&&e[1]<1.03&&t[1]>.7&&T(e)<.24?m.inlay:E(.755,.81)(e,t)),q:e=>l(w(e,(e,t)=>e[1]>1.385&&T(e)>.31?m.gold:e[1]>1.35&&T(e)<.33?m.inlay:E(.82,.93)(e,t)),C(S(a(1.57,.125),32))),k:e=>l(w(D(e,1.48),(e,t)=>e[1]>1.35&&T(e)<.36?m.inlay:E(.82,.93)(e,t)),C(r(y(r(t(O,[0,.21],.09,.025),[0,0,0],1.35),-.6),[0,1.44,0])))},A=new Map;function j(e){let t=A.get(e);if(t)return t;let n=s(e,`board`).then(k[e]);return A.set(e,n),n.catch(()=>A.delete(e)),n}var ee=[`bastion`,`thunderer`,`petrel`,`siren`,`mockingbird`,`frost`],M={bastion:`r`,thunderer:`r`,petrel:`n`,siren:`n`,mockingbird:`b`,frost:`b`},{sin:te,cos:ne,PI:N,hypot:re}=Math;function P(e,t,n=0){let r={vertices:[],triangles:[]},i=(e,t,n)=>[t*ne(e*N/3),n,t*te(e*N/3)],a=(...e)=>{let[n,i,a]=e,[o,s]=[c(i,n,-1),c(a,n,-1)],l=[o[1]*s[2]-o[2]*s[1],o[2]*s[0]-o[0]*s[2],o[0]*s[1]-o[1]*s[0]],u=re(...l)||1,d=r.vertices.length;for(let n of e)r.vertices.push({at:n,up:[l[0]/u,l[1]/u,l[2]/u],light:.55+.45*Math.min(1,n[1]/t+.3)});for(let t=1;t+1<e.length;t++)r.triangles.push(d,d+t,d+t+1)},o=t*.62;for(let n=0;n<6;n++)a(i(n,e*.7,0),i(n,e,o),i(n+1,e,o),i(n+1,e*.7,0)),a(i(n,e,o),[0,t,0],i(n+1,e,o));return y(r,n)}function ie(e,t,n){let r=e.vertices.slice(),i=new Map,a=e.triangles.slice();for(let e=0;e<a.length;e+=3){let o=a.slice(e,e+3);o.some(e=>(r[e]?.at[1]??0)<t)||o.forEach((t,o)=>{let s=i.get(t)??r.push({...r[t],stuff:n})-1;i.set(t,s),a[e+o]=s})}return{vertices:r,triangles:a}}var F=(e,t,n)=>Array.from({length:e},(r,i)=>o(n(i),t+i/e*2*N));function ae(){let e=C(t(`M.2 .21Q.1 .17 0 .235Q-.1 .17 -.2 .21C-.215 .02 -.16 -.16 0 -.28C.16 -.16 .215 .02 .2 .21`,[0,0],.03,.014)),n=t(`M.034 .034L.034 .15L-.034 .15L-.034 .034L-.125 .034L-.125 -.034L-.034 -.034L-.034 -.18L.034 -.18L.034 -.034L.125 -.034L.125 .034L.034 .034`,[0,0],.048,.01),i=r(y(l(e,n),-.07),[0,.6,.275]);return l(...F(4,N/4,()=>i))}function oe(){let e=u(m.iron,S(`M0 -.12C.1 -.12 .17 -.06 .17 .02L.155 .42Q.155 .44 .175 .45L.19 .47L.19 .55Q.19 .57 .17 .57L.125 .57Q.115 .57 .115 .55L.105 .2L0 .2`,28)),n=[.07,.36].map(e=>C(S(`M.15 ${e-.03}L.178 ${e-.025}Q.19 ${e} .178 ${e+.025}L.15 ${e+.03}`,28))),i=C(t(`M.075 .25L-.115 -.045L-.02 -.045L-.075 -.25L.115 .05L.02 .05L.075 .25`,[0,0],.03,.01));return l(r(y(l(e,...n),-.62),[0,1.04,.06]),...F(4,N/4,()=>r(y(i,-.07),[0,.59,.25])))}var I=(e,n,r,i)=>b(t(`M${r*.5} 0C${r} ${e*.4} ${r*.9} ${e*.85} 0 ${e}C${-r*.9} ${e*.85} ${-r} ${e*.4} ${-r*.5} 0L${r*.5} 0`,[0,0],i,i*.5),n);function se(){let e=[.62,.64,.58,.48,.36];return C(l(...e.map((e,t)=>r(I(e,.12+.33*t,.085,.018),[0,-.02*t,t%2*.008])),...e.slice(0,4).map((e,t)=>r(I(e*.55,.28+.33*t,.08,.034),[0,-.02*t,t%2*.008]))))}function ce(){let e=S(`M0 0L.028 0L.034 .04L.024 .06L.03 .3C.036 .42 .07 .5 .155 .56Q.165 .575 .15 .58C.075 .53 .05 .46 .035 .38L0 .36`,26),t=S(`M.02 .2L.044 .205Q.052 .22 .044 .235L.02 .24`,20);return C(l(r(y(l(e,t),-1),[0,.99,-.3]),...[[1.33,.13,.2,.55],[1.16,.2,.24,1],[.97,.22,.24,1.3],[.79,.2,.2,1.55]].map(([e,t,n,i])=>r(o(I(n,i,.09,.02),N/2),[0,e,t]))))}function le(){let e=y(x(S(a(0,.13),22),[.86,.9,1.5]),.35),t=r(S(a(0,.095),20),[0,.15,-.17]),n=r(y(S(`M0 0L.038 0L0 .13`,12),-1.75),[0,.145,-.24]),i=r(y(I(.32,0,.075,.02),1.25),[0,-.02,.12]),s=e=>r(o(I(.34,1.75,.095,.022),N/2+e*1.2),[e,.07,-.1]);return C(r(o(l(e,t,n,i,s(.115),s(-.115)),.95),[0,1.66,0]))}function ue(){return u(m.ice,l(r(P(.055,.32),[0,1.5,0]),...F(9,.2,e=>r(P(.06,e%2==0?.42:.3,-.85),[0,.72,-.13]))))}var de={bastion:ae,thunderer:oe,petrel:()=>l(r(o(se(),N/2+.55),[.12,.74,.06]),r(o(se(),N/2-.55),[-.12,.74,.06])),siren:ce,mockingbird:le,frost:ue},L=new Map;function fe(e){let t=L.get(e);if(t)return t;let n=j(M[e]).then(t=>l(e===`frost`?ie(t,.79,m.ice):t,de[e]()));return L.set(e,n),n.catch(()=>L.delete(e)),n}function R(e){for(;;){let t=e.next();if(t.done)return t.value}}var pe=6;async function me(e){for(;;){let t=performance.now()+pe;for(;performance.now()<t;){let t=e.next();if(t.done)return t.value}await new Promise(e=>setTimeout(e,4))}}var z={sea:0,land:1,mountain:2,castle:3,bridge:4,island:5,wood:6},he={"~":0,".":1,"^":2,"#":3,"=":4,i:5,t:6},B=-.15,ge=.17,_e=.9;function ve(e){return{width:e[0]?.length??0,height:e.length,kinds:e.flatMap(e=>[...e].map(e=>he[e]??0))}}var V=e=>e===z.sea||e===z.bridge,ye=({width:e,height:t},n)=>[n%e+.5-e/2,Math.floor(n/e)+.5-t/2];function be({width:e,height:t},n,r){let[i,a]=[Math.floor(n+e/2),Math.floor(r+t/2)];return i<0||a<0||i>=e||a>=t?-1:a*e+i}var H=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},U=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function W(e,t){let[n,r]=[Math.floor(e),Math.floor(t)],[i,a]=[H(0,1,e-n),H(0,1,t-r)],o=U(n,r)*(1-i)+U(n+1,r)*i,s=U(n,r+1)*(1-i)+U(n+1,r+1)*i;return o*(1-a)+s*a}function xe(e,t,n){let r=1e9,i=Float32Array.from(e,e=>e?0:r),a=Math.max(t,n),[o,s,c]=[new Float64Array(a),new Int32Array(a),new Float64Array(a+1)],l=(e,t,n)=>{for(let a=0;a<n;a++)o[a]=i[e+a*t]??r;let a=0;[c[0],c[1]]=[-1/0,1/0];let l=(e,t)=>((o[e]??0)+e*e-(o[t]??0)-t*t)/(2*e-2*t);for(let e=1;e<n;e++){let t=l(e,s[a]??0);for(;t<=(c[a]??0);)t=l(e,s[--a]??0);s[++a]=e,[c[a],c[a+1]]=[t,1/0]}for(let r=0,a=0;r<n;r++){for(;(c[a+1]??0)<r;)a++;let n=s[a]??0;i[e+r*t]=(r-n)**2+(o[n]??0)}};for(let e=0;e<t;e++)l(e,t,n);for(let e=0;e<n;e++)l(e*t,1,t);return i.map(Math.sqrt)}function*Se(e,t=[],n=32){let[r,i]=[e.width*n,e.height*n],a=r*i,o=(t,n)=>{let[r,i]=[Math.min(e.width-1,Math.max(0,Math.floor(t))),Math.min(e.height-1,Math.max(0,Math.floor(n)))];return+!V(e.kinds[i*e.width+r]??0)},s=Array.from({length:16},(e,t)=>[Math.cos(t*Math.PI/8),Math.sin(t*Math.PI/8)]),c=e.kinds.map((t,n)=>{let[r,i]=[n%e.width,Math.floor(n/e.width)],a=o(r,i);return[-1,0,1].every(e=>[-1,0,1].every(t=>o(r+t,i+e)===a))}),l=new Uint8Array(a);for(let t=0;t<i;t++){for(let i=0;i<r;i++){let a=Math.floor(t/n)*e.width+Math.floor(i/n);if(c[a]){l[t*r+i]=+!V(e.kinds[a]??0);continue}let[u,d]=[(i+.5)/n,(t+.5)/n],[f,p]=[u+.11*(W(u*2.6,d*2.6)-.5),d+.11*(W(u*2.6+9,d*2.6+5)-.5)],m=2*o(f,p);for(let[e,t]of s)m+=o(f+.17*e,p+.17*t)+o(f+.34*e,p+.34*t);l[t*r+i]=+(m>15.4)}yield}let u=xe(l,r,i);yield;let d=xe(l.map(e=>1-e),r,i);yield;let f=e.kinds.map(()=>[]);for(let n of t){let[t,r]=[n.x+e.width/2,n.z+e.height/2],i=n.radius+_e;for(let a=Math.max(0,Math.floor(r-i));a<=Math.min(e.height-1,Math.floor(r+i));a++)for(let r=Math.max(0,Math.floor(t-i));r<=Math.min(e.width-1,Math.floor(t+i));r++)f[a*e.width+r]?.push(n)}let p=new Float32Array(a*4);for(let t=0;t<a;t++){t%r===0&&(yield);let[i,a]=[(t%r+.5)/n,(Math.floor(t/r)+.5)/n],o=(l[t]?(d[t]??0)-.5:.5-(u[t]??0))/n,s=W(i*7,a*7)-.5,c=B*(1-H(-.015,ge,o)),m=-.2-.62*H(0,1.5,-o)+.07*s*H(0,.3,-o),[h,g]=[i-e.width/2,a-e.height/2],[_,v]=[1,-o];for(let t of f[Math.floor(a)*e.width+Math.floor(i)]??[]){let e=Math.hypot(t.x-h,t.z-g)-t.radius;_*=1-t.shade*Math.exp(-Math.max(0,e)*11),t.foam&&(v=Math.min(v,e))}p[t*4]=o>0?c+.012*s*H(0,.1,o)*(1-H(ge,.3,o)):Math.min(m,B),p[t*4+1]=_,p[t*4+2]=o,p[t*4+3]=v}return{width:r,height:i,data:p}}var Ce=(e,t,n)=>R(Se(e,t,n)),G=9;function we(e,t){let n={vertices:[],triangles:[]},r=(t,n)=>t>=0&&n>=0&&t<e.width&&n<e.height&&e.kinds[n*e.width+t]===z.mountain,i=[];for(let t=0;t<e.height;t++)for(let n=0;n<e.width;n++){if(!r(n,t))continue;let e=e=>U(n*5.3+e,t*7.7-e),a=(r,a,o,s)=>{i.push({x:n+.5+r,z:t+.5+a,high:o,steep:s,turn:e(i.length)*6.28})};a(.16*(e(1)-.5),.16*(e(2)-.5),.98+.34*e(3),2.35);let o=e(4)*6.28;a(.25*Math.cos(o),.25*Math.sin(o),.5+.22*e(5),2.6),a(-.27*Math.cos(o+.7),-.27*Math.sin(o+.7),.36+.2*e(6),2.5),r(n+1,t)&&a(.5,.1*(e(7)-.5),.72,2),r(n,t+1)&&a(.1*(e(8)-.5),.5,.72,2)}let a=new Map,o=(e,t)=>{let n=`${Math.floor(e)} ${Math.floor(t)}`,r=a.get(n);if(!r){let[o,s]=[Math.floor(e)+.5,Math.floor(t)+.5];a.set(n,r=i.filter(e=>Math.max(Math.abs(e.x-o),Math.abs(e.z-s))<1.6))}return r},s=(e,t)=>{let n=-.3;for(let r of o(e,t)){let[i,a]=[e-r.x,t-r.z],o=Math.atan2(a,i)+r.turn,s=Math.hypot(i,a)*(1+.2*Math.sin(3*o)+.13*Math.sin(7*o+1));n=Math.max(n,r.high-r.steep*s)}return n+.09*(W(e*9,t*9)-.5)},c=new Map,l=(t,n)=>{let r=`${t} ${n}`,i=c.get(r);if(i)return i;let[a,o]=[(t+.62*(U(t,n)-.5))/G,(n+.62*(U(n,t+40)-.5))/G],l=[a-e.width/2,Math.max(-.08,s(a,o)),o-e.height/2];return c.set(r,l),l},u=(t,r,i)=>{if(Math.max(t[1],r[1],i[1])<=-.04)return;let[a,o]=[r,i].map(e=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]]),c=[a[1]*o[2]-a[2]*o[1],a[2]*o[0]-a[0]*o[2],a[0]*o[1]-a[1]*o[0]],l=Math.hypot(...c)||1,u=c.map(e=>e/l),d=n.vertices.length;for(let a of[t,r,i]){let[t,r]=[a[0]+e.width/2,a[2]+e.height/2],i=[0,1,2,3,4,5].reduce((e,n)=>e+s(t+.17*Math.cos(n*1.047),r+.17*Math.sin(n*1.047)),0)/6,o=Math.min(1,Math.max(.25,.82+1.6*(a[1]-i-.1)))*(.62+.38*H(0,.35,a[1]));n.vertices.push({at:a,up:u,light:o,stuff:m.mountain})}n.triangles.push(d,d+1,d+2)};for(let n=0;n<e.height;n++)for(let i=0;i<e.width;i++)if(!(!r(i,n)||t!==void 0&&t!==n*e.width+i))for(let e=n*G;e<(n+1)*G;e++)for(let t=i*G;t<(i+1)*G;t++){let[n,r,i,a]=[l(t,e),l(t+1,e),l(t,e+1),l(t+1,e+1)];(t+e)%2==0?(u(n,i,a),u(n,a,r)):(u(n,i,r),u(r,i,a))}return n}var Te=[`study`,`lagoon`,`dusk`],Ee={study:{sun:[-.5185,.7259,.4518],sunlight:[3.3,3,2.6],sky:[.5,.52,.56],floor:[.19,.155,.13],rim:[.5,.52,.58],exposure:1,swallow:[7.5,2.3,1.7],deep:[.004,.05,.068],mirror:[.62,.68,.74],foam:[.74,.79,.8],swell:.011,rough:.5,glitter:.8,lace:.75,grass:[.112,.136,.047],grass2:[.05,.073,.027],sand:[.44,.32,.18],rock:[.2,.185,.17],snow:[.72,.73,.74],floorStone:[.225,.195,.16],stone:[.4,.365,.31],leaf:[.06,.105,.028],darkLeaf:[.027,.06,.022],timber:[.26,.13,.058],squares:1,white:[.78,.54,.3],white2:[.5,.28,.115],black:[.024,.011,.0068],black2:[.0072,.0044,.0035],whiteCloth:[.72,.65,.52],blackCloth:[.05,.043,.046],whiteRoof:[.055,.12,.26],blackRoof:[.25,.025,.018],frame:[.05,.022,.0115],frame2:[.018,.0085,.0055],inlay:[.62,.42,.16],table:[.034,.042,.04],table2:[.009,.012,.012],cloud:[.78,.77,.75],cloudShade:[.27,.29,.33],lamps:0},lagoon:{sun:[-.42,.82,.39],sunlight:[3.5,3.25,2.8],sky:[.42,.56,.74],floor:[.24,.225,.19],rim:[.4,.5,.62],exposure:.74,swallow:[5.2,.75,.42],deep:[.002,.15,.24],mirror:[.6,.82,1],foam:[.95,.98,1],swell:.014,rough:.62,glitter:1.2,lace:1,grass:[.165,.265,.045],grass2:[.078,.162,.027],sand:[.66,.5,.29],rock:[.36,.33,.3],snow:[.86,.89,.92],floorStone:[.4,.335,.26],stone:[.66,.6,.5],leaf:[.11,.27,.035],darkLeaf:[.05,.16,.035],timber:[.42,.22,.095],squares:1.05,white:[.88,.68,.43],white2:[.62,.41,.21],black:[.07,.022,.01],black2:[.024,.008,.005],whiteCloth:[.9,.87,.8],blackCloth:[.26,.022,.02],whiteRoof:[.05,.22,.42],blackRoof:[.42,.05,.025],frame:[.4,.23,.105],frame2:[.24,.12,.05],inlay:[.95,.88,.72],table:[.21,.3,.33],table2:[.075,.15,.19],cloud:[1,1,1],cloudShade:[.42,.55,.68],lamps:0},dusk:{sun:[-.76,.44,-.34],sunlight:[4.6,2.35,.95],sky:[.21,.24,.45],floor:[.12,.08,.1],rim:[.22,.3,.62],exposure:1.05,swallow:[6,2.6,1.3],deep:[.008,.022,.07],mirror:[.95,.42,.26],foam:[.78,.66,.68],swell:.017,rough:.8,glitter:2,lace:.85,grass:[.105,.12,.055],grass2:[.055,.069,.042],sand:[.41,.27,.17],rock:[.19,.155,.17],snow:[.66,.6,.66],floorStone:[.27,.225,.21],stone:[.36,.295,.28],leaf:[.085,.11,.035],darkLeaf:[.035,.06,.035],timber:[.23,.108,.055],squares:1.1,white:[.83,.72,.56],white2:[.68,.54,.38],black:[.012,.011,.017],black2:[.0045,.0042,.0075],whiteCloth:[.8,.7,.56],blackCloth:[.085,.02,.05],whiteRoof:[.07,.08,.27],blackRoof:[.26,.03,.05],frame:[.026,.018,.02],frame2:[.01,.0072,.0095],inlay:[.85,.52,.17],table:[.026,.0165,.034],table2:[.0055,.0055,.014],cloud:[1,.66,.5],cloudShade:[.17,.155,.29],lamps:1}};function De(e,t,n){let r=(e,t)=>e+(t-e)*n;return Object.fromEntries(Object.keys(e).map(n=>{let[i,a]=[e[n],t[n]];return[n,typeof i==`number`?r(i,a):i.map((e,t)=>r(e,a[t]??0))]}))}function Oe(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var K=(e,t)=>(e%t+t)%t;function*q(e,t,n,r){let i=n?t:1,a=Array.from({length:t*t*i},()=>[r(),r(),n?r():0]),o=new Float32Array(e*e*(n?e:1)),s=[-1,0,1];for(let r=0;r<(n?e:1);r++)for(let c=0;c<e;c++){for(let l=0;l<e;l++){let[u,d,f]=[l/e*t,c/e*t,n?r/e*t:0],[p,m,h]=[Math.floor(u),Math.floor(d),Math.floor(f)],g=9;for(let e of n?s:[0])for(let n of s)for(let r of s){let o=a[(K(h+e,i)*t+K(m+n,t))*t+K(p+r,t)],s=(p+r+o[0]-u)**2+(m+n+o[1]-d)**2+(h+e+o[2]-f)**2;s<g&&(g=s)}o[(r*e+c)*e+l]=Math.min(1,Math.sqrt(g))}yield}return o}function*ke(){let e=Oe(7),t=Array.from({length:44},()=>{let t=2+17*e()**1.6,n=(e()+e()+e()-1.5)*2.1+.6,[r,i]=[Math.round(t*Math.cos(n)),Math.round(t*Math.sin(n))];return{kx:r,ky:i,high:1/Math.max(1,Math.hypot(r,i))**1.15,at:e()*2*Math.PI}}).filter(({kx:e,ky:t})=>e!==0||t!==0),n=65536,[r,i,a]=[new Float32Array(n),new Float32Array(n),new Float32Array(n)];for(let{kx:e,ky:n,high:o,at:s}of t){let t=(e,t)=>Array.from({length:256},(n,r)=>{let i=2*Math.PI*e*r/256+t;return[Math.sin(i),Math.cos(i)]}),[c,l]=[t(e,s),t(n,0)];for(let t=0;t<256;t++){let[s,u]=l[t];for(let l=0;l<256;l++){let[d,f]=c[l],p=t*256+l,m=o*(f*u-d*s);r[p]=(r[p]??0)+o*(d*u+f*s),i[p]=(i[p]??0)+e*m,a[p]=(a[p]??0)+n*m}}yield}let[o,s]=[yield*q(256,9,!1,e),yield*q(256,21,!1,e)],c=e=>Math.sqrt(e.reduce((e,t)=>e+t*t,0)/n),[l,u]=[c(r)*6,Math.max(c(i),c(a))*6],d=new Uint8Array(n*4),f=e=>Math.min(255,Math.max(0,Math.round(e*255)));for(let e=0;e<n;e++)d[e*4]=f(.5+(i[e]??0)/u),d[e*4+1]=f(.5+(a[e]??0)/u),d[e*4+2]=f(.5+(r[e]??0)/l),d[e*4+3]=f(.62*(o[e]??0)+.42*(s[e]??0));return d}var Ae=()=>R(ke());function je(){let e=Oe(11),t=[4,8,14].map(t=>R(q(40,t,!0,e))),n=new Uint8Array(40**3);for(let e=0;e<n.length;e++){let[r=0,i=0,a=0]=t.map(t=>1-(t[e]??0));n[e]=Math.min(255,Math.max(0,Math.round((r*.6+i*.28+a*.14)*255)))}return n}async function Me(e){let t=Uint8Array.from(atob(e),e=>e.charCodeAt(0)),n=new Blob([t]).stream().pipeThrough(new DecompressionStream(`deflate-raw`));return new Uint8Array(await new Response(n).arrayBuffer())}async function Ne(){let{props:t}=await e(async()=>{let{props:e}=await import(`./chess2-props-Cby_wjKw.js`);return{props:e}},[]),n=await Promise.all(Object.entries(t).map(async([e,{data:t,...n}])=>{let{points:r,normals:a,light:o,triangles:s}=i(n,await Me(t));return[e,{vertices:Array.from(o,(e,t)=>{let n=Math.floor(e/2+.02);return{at:[r[t*3]??0,r[t*3+1]??0,r[t*3+2]??0],up:[a[t*3]??0,a[t*3+1]??0,a[t*3+2]??0],light:e-2*n,stuff:n}}),triangles:[...s]}]}));return new Map(n)}var[Pe,Fe]=[2.1,.3],[Ie,Le]=[950,2100],Re=105,J=e=>e*e*(3-2*e);function ze(e,t){let n=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)},r=new Float32Array(t);for(let i=0;i<t;i++){let t=t=>{let[r,a]=[i%e/8*t,Math.floor(i/e)/8*t],[o,s]=[Math.floor(r),Math.floor(a)],[c,l]=[J(r-o),J(a-s)],u=e=>n(o,e)*(1-c)+n(o+1,e)*c;return u(s)*(1-l)+u(s+1)*l};r[i]=.65*t(1.3)+.35*t(2.9)}return r}function Be(e,t){let[n,r,i]=[e*t,e*8,e*t*8*8],a=new Uint8Array(i*4),[o,s,c]=[new Float32Array(i),new Float32Array(i),new Float32Array(i)],l=new Float64Array(i),[u,d]=[new Float32Array(i),new Float32Array(i)],f=ze(r,i),p=new Float32Array(n).fill(-1),m=[],h=new Uint8Array(i),g=(e,t,n,r)=>{a[e*4]=Math.round(Math.min(255,t*200)),a[e*4+1]=Math.round(255*n),a[e*4+2]=Math.round(128+127*r*(u[e]??0)),a[e*4+3]=Math.round(128+127*r*(d[e]??0))},_=e=>{o[e]=c[e]??0,h[e]=0,g(e,o[e]??0,0,0)},v=(e,t,n,r)=>{let[i,a,o]=[1/0,0,0];for(let{places:n,pace:s=Re}of r)for(let r of n){let n=Math.hypot(e-r.x,t-r.z),c=r.at+Math.max(0,n-.6)*s;c<i&&([i,a,o]=[c,(e-r.x)/(n||1),(t-r.z)/(n||1)])}return i===1/0?[n,0,0]:[i,a,o]},y=(e,t,n,r,i)=>{for(let n of i){let r=Math.hypot(e-n.x,t-n.z);if(r<6)return[n.at+250+Math.max(0,5-r)*130,(e-n.x)/(r||1),(t-n.z)/(r||1)]}let[a,o,s]=[n,0,0];for(let{places:n}of r){let[r,i]=[6,-1];for(let a of n){let n=Math.hypot(e-a.x,t-a.z);n<r&&([r,i]=[n,a.at+200])}let c=n.at(-1);if(!c||i<=a)continue;let l=Math.hypot(e-c.x,t-c.z)||1;[a,o,s]=[i,(e-c.x)/l,(t-c.z)/l]}return[a,o,s]};return{data:a,settle(i,a,g=[],_=[]){let b=(n,r)=>i[Math.min(t-1,Math.max(0,r))*e+Math.min(e-1,Math.max(0,n))]??0,x=(n,r)=>p[Math.min(t-1,Math.max(0,r))*e+Math.min(e-1,Math.max(0,n))]??0;for(let p=0;p<n;p++){let[n,S]=[p%e,Math.floor(p/e)],C=[],[w,T]=[!0,!1];for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let r=b(n+t,S+e);C.push([t,e,r]),r!==i[p]&&(w=!1),r!==x(n+t,S+e)&&(T=!0)}if(T)for(let b=0;b<64;b++){let[x,T]=[(b%8+.5)/8,(Math.floor(b/8)+.5)/8],E=i[p]??0,D=(S*8+Math.floor(b/8))*r+n*8+b%8;if(!w)for(let[e,t,n]of C)E=Math.min(E,n+Pe*Math.max(0,Math.hypot(Math.max(e-x,0,x-e-1),Math.max(t-T,0,T-t-1))-Fe*(f[D]??0)));if(E=Math.fround(E),c[D]===E)continue;c[D]=E,s[D]=o[D]??0;let[O,k]=[n+x-e/2,S+T-t/2],A=E<(o[D]??0),[j,ee,M]=A?v(O,k,a,g):y(O,k,a,g,_);l[D]=j+(f[D]??0)*(A?170:420),u[D]=ee,d[D]=M,h[D]||m.push(D),h[D]=1}}p.set(i)},blow(e){if(m.length===0)return!1;let t=!1;return m=m.filter(n=>{let[r,i]=[s[n]??0,c[n]??0],a=i<r,u=(e-(l[n]??0))/(a?Ie:Le);if(u<=0)return!0;if(t=!0,u>=1)return _(n),!1;let d=4*u*(1-u)*Math.sqrt(Math.abs(i-r))*(a?1:.6),f=r+(i-r)*J(u),p=a?.26*r*J(Math.min(1,u*5))*(1-J(Math.min(1,u*2))):0,m=a?i>.05?4*u*(1-u):1-(1-u)*(1-u):1-J(u);return o[n]=f+p,g(n,f+p,d,m),!0}),t},jump(){for(let e of m)_(e);m=[]},get moves(){return m.length>0},at:t=>{let n=(Math.floor(t/e)*8+4)*r+t%e*8+4;return o[n]??0}}}var Y={last:1,chosen:2,target:4,prize:8,use:16,maybe:32,crown:64,foe:128,danger:256,arms:512,spot:1024,grip:2048},X={walking:4,hulls:6},Z=e=>Number.isInteger(e)?`${e}.`:String(e),Ve=`
uniform vec3 eye, sun, sunlight, sky, floor_, rim, mirror;
uniform float exposure, time;
uniform vec2 size;`,He=`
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
}`,Ue=.95,We=`
precision highp sampler3D;
/** How much fog lies on every place; of haze also how torn it is, and how far it has been pushed. */
uniform sampler2D veil;
uniform sampler3D billow;
/** The colour of the haze, as the screen shows it; the last number is 0 when there are thick clouds instead. */
uniform vec4 haze;
/** How thick, 1 at rest, how torn, and the push, in cells. */
vec4 hazeAt(vec2 p) {
  vec4 v = textureLod(veil, p / size + .5, 0.);
  return vec4(v.r * ${Z(255/200)}, v.g, (v.ba * 255. - 128.) / 127. * 1.1);
}
/** Lumps of about half a cell, around .5. The cube of billows is cut askew, or one would see it repeat. */
float lumpOf(vec3 p, float fine) {
  float n = textureLod(billow, vec3(p.x * .23 + p.z * .11 + time * .008, p.y * .33 - time * .006, p.z * .21 - p.x * .13 + time * .005) * fine, 0.).r;
  return clamp((n - .487) * 2.2 + .5, 0., 1.);
}`,Q=`
${Ve}
${He}
${f}
${p}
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
${We}
/**
 * The land in the haze is paler. The haze has a depth: three looks on the way up to the eye, so its lumps shift against the
 * ground when the map moves, and its edge is a slope. It lies low: summits stand out of it. clear is how much of it a mark drives away.
 */
vec3 misty(vec3 c, vec3 p, float clear) {
  if (haze.w < .5) return c;
  vec3 up = (eye - p) / max(eye.y - p.y, .5);
  float deep = max(${Z(Ue)} - p.y, .1), sum = 0., pale = 0.;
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
}`,Ge=`
uniform float swell;
/** The slow swell of the sea; show.ts has the same for the ships. */
float swellAt(vec2 p) {
  return swell * (sin(p.x * 2.1 + p.y * 1.3 + time * 1.1) + sin(p.y * 2.4 - p.x * 1.2 + time * 1.4) + .6 * sin(p.x * 3.7 + p.y * .6 - time * 1.9));
}`,$=`
uniform sampler2D ground, cells;
/** Height, light, the way to the coast (more than 0 on land), the way to the nearest foam. */
vec4 groundAt(vec2 p) { return textureLod(ground, p / size + .5, 0.); }
/** What the cell is, how wide the foot is that stands there, its marks, how burnt it is. */
vec4 cellAt(vec2 p) {
  return texelFetch(cells, ivec2(clamp(floor(p + size * .5), vec2(0), size - 1.)), 0);
}`,Ke=`
/** So much of the haze is driven away where something is marked. */
const float CLEAR = .55;
uniform vec3 walking[${X.walking}];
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
  if ((marks & ${Y.foe}) != 0) base = mix(base, vec3(.62, .05, .03) * bright, .3 + .4 * smoothstep(.36, .5, edge));
  if ((marks & ${Y.arms}) != 0) base = mix(base, vec3(.42, .02, .1) * bright, .22 + .55 * smoothstep(.36, .5, edge));
  if ((marks & ${Y.spot}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .8 * smoothstep(fine, -fine, abs(edge - .455) - .018));
  if ((marks & ${Y.last}) != 0) base = mix(base, vec3(.72, .47, .1) * bright, .16 + .5 * smoothstep(.3, .5, edge));
  if ((marks & ${Y.chosen}) != 0) base = mix(base, vec3(.95, .62, .12) * bright, .3 + .6 * smoothstep(fine, -fine, abs(edge - .455) - .022));
  if ((marks & ${Y.target}) != 0) base = disc(base, far, wide, fine, vec3(.05, .3, .09), bright);
  if ((marks & ${Y.use}) != 0) base = disc(base, far, wide * 1.15, fine, vec3(.9, .3, .02), bright);
  if ((marks & ${Y.maybe}) != 0) base = mix(base, vec3(.95, .93, .82) * bright, .9 * smoothstep(fine, -fine, abs(far - wide * 1.2) - band * .8));
  if ((marks & ${Y.crown}) != 0) base = disc(base, far * (1. - .24 * cos(5. * atan(q.x, -q.y))), wide * 1.35, fine, vec3(.95, .6, .1), bright);
  if ((marks & ${Y.prize}) != 0) base = mix(base, vec3(.85, .06, .03) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${Y.grip}) != 0) base = mix(base, vec3(.95, .36, .02) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - band));
  if ((marks & ${Y.danger}) != 0) {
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
  for (int i = 0; i < ${X.walking}; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 12.));
  return 1. - .6 * shade;
}`,qe=`${d}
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
  if (stuff == ${m.flesh} || stuff == ${m.pale}) {
    // An arm of the kraken gropes about, its tip most of all.
    float free_ = lean.w * p.y * p.y;
    p.x += free_ * .16 * sin(time * 1.5 + seed + p.y * 2.4);
    p.z += free_ * .12 * sin(time * 1.1 + seed * 1.7 + p.y * 1.9);
  } else if (lean.w > 0.) {
    // The trunk bends a little, the leaves tremble.
    float gust = .6 + .4 * sin(time * .53 + spot.x * .5);
    p.xz += lean.w * p.y * p.y * gust * vec2(.16 + .1 * sin(time * 1.5 + seed), .07 * sin(time * 1.15 + seed * 2.));
    if (stuff == ${m.leaf} || stuff == ${m.darkLeaf}) p += lean.w * .012 * sin(time * 3.1 + at.zxy * 24. + seed);
  }
  if (stuff == ${m.cloth} || stuff == ${m.blackCloth}) {
    p += up * spot.w * .035 * (sin(time * 2.6 + at.y * 9. + at.x * 7. + seed) + .5 * sin(time * 4.3 + at.y * 15. - at.x * 11.));
  }
  facing = tipped(turn * up, lean.xy);
  place = tipped(turn * p, lean.xy) + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`,Je=`${d}
in vec3 wood;
in float gone;
${f}
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
}`,Ye=`${d}
in vec3 wood, place, facing, straight;
in float open, gone;
flat in int stuff;
flat in vec4 own, extra;
flat in vec2 turned;
${Q}
${$}
${Ke}
uniform vec3 white, white2, black, black2, whiteCloth, blackCloth, whiteRoof, blackRoof, rock, snow, stone, leaf, darkLeaf, timber, grass;
out vec4 colour;
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
  vec3 n = normalize(facing), v = normalize(eye - place);
  bool light = own.y > .5 && own.y < 1.5, nobody = own.y > 1.5;
  float rough, glow = 0.;
  Surface s = Surface(vec3(.5), n, 0., 0., 0.);
  if (stuff == ${m.piece} || stuff == ${m.inlay} || stuff == ${m.mitre}) {
    float grain = plank(wood, rough);
    s.gloss = 1. - .3 * rough;
    if (nobody) s.base = mix(vec3(.17, .013, .011), vec3(.045, .005, .005), grain);
    else if (!light) s.base = mix(black, black2, grain);
    else {
      // Pale wood in the sun shows its stripes and not its shape. So the stripes are quiet, the folds are stained as on an
      // old piece, and what turns away from the eye is darker: one part stands out from the next, and all from the meadow.
      float fold = smoothstep(.35, .95, open), turned_ = 1. - max(dot(n, v), 0.);
      s.base = mix(white, white2, .12 + .5 * grain) * .5 * mix(vec3(.3, .2, .13), vec3(1), fold) * (1. - .55 * turned_ * turned_);
      float dark = stuff == ${m.inlay} ? 1. : 0.;
      // The cleft of the bishop: a slanted slab, see piece3d/pieces.ts.
      if (stuff == ${m.mitre}) dark = smoothstep(.078, .066, abs(dot(wood.xy - vec2(0, 1.13), vec2(.7776, -.6288)))) * smoothstep(-.05, -.03, dot(wood.xy - vec2(0, 1.13), vec2(.6288, .7776)));
      s.base = mix(s.base, mix(vec3(.085, .03, .013), vec3(.03, .011, .006), grain), dark);
    }
    s.base *= 1. - .14 * rough;
  } else if (stuff <= ${m.darkWood} || stuff == ${m.bark}) {
    // Planks: fine fibres along the thing, and every one a little different.
    vec3 q = wood * 9.;
    float fibre = noise(q * vec3(9., 2.2, 1.6) + own.z * 9.) * .6 + noise(q * vec3(22., 5., 4.)) * .4;
    s.base = timber * (stuff == ${m.lightWood} ? 1.55 : stuff == ${m.wood} ? 1. : .5) * (.72 + .56 * fibre);
    if (stuff == ${m.bark}) s.base = timber * vec3(.62, .66, .72) * (.55 + .8 * noise(wood * vec3(30., 9., 30.)));
    else s.gloss = .22;
  } else if (stuff == ${m.cloth}) {
    s.base = (light ? whiteCloth : nobody ? vec3(.021, .019, .022) : blackCloth) * (.86 + .2 * noise(wood * vec3(26., 70., 26.)));
    s.through = .8;
  } else if (stuff == ${m.blackCloth}) {
    s.base = (nobody ? vec3(.021, .019, .022) : blackCloth) * (.8 + .4 * noise(wood * 50.));
    s.through = .4;
  } else if (stuff == ${m.stone}) {
    // Blocks of stone with joints, each with a tone of its own.
    vec3 q = wood * vec3(1, 1, 1) * 13.;
    float row = floor(q.y * .9);
    vec2 cell = vec2(floor((abs(straight.x) > abs(straight.z) ? q.z : q.x) * .55 + mod(row, 2.) * .5), row);
    s.base = stone * (light ? vec3(1) : vec3(.42, .4, .45)) * (.8 + .28 * hash(vec3(cell, 3.)) + .22 * (noise(wood * 45.) - .5));
    s.gloss = .06;
  } else if (stuff == ${m.rock}) {
    s.base = rock * (.68 + .7 * noise(wood * 11. + own.z * 7.)) * (.9 + .25 * noise(wood * 38.));
    s.base = mix(s.base, grass * .9, .65 * smoothstep(.72, .95, n.y + .25 * (noise(wood * 17.) - .5)));
  } else if (stuff == ${m.iron}) {
    s.base = vec3(.2, .205, .22) * (.7 + .5 * noise(wood * 30.));
    s.gloss = .5;
    s.metal = .55;
  } else if (stuff == ${m.gold}) {
    s.base = vec3(.95, .6, .19);
    s.gloss = .8;
    s.metal = .9;
  } else if (stuff == ${m.leaf} || stuff == ${m.darkLeaf}) {
    vec3 tone = stuff == ${m.leaf} ? leaf : darkLeaf;
    float luck = noise(wood * 6. + own.z * 31.);
    s.base = tone * mix(vec3(.72, .8, .8), vec3(1.42, 1.24, .95), luck) * (.86 + .28 * own.z);
    s.through = .75;
    s.gloss = .1;
  } else if (stuff == ${m.roof}) {
    float tile = fract(wood.y * 34. + .3 * noise(wood * 60.));
    s.base = (light ? whiteRoof : blackRoof) * (.7 + .45 * tile) * (.85 + .3 * noise(wood * 40.));
    s.gloss = .3;
  } else if (stuff == ${m.flower}) {
    s.base = mix(vec3(.75, .16, .1), vec3(.85, .66, .16), step(.5, own.z));
    s.through = .6;
  } else if (stuff == ${m.ice}) {
    s.base = vec3(.42, .66, .82) * (.8 + .4 * noise(wood * 12.));
    s.through = .9;
    s.gloss = .9;
  } else if (stuff == ${m.flesh}) {
    // The skin of the kraken: wet, with pale spots.
    float spots = smoothstep(.55, .85, noise(wood * 15. + own.z * 5.));
    s.base = mix(vec3(.045, .006, .02), vec3(.1, .014, .035), noise(wood * 5.)) * (.7 + .6 * noise(wood * 34.));
    s.base = mix(s.base, vec3(.2, .06, .06), .6 * spots);
    s.gloss = .8;
    s.through = .12;
  } else if (stuff == ${m.pale}) {
    s.base = vec3(.36, .19, .17) * (.8 + .3 * noise(wood * 40.));
    s.gloss = .6;
  } else if (stuff == ${m.coal}) {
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
}`,Xe=`${d}
in vec2 corner;
uniform mat4 camera;
uniform vec2 size;
${$}
out vec3 place;
void main() {
  // Under water nothing is seen of it: the water draws its bed itself.
  place = vec3(corner.x, max(groundAt(corner).x, ${Z(B-.06)}), corner.y);
  gl_Position = camera * vec4(place, 1);
}`,Ze=`${d}
in vec3 place;
${Q}
${$}
${Ke}
uniform vec3 grass, grass2, sand, rock, floorStone;
uniform float squares;
out vec4 colour;
void main() {
  vec2 p = place.xz, e = vec2(.03, 0);
  vec4 here = groundAt(p), cell = cellAt(p);
  if (here.x < ${Z(B-.055)}) discard;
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
  if (kind == ${z.island}) dry *= .55 * smoothstep(.3, .5, wide + here.z);
  base = mix(beach, base, dry);
  // Wet sand is darker.
  base *= mix(.52, 1., smoothstep(${Z(B)}, ${Z(B*.45)}, here.x + .01 * small));
  float bump = .25;
  if (kind == ${z.castle}) {
    vec2 tile = fract(q * 3. + .5) - .5;
    vec2 number = floor(q * 3. + .5) + at * 3.;
    float joint = smoothstep(.5, .455, max(abs(tile.x), abs(tile.y)));
    vec3 paved = floorStone * mix(1.12, .62, even) * (.86 + .24 * hash(vec3(number, 5.)) + .16 * (small - .5)) * mix(.5, 1., joint);
    base = mix(base, paved, smoothstep(.02, .06, here.z));
    bump = .1;
  } else if (kind == ${z.mountain}) base = mix(base, rock * (.6 + .6 * small), .75 * smoothstep(.0, .12, here.z));
  base = mix(base, vec3(.02, .016, .013) * (.6 + small), cell.w * smoothstep(.55, .28, length(q) + .3 * (small - .5)));
  // The lines between the cells.
  float line = smoothstep(fine + .012, .004, .5 - max(abs(q.x), abs(q.y)));
  base *= 1. - .28 * line;
  base = walled(marked(base, p, int(cell.z + .5), 1.), p, 1.);
  n = normalize(n + bump * vec3(noise(vec3(p * 38., 7.)) - .5, 0, noise(vec3(p * 38., 9.)) - .5));
  float seen = lit(place + vec3(0, .012, 0), .0042);
  Surface s = Surface(base, n, 0., 0., 0.);
  colour = vec4(misty(shown(shine(s, normalize(eye - place), here.y * beside(p, cell.y), seen)), place, cell.z > .5 ? CLEAR : 0.), 1);
}`,Qe=`${d}
in vec2 corner;
uniform mat4 camera;
uniform float time;
uniform vec2 size;
${Ge}
out vec3 place;
void main() {
  vec2 rim = smoothstep(vec2(0), vec2(.35), size * .5 - abs(corner));
  place = vec3(corner.x, ${Z(B)} + swellAt(corner) * rim.x * rim.y, corner.y);
  gl_Position = camera * vec4(place, 1);
}`,$e=`${d}
in vec3 place;
${Q}
${$}
${Ke}
uniform sampler2D ripple;
uniform vec3 swallow, deep, foam, sand, rock;
uniform float rough, glitter, lace, squares;
/** Ships: the place, and the way they look, as long as they are. */
uniform vec4 hulls[${X.hulls}];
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
  float down = max(${Z(B)} - here.x, 0.);
  vec3 into = refract(-v, n, .75);
  vec2 bed = p + into.xz / max(-into.y, .3) * down;
  vec4 below = groundAt(bed);
  down = max(${Z(B)} - below.x, 0.);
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
  for (int i = 0; i < ${X.hulls}; i++) {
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
}`,et=`${d}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`,tt=`${d}
in vec3 place, facing;
${Q}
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
  float open = place.y < ${Z(B+.03)} && over < .02 ? .5 : 1.;
  colour = vec4(shown(shine(s, v, open, seen)), 1);
}`,nt=`${d}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 1, 1);
}`,rt=`${d}
in vec2 at;
${Q}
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
}`,it=1.02,at=.34,ot=`${d}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 0, 1);
}`,st=`
uniform sampler2D depths;
/** The nearest and the farthest distance that is drawn. */
uniform vec2 range;
float farAt(vec2 uv) {
  float z = 2. * textureLod(depths, uv, 0.).r - 1.;
  return 2. * range.x * range.y / (range.y + range.x - z * (range.y - range.x));
}`,ct=`${d}
in vec2 at;
${Ve}
${st}
${We}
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
  float middle = ${Z(1.36/2)}, half_ = ${Z(.6799999999999999/2)};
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
  vec3 low = vec3(-size.x * .5, haze.w > .5 && rolls < .5 ? ${Z(at)} : ${Z(B-.02)}, -size.y * .5), high = vec3(size.x * .5, ${Z(it)}, size.y * .5);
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
}`,lt=`${d}
in vec2 at;
${st}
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
}`,ut=`${d}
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
}`,dt=`${d}
in vec2 at;
flat in vec4 own;
out vec4 colour;
void main() {
  float far = length(at);
  float hides = own.a * smoothstep(1., .25, far);
  if (hides < .004) discard;
  colour = vec4(own.rgb * (1. - .25 * (at.x - at.y) * .5) * hides, hides);
}`;export{Se as A,P as B,ke as C,z as D,De as E,we as F,x as G,j as H,W as I,m as J,y as K,me as L,V as M,ve as N,B as O,ye as P,M as R,Ae as S,Te as T,C as U,fe as V,b as W,Qe as _,Xe as a,Ne as b,dt as c,rt as d,nt as f,$e as g,Je as h,Ze as i,Ce as j,be as k,ut as l,qe as m,tt as n,Y as o,Ye as p,S as q,et as r,X as s,ct as t,ot as u,lt as v,Ee as w,je as x,Be as y,ee as z};