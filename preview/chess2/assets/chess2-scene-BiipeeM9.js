import{o as e}from"./store-CPGqPgg9.js";import{r as t}from"./sound-synthesis-RTF60oDO.js";import{r as n}from"./sound-BmXB1mMl.js";import{n as r}from"./vibration-WGwxmX43.js";import{i,l as a,p as o,u as s}from"./camera-Da84ydu4.js";import{c,l,o as u,s as d,u as f}from"./pieces-BZOJ0vnD.js";import{A as p,C as m,D as h,F as g,L as _,O as v,P as y,_ as ee,a as b,b as x,g as S,h as te,i as ne,m as C,n as w,p as re,r as ie,s as ae,w as T}from"./chess2-shaders-Dw9ErRTB.js";import{i as E,n as D,o as O,s as k}from"./chess2-diorama-DUaZ7wSO.js";import{n as A,t as j}from"./chess2-tones-DGxg1sCq.js";import{a as oe,c as se,d as ce,f as M,i as N,l as P,m as le,p as ue,r as F,t as de}from"./renderer-Dp9Xk_er.js";var I=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],L=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],R=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),z=e=>{let t=R(e);return t*t*(3-2*t)},B=(e,t,n)=>e+(t-e)*n;function V(e,t){let n=Math.sin(t/2);return[e[0]*n,e[1]*n,e[2]*n,Math.cos(t/2)]}var fe=(e,t)=>[e[3]*t[0]+e[0]*t[3]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]-e[0]*t[2]+e[1]*t[3]+e[2]*t[0],e[3]*t[2]+e[0]*t[1]-e[1]*t[0]+e[2]*t[3],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]];function pe(e){let t=Math.hypot(...e)||1;return[e[0]/t,e[1]/t,e[2]/t,e[3]/t]}function H([e,t,n,r],i){let[a,o,s]=[t*i[2]-n*i[1]+r*i[0],n*i[0]-e*i[2]+r*i[1],e*i[1]-t*i[0]+r*i[2]];return[i[0]+2*(t*s-n*o),i[1]+2*(n*a-e*s),i[2]+2*(e*o-t*a)]}function me(e,t,n){let r=e[0]*t[0]+e[1]*t[1]+e[2]*t[2]+e[3]*t[3]<0?-1:1;return pe([0,1,2,3].map(i=>B(e[i]??0,r*(t[i]??0),n)))}function he(e,t){return[...[H(e,[1,0,0]),H(e,[0,1,0]),H(e,[0,0,1])].flatMap(e=>[...e,0]),...t,1]}function U(e,t){let n=Array(16).fill(0);for(let r=0;r<4;r++)for(let i=0;i<4;i++){let a=0;for(let n=0;n<4;n++)a+=(e[n*4+i]??0)*(t[r*4+n]??0);n[r*4+i]=a}return n}var ge=(e,[t,n,r])=>[0,1,2].map(i=>(e[i]??0)*t+(e[4+i]??0)*n+(e[8+i]??0)*r+(e[12+i]??0));function _e(e,t){return ve(e,[t[0]-(e[12]??0),t[1]-(e[13]??0),t[2]-(e[14]??0)])}var ve=(e,t)=>[0,1,2].map(n=>(e[n*4]??0)*t[0]+(e[n*4+1]??0)*t[1]+(e[n*4+2]??0)*t[2]);function ye(e){let t=e|0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var be=-.3,W=4.44,xe=4.5,G=.72,Se={p:.42,n:.45,b:.5,r:.47,q:.55,k:.55},Ce={n:.5},we=23,Te=240,[Ee,De]=[.34,.42],Oe=(e,t,n,r)=>Array.from({length:r},(i,a)=>({at:[(t-n)*Math.cos(a/r*6.2832),e,(t-n)*Math.sin(a/r*6.2832)],r:n})),ke={p:{foot:.42,tall:1.05,wide:[.67,.22],top:[.86,.195]},n:{foot:.45,tall:1.38,wide:[.9,.3],top:[1.16,.2]},b:{foot:.5,tall:1.59,wide:[1.05,.28],top:[1.5,.09]},r:{foot:.47,tall:1.15,wide:[1.13,.335],top:[1,.15]},q:{foot:.55,tall:1.67,wide:[1.41,.4],top:[1.57,.1]},k:{foot:.55,tall:1.9,wide:[1.33,.38],top:[1.82,.08]}};function Ae(e){if(e===`screw`){let e=-.14,t=t=>t.map(({at:t,r:n})=>({at:[t[0],t[1]-e,t[2]],r:n}));return{middle:e,mass:.12,across:.0045,around:.0016,balls:t([...Oe(.035,.25,.035,8),{at:[0,-.67,0],r:.09},{at:[0,.07,0],r:.07}]),lumps:t([{at:[0,0,0],r:.2}])}}let{foot:t,tall:n,wide:r,top:i}=ke[e],a=n*.34*G,o=e=>e.map(({at:e,r:t})=>({at:[e[0]*G,e[1]*G-a,e[2]*G],r:t*G})),s=t*t*n*4,[c,l]=[t*.72*G,n*G];return{middle:a,mass:s,across:s*(3*c*c+l*l)/12,around:s*c*c/2,balls:o([...Oe(.03,t,.03,12),...Oe(r[0],r[1],.05,8),{at:[0,i[0],0],r:i[1]}]),lumps:o([{at:[0,.26,0],r:t*.86},{at:[0,r[0],0],r:Math.max(r[1],.2)}])}}var je=new Map,K=e=>{let t=je.get(e)??Ae(e);return je.set(e,t),t};function Me({kind:e,at:t,spin:n}){let r=H(n,[0,-K(e).middle,0]);return[t[0]+r[0],t[1]+r[1],t[2]+r[2]]}function Ne(e,t,n){let r=H(n,[0,K(e).middle,0]);return{kind:e,at:[t[0]+r[0],t[1]+r[1],t[2]+r[2]],spin:[...n],speed:[0,0,0],whirl:[0,0,0],calm:0,asleep:!1}}function Pe(e,t,n){return[(t[0]-e[0])/n,(t[1]-e[1])/n+we*n/2,(t[2]-e[2])/n]}function Fe(e,t){let n=ye(t);for(let t of e){let[e,,r]=t.at,i=r>-.6,a=[e*.86+1.5*(n()-.5),0,i?5.5+3*n()+.12*r:-5.7-3.6*n()],o=.86+.44*n();t.speed=Pe(t.at,a,o),t.whirl=[(i?1:-1)*(3.5+6*n()),5*(n()-.5),5*(n()-.5)],t.asleep=!1,t.calm=0}}function Ie(e=[]){let t=0,n=new Map,r=0,i=(e,{mass:t,across:n,around:r},i,a)=>{for(let n of[0,1,2])e.speed[n]+=a[n]/t;let o=I(i,a),s=H(e.spin,[0,1,0]),c=L(s,o)*(1/r-1/n);for(let t of[0,1,2])e.whirl[t]+=o[t]/n+s[t]*c},a=(e,{mass:t,across:n,around:r},i,a)=>{let o=I(i,a),s=L(H(e.spin,[0,1,0]),o);return 1/t+L(o,o)/n+s*s*(1/r-1/n)},o=(e,t)=>{let n=I(e.whirl,t);return[e.speed[0]+n[0],e.speed[1]+n[1],e.speed[2]+n[2]]},s=(e,t,n,r,s)=>{let c=L(o(e,n),r);if(c>=0)return 0;let l=-(1+(c<-1.2?s:0))*c/a(e,t,n,r);i(e,t,n,[r[0]*l,r[1]*l,r[2]*l]);let u=o(e,n),d=L(u,r),f=[u[0]-r[0]*d,u[1]-r[1]*d,u[2]-r[2]*d],p=Math.hypot(...f);if(p>1e-4){let r=[f[0]/p,f[1]/p,f[2]/p],o=-Math.min(De*l,p/a(e,t,n,r));i(e,t,n,[r[0]*o,r[1]*o,r[2]*o])}return-c},c=(e,t,i,a)=>{i<1.1||r-(n.get(t)??-1)<.07||(n.set(t,r),e.push({kind:t.kind,hard:i,at:[...t.at],piece:a}))},l={bodies:e,fence:`none`,get still(){return l.bodies.every(({asleep:e})=>e)},step(e){let n=[];t=Math.min(t+e,.1);let u=1/Te;for(;t>=u;t-=u){r+=u;for(let e of l.bodies){let[t,r]=[Math.abs(e.at[0]),Math.abs(e.at[2])],i=Math.max(t,r)<4.8;if(i&&l.fence!==`none`&&(e.asleep=!1),e.asleep)continue;let a=K(e.kind);if(e.speed[1]-=we*u,i&&l.fence!==`none`){let t=e.at[2]>=0?1:-1,n=(l.fence===`comes`?34:26)*u;e.speed[2]+=t*n}for(let t of[0,1,2])e.at[t]+=e.speed[t]*u;let{whirl:o,spin:d}=e,f=fe([o[0]*u*.5,o[1]*u*.5,o[2]*u*.5,0],d);e.spin=pe([d[0]+f[0],d[1]+f[1],d[2]+f[2],d[3]+f[3]]);let[p,m,h]=[0,0,!1],g=0;for(let{at:t,r:n}of a.balls){let r=H(e.spin,t),[i,o,c]=[e.at[0]+r[0],e.at[1]+r[1],e.at[2]+r[2]],u=be+n-o;if(u>0&&(h=!0,p=Math.max(p,u),m=Math.max(m,s(e,a,[r[0],r[1]-n,r[2]],[0,1,0],Ee))),l.fence===`lies`&&Math.abs(i)<xe&&Math.abs(c)<xe+n&&o<.05){let t=e.at[2]>=0?1:-1;Math.abs(e.at[2])>4&&o<-.02?(g=Math.max(g,xe+n-Math.abs(c)),s(e,a,r,[0,0,t],.2)):(p=Math.max(p,.05+n-o),s(e,a,[r[0],r[1]-n,r[2]],[0,1,0],.1))}}if(e.at[1]+=p*.5,g>0&&(e.at[2]+=(e.at[2]>=0?1:-1)*Math.min(g,.06)),h){let[t,n]=[Math.exp(-1.1*u),Math.exp(-2.8*u)];for(let r of[0,1,2])e.speed[r]*=t,e.whirl[r]*=n}c(n,e,m,!1),e.calm=h&&Math.hypot(...e.speed)<.3&&Math.hypot(...e.whirl)<.75?e.calm+u:0,e.calm>.2&&(e.asleep=!0,e.speed=[0,0,0],e.whirl=[0,0,0])}for(let e=0;e<l.bodies.length;e++){let t=l.bodies[e];for(let r=e+1;r<l.bodies.length;r++){let e=l.bodies[r];if(t.asleep&&e.asleep||Math.abs(t.at[0]-e.at[0])>1.6||Math.abs(t.at[2]-e.at[2])>1.6||Math.abs(t.at[1]-e.at[1])>1.6)continue;let[s,u]=[K(t.kind),K(e.kind)];for(let r of s.lumps)for(let l of u.lumps){let[d,f]=[H(t.spin,r.at),H(e.spin,l.at)],p=[t.at[0]+d[0]-e.at[0]-f[0],t.at[1]+d[1]-e.at[1]-f[1],t.at[2]+d[2]-e.at[2]-f[2]],m=Math.hypot(...p),h=r.r+l.r-m;if(h<=0||m<1e-5)continue;let g=[p[0]/m,p[1]/m,p[2]/m],[_,v]=[[d[0]-g[0]*r.r,d[1]-g[1]*r.r,d[2]-g[2]*r.r],[f[0]+g[0]*l.r,f[1]+g[1]*l.r,f[2]+g[2]*l.r]],[y,ee]=[o(t,_),o(e,v)],b=L(y,g)-L(ee,g),x=.25*h;for(let n of[0,1,2])t.at[n]+=g[n]*x,e.at[n]-=g[n]*x;if(b>=0)continue;let S=-1.3*b/(a(t,s,_,g)+a(e,u,v,g));i(t,s,_,[g[0]*S,g[1]*S,g[2]*S]),i(e,u,v,[-g[0]*S,-g[1]*S,-g[2]*S]),b<-.4&&(t.asleep=e.asleep=!1,t.calm=e.calm=0),c(n,t,-b,!0)}}}}return n}};return l}var q=.15,Le=[1.25,.45,1.25,1.25],Re=.3,ze=4.22,Be=[[-4.22,ze],[ze,ze],[ze,-4.22],[-4.22,-4.22]],J=2.7;function Ve(e){let t=R(e);if(t<.12)return t*.28;let n=(t-.12)/.88;return B(.0336,1,n)-.012*Math.sin(n*2*Math.PI*9)}var He=.12,Ue=1.24,We=5.15;function Ge(e){return B(.3,1,z((e-.03)/.16))*(1-.62*Math.exp(-(((e-.66)/.11)**2)))}var Ke={angle:0,lift:0,roll:0};function qe(e){if(e<=.12)return Ke;let t=R((e-He)/1.12);if(t<1){let e=Math.PI*B(z(t),t,.35),n=.12*Math.sin(t*3*Math.PI)*(1-t),r=W*(Math.abs(Math.sin(e))+Math.abs(Math.sin(n)*Math.cos(e)));return{angle:e,lift:Math.max(r,We*4*t*(1-t)),roll:n}}let n=e-Ue,r=n<.2?.16*Math.sin(Math.PI*n/.2):n<.31?.035*Math.sin(Math.PI*(n-.2)/.11):0;return{angle:Math.PI,lift:r,roll:r*.12}}var Je=({angle:e,roll:t})=>fe(V([1,0,0],-e),V([0,0,1],t)),Ye=e=>U(he(Je(e),[0,e.lift-q,0]),he([0,0,0,1],[0,q,0])),Xe=he(V([1,0,0],Math.PI),[0,-2*q,0]),Ze=e=>U(Ye(e),Xe),Qe=1.98,$e=2.3,et=[2.75,3.25],tt=15;function nt(e,t,n){if(e<1.98){let n=J+1.1*z(e/.12)+(e>.1?30*(e-.1)**2+2.4*(e-.1):0);return{at:[t[0],n,t[1]],spin:V([0,1,0],2*Math.PI*(e*1.1+1.9*e**2))}}if(e<2.3){let t=(e-Qe)/.31999999999999984;return{at:[n[0],B(tt,J*.62,t*(.7+.3*t)),n[1]],spin:V([0,1,0],9*(1-t))}}let r=e-$e,i=.16*Math.exp(-r*6.5)*Math.cos(r*46),a=z((e-et[0])/(et[1]-et[0]));return{at:[n[0],B(J*.62,0,a),n[1]],spin:V([0,0,1],i)}}var rt=e=>2.42+e*.085;function it(e){let t=R(e);return t===1?1:1-Math.exp(-5.4*t)*Math.cos(7.2*t)}var at=.62,ot=3.05,st=.13,ct=.62,lt=e=>1+(e>1.24?3.2*Math.exp(-(e-Ue)*1.7):0)+(e>2.3?1.6*Math.exp(-(e-$e)*2.4):0),ut={n:1.15},dt=y(D,O(`a1`));function ft(e,t,n){if(t<2.3)return{things:[...e.awash],hulls:[]};let r=[],i=[],a=(e,t)=>Math.hypot(e-dt[0],t-dt[1]);for(let n of e.things){if(e.awash.has(n)){r.push(n);continue}let i=it((t-rt(a(n.x,n.z)))/at);i>0&&r.push(i===1?n:{...n,size:n.size*i})}let o=z((t-rt(6))/.9);o>0&&r.push({shape:`mountains`,x:0,y:-1.4*(1-o),z:0,size:1,turn:0,white:!0,seed:0});let s=T.study.swell*lt(t),c=(e,t)=>s*(Math.sin(e*2.1+t*1.3+n*1.1)+Math.sin(t*2.4-e*1.2+n*1.4)+.6*Math.sin(e*3.7+t*.6-n*1.9));for(let{sort:e,white:o,cell:s}of E.chess){if(e!==`ship`)continue;let[l,u]=y(D,s),d=it((t-rt(a(l,u)))/1);if(d<=0)continue;let f=o?.55:Math.PI+.7,p=.05*Math.sin(n*.9+l)+(c(l+.3,u)-c(l-.3,u))*1.4;r.push({shape:o?`ship`:`pirate`,x:l,y:v-.03+c(l,u)*1.2-1.1*(1-d),z:u,size:1,turn:f,white:o,seed:.3,tip:[p,(c(l,u+.3)-c(l,u-.3))*1.2+.3*(1-d)]}),i.push(l,u,Math.sin(f)*R(d),Math.cos(f)*R(d))}return{things:r,hulls:i}}function pt(e,t){let n=[0,0,0,0,0,0,0,0],[r,i,a]=[[],[0,1,0],[]],c={now:[...t],goal:[...t],quickness:5,shape:1,get matrix(){return r},get eye(){return i},get sights(){return a},steer(e){let{now:t,goal:r,quickness:i}=c;for(let a=0;a<8;a++){let[o,s]=[(t[a]??0)-(r[a]??0),Math.exp(-i*e)],c=(n[a]??0)+o*i;t[a]=(r[a]??0)+(o+c*e)*s,n[a]=((n[a]??0)-c*i*e)*s}},jump(){c.goal.forEach((e,t)=>c.now[t]=e),n.fill(0)},focus(t=0,n=0){let[l,u,d,f,p,m,h,g]=c.now,_=o({yaw:l,pitch:u,zoom:d,x:f,z:p},c.shape),[v,y,ee]=[e.clientWidth,e.clientHeight,g/c.shape],[b,x]=[g/v,ee/y],[S,te]=[2*(m+t)/v-1,1-2*(h+n)/y],ne=Math.hypot(_.eye[0],_.eye[1],_.eye[2]),[C,w]=[Math.max(.5,ne-17),ne+30],[re,ie]=[(w+C)/(w-C),-2*w*C/(w-C)];r=[0,1,2,3].flatMap(e=>{let[t=0,n=0,,r=0]=_.matrix.slice(e*4,e*4+4);return[t*b+r*S,n*x+r*te,re*r+(e===3?ie:0),r]}),i=_.eye;let ae=(e,t)=>s(_,(e-m)/g+.5,(t-h)/ee+.5).way,[T,E,D]=[ae(v/2,y/2),ae(v,y/2),ae(v/2,0)];a=[...T,...E.map((e,t)=>e-(T[t]??0)),...D.map((e,t)=>e-(T[t]??0))]},onPage([t,n,i]){let a=e=>(r[e]??0)*t+(r[e+4]??0)*n+(r[e+8]??0)*i+(r[e+12]??0);return[(a(0)/a(3)/2+.5)*e.clientWidth,(.5-a(1)/a(3)/2)*e.clientHeight]}};return c}var mt=4e6;function ht(e,t){let[n,r]=[e.clientWidth,e.clientHeight];if(n===0||r===0)return!1;let i=Math.min(t,Math.sqrt(mt/(n*r))),[a,o]=[Math.round(n*i),Math.round(r*i)];return a===e.width&&o===e.height?!1:([e.width,e.height]=[a,o],!0)}var gt=Math.PI/2;function _t(){let e=o({yaw:0,pitch:gt,zoom:1,x:0,z:0},1);return 1/(a(e,[4,0,0])[0]-a(e,[-4,0,0])[0])}var Y=(e,t,n,r)=>[[1,1,1],[2.76,.4,.55],[4.1,.13,.3]].map(([i=1,a=1,o=1])=>j(e,t*i,n*a,r*o,{rise:.004})),X=(e,t,n,r)=>[j(e,t,n,.036,{rise:.003,to:t*.94}),j(e,t*1.58,n*.42,.02,{rise:.003}),A(e,.05,n*.5,900,r)],vt={screws:{seconds:1.12,peak:.13,strikes:[0,1,2,3].flatMap(e=>[j(.16*e,300+40*e,.4,.11,{to:420+50*e,rise:.05,overtone:.5}),A(.16*e,.3,.35,1100,5+e),...Y(.16*e+.5,640+30*e,.14,.05)])},creak:{seconds:.13,peak:.14,strikes:[j(0,410,.6,.03,{to:520,rise:.012,overtone:.6}),A(0,.1,.4,1200,11)]},creak2:{seconds:.15,peak:.13,strikes:[j(0,370,.6,.034,{to:455,rise:.012,overtone:.6}),A(0,.12,.4,1100,12)]},pop:{seconds:.5,peak:.16,strikes:[...X(0,300,.8,13),...Y(.015,620,.5,.12)]},seam:{seconds:1.5,peak:.15,strikes:[...X(0,220,1,17),A(.1,1.35,.9,520,19),j(.12,220,.24,.4,{to:261.6,rise:.2}),j(.3,392,.12,.4,{rise:.15})]},grab:{seconds:.18,peak:.12,strikes:[...X(0,340,.7,23),...Y(.01,720,.16,.05)]},scrape:{seconds:.25,peak:.16,strikes:[A(0,.22,1,1500,29),...Y(0,560,.34,.08)]},scrape2:{seconds:.27,peak:.15,strikes:[A(0,.24,1,1300,31),...Y(0,610,.34,.08)]},back:{seconds:.4,peak:.16,strikes:[...X(0,250,1,37),...Y(0,480,.4,.09),...X(.09,300,.3,38)]},free:{seconds:1.9,peak:.2,strikes:[A(0,.3,.8,1500,41),...Y(0,587.3,.8,.5),...Y(.02,880,.3,.42),j(.05,293.7,.5,.42,{rise:.02}),j(.1,440,.35,.42,{rise:.03})]},whoosh:{seconds:1.15,peak:.15,strikes:[A(0,.75,1,420,43),A(.35,.8,1.1,800,47),j(.1,200,.2,.3,{to:320,rise:.3})]},slam:{seconds:1.3,peak:.25,strikes:[j(0,210,1.3,.1,{to:130,rise:.003,overtone:.6}),...X(0,260,1,53),A(0,.5,1.6,700,59),...X(.19,290,.45,61),A(.25,1,.9,560,67)]},returns:{seconds:.42,peak:.12,strikes:[j(0,1250,.6,.3,{to:520,rise:.12}),A(0,.4,.5,1300,71)]},stick:{seconds:1.05,peak:.21,strikes:[...X(0,230,1.2,73),...[0,1,2,3,4,5,6].map(e=>j(.02+e*.075,392+e%2*6,.6*.72**e,.05,{rise:.006,overtone:.5}))]},grow:{seconds:1.55,peak:.14,strikes:[A(0,1.4,.6,600,79),...[261.6,329.6,392,440,523.3,587.3,659.3,784].map((e,t)=>j(.05+t*.12,e*.8,.5,.09,{to:e,rise:.012,overtone:.15}))]}},yt=Object.keys(vt),bt=(e,n)=>t(vt[e],n),xt=new Map,St=48e3;function Ct(t,r){e().data.settings.soundOn&&n({name:t,make(e){let n=xt.get(t);return n?.rate===e?n.samples:r(e)}})}var wt=e=>Ct(`flip-${e}`,t=>bt(e,t));function Tt(){if(!e().data.settings.soundOn)return[];let n=(e,t)=>()=>{xt.has(e)||xt.set(e,{rate:St,samples:t(St)})};return[...yt.map(e=>n(`flip-${e}`,t=>bt(e,t))),...Object.keys(Ot).map(e=>()=>{for(let r of[0,1,2])for(let i of[!1,!0])n(At(e,r,i),n=>t(jt(e,r,i),n))()})]}async function Et(t,n){if(e().data.settings.soundOn)for(let e of t){if(n.aborted)return;let t=`flip-${e}`;xt.has(t)||xt.set(t,{rate:St,samples:bt(e,St)}),await new Promise(e=>setTimeout(e,16))}}function Dt(t){e().data.settings.vibrationOn&&r(t)}var Ot={p:620,n:470,b:500,r:430,q:370,k:350,screw:760},kt=[.045,.08,.12],At=(e,t,n)=>`flip-knock-${e}-${t}-${n}`,jt=(e,t,n)=>e===`screw`?{seconds:.4,peak:kt[t],strikes:Y(0,Ot.screw,1,.09)}:{seconds:.2,peak:kt[t],strikes:X(0,Ot[e]*(n?1.28:1),1,Ot[e])},Mt=4,[Nt,Pt]=[0,0];function Ft({kind:e,hard:n,piece:r}){let i=performance.now();if(i-Nt>100&&([Nt,Pt]=[i,0]),Pt++>=Mt)return;let a=n>6.5?2:+(n>3);Ct(At(e,a,r),n=>t(jt(e,a,r),n))}var It=()=>new Promise(e=>setTimeout(e,16)),Lt;function Rt(){return Lt??=zt().catch(e=>{throw Lt=void 0,e}),Lt}async function zt(){let e=await x();await It();let{things:t,posts:n}=k();await It();let r=await _(p(D,n,32)),i=await _(m()),a=[];for(let[e,t]of D.kinds.entries())t===h.mountain&&(await It(),a.push(g(D,e)));return{shapes:new Map([...e,[`mountains`,d(...a)]]),things:t,awash:new Set(t.filter(({x:e,z:t})=>n.some(n=>n.foam&&Math.hypot(n.x-e,n.z-t)<.3))),heights:r,ripples:i}}var Z={wood:0,brass:1,steel:2},Bt=`
uniform vec3 eye;
/** The picture of the shadows covers more or less of the room; this keeps their edges equally soft. */
uniform float blur;
/** Where light breaks out, and how strongly; and its colour. */
uniform vec4 beam;
uniform vec3 beamTone;
/** How dark it is around the pool of light, its middle, and how wide it is. */
uniform vec4 pool;
vec3 shownAs(vec3 c) {
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
/** The picture of a surface with the light of the beam on it, in the mood of the room. */
vec3 staged(vec3 c, vec3 base, vec3 p, vec3 n) {
  float dark = pool.x * smoothstep(.55, 1.5, length((p.xz - pool.yz) * vec2(1., .82)) / pool.w);
  c *= 1. - .8 * dark;
  if (beam.w > 0.) {
    vec3 to = beam.xyz - p;
    float far = dot(to, to), got = beam.w * (.3 + .7 * max(dot(n, to / sqrt(far + 1e-4)), 0.)) / (.22 + far);
    c = 1. - (1. - c) * (1. - shownAs(base * beamTone * got));
  }
  return c;
}`,Vt=`${N}
in vec3 at, up;
/** How much light arrives, and twice the number of the stuff. */
in float light;
/** Where the foot is, and its size. */
in vec4 spot;
/** How it is turned: a quaternion. */
in vec4 spin;
/** 1 for White; how strongly its edge glows, less than 0 in red; how hot the metal is; what is below this height is inside the board. */
in vec4 state;
uniform mat4 camera;
out vec3 wood, place, facing, straight;
out float open;
flat out int stuff;
flat out vec4 own, turn;
vec3 spun(vec3 v) { return v + 2. * cross(spin.xyz, cross(spin.xyz, v) + spin.w * v); }
void main() {
  wood = at;
  straight = up;
  facing = spun(up);
  stuff = int(light * .5 + .25);
  open = light - 2. * float(stuff);
  own = state;
  turn = spin;
  place = spun(at) * spot.w + spot.xyz;
  gl_Position = camera * vec4(place, 1);
}`,Ht=`${N}
in vec3 wood, place, facing, straight;
in float open;
flat in int stuff;
flat in vec4 own, turn;
/** For Black and for White: the two colours of the wood, and how strong its pattern is. */
uniform vec3 early[2], late[2];
uniform float gain[2];
/** What is written on the blade: how deep it is cut in. */
uniform sampler2D runes;
/** Where the first letter is under the foot, how high one is, half the width of a letter. */
uniform vec3 script;
out vec4 colour;
${P}
${Bt}
vec3 spun(vec3 v) { return v + 2. * cross(turn.xyz, cross(turn.xyz, v) + turn.w * v); }
float cutAt(vec2 p) {
  vec2 q = vec2(p.x / script.z * .5 + .5, (-p.y - script.x) / (script.y * 7.));
  return min(q.x, q.y) < 0. || max(q.x, q.y) > 1. ? 0. : texture(runes, q).r;
}
void main() {
  if (place.y < own.w) discard;
  int side = own.x > .5 ? 1 : 0;
  Surface s = varnished(wood, early[side], late[side], gain[side], straight);
  vec3 ember = vec3(0);
  if (stuff == ${Z.wood} && wood.y < .0005) s = felt(wood, s.up);
  if (stuff == ${Z.brass}) {
    float worn = noise(wood * 60.) * .5 + noise(wood * 23.) * .5, r = length(wood.xz);
    // Turned on a lathe: fine rings on the head.
    vec3 round = wood.y > .01 && r > .01 ? vec3(wood.x, 0., wood.z) / r * sin(r * 420.) * .05 * smoothstep(.5, .9, straight.y) : vec3(0);
    s = Surface(vec3(.05, .026, .006), mix(vec3(.95, .68, .3), vec3(.78, .47, .17), worn), normalize(straight + round), 0., .16, 0.);
  } else if (stuff == ${Z.steel}) {
    float line = noise(vec3(wood.x * 9., wood.y * 150., wood.z * 9.)), side_ = sign(wood.z);
    // The flat side is ground hollow: so it catches the light somewhere from every side.
    float hollow = abs(straight.z) > .5 ? clamp(wood.x / .14, -1., 1.) : 0.;
    s = Surface(vec3(.03), vec3(.86, .9, .97) * (.86 + .2 * line), normalize(straight + vec3(-.42 * hollow, .22 + .05 * (line - .5), 0.)), 0., .14, 0.);
    // Letters cut into the steel and filled with gold. They can be read from both sides.
    vec2 q = vec2(wood.x * side_, wood.y), e = vec2(.006, 0.);
    float deep = cutAt(q);
    if (deep > .01 && abs(straight.z) > .5) {
      vec2 slope = vec2(cutAt(q + e) - cutAt(q - e), cutAt(q + e.yx) - cutAt(q - e.yx));
      s.up = normalize(s.up + vec3(slope.x * side_, slope.y, 0.) * .8);
      s.metal = mix(s.metal, vec3(1., .66, .22), smoothstep(.25, .7, deep));
      s.base = mix(s.base, vec3(.12, .05, .008), smoothstep(.25, .7, deep));
      ember = vec3(1., .42, .06) * .75 * own.z * smoothstep(.3, .8, deep);
    }
    ember += vec3(1., .72, .35) * own.z * .35 * pow(1. - abs(straight.z), 2.);
  }
  vec3 n = normalize(spun(s.up)), v = normalize(eye - place);
  float seen = dot(n, KEY) > 0. ? lit(place + normalize(facing) * .02, .0035 * blur) : 0.;
  // Steel in the light of the slot would be nothing but white.
  vec3 c = staged(shine(s, n, v, open, seen), s.base + s.metal * (stuff == ${Z.steel} ? .12 : .6), place, n) + ember;
  // As on the board of the trainer: a bright edge for who is meant, a red one for a king in check.
  c = mix(c, own.y < 0. ? vec3(1., .12, .06) : vec3(1., .83, .35), abs(own.y) * (.12 + .75 * pow(1. - max(dot(n, v), 0.), 2.)));
  colour = vec4(min(c, 1.), 1);
}`,Ut=`${N}
in vec3 at, up;
uniform mat4 camera, body;
out vec3 local, place, straight;
void main() {
  local = at;
  straight = up;
  place = (body * vec4(at, 1)).xyz;
  gl_Position = camera * vec4(place, 1);
}`,Wt=`${N}
in vec3 local, place, straight;
uniform mat4 body;
/** The letters and numbers of the frame, one after the other, and 1 when Black sits in front. */
uniform sampler2D letters;
uniform float black;
/** The holes of the screws: the place, and how far each is open. */
uniform vec3 holes[4];
/** The slot of the blade: its middle, half its width, and how strongly it shines. */
uniform vec4 slot;
/** Light between the two halves of the board. */
uniform float seam;
uniform vec3 seamTone;
/** How wide the feet are that stand here: place and width. */
uniform vec3 feet[32];
out vec4 colour;
${P}
${Bt}
float letter(vec2 q, float number) {
  vec2 at = q / .27 + .5;
  if (min(at.x, at.y) < 0. || max(at.x, at.y) > 1.) return 0.;
  return texture(letters, vec2((number + at.x) / 16., at.y)).r;
}
void main() {
  // The same boards as in board3d/shaders.ts: whoever looks from one to the other sees no change.
  vec2 p = local.xz, side = abs(p);
  float out_ = max(side.x, side.y);
  vec2 cell = floor(p + 4.);
  bool dark = mod(cell.x + cell.y, 2.) > .5, top = straight.y > .9;
  float rough;
  vec3 cut = vec3(hash(vec3(cell, 1.)), hash(vec3(cell, 2.)), hash(vec3(cell, 3.))) * 5.;
  vec3 plankAt = dark ? vec3(p.y, p.x, 0) * .8 + cut : vec3(p.x, p.y, 0) * .8 + cut;
  bool frame = out_ > 4.;
  if (frame) plankAt = (side.x > side.y ? vec3(local.x, local.z, local.y) : vec3(local.z, local.x, local.y)) + 3.;
  float grain = plank(plankAt, rough);
  vec3 base = dark ? mix(vec3(.152, .061, .023), vec3(.085, .031, .012), grain) : mix(vec3(.43, .275, .135), vec3(.31, .18, .078), grain);
  if (frame) base = mix(vec3(.075, .03, .014), vec3(.034, .0135, .0075), grain);
  Surface s = Surface(base, vec3(0), normalize(straight), .45 - .2 * rough, .12, grain);
  float fine = max(fwidth(p.x), fwidth(p.y)), open = 1.;
  vec3 glow = vec3(0);
  if (frame && top) {
    float inlay = smoothstep(fine, 0., abs(out_ - 4.045) - .012);
    s.base = mix(s.base, vec3(.5, .34, .17), inlay);
    vec2 q = side.y > side.x ? vec2(fract(p.x + 4.) - .5, p.y) : vec2(p.x, fract(p.y + 4.) - .5);
    float ink = 0.;
    if (side.x < 4. && side.y > 4.) ink = letter(vec2(q.x, p.y - sign(p.y) * 4.24) * sign(p.y), mix(cell.x, 7. - cell.x, black));
    else if (side.y < 4. && side.x > 4.) ink = letter(vec2(p.x + -sign(p.x) * 4.24, q.y) * -sign(p.x), 8. + mix(7. - cell.y, cell.y, black));
    s.base = mix(s.base, vec3(.72, .58, .38), ink);
    for (int i = 0; i < 4; i++) {
      // A hole with a brass ring around it.
      float far = length(p - holes[i].xy), r = .2 * holes[i].z;
      if (holes[i].z <= 0. || far > r + .06) continue;
      float ring = smoothstep(fine, -fine, abs(far - r - .012) - .014);
      s.metal = mix(s.metal, vec3(.92, .64, .27), ring);
      s.base = mix(s.base, vec3(.05, .026, .006), ring);
      float hole = smoothstep(fine, -fine, far - r);
      s.base *= 1. - .97 * hole;
      s.lacquer *= 1. - hole;
      open *= 1. - .8 * hole;
    }
  } else if (!frame) {
    vec2 joint = abs(fract(p + .5) - .5);
    s.base *= mix(.72, 1., smoothstep(0., fine + .008, min(joint.x, joint.y)));
    float shade = 0.;
    for (int i = 0; i < 32; i++) if (feet[i].z > 0.) shade = max(shade, exp(-max(length(p - feet[i].xy) - feet[i].z, 0.) * 13.));
    open = 1. - .55 * shade;
    if (slot.z > 0.) {
      // The slot in which the blade was: dark steel at its edge, light in it.
      vec2 q = abs(p - slot.xy) - vec2(slot.z, .055);
      float far = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
      float rim = smoothstep(fine, -fine, abs(far - .018) - .018);
      s.metal = mix(s.metal, vec3(.5, .46, .4), rim);
      s.base = mix(s.base, vec3(.02), rim);
      float inner = smoothstep(fine, -fine, far);
      s.base *= 1. - inner;
      s.lacquer *= 1. - inner;
      glow += beamTone * (inner * min(slot.w, 1.) + .22 * slot.w * exp(-max(far, 0.) * 9.));
    }
  }
  if (!top && seam > 0.) glow += seamTone * seam * (smoothstep(.05, .0, abs(local.y + .15)) + .25 * smoothstep(-.02, -.15, local.y));
  vec3 n = normalize(mat3(body) * s.up), v = normalize(eye - place);
  float seen = dot(n, KEY) > 0. ? lit(place + n * .02, .0045 * blur) : 0.;
  colour = vec4(min(staged(shine(s, n, v, open, seen), s.base + s.metal * .5, place, n) + glow, 1.), 1);
}`,Gt=`${N}
in vec3 at;
uniform mat4 camera, body;
void main() { gl_Position = camera * body * vec4(at, 1); }`,Kt=`${N}
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 1, 1);
}`,qt=`${N}
in vec2 at;
uniform vec3 corners[3], table, table2;
/** How much of the table is seen; how high it is; half of the board; how high the board hovers. */
uniform vec4 plate;
uniform float seam;
uniform vec3 seamTone;
out vec4 colour;
${P}
${Bt}
void main() {
  vec3 way = corners[0] + corners[1] * at.x + corners[2] * at.y;
  vec2 p = eye.xz + way.xz * (plate.y - eye.y) / min(way.y, -.02);
  float half_ = plate.z;
  vec2 q = abs(p - vec2(.12, -.1)) - half_ + .25;
  float under = .55 * (1. - smoothstep(-.1, 1.35, length(max(q, 0.)) + min(max(q.x, q.y), 0.)));
  if (plate.x <= 0.) {
    if (under <= 0.) discard;
    colour = vec4(0, 0, 0, under);
    return;
  }
  float far = length(p) / (half_ * 2.3);
  vec3 base = mix(table, table2, smoothstep(.25, 1.35, far + .1 * dot(normalize(KEY.xz), -p) / half_)) * (.93 + .14 * noise(vec3(p * 70., 1.)));
  vec2 edge = abs(p) - half_;
  float beside = length(max(edge, 0.)) + min(max(edge.x, edge.y), 0.), near_ = exp(-3. * plate.w);
  vec3 at_ = vec3(p.x, plate.y, p.y);
  float seen = max(abs(p.x), abs(p.y)) < 30. ? lit(at_ + vec3(0, .012, 0), .006 * blur) : 1.;
  vec3 light = base * 2.6 * (.42 + .58 * seen) * (1. - .72 * near_ * exp(-max(beside, 0.) * 3.2));
  light += base * seamTone * seam * near_ * 9. * exp(-max(beside, 0.) * 1.1);
  vec3 c = staged(shownAs(light), base * 1.6, at_, vec3(0, 1, 0));
  colour = vec4(c * plate.x, max(plate.x, under));
}`,Jt=e=>{let t=Math.hypot(...e)||1;return[e[0]/t,e[1]/t,e[2]/t]};function Yt(){let e=u(c(`M0 0L.225 0Q.25 0 .25 .025L.25 .045Q.25 .064 .234 .074C.19 .108 .11 .136 0 .14`,48,.03),[[{out:[1,0,0],at:.036},{out:[-1,0,0],at:.036},{out:[0,-1,0],at:-.058}]],[.3,.75]),[t,n,r]=[20,.72,84],i=Re/3,a=(e,a)=>{let[o,s]=[e/t*2*Math.PI,-(a/r)*n],c=(s/i+3*e/t)%1,l=1-Math.abs(2*(c<0?c+1:c)-1),u=Math.min(1,(n+s)/.12+.15),d=(.084+.042*l)*u;return[d*Math.cos(o),s,d*Math.sin(o)]},o={vertices:[],triangles:[]};for(let e=0;e<=r;e++)for(let n=0;n<t;n++){let[i,s,c,l]=[a(n-1,e),a(n+1,e),a(n,Math.max(0,e-1)),a(n,Math.min(r,e+1))],u=Jt(I([s[0]-i[0],s[1]-i[1],s[2]-i[2]],[l[0]-c[0],l[1]-c[1],l[2]-c[2]]));if(o.vertices.push({at:a(n,e),up:u,light:.55+.45*Math.min(1,(Math.hypot(a(n,e)[0],a(n,e)[2])-.07)/.055)}),e===r)continue;let[d,f]=[e*t+n,e*t+(n+1)%t];o.triangles.push(d,f,d+t,f,f+t,d+t)}return f(Z.brass,d(e,o))}function Xt(){let e={vertices:[],triangles:[]},[t,n]=[.215,.042],r=(e,r)=>{let[i,a]=[t*e,n*Math.min(1,e*1.4)];return[[i,0],[i*.74,a],[-i*.74,a],[-i,0],[-i*.74,-a],[i*.74,-a]].map(([e,t])=>[e,r,t])},i=[r(1,.02),r(.94,-J+.42),r(.6,-J+.17),r(.02,-J)];return i.slice(1).forEach((t,n)=>{let r=i[n];for(let n=0;n<6;n++){let[i,a,o,s]=[r[n],r[(n+1)%6],t[(n+1)%6],t[n]],c=Jt(I([a[0]-i[0],a[1]-i[1],a[2]-i[2]],[s[0]-i[0],s[1]-i[1],s[2]-i[2]])),l=[(i[0]+a[0]+o[0]+s[0])/4,0,(i[2]+a[2]+o[2]+s[2])/4],u=c[0]*l[0]+c[2]*l[2]>0;u||(c=[-c[0],-c[1],-c[2]]);let d=e.vertices.length;for(let t of[i,a,o,s])e.vertices.push({at:t,up:c,light:1});e.triangles.push(...(u?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(e=>d+e))}}),f(Z.steel,e)}var Q=(e,t,n)=>[0,1,2,3].flatMap(r=>Array.from({length:6},(i,a)=>{let o=(r+a/5)*Math.PI/2,[s,c]=[r===0||r===3?1:-1,r<2?1:-1];return[s*(e-t)+t*Math.cos(o),n,c*(e-t)+t*Math.sin(o)]})),Zt=e=>l(e.map(e=>({points:e.slice().reverse(),light:1})));function Qt(){let[e,t,n]=[Q(W-.05,.05,0),Q(W,.1,-.05),Q(W,.1,-q)],r={vertices:[[0,0,0],...e].map(e=>({at:e,up:[0,1,0],light:1})),triangles:e.flatMap((t,n)=>[0,1+(n+1)%e.length,1+n])};return d(r,Zt([n,t,e]))}function $t(){let e=.035,t=[Q(W,.12,-i+q),Q(W,.12,-.015),Q(W-.05,.07,e)],n=[Q(4.03,.001,e),Q(4,.001,.0050000000000000044),Q(4,.001,v-.12)],r={vertices:[],triangles:[]},[a,o]=[t[2]??[],n[0]??[]];for(let e of[...a,...o])r.vertices.push({at:e,up:[0,1,0],light:1});return a.forEach((e,t)=>{let[n,i]=[(t+1)%a.length,a.length];r.triangles.push(t,i+t,n,n,i+t,i+n)}),d(Zt(t),Zt(n),r)}function en(){let[e,t]=[Q(W-.03,.1,-.07),Q(W-.03,.1,-.13)],n=(e,t)=>({vertices:[[0,e[0]?.[1]??0,0],...e].map(e=>({at:e,up:t,light:1})),triangles:e.flatMap((n,r)=>t[1]>0?[0,1+(r+1)%e.length,1+r]:[0,1+r,1+(r+1)%e.length])});return d(n(e,[0,1,0]),n(t,[0,-1,0]),Zt([t,e]))}var tn=[.16,.86,.95],nn=[.26,.285,.15],rn=`CHESS 2`,an=3072,[on,sn]=[11.7,9.7],[cn,ln]=[12,16],un=12,$={depth:0,letters:1,runes:2,ground:3,cells:4,ripple:5,veil:6,billow:7};function dn(e,t,n,r,i){let a=document.createElement(`canvas`);a.width=i?t*e.length:t,a.height=i?n:n*e.length;let o=a.getContext(`2d`);return o&&(o.fillStyle=`#fff`,o.font=r,o.textAlign=`center`,o.textBaseline=`middle`,[...e].forEach((e,r)=>o.fillText(e,(i?r*t:0)+t/2,(i?0:r*n)+n*.53))),a}function fn({side:e,far:t,near:n,high:r}){let a=F(oe),o=[-e,e].flatMap(e=>[-t,n].flatMap(t=>[-i-.05,r].map(n=>[e,n,t]))),s=Array(16).fill(0),c=[1,1];return[0,1,2].forEach(e=>{let t=a.map(t=>t[e]??0),n=o.map(e=>e.reduce((e,n,r)=>e+n*(t[r]??0),0)),[r,i]=[Math.min(...n),Math.max(...n)];e<2&&(c[e]=i-r);let l=(e===2?-2:2)/(i-r);t.forEach((t,n)=>s[n*4+e]=t*l),s[12+e]=-(r+i)/2*l}),s[15]=1,{matrix:s,spans:c}}function pn(e){let t=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0,powerPreference:`high-performance`});if(!t)return;let n=[`at`,`up`,`light`,`spot`,`spin`,`state`],r=[`at`,`up`,`light`,`spot`,`state`,`lean`,`more`],a={figure:M(t,Vt,Ht,n),shadow:M(t,Vt,se,n),board:M(t,Ut,Wt,[`at`,`up`]),core:M(t,Gt,se,[`at`,`up`]),table:M(t,Kt,qt,[`corner`])},o=Object.values(a),s,c=[];t.activeTexture(t.TEXTURE0);let l=Math.min(an,t.getParameter(t.MAX_TEXTURE_SIZE)),u=ce(t,l),d=(e,n=t.TEXTURE_2D)=>{t.activeTexture(t.TEXTURE0+e),t.bindTexture(n,t.createTexture())};d($.letters),t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,dn(`abcdefgh12345678`,64,64,`600 60px system-ui, sans-serif`,!0)),le(t),d($.runes),t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,dn(rn,128,128,`700 118px Georgia, "Noto Serif", serif`,!1)),t.generateMipmap(t.TEXTURE_2D),le(t),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR);let f=(e,n,r)=>{let i=t.createVertexArray();t.bindVertexArray(i),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,e,t.STATIC_DRAW);let a=n.reduce((e,t)=>e+t,0)*4,o=0;return n.forEach((e,n)=>{t.enableVertexAttribArray(n),t.vertexAttribPointer(n,e,t.FLOAT,!1,a,o*4),o+=e}),r&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(r),t.STATIC_DRAW)),i},p=({vertices:e,triangles:t})=>({array:f(new Float32Array(e.flatMap(({at:e,up:t})=>[...e,...t])),[3,3],t),count:t.length}),[m,h,g]=[p(Qt()),p($t()),p(en())],_=f(new Float32Array([-1,-1,1,-1,-1,1,1,1]),[2]),v=({array:e,count:n})=>{t.bindVertexArray(e),t.drawElements(t.TRIANGLES,n,t.UNSIGNED_INT,0)},y=e=>{let n=new Map,r=t.createBuffer();return{stock:n,add(r,{vertices:i,triangles:a}){let o=new Float32Array(i.length*7);i.forEach(({at:e,up:t,light:n,stuff:r=0},i)=>o.set([...e,...t,n+2*r],i*7));let s=f(o,[3,3,1],a);for(let n=3;n<3+e/4;n++)t.enableVertexAttribArray(n),t.vertexAttribDivisor(n,1);n.set(r,{array:s,count:a.length,first:0,copies:0})},stand(i){let a=[];for(let[t,r]of n){let n=i.get(t)??[];[r.first,r.copies]=[a.length/e,n.length/e];for(let e of n)a.push(e)}t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,new Float32Array(a),t.DYNAMIC_DRAW)},draw(){t.bindBuffer(t.ARRAY_BUFFER,r);for(let{array:r,count:i,first:a,copies:o}of n.values())if(o!==0){t.bindVertexArray(r);for(let n=0;n<e/4;n++)t.vertexAttribPointer(3+n,4,t.FLOAT,!1,e*4,(a*e+n*4)*4);t.drawElementsInstanced(t.TRIANGLES,i,t.UNSIGNED_INT,0,o)}}}},x=y(cn),E=y(ln);x.add(`screw`,Yt()),x.add(`blade`,Xt());let O,k,A=new Float32Array(D.width*D.height*4),j=!1;t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE),t.clearColor(0,0,0,0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);let N=e=>{if(t.isContextLost())return!1;for(;e[0]?.ready();)e[0].check(),e.shift();return e.length===0},P=({use:e,place:n},r,i,a,o)=>{e(),t.uniformMatrix4fv(n(`camera`),!1,r.matrix),t.uniformMatrix4fv(n(`lamp`),!1,i),t.uniformMatrix4fv(n(`body`),!1,o),t.uniform3fv(n(`eye`),r.eye),t.uniform1f(n(`blur`),a),t.uniform4fv(n(`beam`),r.beam),t.uniform3fv(n(`beamTone`),r.beamTone),t.uniform4fv(n(`pool`),r.pool),t.uniform1f(n(`seam`),r.seam),t.uniform3fv(n(`seamTone`),tn),t.uniform1i(n(`depth`),$.depth)},F=({use:e,place:n},r,i,a,o,s,c)=>{e();let{time:l=0,swell:u=1,hulls:d=[]}=r.sea??{};t.uniformMatrix4fv(n(`camera`),!1,i),t.uniformMatrix4fv(n(`lamp`),!1,s),t.uniform2f(n(`spread`),on/c[0],sn/c[1]),t.uniform3fv(n(`eye`),a),t.uniform1f(n(`time`),l),t.uniform2f(n(`size`),D.width,D.height),t.uniform4fv(n(`hulls`),Array.from({length:ae.hulls*4},(e,t)=>d[t]??0));for(let[e,r]of Object.entries($))t.uniform1i(n(e),r);let f={...T.study,sun:o,swell:T.study.swell*u};for(let[e,r]of Object.entries(f)){let i=n(e===`floor`?`floor_`:e);i&&ue(t,i,typeof r==`number`?[r]:r)}};return{ready:()=>N(o),seaReady:()=>s!==void 0&&N(c),shape:(e,t)=>x.add(e,t),sea({shapes:e,heights:n,ripples:i}){s={thing:M(t,C,re,r),shade:M(t,C,te,r),land:M(t,b,ne,[`corner`]),sea:M(t,ee,S,[`corner`]),frame:M(t,ie,w,[`at`,`up`])},c=Object.values(s);for(let[t,n]of e)E.add(t,n);d($.ground),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texImage2D(t.TEXTURE_2D,0,t.RGBA16F,n.width,n.height,0,t.RGBA,t.FLOAT,n.data),le(t),d($.cells),D.kinds.forEach((e,t)=>A[t*4]=e),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,D.width,D.height,0,t.RGBA,t.FLOAT,A);for(let e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.NEAREST);d($.ripple),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,256,256,0,t.RGBA,t.UNSIGNED_BYTE,i),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_ALIGNMENT,1),d($.veil),t.texImage2D(t.TEXTURE_2D,0,t.R8,1,1,0,t.RED,t.UNSIGNED_BYTE,new Uint8Array(1)),le(t),d($.billow,t.TEXTURE_3D),t.texImage3D(t.TEXTURE_3D,0,t.R8,1,1,1,0,t.RED,t.UNSIGNED_BYTE,new Uint8Array(1)),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR);let a=D.width*un,o=new Float32Array(2*(a+1)**2),l=new Uint32Array(6*a*a);for(let e=0;e<=a;e++)for(let t=0;t<=a;t++){let n=e*(a+1)+t;o.set([t/un-D.width/2,e/un-D.height/2],2*n),t<a&&e<a&&l.set([n,n+a+1,n+1,n+1,n+a+1,n+a+2],6*(e*a+t))}O=k={array:f(o,[2],l),count:l.length}},draw(n){if(t.isContextLost()||e.width===0||e.height===0)return;let{matrix:r,spans:o}=fn(n.reach),c=(on/o[0]+sn/o[1])/2,d=Ye(n.board),f=Ze(n.board),p=s&&O&&k&&n.sea?s:void 0,y=new Map;for(let{shape:e,white:t,at:r,spin:i,size:a,glow:o=0,heat:s=0,cut:c=-99}of n.figures){let n=y.get(e)??[];n.push(...r,a,...i,+!!t,o,s,c),y.set(e,n)}if(x.stand(y),p&&n.sea){let e=new Map;for(let{shape:t,x:r,y:i,z:a,size:o,turn:s,white:c,seed:l,tip:u=[0,0],bend:d=0}of n.sea.things){let n=e.get(t)??[];n.push(r,i,a,o,s,+!!c,l,0,...u,0,d,0,0,0,0),e.set(t,n)}E.stand(e)}if(t.bindVertexArray(null),t.activeTexture(t.TEXTURE0),t.bindFramebuffer(t.FRAMEBUFFER,u),t.viewport(0,0,l,l),t.clear(t.DEPTH_BUFFER_BIT),t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(1.5,3),a.shadow.use(),t.uniformMatrix4fv(a.shadow.place(`camera`),!1,r),x.draw(),n.table>0&&(a.core.use(),t.uniformMatrix4fv(a.core.place(`camera`),!1,r),t.uniformMatrix4fv(a.core.place(`body`),!1,d),v(g)),p&&n.sea&&(p.shade.use(),t.uniformMatrix4fv(p.shade.place(`camera`),!1,U(r,f)),t.uniform1f(p.shade.place(`time`),n.sea.time),E.draw()),t.disable(t.POLYGON_OFFSET_FILL),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),P(a.figure,n,r,c,d),t.uniform1i(a.figure.place(`runes`),$.runes),t.uniform3fv(a.figure.place(`script`),nn),[`black`,`white`].forEach((e,n)=>{t.uniform3fv(a.figure.place(`early[${n}]`),de[e].early),t.uniform3fv(a.figure.place(`late[${n}]`),de[e].late),t.uniform1f(a.figure.place(`gain[${n}]`),de[e].gain)}),x.draw(),P(a.board,n,r,c,d),t.uniform1i(a.board.place(`letters`),$.letters),t.uniform1f(a.board.place(`black`),Number(n.black)),t.uniform3fv(a.board.place(`holes`),n.holes),t.uniform4fv(a.board.place(`slot`),n.slot),t.uniform3fv(a.board.place(`feet`),Array.from({length:96},(e,t)=>n.feet[t]??0)),v(m),p&&O&&k&&n.sea){let i=_e(f,n.eye),a=i[1]>0,[s,c,l]=[U(n.matrix,f),ve(f,oe),U(r,f)];if(F(p.frame,n,s,i,c,l,o),v(h),a||!j){a||t.viewport(0,0,1,1),j=!0;for(let e=0;e<n.sea.feet.length;e++)A[e*4+1]=n.sea.feet[e]??0;t.activeTexture(t.TEXTURE0+$.cells),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texSubImage2D(t.TEXTURE_2D,0,0,0,D.width,D.height,t.RGBA,t.FLOAT,A),F(p.thing,n,s,i,c,l,o),E.draw(),F(p.land,n,s,i,c,l,o),v(O),F(p.sea,n,s,i,c,l,o),v(k),t.viewport(0,0,e.width,e.height)}}else I(n,r,c,f);t.disable(t.CULL_FACE),t.enable(t.BLEND),t.depthFunc(t.LEQUAL),P(a.table,n,r,c,d),t.uniform3fv(a.table.place(`corners`),n.sights),t.uniform3fv(a.table.place(`table`),T.study.table),t.uniform3fv(a.table.place(`table2`),T.study.table2),t.uniform4f(a.table.place(`plate`),n.table,-i,W,n.board.lift),t.bindVertexArray(_),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.depthFunc(t.LESS),t.disable(t.BLEND),t.enable(t.CULL_FACE)},free(){let e=()=>{[...o,...c].every(e=>e.ready())?t.getExtension(`WEBGL_lose_context`)?.loseContext():setTimeout(e,250)};e()}};function I(e,t,n,r){P(a.board,{...e,seam:0,slot:[0,0,0,0],holes:Array(12).fill(0)},t,n,r),v(h)}}export{Ye as A,Ie as B,Be as C,qe as D,Le as E,Se as F,me as G,Fe as H,G as I,V as J,z as K,be as L,lt as M,Je as N,Ve as O,nt as P,Ce as R,Re as S,$e as T,Pe as U,Me as V,fe as W,R as X,ge as Y,q as _,wt as a,st as b,Tt as c,ht as d,_t as f,J as g,ft as h,Et as i,Ze as j,Ge as k,gt as l,dt as m,It as n,Ft as o,ut as p,B as q,Rt as r,Dt as s,pn as t,pt as u,ct as v,Ue as w,Ke as x,ot as y,Ne as z};