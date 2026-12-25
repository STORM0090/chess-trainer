import{i as e,r as t,t as n}from"./hooks-CDo_0mB8.js";import{n as r,t as i}from"./jsxRuntime-Dhol8tpt.js";import{n as a}from"./router-eVwIzIsb.js";import{t as o}from"./Choice-DORCZEBt.js";import{a as s,d as c,f as l,i as u,l as d,o as f,r as p,s as m,t as h}from"./camera-CarZ4qtx.js";import{a as g,c as _,i as v,l as y,m as b,n as ee,o as x,p as S,r as C,s as w,t as T,u as E}from"./pieces-53BgdOHW.js";import{t as te}from"./watch-size-Cf-09l7e.js";import{c as D,d as ne,f as re,h as ie,i as O,m as ae,o as oe,p as k,r as se,s as ce}from"./renderer-BoX0UIpU.js";import{t as le}from"./preload-helper-DP8Psk0L.js";var A={title:`Витрина 3D`,loading:`Расставляем фигуры…`,canvas:`Трёхмерный кусок морской карты с шахматными фигурами`,hint:`Один палец вращает, два приближают. Коснитесь фигуры, потом клетки.`,look:`Стиль`,looks:{study:`Кабинет`,lagoon:`Лагуна`,dusk:`Закат`},variations:`Вариации`,about:{bastion:`Бастион вместо ладьи: пока стоит, щит держит удар.`,thunderer:`Громобой вместо ладьи: стреляет навесом.`,petrel:`Буревестник вместо коня: иногда прыгает вдвое дальше.`,siren:`Сирена вместо коня: притягивает чужую фигуру.`,mockingbird:`Пересмешник вместо слона: умеет то же, что фигура рядом.`,frost:`Стужа вместо слона: замораживает на ход.`},play:`Показ`,stop:`Стоп`,fog:`Туман`,home:`Камера`,speed:`{frames} к/с, чёткость {dense}`,unsupported:`Этот браузер не показывает 3D.`,failed:`Картинка не собралась. Обновите страницу.`,toSea:`К морской карте`},j={piece:0,lightWood:1,wood:2,darkWood:3,cloth:4,stone:5,rock:6,iron:7,leaf:8,darkLeaf:9,roof:10,bark:11,flower:12,blackCloth:13,gold:14,mountain:15,ice:16},M=[`bastion`,`thunderer`,`petrel`,`siren`,`mockingbird`,`frost`],N={bastion:`r`,thunderer:`r`,petrel:`n`,siren:`n`,mockingbird:`b`,frost:`b`},{sin:ue,cos:de,PI:P,hypot:fe}=Math,F=({vertices:e,triangles:t},n)=>{let[r,i]=[de(n),ue(n)],a=([e,t,n])=>[e,r*t-i*n,i*t+r*n];return{vertices:e.map(e=>({...e,at:a(e.at),up:a(e.up)})),triangles:t}},pe=(e,t)=>S(F(S(e,P/2),t),-P/2),me=({vertices:e,triangles:t},n)=>({vertices:e.map(e=>{let t=e.up.map((e,t)=>e/n[t]),r=fe(...t)||1;return{...e,at:e.at.map((e,t)=>e*n[t]),up:t.map(e=>e/r)}}),triangles:t}),I=(e,t=20)=>w(e,t,.12),L=e=>y(j.gold,e);function R(e,t,n=0){let r={vertices:[],triangles:[]},i=(e,t,n)=>[t*de(e*P/3),n,t*ue(e*P/3)],a=(...e)=>{let[n,i,a]=e,[o,s]=[C(i,n,-1),C(a,n,-1)],c=[o[1]*s[2]-o[2]*s[1],o[2]*s[0]-o[0]*s[2],o[0]*s[1]-o[1]*s[0]],l=fe(...c)||1,u=r.vertices.length;for(let n of e)r.vertices.push({at:n,up:[c[0]/l,c[1]/l,c[2]/l],light:.55+.45*Math.min(1,n[1]/t+.3)});for(let t=1;t+1<e.length;t++)r.triangles.push(u,u+t,u+t+1)},o=t*.62;for(let n=0;n<6;n++)a(i(n,e*.7,0),i(n,e,o),i(n+1,e,o),i(n+1,e*.7,0)),a(i(n,e,o),[0,t,0],i(n+1,e,o));return F(r,n)}function he(e,t,n){let r=e.vertices.slice(),i=new Map,a=e.triangles.slice();for(let e=0;e<a.length;e+=3){let o=a.slice(e,e+3);o.some(e=>(r[e]?.at[1]??0)<t)||o.forEach((t,o)=>{let s=i.get(t)??r.push({...r[t],stuff:n})-1;i.set(t,s),a[e+o]=s})}return{vertices:r,triangles:a}}var ge=(e,t,n)=>Array.from({length:e},(r,i)=>S(n(i),t+i/e*2*P));function _e(){let e=L(g(`M.2 .21Q.1 .17 0 .235Q-.1 .17 -.2 .21C-.215 .02 -.16 -.16 0 -.28C.16 -.16 .215 .02 .2 .21`,[0,0],.03,.014)),t=g(`M.034 .034L.034 .15L-.034 .15L-.034 .034L-.125 .034L-.125 -.034L-.034 -.034L-.034 -.18L.034 -.18L.034 -.034L.125 -.034L.125 .034L.034 .034`,[0,0],.048,.01),n=E(F(x(e,t),-.07),[0,.6,.275]);return x(...ge(4,P/4,()=>n))}function ve(){let e=y(j.iron,I(`M0 -.12C.1 -.12 .17 -.06 .17 .02L.155 .42Q.155 .44 .175 .45L.19 .47L.19 .55Q.19 .57 .17 .57L.125 .57Q.115 .57 .115 .55L.105 .2L0 .2`,28)),t=[.07,.36].map(e=>L(I(`M.15 ${e-.03}L.178 ${e-.025}Q.19 ${e} .178 ${e+.025}L.15 ${e+.03}`,28))),n=L(g(`M.075 .25L-.115 -.045L-.02 -.045L-.075 -.25L.115 .05L.02 .05L.075 .25`,[0,0],.03,.01));return x(E(F(x(e,...t),-.62),[0,1.04,.06]),...ge(4,P/4,()=>E(F(n,-.07),[0,.59,.25])))}var z=(e,t,n,r)=>pe(g(`M${n*.5} 0C${n} ${e*.4} ${n*.9} ${e*.85} 0 ${e}C${-n*.9} ${e*.85} ${-n} ${e*.4} ${-n*.5} 0L${n*.5} 0`,[0,0],r,r*.5),t);function ye(){let e=[.62,.64,.58,.48,.36];return L(x(...e.map((e,t)=>E(z(e,.12+.33*t,.085,.018),[0,-.02*t,t%2*.008])),...e.slice(0,4).map((e,t)=>E(z(e*.55,.28+.33*t,.08,.034),[0,-.02*t,t%2*.008]))))}function be(){let e=I(`M0 0L.028 0L.034 .04L.024 .06L.03 .3C.036 .42 .07 .5 .155 .56Q.165 .575 .15 .58C.075 .53 .05 .46 .035 .38L0 .36`,26),t=I(`M.02 .2L.044 .205Q.052 .22 .044 .235L.02 .24`,20);return L(x(E(F(x(e,t),-1),[0,.99,-.3]),...[[1.33,.13,.2,.55],[1.16,.2,.24,1],[.97,.22,.24,1.3],[.79,.2,.2,1.55]].map(([e,t,n,r])=>E(S(z(n,r,.09,.02),P/2),[0,e,t]))))}function xe(){let e=F(me(I(v(0,.13),22),[.86,.9,1.5]),.35),t=E(I(v(0,.095),20),[0,.15,-.17]),n=E(F(I(`M0 0L.038 0L0 .13`,12),-1.75),[0,.145,-.24]),r=E(F(z(.32,0,.075,.02),1.25),[0,-.02,.12]),i=e=>E(S(z(.34,1.75,.095,.022),P/2+e*1.2),[e,.07,-.1]);return L(E(S(x(e,t,n,r,i(.115),i(-.115)),.95),[0,1.66,0]))}function Se(){return y(j.ice,x(E(R(.055,.32),[0,1.5,0]),...ge(9,.2,e=>E(R(.06,e%2==0?.42:.3,-.85),[0,.72,-.13]))))}var Ce={bastion:_e,thunderer:ve,petrel:()=>x(E(S(ye(),P/2+.55),[.12,.74,.06]),E(S(ye(),P/2-.55),[-.12,.74,.06])),siren:be,mockingbird:xe,frost:Se},we=new Map;function Te(e){let t=we.get(e);if(t)return t;let n=ee(N[e],`board`).then(t=>x(e===`frost`?he(t,.79,j.ice):t,Ce[e]()));return we.set(e,n),n.catch(()=>we.delete(e)),n}var B={sea:0,land:1,mountain:2,castle:3,bridge:4,island:5,wood:6},Ee={"~":0,".":1,"^":2,"#":3,"=":4,i:5,t:6},V=-.15,De=.17;function Oe(e){return{width:e[0]?.length??0,height:e.length,kinds:e.flatMap(e=>[...e].map(e=>Ee[e]??0))}}var ke=e=>e===B.sea||e===B.bridge,H=({width:e,height:t},n)=>[n%e+.5-e/2,Math.floor(n/e)+.5-t/2];function Ae({width:e,height:t},n,r){let[i,a]=[Math.floor(n+e/2),Math.floor(r+t/2)];return i<0||a<0||i>=e||a>=t?-1:a*e+i}var U=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},W=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function je(e,t){let[n,r]=[Math.floor(e),Math.floor(t)],[i,a]=[U(0,1,e-n),U(0,1,t-r)],o=W(n,r)*(1-i)+W(n+1,r)*i,s=W(n,r+1)*(1-i)+W(n+1,r+1)*i;return o*(1-a)+s*a}function Me(e,t,n){let r=1e9,i=Float32Array.from(e,e=>e?0:r),a=(e,t,n)=>{let a=Float64Array.from({length:n},(n,a)=>i[e+a*t]??r),o=new Int32Array(n),s=new Float64Array(n+1),c=0;[s[0],s[1]]=[-1/0,1/0];let l=(e,t)=>((a[e]??0)+e*e-(a[t]??0)-t*t)/(2*e-2*t);for(let e=1;e<n;e++){let t=l(e,o[c]??0);for(;t<=(s[c]??0);)t=l(e,o[--c]??0);o[++c]=e,[s[c],s[c+1]]=[t,1/0]}for(let r=0,c=0;r<n;r++){for(;(s[c+1]??0)<r;)c++;let n=o[c]??0;i[e+r*t]=(r-n)**2+(a[n]??0)}};for(let e=0;e<t;e++)a(e,t,n);for(let e=0;e<n;e++)a(e*t,1,t);return i.map(Math.sqrt)}function Ne(e,t=[]){let[n,r]=[e.width*32,e.height*32],i=n*r,a=(t,n)=>{let[r,i]=[Math.min(e.width-1,Math.max(0,Math.floor(t))),Math.min(e.height-1,Math.max(0,Math.floor(n)))];return+!ke(e.kinds[i*e.width+r]??0)},o=Array.from({length:16},(e,t)=>[Math.cos(t*Math.PI/8),Math.sin(t*Math.PI/8)]),s=new Uint8Array(i);for(let e=0;e<r;e++)for(let t=0;t<n;t++){let[r,i]=[(t+.5)/32,(e+.5)/32],[c,l]=[r+.11*(je(r*2.6,i*2.6)-.5),i+.11*(je(r*2.6+9,i*2.6+5)-.5)],u=2*a(c,l);for(let[e,t]of o)u+=a(c+.17*e,l+.17*t)+a(c+.34*e,l+.34*t);s[e*n+t]=+(u>15.4)}let[c,l]=[Me(s,n,r),Me(s.map(e=>1-e),n,r)],u=new Float32Array(i*4);for(let r=0;r<i;r++){let[i,a]=[(r%n+.5)/32,(Math.floor(r/n)+.5)/32],o=(s[r]?(l[r]??0)-.5:.5-(c[r]??0))/32,d=je(i*7,a*7)-.5,f=V*(1-U(-.015,De,o)),p=-.2-.62*U(0,1.5,-o)+.07*d*U(0,.3,-o),[m,h]=[i-e.width/2,a-e.height/2],[g,_]=[1,-o];for(let e of t){let t=Math.hypot(e.x-m,e.z-h)-e.radius;g*=1-e.shade*Math.exp(-Math.max(0,t)*11),e.foam&&(_=Math.min(_,t))}u.set([o>0?f+.012*d*U(0,.1,o)*(1-U(De,.3,o)):Math.min(p,V),g,o,_],r*4)}return{width:n,height:r,data:u}}var G=9;function Pe(e){let t={vertices:[],triangles:[]},n=(t,n)=>t>=0&&n>=0&&t<e.width&&n<e.height&&e.kinds[n*e.width+t]===B.mountain,r=[];for(let t=0;t<e.height;t++)for(let i=0;i<e.width;i++){if(!n(i,t))continue;let e=e=>W(i*5.3+e,t*7.7-e),a=(n,a,o,s)=>{r.push({x:i+.5+n,z:t+.5+a,high:o,steep:s,turn:e(r.length)*6.28})};a(.16*(e(1)-.5),.16*(e(2)-.5),.98+.34*e(3),2.35);let o=e(4)*6.28;a(.25*Math.cos(o),.25*Math.sin(o),.5+.22*e(5),2.6),a(-.27*Math.cos(o+.7),-.27*Math.sin(o+.7),.36+.2*e(6),2.5),n(i+1,t)&&a(.5,.1*(e(7)-.5),.72,2),n(i,t+1)&&a(.1*(e(8)-.5),.5,.72,2)}let i=(e,t)=>{let n=-.3;for(let i of r){let[r,a]=[e-i.x,t-i.z],o=Math.atan2(a,r)+i.turn,s=Math.hypot(r,a)*(1+.2*Math.sin(3*o)+.13*Math.sin(7*o+1));n=Math.max(n,i.high-i.steep*s)}return n+.09*(je(e*9,t*9)-.5)},a=new Map,o=(t,n)=>{let r=`${t} ${n}`,o=a.get(r);if(o)return o;let[s,c]=[(t+.62*(W(t,n)-.5))/G,(n+.62*(W(n,t+40)-.5))/G],l=[s-e.width/2,Math.max(-.08,i(s,c)),c-e.height/2];return a.set(r,l),l},s=(n,r,a)=>{if(Math.max(n[1],r[1],a[1])<=-.04)return;let[o,s]=[r,a].map(e=>[e[0]-n[0],e[1]-n[1],e[2]-n[2]]),c=[o[1]*s[2]-o[2]*s[1],o[2]*s[0]-o[0]*s[2],o[0]*s[1]-o[1]*s[0]],l=Math.hypot(...c)||1,u=c.map(e=>e/l),d=t.vertices.length;for(let o of[n,r,a]){let[n,r]=[o[0]+e.width/2,o[2]+e.height/2],a=[0,1,2,3,4,5].reduce((e,t)=>e+i(n+.17*Math.cos(t*1.047),r+.17*Math.sin(t*1.047)),0)/6,s=Math.min(1,Math.max(.25,.82+1.6*(o[1]-a-.1)))*(.62+.38*U(0,.35,o[1]));t.vertices.push({at:o,up:u,light:s,stuff:j.mountain})}t.triangles.push(d,d+1,d+2)};for(let t=0;t<e.height;t++)for(let r=0;r<e.width;r++)if(n(r,t))for(let e=t*G;e<(t+1)*G;e++)for(let t=r*G;t<(r+1)*G;t++){let[n,r,i,a]=[o(t,e),o(t+1,e),o(t,e+1),o(t+1,e+1)];(t+e)%2==0?(s(n,i,a),s(n,a,r)):(s(n,i,r),s(r,i,a))}return t}var K=Oe([`^^t..##.`,`^....##.`,`~.t.....`,`~~~=~~~~`,`~i~.~~~~`,`..t..~i~`,`##...~~~`,`##t.....`]),{width:q,height:Fe,kinds:J}=K,Ie=e=>e in N?N[e]:e,Le=e=>(Fe-Number(e[1]))*q+e.charCodeAt(0)-97,Y=(e,t,n,r)=>({id:e,white:t,sort:n,cell:Le(r)}),Re=[Y(1,!0,`k`,`a1`),Y(2,!0,`q`,`d2`),Y(3,!0,`r`,`b2`),Y(4,!0,`b`,`d1`),Y(5,!0,`n`,`e2`),Y(6,!0,`p`,`b3`),Y(7,!0,`p`,`d4`),Y(8,!0,`ship`,`f2`),Y(11,!1,`k`,`g8`),Y(12,!1,`q`,`f7`),Y(13,!1,`r`,`d8`),Y(14,!1,`b`,`e6`),Y(15,!1,`n`,`b7`),Y(16,!1,`p`,`e7`),Y(17,!1,`p`,`c7`),Y(18,!1,`ship`,`g4`)],ze=(e,t,n,r)=>n.map((n,i)=>Y(e+i,t,n,r[i])),[Be,Ve,He]=[[`r`,`bastion`,`thunderer`],[`n`,`petrel`,`siren`],[`b`,`mockingbird`,`frost`]],Ue={chess:Re,variations:[Y(1,!0,`k`,`a1`),...ze(20,!0,He??[],[`c3`,`d3`,`e3`]),...ze(23,!0,Ve??[],[`c2`,`d2`,`e2`]),...ze(26,!0,Be??[],[`d1`,`e1`,`f1`]),Y(8,!0,`ship`,`f2`),Y(11,!1,`k`,`g8`),...ze(30,!1,He??[],[`c6`,`d6`,`e6`]),...ze(33,!1,Ve??[],[`c7`,`d7`,`e7`]),...ze(36,!1,Be??[],[`c8`,`d8`,`e8`]),Y(18,!1,`ship`,`g4`)]},We=[`f8`,`g8`,`h8`,`f7`,`g7`,`h7`,`g6`,`h6`,`h5`],Ge=[{wait:500},{move:`d4`,to:`d5`},{move:`e6`,to:`d5`},{wait:500},{move:`e2`,to:`d4`},{move:`c7`,to:`c6`},{move:`d4`,to:`e6`},{clear:[`f8`,`f7`,`g7`,`g6`,`h5`]},{move:`f7`,to:`e6`},{wait:400},{move:`d2`,to:`d5`},{wait:400},{move:`d8`,to:`d5`},{wait:400},{move:`f2`,to:`f4`},{move:`b7`,to:`d8`},{move:`f4`,to:`g4`},{wait:2200}],Ke=e=>String.fromCharCode(97+e%q)+String(Fe-Math.floor(e/q)),qe=(e,t)=>{let n=J[e]??B.mountain;return t===`ship`?n===B.sea:n!==B.sea&&n!==B.mountain},Je=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]],Ye=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];function Xe(e,{sort:t,white:n,cell:r}){let i=Ie(t),[a,o]=[r%q,Math.floor(r/q)],s=(e,t)=>e<0||t<0||e>=q||t>=Fe?-1:t*q+e,c=t=>e.find(e=>e.cell===t),l=[],u=(e,r)=>{for(let[i,u]of e)for(let e=1;e<=r;e++){let r=s(a+i*e,o+u*e);if(r<0||!qe(r,t))break;let d=c(r);if(d&&d.white===n||l.push(r),d)break}};if(i===`n`)u(Ye,1);else if(i===`k`)u(Je,1);else if(i===`r`)u(Je.slice(0,4),8);else if(i===`b`)u(Je.slice(4),8);else if(i===`q`)u(Je,8);else if(i===`ship`)u(Je,4);else{let e=n?-1:1,r=s(a,o+e);r>=0&&qe(r,t)&&!c(r)&&l.push(r);for(let r of[-1,1]){let i=s(a+r,o+e),u=i<0?void 0:c(i);u&&u.white!==n&&qe(i,t)&&l.push(i)}}return l}var X=(e,t=0)=>{let n=Math.sin(e*91.7+t*47.3+3.1)*24634.6345;return n-Math.floor(n)};function Ze(){let e=[],t=[],n=[],r=(t,n,r,i={})=>{e.push({shape:t,x:n,y:0,z:r,size:1,turn:0,white:!0,seed:X(n,r),...i})},i=(e,n,r,i,a=!1)=>void t.push({x:e,z:n,radius:r,shade:i,foam:a}),a=e=>H(K,Le(e)),o=(e,t,a)=>{let[o,s]=[e+2,t+2],c=a?t:s,l=a?o:e,u=a?s:t;for(let n of[0,1]){r(n===+!!a?`gate`:`wall`,e+.5+n,c,{white:a,turn:a?0:Math.PI}),r(`wall`,l,t+.5+n,{white:a,turn:Math.PI/2});for(let t=0;t<4;t++)i(e+n+(t+.5)/4,c,.07,.4);for(let e=0;e<4;e++)i(l,t+n+(e+.5)/4,.07,.4)}let d=e+(a?1.5:.5);for(let e of[-.3,.3])n.push([d+e,.36,c+(a?-.14:.14)]);r(`spire`,l,c,{white:a,turn:.4}),r(`turret`,a?e+.1:o-.1,c,{white:a}),r(`turret`,l,a?u-.12:u+.12,{white:a}),i(l,c,.24,.5),i(a?e+.1:o-.1,c,.2,.5),i(l,a?u-.12:u+.12,.2,.5),r(`flag`,a?e+.1:o-.1,c,{white:a,y:.42,size:.8,turn:.5})};o(-4,2,!0),o(1,-4,!1);let s=[`pine`,`tree`,`pine2`,`tree2`];J.forEach((e,t)=>{let[n,a]=H(K,t);if(e===B.wood){for(let e=0;e<5;e++){let o=e/5*6.283+X(t,1)*6,[c,l]=[n+.41*Math.cos(o)+.05*(X(t,e)-.5),a+.41*Math.sin(o)+.05*(X(e,t)-.5)];r(s[Math.floor(X(t+e,7)*4)]??`pine`,c,l,{size:.58+.3*X(t,e+9),turn:6.28*X(e,t+3),bend:1}),i(c,l,.04,.42)}r(`bush`,n+.12,a-.42,{size:.7,bend:.6})}if(e===B.land)for(let e=0;e<5;e++){let[o,s]=[n-.46+.92*X(t,e+20),a-.46+.92*X(t,e+40)];if(Math.hypot(o-n,s-a)<.36||Qe(o,s))continue;let c=X(t,e+60);c<.62?r(`tuft`,o,s,{size:.42+.3*X(e,t),turn:6*c,bend:2}):c<.8?r(`flowers`,o,s,{size:.5,turn:9*c,bend:1.5}):(r(c<.9?`stone2`:`stone`,o,s,{size:.3+.3*X(e,t+5),turn:20*c}),i(o,s,.05,.3))}});let[c,l]=a(`b4`);r(`palm`,c-.27,l-.2,{size:.86,turn:2.2,bend:1.3}),r(`palm2`,c+.25,l-.27,{size:.8,turn:.4,bend:1.3}),r(`plant`,c-.3,l+.14,{size:.55,bend:1.5}),r(`barrel`,c+.3,l+.2,{turn:1}),r(`chest`,c+.02,l+.05,{turn:.5,size:.8});for(let[e,t]of[[c-.27,l-.2],[c+.25,l-.27],[c+.3,l+.2]])i(e,t,.05,.4);i(c+.02,l+.05,.13,.45);let[u,d]=a(`g3`);r(`palm2`,u+.12,d-.16,{size:.9,turn:2.8,bend:1.3}),r(`palm`,u-.2,d+.02,{size:.7,turn:5,bend:1.3}),r(`stone3`,u+.24,d+.2,{size:.5,turn:1}),r(`plant`,u,d+.25,{size:.5,bend:1.5});for(let[e,t]of[[u+.12,d-.16],[u-.2,d+.02],[u+.24,d+.2]])i(e,t,.05,.4);for(let[e,t,n,o,s]of[[`c5`,.1,.22,`crag`,.75],[`h4`,.2,.1,`crag2`,.9],[`a5`,-.2,-.1,`crag2`,.7],[`f5`,.3,-.25,`crag`,.5],[`e4`,.28,.3,`crag2`,.45]]){let[c,l]=a(e);r(o,c+t,l+n,{y:V-.05,size:s,turn:5*X(c,l)}),i(c+t,l+n,.3*s,.3,!0)}let[f,p]=a(`d5`);for(let e of[-.36,.36])r(`bridge`,f,p+e,{y:-.33,size:1,turn:0});let[m,h]=a(`g1`);return r(`dock`,m,h-.62,{y:-.24,turn:Math.PI/2,size:.8}),r(`crate`,m+.36,h-.05,{turn:.3}),r(`barrel`,m+.32,h+.22,{turn:1}),r(`cannon`,a(`h1`)[0],a(`h1`)[1]-.2,{turn:Math.PI,white:!0}),i(m+.36,h-.05,.08,.5),i(a(`h1`)[0],a(`h1`)[1]-.2,.14,.5),{things:e,posts:t,lamps:n}}function Qe(e,t){for(let n=0;n<8;n++){let[r,i]=[e+.3*Math.cos(n*.785),t+.3*Math.sin(n*.785)],[a,o]=[Math.floor(r+q/2),Math.floor(i+Fe/2)];if(!(a<0||o<0||a>=q||o>=Fe)&&ke(J[o*q+a]??0))return!0}return je(e*3,t*3)>.85}var $e=e=>{let t=J[e]??0;return t===B.sea?V:t===B.bridge?.02:0};function et(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var tt=(e,t)=>(e%t+t)%t;function nt(e,t,n,r){let i=n?t:1,a=Array.from({length:t*t*i},()=>[r(),r(),n?r():0]),o=new Float32Array(e*e*(n?e:1)),s=[-1,0,1];for(let r=0;r<(n?e:1);r++)for(let c=0;c<e;c++)for(let l=0;l<e;l++){let[u,d,f]=[l/e*t,c/e*t,n?r/e*t:0],[p,m,h]=[Math.floor(u),Math.floor(d),Math.floor(f)],g=9;for(let e of n?s:[0])for(let n of s)for(let r of s){let o=a[(tt(h+e,i)*t+tt(m+n,t))*t+tt(p+r,t)],s=(p+r+o[0]-u)**2+(m+n+o[1]-d)**2+(h+e+o[2]-f)**2;s<g&&(g=s)}o[(r*e+c)*e+l]=Math.min(1,Math.sqrt(g))}return o}function rt(){let e=et(7),t=Array.from({length:44},()=>{let t=2+17*e()**1.6,n=(e()+e()+e()-1.5)*2.1+.6,[r,i]=[Math.round(t*Math.cos(n)),Math.round(t*Math.sin(n))];return{kx:r,ky:i,high:1/Math.max(1,Math.hypot(r,i))**1.15,at:e()*2*Math.PI}}).filter(({kx:e,ky:t})=>e!==0||t!==0),n=65536,[r,i,a]=[new Float32Array(n),new Float32Array(n),new Float32Array(n)];for(let{kx:e,ky:n,high:o,at:s}of t){let t=(e,t)=>Array.from({length:256},(n,r)=>{let i=2*Math.PI*e*r/256+t;return[Math.sin(i),Math.cos(i)]}),[c,l]=[t(e,s),t(n,0)];for(let t=0;t<256;t++){let[s,u]=l[t];for(let l=0;l<256;l++){let[d,f]=c[l],p=t*256+l,m=o*(f*u-d*s);r[p]=(r[p]??0)+o*(d*u+f*s),i[p]=(i[p]??0)+e*m,a[p]=(a[p]??0)+n*m}}}let[o,s]=[nt(256,9,!1,e),nt(256,21,!1,e)],c=e=>Math.sqrt(e.reduce((e,t)=>e+t*t,0)/n),[l,u]=[c(r)*6,Math.max(c(i),c(a))*6],d=new Uint8Array(n*4),f=e=>Math.min(255,Math.max(0,Math.round(e*255)));for(let e=0;e<n;e++)d[e*4]=f(.5+(i[e]??0)/u),d[e*4+1]=f(.5+(a[e]??0)/u),d[e*4+2]=f(.5+(r[e]??0)/l),d[e*4+3]=f(.62*(o[e]??0)+.42*(s[e]??0));return d}function it(){let e=et(11),t=[4,8,14].map(t=>nt(40,t,!0,e)),n=new Uint8Array(40**3);for(let e=0;e<n.length;e++){let[r=0,i=0,a=0]=t.map(t=>1-(t[e]??0));n[e]=Math.min(255,Math.max(0,Math.round((r*.6+i*.28+a*.14)*255)))}return n}var at={last:1,chosen:2,target:4,prize:8},Z=e=>Number.isInteger(e)?`${e}.`:String(e),ot=`
uniform vec3 eye, sun, sunlight, sky, floor_, rim, mirror;
uniform float exposure, time;
uniform vec2 size;`,st=`
${ot}
${D}
${oe}
${ce}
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
}`,ct=`
uniform float swell;
/** The slow swell of the sea; show.ts has the same for the ships. */
float swellAt(vec2 p) {
  return swell * (sin(p.x * 2.1 + p.y * 1.3 + time * 1.1) + sin(p.y * 2.4 - p.x * 1.2 + time * 1.4) + .6 * sin(p.x * 3.7 + p.y * .6 - time * 1.9));
}`,lt=`
uniform sampler2D ground, cells;
/** Height, light, the way to the coast (more than 0 on land), the way to the nearest foam. */
vec4 groundAt(vec2 p) { return textureLod(ground, p / size + .5, 0.); }
/** What the cell is, how wide the foot is that stands there, its marks, how much fog lies on it. */
vec4 cellAt(vec2 p) {
  return texelFetch(cells, ivec2(clamp(floor(p + size * .5), vec2(0), size - 1.)), 0);
}`,ut=`
uniform vec3 walking[3];
vec3 marked(vec3 base, vec2 p, int marks, float bright) {
  vec2 q = fract(p + size * .5) - .5;
  float far = length(q), edge = max(abs(q.x), abs(q.y)), fine = max(fwidth(p.x), fwidth(p.y)) * .8 + .002;
  if ((marks & ${at.last}) != 0) base = mix(base, vec3(.72, .47, .1) * bright, .16 + .5 * smoothstep(.3, .5, edge));
  if ((marks & ${at.chosen}) != 0) base = mix(base, vec3(.95, .62, .12) * bright, .3 + .6 * smoothstep(fine, -fine, abs(edge - .455) - .022));
  if ((marks & ${at.target}) != 0) {
    base = mix(base, vec3(.95, .93, .82) * bright, .8 * smoothstep(.155 + fine, .155 - fine, far));
    base = mix(base, vec3(.05, .3, .09) * bright, .95 * smoothstep(.12 + fine, .12 - fine, far));
  }
  if ((marks & ${at.prize}) != 0) base = mix(base, vec3(.85, .06, .03) * bright, .95 * smoothstep(fine, -fine, abs(far - .435) - .03));
  return base;
}
/** Little light reaches the ground right beside a foot. */
float beside(vec2 p, float foot) {
  float shade = foot > 0. ? exp(-max(length(fract(p + size * .5) - .5) - foot, 0.) * 12.) : 0.;
  for (int i = 0; i < 3; i++) if (walking[i].z > 0.) shade = max(shade, exp(-max(length(p - walking[i].xy) - walking[i].z, 0.) * 12.));
  return 1. - .6 * shade;
}`,dt=`${O}
in vec3 at, up;
/** How much light arrives, and twice the number of the stuff. */
in float light;
/** Where the foot is, and its size. */
in vec4 spot;
/** Turned by this angle; 1 for White; a number of its own; how strongly its edge glows, less than 0 in red. */
in vec4 state;
/** Tipped over along x and z by so many radians; how much of it is gone; how much it bends in the wind. */
in vec4 lean;
uniform mat4 camera;
uniform float time;
out vec3 wood, place, facing, straight;
out float open, gone;
flat out int stuff;
flat out vec4 own;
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
  gone = lean.z;
  vec3 p = at * spot.w;
  float seed = state.z * 6.28 + spot.x * .9 + spot.z * .6;
  if (lean.w > 0.) {
    // The trunk bends a little, the leaves tremble.
    float gust = .6 + .4 * sin(time * .53 + spot.x * .5);
    p.xz += lean.w * p.y * p.y * gust * vec2(.16 + .1 * sin(time * 1.5 + seed), .07 * sin(time * 1.15 + seed * 2.));
    if (stuff == ${j.leaf} || stuff == ${j.darkLeaf}) p += lean.w * .012 * sin(time * 3.1 + at.zxy * 24. + seed);
  }
  if (stuff == ${j.cloth} || stuff == ${j.blackCloth}) {
    p += up * spot.w * .035 * (sin(time * 2.6 + at.y * 9. + at.x * 7. + seed) + .5 * sin(time * 4.3 + at.y * 15. - at.x * 11.));
  }
  facing = tipped(turn * up, lean.xy);
  place = tipped(turn * p, lean.xy) + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`,ft=`${O}
in vec3 wood;
in float gone;
${oe}
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
}`,pt=`${O}
in vec3 wood, place, facing, straight;
in float open, gone;
flat in int stuff;
flat in vec4 own;
flat in vec2 turned;
${st}
uniform vec3 white, white2, black, black2, whiteCloth, blackCloth, whiteRoof, blackRoof, rock, snow, stone, leaf, darkLeaf, timber, grass;
out vec4 colour;
void main() {
  if (gone > 0. && noise(wood * 14.) < gone * 1.1) discard;
  vec3 n = normalize(facing), v = normalize(eye - place);
  bool light = own.y > .5;
  float rough, glow = 0.;
  Surface s = Surface(vec3(.5), n, 0., 0., 0.);
  if (stuff == ${j.piece}) {
    float grain = plank(wood, rough);
    s.base = mix(light ? white : black, light ? white2 : black2, grain) * (1. - .14 * rough) * (light ? .62 : 1.);
    s.gloss = 1. - .3 * rough;
  } else if (stuff <= ${j.darkWood} || stuff == ${j.bark}) {
    // Planks: fine fibres along the thing, and every one a little different.
    vec3 q = wood * 9.;
    float fibre = noise(q * vec3(9., 2.2, 1.6) + own.z * 9.) * .6 + noise(q * vec3(22., 5., 4.)) * .4;
    s.base = timber * (stuff == ${j.lightWood} ? 1.55 : stuff == ${j.wood} ? 1. : .5) * (.72 + .56 * fibre);
    if (stuff == ${j.bark}) s.base = timber * vec3(.62, .66, .72) * (.55 + .8 * noise(wood * vec3(30., 9., 30.)));
    else s.gloss = .22;
  } else if (stuff == ${j.cloth}) {
    s.base = (light ? whiteCloth : blackCloth) * (.86 + .2 * noise(wood * vec3(26., 70., 26.)));
    s.through = .8;
  } else if (stuff == ${j.blackCloth}) {
    s.base = blackCloth * (.8 + .4 * noise(wood * 50.));
    s.through = .4;
  } else if (stuff == ${j.stone}) {
    // Blocks of stone with joints, each with a tone of its own.
    vec3 q = wood * vec3(1, 1, 1) * 13.;
    float row = floor(q.y * .9);
    vec2 cell = vec2(floor((abs(straight.x) > abs(straight.z) ? q.z : q.x) * .55 + mod(row, 2.) * .5), row);
    s.base = stone * (light ? vec3(1) : vec3(.42, .4, .45)) * (.8 + .28 * hash(vec3(cell, 3.)) + .22 * (noise(wood * 45.) - .5));
    s.gloss = .06;
  } else if (stuff == ${j.rock}) {
    s.base = rock * (.68 + .7 * noise(wood * 11. + own.z * 7.)) * (.9 + .25 * noise(wood * 38.));
    s.base = mix(s.base, grass * .9, .65 * smoothstep(.72, .95, n.y + .25 * (noise(wood * 17.) - .5)));
  } else if (stuff == ${j.iron}) {
    s.base = vec3(.2, .205, .22) * (.7 + .5 * noise(wood * 30.));
    s.gloss = .5;
    s.metal = .55;
  } else if (stuff == ${j.gold}) {
    s.base = vec3(.95, .6, .19);
    s.gloss = .8;
    s.metal = .9;
  } else if (stuff == ${j.leaf} || stuff == ${j.darkLeaf}) {
    vec3 tone = stuff == ${j.leaf} ? leaf : darkLeaf;
    float luck = noise(wood * 6. + own.z * 31.);
    s.base = tone * mix(vec3(.72, .8, .8), vec3(1.42, 1.24, .95), luck) * (.86 + .28 * own.z);
    s.through = .75;
    s.gloss = .1;
  } else if (stuff == ${j.roof}) {
    float tile = fract(wood.y * 34. + .3 * noise(wood * 60.));
    s.base = (light ? whiteRoof : blackRoof) * (.7 + .45 * tile) * (.85 + .3 * noise(wood * 40.));
    s.gloss = .3;
  } else if (stuff == ${j.flower}) {
    s.base = mix(vec3(.75, .16, .1), vec3(.85, .66, .16), step(.5, own.z));
    s.through = .6;
  } else if (stuff == ${j.ice}) {
    s.base = vec3(.42, .66, .82) * (.8 + .4 * noise(wood * 12.));
    s.through = .9;
    s.gloss = .9;
  } else {
    // Mountains: layers of rock, snow where it can lie.
    float layer = noise(vec3(place.x * 3., place.y * 17. + noise(place * 5.) * 3., place.z * 3.));
    s.base = rock * (.62 + .75 * layer) * (.85 + .3 * noise(place * 31.));
    s.base = mix(s.base, grass * .8, .8 * smoothstep(.34, .06, place.y + .1 * noise(place * 13.)) * smoothstep(.35, .7, n.y));
    float white_ = smoothstep(.7, .8, place.y + .22 * n.y + .22 * (noise(place * 7.) - .5)) * smoothstep(.2, .42, n.y);
    s.base = mix(s.base, snow, white_);
    s.gloss = .12 * white_;
  }
  float seen = dot(n, sun) > 0. || s.through > 0. ? lit(place + n * .02, .0032) : 0.;
  vec3 c = shine(s, v, open, seen);
  c = shown(c);
  // A piece that is chosen has a bright edge, whatever stands behind it.
  c = mix(c, own.w < 0. ? vec3(1., .12, .06) : vec3(1., .83, .35), abs(own.w) * (.12 + .75 * pow(1. - max(dot(n, v), 0.), 2.)));
  colour = vec4(c, 1);
}`,mt=`${O}
in vec2 corner;
uniform mat4 camera;
uniform vec2 size;
${lt}
out vec3 place;
void main() {
  // Under water nothing is seen of it: the water draws its bed itself.
  place = vec3(corner.x, max(groundAt(corner).x, ${Z(V-.06)}), corner.y);
  gl_Position = camera * vec4(place, 1);
}`,ht=`${O}
in vec3 place;
${st}
${lt}
${ut}
uniform vec3 grass, grass2, sand, rock, floorStone;
uniform float squares;
out vec4 colour;
void main() {
  vec2 p = place.xz, e = vec2(.03, 0);
  vec4 here = groundAt(p), cell = cellAt(p);
  if (here.x < ${Z(V-.055)}) discard;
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
  if (kind == ${B.island}) dry *= .55 * smoothstep(.3, .5, wide + here.z);
  base = mix(beach, base, dry);
  // Wet sand is darker.
  base *= mix(.52, 1., smoothstep(${Z(V)}, ${Z(V*.45)}, here.x + .01 * small));
  float bump = .25;
  if (kind == ${B.castle}) {
    vec2 tile = fract(q * 3. + .5) - .5;
    vec2 number = floor(q * 3. + .5) + at * 3.;
    float joint = smoothstep(.5, .455, max(abs(tile.x), abs(tile.y)));
    vec3 paved = floorStone * mix(1.12, .62, even) * (.86 + .24 * hash(vec3(number, 5.)) + .16 * (small - .5)) * mix(.5, 1., joint);
    base = mix(base, paved, smoothstep(.02, .06, here.z));
    bump = .1;
  } else if (kind == ${B.mountain}) base = mix(base, rock * (.6 + .6 * small), .75 * smoothstep(.0, .12, here.z));
  // The lines between the cells.
  float line = smoothstep(fine + .012, .004, .5 - max(abs(q.x), abs(q.y)));
  base *= 1. - .28 * line;
  base = marked(base, p, int(cell.z + .5), 1.);
  n = normalize(n + bump * vec3(noise(vec3(p * 38., 7.)) - .5, 0, noise(vec3(p * 38., 9.)) - .5));
  float seen = lit(place + vec3(0, .012, 0), .0042);
  Surface s = Surface(base, n, 0., 0., 0.);
  colour = vec4(shown(shine(s, normalize(eye - place), here.y * beside(p, cell.y), seen)), 1);
}`,gt=`${O}
in vec2 corner;
uniform mat4 camera;
uniform float time;
uniform vec2 size;
${ct}
out vec3 place;
void main() {
  vec2 rim = smoothstep(vec2(0), vec2(.35), size * .5 - abs(corner));
  place = vec3(corner.x, ${Z(V)} + swellAt(corner) * rim.x * rim.y, corner.y);
  gl_Position = camera * vec4(place, 1);
}`,_t=`${O}
in vec3 place;
${st}
${lt}
${ut}
uniform sampler2D ripple;
uniform vec3 swallow, deep, foam, sand, rock;
uniform float rough, glitter, lace, squares;
/** Ships: the place, and the way they look, as long as they are. */
uniform vec4 hulls[4];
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
  float down = max(${Z(V)} - here.x, 0.);
  vec3 into = refract(-v, n, .75);
  vec2 bed = p + into.xz / max(-into.y, .3) * down;
  vec4 below = groundAt(bed);
  down = max(${Z(V)} - below.x, 0.);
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
  int marks = int(cell.z + .5);
  if (marks != 0) c = marked(c, p, marks, .9);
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
  for (int i = 0; i < 4; i++) {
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
  colour = vec4(shown(c), 1);
}`,vt=`${O}
in vec3 at, up;
uniform mat4 camera;
out vec3 place, facing;
void main() {
  place = at;
  facing = up;
  gl_Position = camera * vec4(at, 1);
}`,yt=`${O}
in vec3 place, facing;
${st}
uniform vec3 frame, frame2, inlay;
uniform sampler2D letters;
out vec4 colour;
float letter(vec2 q, float number) {
  vec2 at = q / .27 + .5;
  if (min(at.x, at.y) < 0. || max(at.x, at.y) > 1.) return 0.;
  return texture(letters, vec2((number + at.x) / 16., at.y)).r;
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
    if (across && side.y < half_.y) ink = letter(vec2(p.x + -sign(p.x) * (half_.x + .23), q.y) * -sign(p.x), 8. + size.y - 1. - floor(p.y + half_.y));
    s.base = mix(s.base, inlay, max(band, ink * .85));
    s.metal = band * .85;
  }
  float seen = dot(n, sun) > 0. ? lit(place + n * .02, .0045) : 0.;
  // The inner wall stands in the water.
  float open = place.y < ${Z(V+.03)} && over < .02 ? .5 : 1.;
  colour = vec4(shown(shine(s, v, open, seen)), 1);
}`,bt=`${O}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 1, 1);
}`,xt=`${O}
in vec2 at;
${st}
uniform vec3 table, table2, corners[3];
uniform float edge, below;
out vec4 colour;
void main() {
  // Where the line of sight meets the table; the eye never looks up.
  vec3 way = corners[0] + corners[1] * at.x + corners[2] * at.y;
  vec2 p = eye.xz + way.xz * (below - eye.y) / min(way.y, -.02);
  float far = length(p) / (edge * 2.3);
  vec3 base = mix(table, table2, smoothstep(.25, 1.35, far + .1 * dot(normalize(sun.xz), -p) / edge));
  base *= .93 + .14 * noise(vec3(p * vec2(70., 70.), 1.));
  // The shadow of the board: soft right beside it, longer away from the sun.
  vec2 q = abs(p) - edge, away = abs(p + sun.xz / sun.y * .32) - edge;
  float near_ = length(max(q, 0.)) + min(max(q.x, q.y), 0.), slant = length(max(away, 0.)) + min(max(away.x, away.y), 0.);
  base *= (1. - .72 * exp(-max(near_, 0.) * 3.2)) * (1. - .5 * smoothstep(.55, -.25, slant));
  colour = vec4(shown(base * 2.6), 1);
}`,St=1.02,Ct=`${O}
in vec3 at;
/** The middle of the cell. */
in vec2 cell;
uniform mat4 camera;
out vec3 place;
flat out vec2 low;
void main() {
  low = cell - .5;
  place = vec3(cell.x + at.x * .5, mix(${Z(V-.02)}, ${Z(St)}, at.y), cell.y + at.z * .5);
  gl_Position = camera * vec4(place, 1);
}`,wt=`${O}
in vec3 place;
flat in vec2 low;
precision highp sampler3D;
${ot}
uniform sampler3D billow;
uniform sampler2D veil;
uniform vec3 cloud, cloudShade;
out vec4 colour;
float thick(vec3 p) {
  float hidden = texture(veil, p.xz / size + .5).r;
  if (hidden <= .1) return 0.;
  vec3 drift = vec3(time * .021, time * -.004, time * .012);
  float big = texture(billow, p * vec3(.31, .4, .31) + drift).r;
  float cover = smoothstep(.3, .98, hidden + .5 * (big - .62));
  if (cover <= 0.) return 0.;
  float small = texture(billow, p * vec3(1.05, 1.2, 1.05) + drift * 2.3 + .4).r;
  float high = cover * (.3 + 1.02 * big);
  return clamp((high - p.y - .12) * 3.4 + (small - .55) * 1.7, 0., 1.) * smoothstep(0., .35, cover);
}
void main() {
  vec3 way = normalize(place - eye);
  // Where the line of sight leaves the box of this cell.
  vec3 lowest = vec3(low.x, ${Z(V-.02)}, low.y), highest = vec3(low.x + 1., ${Z(St)}, low.y + 1.);
  vec3 ends = max((lowest - place) / way, (highest - place) / way);
  float last = min(ends.x, min(ends.y, ends.z));
  const int STEPS = 9;
  float stride = last / float(STEPS), left = 1.;
  float start = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  vec3 sum = vec3(0);
  for (int i = 0; i < STEPS; i++) {
    vec3 p = place + way * stride * (float(i) + start);
    float d = thick(p);
    if (d <= .01) continue;
    float lit_ = clamp(1.1 - thick(p + sun * .16) * .75 - thick(p + sun * .42) * .4, 0., 1.);
    vec3 tone = mix(cloudShade, cloud, lit_ * (.45 + .55 * smoothstep(-.1, .75, p.y)));
    float hides = 1. - exp(-d * stride * 15.);
    sum += tone * hides * left;
    left *= 1. - hides;
    if (left < .02) break;
  }
  if (left > .995) discard;
  float all = 1. - left;
  vec3 c = sum / all * 1.02;
  c *= exposure;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) * all, all);
}`,Tt=`${O}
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
}`,Et=`${O}
in vec2 at;
flat in vec4 own;
out vec4 colour;
void main() {
  float far = length(at);
  float hides = own.a * smoothstep(1., .25, far);
  if (hides < .004) discard;
  colour = vec4(own.rgb * (1. - .25 * (at.x - at.y) * .5) * hides, hides);
}`,Dt=2048,Ot=7,kt=12,At={land:16,water:12},Q=8,$={depth:0,ground:1,cells:2,ripple:3,billow:4,veil:5,letters:6};function jt(e){let t=(e,t,n)=>[0,1,2,3].flatMap(r=>Array.from({length:6},(i,a)=>{let o=(r+a/5)*Math.PI/2,[s,c]=[r===0||r===3?1:-1,r<2?1:-1];return[s*(e-t)+t*Math.cos(o),n,c*(e-t)+t*Math.sin(o)]})),n=.035,r=[t(h,.12,-p),t(h,.12,-.015),t(h-.05,.07,n)],i=[t(e+.03,.001,n),t(e,.001,.0050000000000000044),t(e,.001,V-.12)],a=e=>_(e.map(e=>({points:e.slice().reverse(),light:1}))),o={vertices:[],triangles:[]},[s,c]=[r[2]??[],i[0]??[]];for(let e of[...s,...c])o.vertices.push({at:e,up:[0,1,0],light:1});return s.forEach((e,t)=>{let[n,r]=[(t+1)%s.length,s.length];o.triangles.push(t,r+t,n,n,r+t,r+n)}),x(a(r),a(i),o)}function Mt(){let e=document.createElement(`canvas`);e.width=1024,e.height=64;let t=e.getContext(`2d`);return t&&(t.fillStyle=`#fff`,t.font=`600 56px Georgia, "Noto Serif", serif`,t.textAlign=`center`,t.textBaseline=`middle`,[...`abcdefgh12345678`].forEach((e,n)=>t.fillText(e,n*64+32,34))),e}function Nt(e,t){let n=se(e),r=[-1,1].flatMap(e=>[-1,1].flatMap(n=>[-.2,1.5].map(r=>[e*t,r,n*t]))),i=Array(16).fill(0);return[0,1,2].forEach(e=>{let t=n.map(t=>t[e]??0),a=r.map(e=>e.reduce((e,n,r)=>e+n*(t[r]??0),0)),[o,s]=[Math.min(...a),Math.max(...a)],c=(e===2?-2:2)/(s-o);t.forEach((t,n)=>i[n*4+e]=t*c),i[12+e]=-(o+s)/2*c}),i[15]=1,i}function Pt(e){let t=(t,n)=>d(e,t,n).way,[n,r,i]=[t(.5,.5),t(1,.5),t(.5,0)];return[...n,...r.map((e,t)=>e-(n[t]??0)),...i.map((e,t)=>e-(n[t]??0))]}function Ft(e,t){let n=e.getContext(`webgl2`,{antialias:!0,alpha:!1,powerPreference:`high-performance`});if(!n)return;let{width:r,height:i}=t,a=r/2,o=[`at`,`up`,`light`,`spot`,`state`,`lean`],s=(e,t,r)=>k(n,e,t,r),c={thing:s(dt,pt,o),shadow:s(dt,ft,o),land:s(mt,ht,[`corner`]),water:s(gt,_t,[`corner`]),frame:s(vt,yt,[`at`,`up`]),table:s(bt,xt,[`corner`]),cloud:s(Ct,wt,[`at`,`cell`]),puff:s(Tt,Et,[`corner`,`spot`,`tone`])},l=Object.values(c),u=(e,t=n.TEXTURE_2D)=>{n.activeTexture(n.TEXTURE0+e),n.bindTexture(t,n.createTexture())};n.activeTexture(n.TEXTURE0);let d=re(n,Dt),f=(e,t)=>{n.texParameteri(e,n.TEXTURE_MIN_FILTER,t),n.texParameteri(e,n.TEXTURE_MAG_FILTER,n.LINEAR);for(let t of[n.TEXTURE_WRAP_S,n.TEXTURE_WRAP_T,n.TEXTURE_WRAP_R])n.texParameteri(e,t,n.REPEAT)};n.pixelStorei(n.UNPACK_ALIGNMENT,1),u($.ripple),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,256,256,0,n.RGBA,n.UNSIGNED_BYTE,rt()),n.generateMipmap(n.TEXTURE_2D),f(n.TEXTURE_2D,n.LINEAR_MIPMAP_LINEAR),u($.billow,n.TEXTURE_3D),n.texImage3D(n.TEXTURE_3D,0,n.R8,40,40,40,0,n.RED,n.UNSIGNED_BYTE,it()),f(n.TEXTURE_3D,n.LINEAR),n.activeTexture(n.TEXTURE0+$.veil);let m=new Uint8Array(r*i*Q*Q);ne(n,{size:[r*Q,i*Q],data:m}),u($.letters),n.texImage2D(n.TEXTURE_2D,0,n.R8,n.RED,n.UNSIGNED_BYTE,Mt()),ie(n),u($.ground),ie(n),u($.cells);let g=new Float32Array(r*i*4);t.kinds.forEach((e,t)=>g[t*4]=e),n.texImage2D(n.TEXTURE_2D,0,n.RGBA32F,r,i,0,n.RGBA,n.FLOAT,g);for(let e of[n.TEXTURE_MIN_FILTER,n.TEXTURE_MAG_FILTER])n.texParameteri(n.TEXTURE_2D,e,n.NEAREST);let _=(e,t,r)=>{let i=n.createVertexArray();n.bindVertexArray(i),n.bindBuffer(n.ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ARRAY_BUFFER,e,n.STATIC_DRAW);let a=t.reduce((e,t)=>e+t,0)*4,o=0;return t.forEach((e,t)=>{n.enableVertexAttribArray(t),n.vertexAttribPointer(t,e,n.FLOAT,!1,a,o*4),o+=e}),r&&(n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ELEMENT_ARRAY_BUFFER,new Uint32Array(r),n.STATIC_DRAW)),i},v=(e,t)=>{for(let r=e;r<e+t;r++)n.enableVertexAttribArray(r),n.vertexAttribDivisor(r,1)},y=e=>{let[t,n]=[r*e,i*e],a=new Float32Array(2*(t+1)*(n+1)),o=new Uint32Array(6*t*n);for(let s=0;s<=n;s++)for(let c=0;c<=t;c++){let l=s*(t+1)+c;a.set([c/e-r/2,s/e-i/2],2*l),c<t&&s<n&&o.set([l,l+t+1,l+1,l+1,l+t+1,l+t+2],6*(s*t+c))}return{array:_(a,[2],o),count:o.length}},[b,ee]=[y(At.land),y(At.water)],x=jt(a),S=_(new Float32Array(x.vertices.flatMap(({at:e,up:t})=>[...e,...t])),[3,3],x.triangles),C=new Float32Array([-1,-1,1,-1,-1,1,1,1]),w=_(C,[2]),T=n.createBuffer(),E=_(new Float32Array([-1,1].flatMap(e=>[0,1].flatMap(t=>[-1,1].flatMap(n=>[e,t,n])))),[3],[4,6,5,5,6,7,0,1,2,2,1,3,2,3,6,6,3,7,1,5,3,3,5,7,0,2,4,4,2,6]);v(1,1);let te=_(C,[2]);v(1,2);let D=new Map,O=[],oe=0,se=({x:e,y:t,z:n,size:r,turn:i,white:a,seed:o,glow:s=0,tip:c=[0,0],gone:l=0,bend:u=0})=>[e,t,n,r,i,+!!a,o,s,c[0],c[1],l,u],ce=n.createBuffer(),le=[],A=``,j=[];n.enable(n.DEPTH_TEST),n.enable(n.CULL_FACE),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA);let M=(e,{view:t,style:a,time:o,walking:s,hulls:c})=>{e.use();let{place:l}=e;n.uniformMatrix4fv(l(`camera`),!1,t.matrix),n.uniformMatrix4fv(l(`lamp`),!1,j),n.uniform3fv(l(`eye`),t.eye),n.uniform1f(l(`time`),o),n.uniform2f(l(`size`),r,i),n.uniform3fv(l(`walking`),s),n.uniform4fv(l(`hulls`),c);for(let[e,t]of Object.entries($))n.uniform1i(l(e),t);for(let[e,t]of Object.entries(a)){let r=l(e===`floor`?`floor_`:e);r&&ae(n,r,typeof t==`number`?[t]:t)}},N=e=>{for(let t of D.values()){let[r,i]=t[e];if(i!==0){n.bindVertexArray(t.array),n.bindBuffer(n.ARRAY_BUFFER,e===`settled`?ce:T);for(let e of[0,1,2])n.vertexAttribPointer(3+e,4,n.FLOAT,!1,48,(r*kt+e*4)*4);n.drawElementsInstanced(n.TRIANGLES,t.count,n.UNSIGNED_INT,0,i)}}},ue=(e,t)=>{let r=new Map;for(let t of e){let e=r.get(t.shape);e?e.push(t):r.set(t.shape,[t])}let i=[];for(let[e,n]of D){let a=r.get(e)??[];n[t]=[i.length/kt,a.length];for(let e of a)i.push(...se(e))}n.bindBuffer(n.ARRAY_BUFFER,t===`settled`?ce:T),n.bufferData(n.ARRAY_BUFFER,new Float32Array(i),t===`settled`?n.STATIC_DRAW:n.DYNAMIC_DRAW)};return{ready(){if(n.isContextLost())return!1;for(;l[0]?.ready();)l[0].check(),l.shift();return l.length===0},shape(e,{vertices:t,triangles:n}){let r=new Float32Array(t.length*Ot);t.forEach(({at:e,up:t,light:n,stuff:i=0},a)=>r.set([...e,...t,n+2*i],a*Ot));let i=_(r,[3,3,1],n);v(3,3),D.set(e,{array:i,count:n.length,settled:[0,0],moving:[0,0]}),oe=-1},settle(e,r){O=e,oe=-1;let i=Ne(t,r);n.activeTexture(n.TEXTURE0+$.ground),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.texImage2D(n.TEXTURE_2D,0,n.RGBA16F,i.width,i.height,0,n.RGBA,n.FLOAT,i.data)},fog(e){let a=(t,n)=>t<0||n<0||t>=r||n>=i?.35:e[n*r+t]??0;for(let e=0;e<i*Q;e++)for(let t=0;t<r*Q;t++){let[n,i]=[(t+.5)/Q,(e+.5)/Q],[o,s]=[Math.floor(n),Math.floor(i)],c=a(o,s);if(c>0)for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let r=Math.hypot(Math.max(o+t-n,0,n-o-t-1),Math.max(s+e-i,0,i-s-e-1));c=Math.min(c,a(o+t,s+e)+r*2.1)}m[e*r*Q+t]=Math.round(255*Math.min(1,c))}n.activeTexture(n.TEXTURE0+$.veil),n.pixelStorei(n.UNPACK_ALIGNMENT,1),n.texSubImage2D(n.TEXTURE_2D,0,0,0,r*Q,i*Q,n.RED,n.UNSIGNED_BYTE,m),le=[...e].flatMap((e,n)=>{let[r,i]=H(t,n);return e>.01?[{cell:n,x:r,z:i}]:[]})},draw(t,o){if(n.isContextLost())return;let{view:s,style:l,feet:u,marks:f}=o;oe<0&&(oe=O.length,ue(O,`settled`)),ue(t,`moving`);for(let e=0;e<r*i;e++)g[e*4+1]=u[e]??0,g[e*4+2]=f[e]??0;n.activeTexture(n.TEXTURE0+$.cells),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.texSubImage2D(n.TEXTURE_2D,0,0,0,r,i,n.RGBA,n.FLOAT,g);let m=l.sun.join();if(m!==A){A=m;let e=Math.hypot(...l.sun);l.sun=l.sun.map(t=>t/e),j=Nt(l.sun,a+.15)}if(n.bindVertexArray(null),n.bindFramebuffer(n.FRAMEBUFFER,d),n.viewport(0,0,Dt,Dt),n.clear(n.DEPTH_BUFFER_BIT),M(c.shadow,o),n.uniformMatrix4fv(c.shadow.place(`camera`),!1,j),n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(1.5,3),N(`moving`),N(`settled`),n.disable(n.POLYGON_OFFSET_FILL),n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,e.width,e.height),n.clear(n.COLOR_BUFFER_BIT|n.DEPTH_BUFFER_BIT),M(c.thing,o),N(`moving`),N(`settled`),M(c.frame,o),n.bindVertexArray(S),n.drawElements(n.TRIANGLES,x.triangles.length,n.UNSIGNED_INT,0),M(c.land,o),n.bindVertexArray(b.array),n.drawElements(n.TRIANGLES,b.count,n.UNSIGNED_INT,0),M(c.water,o),n.bindVertexArray(ee.array),n.drawElements(n.TRIANGLES,ee.count,n.UNSIGNED_INT,0),M(c.table,o),n.uniform1f(c.table.place(`below`),-p),n.uniform1f(c.table.place(`edge`),h),n.uniform3fv(c.table.place(`corners`),Pt(s)),n.bindVertexArray(w),n.depthFunc(n.LEQUAL),n.drawArrays(n.TRIANGLE_STRIP,0,4),n.depthFunc(n.LESS),n.enable(n.BLEND),n.depthMask(!1),le.length>0){let e=({x:e,z:t})=>(e-s.eye[0])**2+(t-s.eye[2])**2,t=le.slice().sort((t,n)=>e(n)-e(t));M(c.cloud,o),n.bindVertexArray(E),n.bindBuffer(n.ARRAY_BUFFER,T),n.bufferData(n.ARRAY_BUFFER,new Float32Array(t.flatMap(({x:e,z:t})=>[e,t])),n.DYNAMIC_DRAW),n.vertexAttribPointer(1,2,n.FLOAT,!1,8,0),n.drawElementsInstanced(n.TRIANGLES,30,n.UNSIGNED_INT,0,t.length)}if(o.puffs.length>0){M(c.puff,o),n.uniform3fv(c.puff.place(`across`),s.right),n.uniform3fv(c.puff.place(`over`),s.up),n.bindVertexArray(te),n.bindBuffer(n.ARRAY_BUFFER,T),n.bufferData(n.ARRAY_BUFFER,new Float32Array(o.puffs.flatMap(({at:e,size:t,colour:n,strength:r})=>[...e,t,...n,r])),n.DYNAMIC_DRAW);for(let e of[0,1])n.vertexAttribPointer(1+e,4,n.FLOAT,!1,32,e*16);n.drawArraysInstanced(n.TRIANGLE_STRIP,0,4,o.puffs.length)}n.depthMask(!0),n.disable(n.BLEND)},free(){n.getExtension(`WEBGL_lose_context`)?.loseContext()}}}async function It(e){let t=Uint8Array.from(atob(e),e=>e.charCodeAt(0)),n=new Blob([t]).stream().pipeThrough(new DecompressionStream(`deflate-raw`));return new Uint8Array(await new Response(n).arrayBuffer())}async function Lt(){let{props:e}=await le(async()=>{let{props:e}=await import(`./chess2-props-Cby_wjKw.js`);return{props:e}},[]),t=await Promise.all(Object.entries(e).map(async([e,{data:t,...n}])=>{let{points:r,normals:i,light:a,triangles:o}=b(n,await It(t));return[e,{vertices:Array.from(a,(e,t)=>{let n=Math.floor(e/2+.02);return{at:[r[t*3]??0,r[t*3+1]??0,r[t*3+2]??0],up:[i[t*3]??0,i[t*3+1]??0,i[t*3+2]??0],light:e-2*n,stuff:n}}),triangles:[...o]}]}));return new Map(t)}var Rt=[`study`,`lagoon`,`dusk`],zt={study:{sun:[-.5185,.7259,.4518],sunlight:[3.3,3,2.6],sky:[.5,.52,.56],floor:[.19,.155,.13],rim:[.5,.52,.58],exposure:1,swallow:[7.5,2.3,1.7],deep:[.004,.05,.068],mirror:[.62,.68,.74],foam:[.74,.79,.8],swell:.011,rough:.5,glitter:.8,lace:.75,grass:[.112,.136,.047],grass2:[.05,.073,.027],sand:[.44,.32,.18],rock:[.2,.185,.17],snow:[.72,.73,.74],floorStone:[.225,.195,.16],stone:[.4,.365,.31],leaf:[.06,.105,.028],darkLeaf:[.027,.06,.022],timber:[.26,.13,.058],squares:1,white:[.78,.54,.3],white2:[.5,.28,.115],black:[.024,.011,.0068],black2:[.0072,.0044,.0035],whiteCloth:[.72,.65,.52],blackCloth:[.05,.043,.046],whiteRoof:[.055,.12,.26],blackRoof:[.25,.025,.018],frame:[.05,.022,.0115],frame2:[.018,.0085,.0055],inlay:[.62,.42,.16],table:[.034,.042,.04],table2:[.009,.012,.012],cloud:[.78,.77,.75],cloudShade:[.27,.29,.33],lamps:0},lagoon:{sun:[-.42,.82,.39],sunlight:[3.5,3.25,2.8],sky:[.42,.56,.74],floor:[.24,.225,.19],rim:[.4,.5,.62],exposure:.74,swallow:[5.2,.75,.42],deep:[.002,.15,.24],mirror:[.6,.82,1],foam:[.95,.98,1],swell:.014,rough:.62,glitter:1.2,lace:1,grass:[.165,.265,.045],grass2:[.078,.162,.027],sand:[.66,.5,.29],rock:[.36,.33,.3],snow:[.86,.89,.92],floorStone:[.4,.335,.26],stone:[.66,.6,.5],leaf:[.11,.27,.035],darkLeaf:[.05,.16,.035],timber:[.42,.22,.095],squares:1.05,white:[.88,.68,.43],white2:[.62,.41,.21],black:[.07,.022,.01],black2:[.024,.008,.005],whiteCloth:[.9,.87,.8],blackCloth:[.26,.022,.02],whiteRoof:[.05,.22,.42],blackRoof:[.42,.05,.025],frame:[.4,.23,.105],frame2:[.24,.12,.05],inlay:[.95,.88,.72],table:[.21,.3,.33],table2:[.075,.15,.19],cloud:[1,1,1],cloudShade:[.42,.55,.68],lamps:0},dusk:{sun:[-.76,.44,-.34],sunlight:[4.6,2.35,.95],sky:[.21,.24,.45],floor:[.12,.08,.1],rim:[.22,.3,.62],exposure:1.05,swallow:[6,2.6,1.3],deep:[.008,.022,.07],mirror:[.95,.42,.26],foam:[.78,.66,.68],swell:.017,rough:.8,glitter:2,lace:.85,grass:[.105,.12,.055],grass2:[.055,.069,.042],sand:[.41,.27,.17],rock:[.19,.155,.17],snow:[.66,.6,.66],floorStone:[.27,.225,.21],stone:[.36,.295,.28],leaf:[.085,.11,.035],darkLeaf:[.035,.06,.035],timber:[.23,.108,.055],squares:1.1,white:[.83,.72,.56],white2:[.68,.54,.38],black:[.012,.011,.017],black2:[.0045,.0042,.0075],whiteCloth:[.8,.7,.56],blackCloth:[.085,.02,.05],whiteRoof:[.07,.08,.27],blackRoof:[.26,.03,.05],frame:[.026,.018,.02],frame2:[.01,.0072,.0095],inlay:[.85,.52,.17],table:[.026,.0165,.034],table2:[.0055,.0055,.014],cloud:[1,.66,.5],cloudShade:[.17,.155,.29],lamps:1}};function Bt(e,t,n){let r=(e,t)=>e+(t-e)*n;return Object.fromEntries(Object.keys(e).map(n=>{let[i,a]=[e[n],t[n]];return[n,typeof i==`number`?r(i,a):i.map((e,t)=>r(e,a[t]??0))]}))}var Vt={yaw:.22,pitch:.84,zoom:1,x:0,z:0},Ht=.7,Ut={p:.42,n:.45,b:.5,r:.47,q:.55,k:.55,ship:0},Wt={p:.75,n:1,b:1.1,r:.85,q:1.2,k:1.32,ship:1},Gt=.16,Kt={n:1.15},qt=9,Jt=2.25,Yt=900,Xt=500,[Zt,Qt]=[1e3/60,1e3/30],[$t,en]=[12e3,15e4],tn=2500,nn=(e,t,n)=>Math.min(n,Math.max(t,e)),rn=e=>e*e*(3-2*e);function an(e,t,n){let r=window.matchMedia(`(prefers-reduced-motion: reduce)`),i=new AbortController,{signal:a}=i,o=Ze(),p,h=!1,g=!1,_,v=[],y=f(Vt),b,x=zt[t],S,C=`chess`,w=Ue[C].map(e=>({...e})),E,D=[],ne=[],re,ie,O=(e,t=0)=>{ie=e&&{id:e.id,at:t},n.chosen(e?.sort)},ae=new Map(Ue.chess.filter(({sort:e})=>e===`ship`).map(({id:e,white:t})=>[e,t?.55:Math.PI+.7])),oe=new Map(ae),k,{width:se,height:ce,kinds:le}=K,A=se*ce,j=new Float32Array(A),N=new Set(We.map(Le));for(let e of N)j[e]=1;let ue=!0,de=o.things.filter(({x:e,z:t})=>N.has(Ae(K,e,t))),P=!1,fe=0,F=0,pe=0,me=performance.now(),I=0,L=0,R=20,he=Math.min(Jt,window.devicePixelRatio),[ge,_e,ve]=[0,0,0],z=()=>e.height>0?e.width/e.height:1,ye=(e,t)=>x.swell*(Math.sin(e*2.1+t*1.3+R*1.1)+Math.sin(t*2.4-e*1.2+R*1.4)+.6*Math.sin(e*3.7+t*.6-R*1.9)),be=(e,t,n,i,a,o=.35)=>{if(!r.matches)for(let r=0;r<t;r++){let s=r/t*6.283+Math.random(),c=.35+.5*Math.random();ne.push({at:[e[0]+i*Math.cos(s),e[1]+.03,e[2]+i*Math.sin(s)],speed:[c*Math.cos(s),o*(.4+Math.random()),c*Math.sin(s)],born:a,long:420+380*Math.random(),size:.06+.06*Math.random(),colour:n,strength:.5})}},xe=(e,t,n)=>{let[[i,a],[o,s]]=[H(K,e.cell),H(K,t)],c=Math.hypot(o-i,s-a),l=r.matches?1:e.sort===`ship`?700+420*c:380+95*c;E={man:e,from:e.cell,to:t,at:n,long:l,prey:w.find(e=>e.cell===t),landed:!1},re=[e.cell,t],O(void 0)},Se=e=>{let t=new Map(w.map(e=>[e.id,e.cell]));w=Ue[C].map(e=>({...e})),k={at:e,from:t},D=[],re=void 0,E=void 0,O(void 0),N=new Set(ue?We.map(Le):[])},Ce=e=>{if(!P||E||k||e<F)return;let t=Ge[fe];if(!t)fe=0,F=e+900,Se(e);else if(fe++,`wait`in t)F=e+t.wait;else if(`clear`in t){for(let e of t.clear)N.delete(Le(e));F=e+1200}else{let n=w.find(e=>e.cell===Le(t.move));n&&xe(n,Le(t.to),e),F=e+250}},we=e=>{let t=[],n=new Float32Array(A),i=new Uint8Array(A),a=[],o=[],s=(e,n,r,i,a={},s=0,c)=>{let l=Ae(K,n,i);if(l>=0&&(j[l]??0)>.55)return;let{sort:u,white:d,id:f}=e;if(u===`ship`){let e=c??ae.get(f)??0,[l,u]=[[Math.sin(e),Math.cos(e)],[Math.cos(e),-Math.sin(e)]],p=(e,t)=>ye(n+l[0]*e+u[0]*t,i+l[1]*e+u[1]*t),[m,h]=[(p(.4,0)-p(-.4,0))*1.6,(p(0,.25)-p(0,-.25))*2.2+.035*Math.sin(R*.9+f)],g=[-l[0]*m-u[0]*h,-l[1]*m-u[1]*h];t.push({shape:d?`ship`:`pirate`,x:n,y:V-.03+ye(n,i)*1.3+r,z:i,size:1,turn:e,white:d,seed:f/20,tip:g,...a}),o.length<16&&o.push(n,i,l[0]*(1+s),l[1]*(1+s));return}let p=(d?0:Math.PI)+(Kt[Ie(u)]??0);t.push({shape:u,x:n,y:r,z:i,size:Ht,turn:p,white:d,seed:f/20,...a})};for(let e of de){let n=j[Ae(K,e.x,e.z)]??0;n<.6&&t.push(n>0?{...e,gone:n/.6}:e)}if(re)for(let e of re)i[e]=(i[e]??0)|at.last;let c=ie&&w.find(({id:e})=>e===ie?.id);if(c){i[c.cell]=(i[c.cell]??0)|at.chosen;for(let e of Xe(w,c))i[e]=(i[e]??0)|(w.some(t=>t.cell===e)?at.prize:at.target)}let l=k?nn((e-k.at)/900,0,1):1;for(let t of w){if(E?.man===t)continue;let[r,i]=H(K,t.cell),a=$e(t.cell),o=k?.from.get(t.id);if(k&&l<1&&o===void 0){s(t,r,a,i,{gone:1-l});continue}if(k&&l<1&&o!==void 0&&o!==t.cell){let[e,n]=H(K,o),c=rn(l),u=t.sort===`ship`?0:2.8*c*(1-c),[d,f]=[ae.get(t.id)??0,oe.get(t.id)??0];s(t,e+(r-e)*c,$e(o)+(a-$e(o))*c+u,n+(i-n)*c,{},0,d+(f-d)*c);continue}let u=c===t?rn(nn((e-(ie?.at??0))/130,0,1)):0;t.sort!==`ship`&&u===0&&(n[t.cell]=Ut[Ie(t.sort)]*Ht),s(t,r,(t.sort===`ship`?0:a)+.11*u,i,{glow:u})}if(k&&l>=1){k=void 0;for(let[e,t]of oe)ae.set(e,t)}if(E){let{man:t,from:r,to:i,at:o,long:c,prey:l}=E,[[u,d],[f,p]]=[H(K,r),H(K,i)],m=nn((e-o)/c,0,1),h=Math.hypot(f-u,p-d),g=[(f-u)/h,(p-d)/h];if(t.sort===`ship`){let n=rn(m),r=Math.atan2(g[0],g[1]),i=ae.get(t.id)??0,a=i+Math.atan2(Math.sin(r-i),Math.cos(r-i))*rn(Math.min(1,m*2.5));m>=1&&ae.set(t.id,a),s(t,u+(f-u)*n,0,d+(p-d)*n,{},4*m*(1-m),a),l&&n>.62&&w.includes(l)&&De(l,g,e)}else{let n=rn(m)*.35+m*.65,o=(Ie(t.sort)===`n`?.62:.4)+.05*h,[c,_]=[u+(f-u)*n,d+(p-d)*n],[v,y]=[$e(r),$e(i)],b=.34*Math.sin(m*6.283)*(l?1.5:1);s(t,c,v+(y-v)*n+o*4*n*(1-n),_,{tip:[g[0]*b,g[1]*b]}),a.push(c,_,Ut[Ie(t.sort)]*Ht*(1-2.8*n*(1-n))),l&&n>.8&&w.includes(l)&&De(l,g,e)}if(m>=1){t.cell=i;let r=ke(le[i]??0);t.sort!==`ship`&&be([f,$e(i),p],l?14:9,r?[.55,.45,.33]:Ee(),.2,e),E=void 0,t.sort!==`ship`&&(n[i]=Ut[Ie(t.sort)]*Ht),B={id:t.id,at:e,way:g};let[o,s]=H(K,i);t.sort!==`ship`&&a.push(o,s,Ut[Ie(t.sort)]*Ht)}}if(B){let n=(e-B.at)/300,i=t.find(({seed:e,shape:t})=>e===(B?.id??0)/20&&t!==`ship`&&t!==`pirate`);if(n>=1||r.matches)B=void 0;else if(i){let e=-.085*Math.sin(n*6.283)*(1-n);i.tip=[B.way[0]*e,B.way[1]*e]}}D=D.filter(({at:t})=>e-t<1900&&!r.matches);for(let{man:t,at:n,way:r}of D){let i=e-n,[a,o]=H(K,t.cell),c=1-Math.exp(-i/170),l=nn((i-900)/900,0,1);if(t.sort===`ship`){let e=rn(nn(i/1700,0,1));s(t,a+r[0]*.18*c,-.85*e*e,o+r[1]*.18*c,{tip:[r[0]*.75*e+.4*e,r[1]*.75*e],glow:-.35*(1-e)});continue}let u=nn(i/430,0,1),d=i>430?.16*Math.exp(-(i-430)/130)*Math.abs(Math.sin((i-430)/62)):0,f=1.5*u*u-d,p=Ut[Ie(t.sort)]*Ht;s(t,a+r[0]*.42*c,$e(t.cell)+p*.55*Math.sin(f),o+r[1]*.42*c,{tip:[r[0]*f,r[1]*f],gone:l,glow:-.5*Math.exp(-i/220)})}for(;a.length<9;)a.push(0);for(;o.length<16;)o.push(0);return{things:t,feet:n,marks:i,walking:a.slice(0,9),hulls:o.slice(0,16)}},B,Ee=()=>[.62*Math.sqrt(x.sand[0]*1.6),.58*Math.sqrt(x.sand[1]*1.8),.5*Math.sqrt(x.sand[2]*2)],De=(e,t,n)=>{w=w.filter(t=>t!==e),D.push({man:e,at:n,way:t});let[r,i]=H(K,e.cell);e.sort===`ship`?be([r,V,i],26,[.85,.92,.95],.18,n,1.3):be([r,$e(e.cell)+.3,i],12,[.95,.85,.6],.05,n,.7)},Oe=(e,t)=>(ne=ne.filter(({born:t,long:n})=>e-t<n),ne.map(n=>{let r=(e-n.born)/n.long;n.speed[1]-=1.4*t;for(let e of[0,1,2])n.speed[e]*=Math.exp(-2.2*t),n.at[e]+=n.speed[e]*t;return n.at[1]=Math.max(n.at[1],V),{at:n.at,size:n.size*(1+1.6*r),colour:n.colour,strength:n.strength*(1-r)}})),U=e=>{if(x.lamps<.02)return[];let t=e.filter(({shape:e})=>e===`ship`||e===`pirate`);return[...o.lamps.filter(([e,,t])=>(j[Ae(K,e,t)]??0)<.4),...t.map(({x:e,y:t,z:n,turn:r})=>[e-.3*Math.sin(r),t+.42,n-.3*Math.cos(r)])].flatMap((e,t)=>{let n=x.lamps*(.86+.14*Math.sin(R*7+t*2.1)*Math.sin(R*4.3+t));return[{at:e,size:.34,colour:[1,.55,.18],strength:.4*n},{at:e,size:.05,colour:[1,.93,.66],strength:n}]})},W=()=>{try{return p?.ready()??!1}catch(e){return h=!1,g=!0,qe(`failed`,e),!1}},je=e=>{if(pe=0,!p||!h||a.aborted)return;if(!W())return g?void 0:G();let t=!P&&!E&&!k&&!S&&!b&&D.length===0&&ne.length===0&&e-me>1500;if(!P&&e-me>en){Me();return}let n=t&&e-me>$t?Qt:Zt;if(e-I<n-4)return G();let i=Math.min(100,e-I);if(I=e,r.matches||(R+=i/1e3),b){let t=r.matches?1:nn((e-b.at)/Xt,0,1);y=u(b.from,Vt,rn(t)),t>=1&&(b=void 0)}if(S){let t=r.matches?1:nn((e-S.at)/Yt,0,1);x=t>=1?S.to:Bt(S.from,S.to,rn(t)),t>=1&&(S=void 0)}Ce(e);let o=L===0;for(let e=0;e<A;e++){let[t,n]=[j[e]??0,+!!N.has(e)];t!==n&&(j[e]=r.matches?n:t<n?Math.min(1,t+i/1300):Math.max(0,t-i/1300),o=!0)}o&&p.fog(j),L=1;let{things:s,feet:c,marks:d,walking:f,hulls:m}=we(e);p.draw(s,{view:l(y,z()),style:{...x},time:R,feet:c,marks:d,walking:f,hulls:m,puffs:[...U(s),...Oe(e,i/1e3)]}),Ne(e,i,n),r.matches&&!E&&!k&&!S&&!b&&!o&&!P?Me():G()},Me=()=>{e.dataset.rest=JSON.stringify({camera:y,men:w.map(({sort:e,white:t,cell:n})=>`${t?`w`:`b`} ${e} ${Ke(n)}`)})},Ne=(e,t,r)=>{ge++,t>r*1.35&&t<100&&ve++,_e===0&&(_e=e),e-_e<1e3||(n.speed(Math.round(ge*1e3/(e-_e)),Math.round(he*100)/100),ve>ge*.45&&he>1&&(he=Math.max(1,he*.86),Fe()),[ge,_e,ve]=[0,e,0])},G=()=>{pe!==0||a.aborted||(delete e.dataset.rest,pe=requestAnimationFrame(je))},q=()=>{me=performance.now(),G()},Fe=()=>{let[t,n]=[Math.round(e.clientWidth*he),Math.round(e.clientHeight*he)];t===0||n===0||t===e.width&&n===e.height||(e.width=t,e.height=n,G())},J=new Map,Y,Re=({x:t,y:n})=>{let r=e.getBoundingClientRect();return[(t-r.left)/r.width,(n-r.top)/r.height]},ze=({from:e,way:t})=>{let n;for(let r of w){if((j[r.cell]??0)>.5)continue;let[i,a]=H(K,r.cell),o=$e(r.cell),s=Ie(r.sort),c=Wt[s]+(s===r.sort?0:Gt);for(let s=0;s<=6;s++){let l=[i,o+c*s/6,a].map((t,n)=>t-(e[n]??0)),[u,d]=[Math.hypot(...t),l[0]*t[0]+l[1]*t[1]+l[2]*t[2]],f=d/u;Math.sqrt(Math.max(0,l[0]**2+l[1]**2+l[2]**2-f*f))<(r.sort===`ship`?.34:.27-s/6*.1)&&(!n||f<n.far)&&(n={man:r,far:f})}}return n?.man},Be=e=>{if(!h||E||k)return;let t=performance.now();if(P)return X();let n=d(l(y,z()),...Re(e)),r=ie&&w.find(({id:e})=>e===ie?.id),i=s(n),a=i?Ae(K,...i):-1,o=ze(n);if(r){let e=Xe(w,r),n=o&&e.includes(o.cell)?o.cell:e.includes(a)?a:-1;if(n>=0)return xe(r,n,t)}let c=o??w.find(e=>e.cell===a&&(j[a]??0)<.5);O(c===r?void 0:c,t)},Ve=(t,n,r=!0)=>e.addEventListener(t,n,{signal:a,passive:r});Ve(`pointerdown`,t=>{t.button===0&&J.size!==2&&(e.setPointerCapture(t.pointerId),J.set(t.pointerId,{x:t.clientX,y:t.clientY}),Y=J.size===1?{x:t.clientX,y:t.clientY}:void 0,q())}),Ve(`pointermove`,t=>{let n=J.get(t.pointerId);if(!n)return;let r={x:t.clientX,y:t.clientY};if(Y&&Math.hypot(r.x-Y.x,r.y-Y.y)<qt)return;let i=Y??n;Y=void 0,b=void 0;let a=[...J].find(([e])=>e!==t.pointerId)?.[1];if(J.set(t.pointerId,r),a){let[e,t]=[n,r].map(e=>Math.max(20,Math.hypot(e.x-a.x,e.y-a.y))),[i,o]=[n,r].map(e=>Re({x:(e.x+a.x)/2,y:(e.y+a.y)/2}));y=m(y,z(),t/e,i,o)}else y=c(y,(r.x-i.x)/e.clientWidth,(r.y-i.y)/e.clientWidth);q()});let He=(e,t)=>{J.delete(e.pointerId)&&(t&&Y&&Be(Y),Y=void 0,q())};Ve(`pointerup`,e=>He(e,!0)),Ve(`pointercancel`,e=>He(e,!1)),Ve(`wheel`,e=>{e.preventDefault();let t=Re({x:e.clientX,y:e.clientY});y=m(y,z(),Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),t,t),b=void 0,q()},!1);let qe=(e,t)=>{a.aborted||(t!==void 0&&console.error(t),n.tell(e))},Je=()=>{if(p=Ft(e,K),!p||!_)return!1;for(let[e,t]of v)p.shape(e,t);for(let[e,t]of _)p.shape(e,t);return p.shape(`mountains`,Pe(K)),p.settle([...o.things.filter(e=>!de.includes(e)),{shape:`mountains`,x:0,y:0,z:0,size:1,turn:0,white:!0,seed:0}],o.posts),L=0,!0},Ye;e.addEventListener(`webglcontextlost`,e=>{e.preventDefault();let t=()=>{Ye=setTimeout(()=>document.hidden?t():qe(`failed`,`The 3D map was lost`),tn)};clearTimeout(Ye),t()},{signal:a}),e.addEventListener(`webglcontextrestored`,()=>{clearTimeout(Ye);try{Je(),q()}catch(e){qe(`failed`,e)}},{signal:a}),r.addEventListener(`change`,G,{signal:a}),document.addEventListener(`visibilitychange`,()=>!document.hidden&&q(),{signal:a});let X=()=>{P&&(P=!1,n.playing(!1))};return te(e,Fe,a),Promise.all([Lt(),...T.map(async e=>[e,await ee(e,`board`)]),...M.map(async e=>[e,await Te(e)])]).then(async([e,...t])=>{if(_=e,v=t,!a.aborted){if(!Je())return qe(`unsupported`);for(;!W();){if(a.aborted||g)return;await new Promise(e=>setTimeout(e,16))}h=!0,qe(`ready`),q()}}).catch(e=>qe(`failed`,e)),{style(e){S={from:x,to:zt[e],at:performance.now()},q()},play(e){e!==P&&(e?(C!==`chess`&&n.troop(C=`chess`),Se(performance.now()),fe=0,F=performance.now()+900,P=!0,n.playing(!0)):X(),q())},troop(e){e!==C&&(X(),C=e,Se(performance.now()),q())},fog(e){ue=e,N=new Set(e?We.map(Le):[]),q()},home(){b={from:y,at:performance.now()},q()},close(){i.abort(),cancelAnimationFrame(pe),clearTimeout(Ye),p?.free()}}}var on=`chess2-look`;function sn(){try{let e=localStorage.getItem(on);return Rt.find(t=>t===e)??`study`}catch{return`study`}}function cn(){let s=t(null),c=t(void 0),[l,u]=e(sn),[d,f]=e(`loading`),[p,m]=e(!1),[h,g]=e(!0),[_,v]=e(`chess`),[y,b]=e(),[ee,x]=e();n(()=>{if(!s.current)return;let e=an(s.current,l,{tell:f,playing:m,speed:(e,t)=>x({frames:e,dense:t}),chosen:b,troop:v});return c.current=e,()=>e.close()},[]);let S=e=>{u(e),c.current?.style(e);try{localStorage.setItem(on,e)}catch{}},C=()=>{let e=_===`chess`?`variations`:`chess`;c.current?.troop(e),v(e)},w=()=>{c.current?.fog(!h),g(!h)},T=d===`ready`;return i(`div`,{class:`screen world-screen`,children:[i(`div`,{class:`world-stage world-${l}`,children:[i(`canvas`,{ref:s,class:`world-canvas`,role:`img`,"aria-label":A.canvas,"data-state":d}),!T&&i(`p`,{class:`world-wait`,role:`status`,children:d===`loading`?A.loading:A[d]}),ee&&T&&i(`span`,{class:`world-speed`,children:r(A.speed,{frames:ee.frames,dense:ee.dense})})]}),i(o,{kind:`world-looks`,label:A.look,names:Rt,texts:A.looks,chosen:l,choose:S}),i(`div`,{class:`world-tools`,children:[i(`button`,{type:`button`,class:`button button-primary`,disabled:!T,onClick:()=>c.current?.play(!p),children:p?A.stop:A.play}),i(`button`,{type:`button`,class:`button`,disabled:!T,"aria-pressed":_===`variations`,onClick:C,children:A.variations}),i(`button`,{type:`button`,class:`button`,disabled:!T,"aria-pressed":h,onClick:w,children:A.fog}),i(`button`,{type:`button`,class:`button`,disabled:!T,onClick:()=>c.current?.home(),children:A.home})]}),i(`p`,{class:`world-hint`,role:`status`,children:y&&A.about[y]||A.hint}),i(`a`,{class:`button`,href:a({name:`chess2Sea`}),children:A.toSea})]})}export{cn as WorldScreen};