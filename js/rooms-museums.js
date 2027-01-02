/* rooms-museums.js: the Art Museum's Great Stair Hall and the Franklin Institute, at real
   size, and RoomKit, the parts these and the libraries (rooms-books.js) are built from.
   They plug into Indoors (indoors.js). Tasks and pay are the first game's (landmarks85.js);
   the rooms are new. What is measured and what is a guess: docs/museums-libraries.md. */
'use strict';
const RoomKit=(()=>{
 const H=Math.PI/2, /* Boxes with a real surface. Brick, wood and stone pictures have their own colour, so what is passed only tints them. */
 PALE={brick:.86,wood:.78,herringbone:.78,travertine:.6,marble:.35},pale=(k,c)=>PALE[k]?'#'+C(c).clone().lerp(C('#ffffff'),PALE[k]).getHexString():c,T=(B,k)=>{const g=B.tex(k);return{box:(x,y,z,w,h,d,c,o)=>g.box(x,y,z,w,h,d,pale(k,c),o),bx:(x,y,z,w,h,d,c,o)=>g.bx(x,y,z,w,h,d,pale(k,c),o),on(f){f(g)}}},m4=new T3.Matrix4(),q4=new T3.Quaternion(),UP=V3(0,1,0),ONE=V3(1,1,1);
 /* draw in a frame standing at x, y, z and turned by ry: its front is +z */
 function frame(g,x,y,z,ry,f){const was=g.base;g.base=new T3.Matrix4().compose(V3(x,y,z),q4.setFromAxisAngle(UP,ry),ONE);f(g);g.base=was}
 function floor(B,k,x0,z0,x1,z1,y,col,th=.3){B.I.fl.push({x0,x1,z0,z1,y});T(B,k).box((x0+x1)/2,y-th/2,(z0+z1)/2,x1-x0,th,z1-z0,col)}
 const ceil=(B,k,x0,z0,x1,z1,y,col)=>B.ceil(x0,z0,x1,z1,y,pale(k,col),{tex:k});
 function block(B,k,x0,z0,x1,z1,y,h,col,solid=1){T(B,k).bx((x0+x1)/2,y,(z0+z1)/2,x1-x0,h,z1-z0,col);if(solid)B.hit((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,0,{y0:y,y1:y+h,low:h<1.5?1:0})}
 /* a wall along x or z, `at` its middle, with doorways [middle, width, height] */
 function run(B,k,ax,a,b,at,h,col,gaps=[],o={}){
  const t=o.t||.4,y=o.y||0,tr=o.trim||'#e8dfc8',put=(u,v,y0,hh,c,th=t,K=k)=>{if(v-u>.005&&hh>.005)ax==='x'?T(B,K).bx((u+v)/2,y0,at,v-u,hh,th,c):T(B,K).bx(at,y0,(u+v)/2,th,hh,v-u,c)};
  const solid=(u,v)=>{const m=(u+v)/2,l=(v-u)/2;ax==='x'?B.hit(m,at,l,t/2,0,{y0:y,y1:y+h}):B.hit(at,m,t/2,l,0,{y0:y,y1:y+h})};let c=a;
  for(const [m,w,dh=2.8] of[...gaps.slice().sort((p,q)=>p[0]-q[0]),[b+50,100]]){
   const e=Math.min(b,m-w/2);
   if(e>c+.01){put(c,e,y,h,col);solid(c,e);if(o.dado)put(c,e,y,o.dh||1.1,o.dado,t+.08,o.dk||k);if(!o.bare){put(c,e,y,.18,tr,t+.12);put(c,e,y+h-.22,.22,tr,t+.16)}}
   if(m-w/2<b){put(m-w/2,m+w/2,y+dh,h-dh,col);if(h>dh)ax==='x'?B.hit(m,at,w/2,t/2,0,{y0:y+dh,y1:y+h,lid:1}):B.hit(at,m,t/2,w/2,0,{y0:y+dh,y1:y+h,lid:1});for(const s of[-1,1])put(m+s*(w/2+.02)-.12,m+s*(w/2+.02)+.12,y,dh,tr,t+.14);put(m-w/2-.14,m+w/2+.14,y+dh-.02,.24,tr,t+.18)}c=m+w/2
  }
 }
 /* B.stairs along z, with a dark edge on every step so that you can see them */
 function steps(B,x0,z0,x1,z1,ya,yb,col){
  B.stairs(x0,z0,x1,z1,ya,yb,'z',col);const n=Math.max(2,Math.round(Math.abs(yb-ya)/.18)),L=z1-z0,up=yb>ya,c=shade(col,.6);for(let i=0;i<n;i++){const y=lerp(ya,yb,(i+(up?1:0))/n),z=z0+L*(i+(up?0:1))/n;B.g.box((x0+x1)/2,y-.03,z+(up?-.004:.004),x1-x0,.045,.02,c)}
 }
 /* the street door at the origin, seen from inside */
 function door(B,w,h,o={}){
  const g=B.g,f=o.frame||'#3b2c20',n=Math.max(2,Math.round(w/1.1));g.box(0,h/2,.12,w,h,.06,f);for(let i=0;i<n;i++){const u=(i+.5)*w/n-w/2;g.box(u,h*.5+.08,.07,w/n-.24,h-.56,.05,'#dcecf2',{glow:.85});g.box(u,h*.34,.03,w/n-.24,.07,.05,f);g.box(u+(i<n/2?1:-1)*(w/n/2-.17),1.05,-.02,.04,.5,.06,'#c8a85a')}
  B.hit(0,.3,w/2+.3,.25);B.exit()
 }
 /* daylight: a tall window on a wall, facing ry */
 function window_(B,x,y,z,ry,w,h,o={}){const n=o.n||Math.max(1,Math.round(w/.9)),m=Math.max(1,Math.round(h/1.1)),f=o.frame||'#efe8d8';frame(B.g,x,y,z,ry,g=>{
  g.box(0,0,.02,w,h,.04,o.sky||'#d6e9f4',{glow:o.glow||.95});for(let i=0;i<=n;i++)g.box(-w/2+i*w/n,0,.07,i%n?.05:.14,h,.1,f);for(let j=0;j<=m;j++)g.box(0,-h/2+j*h/m,.07,w,j%m?.05:.14,.1,f);g.box(0,-h/2-.1,.14,w+.3,.1,.28,f);
  if(o.arch){for(let i=0;i<9;i++){const a=(i+.5)*Math.PI/9;g.box(Math.cos(a)*w*.25,h/2+Math.sin(a)*w*.25,.02,w*.5,w*.5/8.2*1.45,.04,o.sky||'#d6e9f4',{glow:.95,rz:a});g.box(Math.cos(a)*w/2,h/2+Math.sin(a)*w/2,.08,.14,w/2*Math.PI/9+.05,.14,f,{rz:a})}}})}
 /* ---- books: only the faces you can see ---- */
 const SPINE=['#7d2f33','#2f4f66','#3f6247','#c9a35a','#4a3a62','#a8553a','#d8cbb0','#22303c','#8a8f6a','#5c3a28','#b9b4a6','#36706c'];
 function books(g,x0,x1,y,z,top,seed,o={}){
  let x=x0,i=0;const P=o.pal||SPINE;
  while(x<x1-.05){const r=hash2(seed*13+i,7),s=hash2(i*5+1,seed),w=Math.min(x1-x,.05+r*.07),h=top*(.66+s*.3),c=P[Math.floor(hash2(i,seed*3+2)*P.length)];i++;
   if(hash2(i,seed+40)>.95){x+=w*2;continue}const d=z-hash2(i,seed+9)*.03;
   g.quad([x,y,d],[x+w-.006,y,d],[x+w-.006,y+h,d],[x,y+h,d],c);g.quad([x,y+h,d],[x+w-.006,y+h,d],[x+w-.006,y+h,d-.2],[x,y+h,d-.2],'#e6dcc4');g.quad([x+w-.006,y,d],[x+w-.006,y,d-.2],[x+w-.006,y+h,d-.2],[x+w-.006,y+h,d],c);
   if(s>.45)g.quad([x+.008,y+h*.72,d+.003],[x+w-.014,y+h*.72,d+.003],[x+w-.014,y+h*.8,d+.003],[x+.008,y+h*.8,d+.003],'#e8d9a8');x+=w}
 }
 /* a bookcase standing at x, z with its back to -z of its own frame */
 function shelf(B,x,z,ry,w,h,o={}){
  const d=o.d||.36,c=o.col||'#6b4a30',y=o.y||0,n=o.rows||Math.max(2,Math.round(h/.42)),p=(h-.18)/n,bays=Math.max(1,Math.round(w/1.05)),bw=w/bays,sd=o.seed??Math.round(x*7+z*13);
  frame(B.g,x,y,z,ry,g=>{
   if(!o.both)g.bx(0,0,-d/2+.02,w,h,.04,shade(c,.8));
   for(let i=0;i<=bays;i++)g.bx(-w/2+i*bw,0,0,.05,h,d,c);for(let j=0;j<=n;j++)g.bx(0,.08+j*p,0,w,.035,d,c);g.bx(0,0,0,w,.09,d-.05,shade(c,.7));g.bx(0,h-.02,0,w+.1,.08,d+.08,c);
   for(const s of o.both?[0,1]:[0])for(let i=0;i<bays;i++)for(let j=0;j<n;j++){const u=-w/2+i*bw+.04,f=()=>books(g,u,u+bw-.08,.12+j*p,d/2-.04,p-.05,sd+i*17+j*5+s*99,o);
    if(s){const was=g.base;g.base=was.clone().multiply(m4.makeRotationY(Math.PI));f();g.base=was}else f()}
  });
  if(o.sign)B.sign(o.sign,x+Math.sin(ry)*(d/2+.03),y+h+.24,z+Math.cos(ry)*(d/2+.03),ry,Math.min(w,2.4),.34,{bg:o.bg||'#1b2a24'});
  B.hit(x,z,w/2,d/2,ry,{y0:y,y1:y+h,low:h<1.5?1:0})
 }
 function table(B,x,z,ry,w,d,o={}){const y=o.y||0,c=o.col||'#7a5234',h=o.h||.76;frame(B.g,x,y,z,ry,g=>{g.box(0,h,0,w,.06,d,c);g.box(0,h-.09,0,w-.2,.12,d-.2,shade(c,.85));for(const a of[-1,1])for(const b of[-1,1])g.bx(a*(w/2-.1),0,b*(d/2-.1),.09,h-.03,.09,shade(c,.8))});B.hit(x,z,w/2,d/2,ry,{low:1,y0:y,y1:y+h})}
 function chair(B,x,z,ry,o={}){const y=o.y||0,c=o.col||'#5e3f28';frame(B.g,x,y,z,ry,g=>{g.box(0,.45,0,.44,.05,.44,o.seat||c);for(const a of[-1,1])for(const b of[-1,1])g.bx(a*.19,0,b*.19,.045,b<0?.92:.44,.045,c);for(const h of[.62,.76,.9])g.box(0,h,-.19,.4,.08,.03,c)});if(o.solid!==0)B.hit(x,z,.22,.22,ry,{low:1,y0:y,y1:y+.9})}
 function armchair(B,x,z,ry,c,o={}){const y=o.y||0;frame(B.g,x,y,z,ry,g=>{g.bx(0,.12,.02,.66,.3,.66,c);g.bx(0,.42,.06,.56,.1,.58,shade(c,1.15));g.box(0,.66,-.34,.78,.82,.18,c,{rx:-.12});for(const s of[-1,1]){g.bx(s*.38,.1,0,.16,.52,.74,shade(c,.92));g.add('cyl',s*.38,.62,0,.09,.74,.09,shade(c,.92),{rx:H});for(const b of[-1,1])g.bx(s*.34,0,b*.3,.05,.12,.05,'#3a2818')}});B.hit(x,z,.46,.42,ry,{low:1,y0:y,y1:y+1})}
 function lamp(B,x,y,z,o={}){const g=B.g;g.cyl(x,y,z,.09,.03,'#a8843c');g.cyl(x,y+.03,z,.016,.3,'#a8843c');g.box(x,y+.37,z,o.w||.34,.09,.15,o.col||'#1f6b48',{glow:.5});g.box(x,y+.32,z,(o.w||.34)-.04,.01,.13,'#fff0c0',{glow:2.4})}
 const pendant=(B,x,y,z,top,k=40,c='#ffe2b0')=>{B.g.cyl(x,y,z,.02,top-y,'#4a4238');B.g.sph(x,y-.1,z,.24,'#fff3d6',{glow:1.9});B.light(x,y-.4,z,k,c)};
 /* a case with something in it */
 function vitrine(B,x,z,ry,w,d,o={}){const y=o.y||0;frame(B.g,x,y,z,ry,g=>{g.bx(0,0,0,w,.85,d,o.col||'#3a3430');g.bx(0,.85,0,w-.06,.03,d-.06,o.felt||'#7a2f36');for(const a of[-1,1])for(const b of[-1,1])g.bx(a*(w/2-.02),.85,b*(d/2-.02),.03,o.h||.9,.03,'#b9a674');g.bx(0,.85+(o.h||.9),0,w,.03,d,'#b9a674');o.in?.(g)});B.hit(x,z,w/2,d/2,ry,{low:0,y0:y,y1:y+1.7})}
 const live=(B,m)=>{m.userData.live=1;B.G.add(m);return m};
 /* ---- paintings: twelve painters nobody has heard of ---- */
 const sky=(g,w,h,a,b,y=h)=>{const s=g.createLinearGradient(0,0,0,y);s.addColorStop(0,a);s.addColorStop(1,b);g.fillStyle=s;g.fillRect(0,0,w,y)};
 const daubs=(g,w,h,R,n,cols,y0,y1,l,t)=>{for(let i=0;i<n;i++){g.strokeStyle=R.pick(cols);g.lineWidth=R.r(t*.5,t);g.lineCap='round';const x=R.r(0,w),y=R.r(y0,y1);g.beginPath();g.moveTo(x,y);g.lineTo(x+R.r(-l,l),y+R.r(-l*.15,l*.15));g.stroke()}};
 const ell=(g,x,y,a,b,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);g.fill()};
 const PAINT=[
  ['Scull Above the Falls',(g,w,h,R)=>{sky(g,w,h,'#b9a878','#e6cf98',h*.45);g.fillStyle='#4b4a2c';g.fillRect(0,h*.36,w,h*.1);daubs(g,w,h,R,200,['#6d7a70','#87917e','#4c5a55','#b8aa7e'],h*.47,h,26,4);g.fillStyle='#8a7a5c';for(let i=0;i<4;i++){g.fillRect(w*(.08+i*.25),h*.27,w*.05,h*.19)}g.fillRect(0,h*.24,w,h*.045);g.strokeStyle='#3a2416';g.lineWidth=h*.02;g.beginPath();g.moveTo(w*.18,h*.7);g.lineTo(w*.86,h*.66);g.stroke();ell(g,w*.52,h*.6,w*.022,h*.06,'#e6d8c0');ell(g,w*.52,h*.51,w*.016,h*.03,'#8a5a3c');g.lineWidth=h*.008;g.beginPath();g.moveTo(w*.34,h*.78);g.lineTo(w*.52,h*.63);g.lineTo(w*.7,h*.75);g.stroke()}],
  ['Bowl, Lemons, One Oyster',(g,w,h,R)=>{g.fillStyle='#241b14';g.fillRect(0,0,w,h);g.fillStyle='#5a3c24';g.fillRect(0,h*.66,w,h*.34);g.fillStyle='#d8cfb8';g.beginPath();g.moveTo(w*.1,h*.68);g.lineTo(w*.6,h*.66);g.lineTo(w*.5,h*.95);g.lineTo(w*.18,h*.9);g.fill();ell(g,w*.55,h*.6,w*.2,h*.12,'#3f5a78');ell(g,w*.55,h*.54,w*.2,h*.05,'#9ab0c0');for(const [x,y] of[[.47,.5],[.56,.47],[.64,.51],[.3,.74]])ell(g,w*x,h*y,w*.05,h*.055,'#e0b62c'),ell(g,w*(x-.012),h*(y-.02),w*.018,h*.015,'#f6e48a');ell(g,w*.75,h*.76,w*.06,h*.035,'#b9b2a4');ell(g,w*.75,h*.755,w*.035,h*.02,'#e9e2d2')}],
  ['Flowers, Yellow, Too Many',(g,w,h,R)=>{g.fillStyle='#7fb7ae';g.fillRect(0,0,w,h);daubs(g,w,h,R,160,['#8cc4b6','#6fa79e','#a0cfc0'],0,h*.75,18,7);g.fillStyle='#d8a43a';g.fillRect(0,h*.76,w,h*.24);g.fillStyle='#e8c668';g.beginPath();g.ellipse(w*.5,h*.8,w*.14,h*.17,0,0,TAU);g.fill();for(let i=0;i<11;i++){const x=w*(.5+Math.cos(i*2.4)*.05*Math.sqrt(i)*1.9),y=h*(.38+Math.sin(i*2.4)*.055*Math.sqrt(i)*1.6);g.strokeStyle='#5d7a34';g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.lineTo(w*.5,h*.72);g.stroke();for(let k=0;k<14;k++){const a=k/14*TAU;ell(g,x+Math.cos(a)*w*.045,y+Math.sin(a)*w*.045,w*.03,w*.011,R.pick(['#e8b020','#d8921a','#f2cc48']),a)}ell(g,x,y,w*.032,w*.032,'#7a4a1c')}}],
  ['A Merchant, Unconvinced',(g,w,h,R)=>{g.fillStyle='#2c261f';g.fillRect(0,0,w,h);ell(g,w*.5,h*1.05,w*.42,h*.48,'#3a2c3a');g.fillStyle='#e6ddca';g.beginPath();g.moveTo(w*.42,h*.6);g.lineTo(w*.58,h*.6);g.lineTo(w*.5,h*.82);g.fill();ell(g,w*.5,h*.4,w*.13,h*.19,'#cfa07c');ell(g,w*.5,h*.27,w*.17,h*.11,'#c9c3b6');for(const s of[-1,1]){ell(g,w*(.5+s*.15),h*.4,w*.04,h*.12,'#bdb6a8');ell(g,w*(.5+s*.05),h*.38,w*.016,h*.012,'#241a14');g.strokeStyle='#8a6248';g.lineWidth=3;g.beginPath();g.moveTo(w*(.5+s*.02),h*.345);g.lineTo(w*(.5+s*.085),h*(s>0?.325:.35));g.stroke()}g.beginPath();g.moveTo(w*.46,h*.5);g.lineTo(w*.54,h*.495);g.stroke();ell(g,w*.5,h*.44,w*.018,h*.035,'#b9845f')}],
  ['Every Animal Gets Along',(g,w,h,R)=>{sky(g,w,h,'#9fc0c8','#e8d8a8',h*.5);g.fillStyle='#3f5a30';g.fillRect(0,h*.45,w,h*.55);for(let i=0;i<5;i++)ell(g,w*(.05+i*.24),h*.34,w*.11,h*.2,i%2?'#4a6a34':'#5f7a3a');const b=[['#c98a3a',.3,.72,.13],['#e8e0cc',.5,.82,.07],['#7a5a3a',.68,.7,.14],['#d8b070',.15,.86,.08],['#5a4a40',.86,.84,.09]];for(const [c,x,y,s] of b){ell(g,w*x,h*y,w*s,h*s*.7,c);ell(g,w*(x-s*.9),h*(y-s*.6),w*s*.45,h*s*.55,c);for(const e of[-1,1])ell(g,w*(x-s*.9+e*s*.16),h*(y-s*.66),w*.007,h*.01,'#17120e');g.fillStyle=c;for(const k of[-.6,-.2,.3,.7])g.fillRect(w*(x+k*s),h*y,w*s*.16,h*s*1.1)}}],
  ['Haystack, Later',(g,w,h,R)=>{sky(g,w,h,'#d8a8b0','#f2d49a',h*.5);daubs(g,w,h,R,260,['#b9a05a','#d8b868','#8a9a5a','#c89a78'],h*.5,h,22,6);daubs(g,w,h,R,90,['#e8b8b0','#c9a8c8','#f6dfae'],0,h*.45,30,6);g.fillStyle='#a8743a';g.beginPath();g.moveTo(w*.3,h*.74);g.quadraticCurveTo(w*.5,h*.05,w*.72,h*.74);g.fill();daubs(g,w,h,R,1,['#a8743a'],h*.7,h*.7,2,2);ell(g,w*.68,h*.78,w*.2,h*.05,'#6a5a7a')}],
  ['Composition With the El',(g,w,h,R)=>{g.fillStyle='#ece6d6';g.fillRect(0,0,w,h);const c=['#c8302a','#22468a','#e8b820','#17171a'];for(const [x,y,a,b,k] of[[0,0,.3,.42,0],[.66,.55,.34,.45,1],[.34,.7,.28,.3,2],[.72,0,.28,.2,3]]){g.fillStyle=c[k];g.fillRect(w*x,h*y,w*a,h*b)}g.fillStyle='#17171a';for(const x of[.3,.64])g.fillRect(w*x,0,w*.03,h);for(const y of[.42,.52])g.fillRect(0,h*y,w,h*.035);for(let i=0;i<9;i++)g.fillRect(w*(.02+i*.11),h*.42,w*.012,h*.12)}],
  ['Night, Ninth Street',(g,w,h,R)=>{sky(g,w,h,'#101a34','#2c3a5c',h);for(let i=0;i<8;i++){const x=i*w/8,y=h*R.r(.2,.42);g.fillStyle=R.pick(['#3a2a30','#4a3430','#2c2c3a']);g.fillRect(x,y,w/8+1,h-y);for(let a=0;a<2;a++)for(let b=0;b<3;b++){g.fillStyle=R.chance(.45)?'#f0c060':'#1a1c28';g.fillRect(x+w*.018+a*w*.05,y+h*(.06+b*.13),w*.03,h*.07)}}g.fillStyle='#2a2630';g.fillRect(0,h*.82,w,h*.2);daubs(g,w,h,R,70,['#f0c060','#d88a40','#5a5a78'],h*.84,h,20,4);ell(g,w*.8,h*.13,h*.055,h*.055,'#f2ecd0')}],
  ['Bathers, Wissahickon',(g,w,h,R)=>{g.fillStyle='#7aa08a';g.fillRect(0,0,w,h);daubs(g,w,h,R,240,['#4f7a5c','#6f9a6a','#9ab88a','#5a88a0'],0,h*.55,20,9);daubs(g,w,h,R,200,['#7aa8c0','#5a88a8','#a8c8d0'],h*.55,h,26,8);for(const [x,y] of[[.25,.6],[.42,.64],[.6,.58],[.74,.63]]){ell(g,w*x,h*y,w*.03,h*.13,'#dca884');ell(g,w*x,h*(y-.17),w*.02,h*.04,'#b97a58');g.fillStyle='#2f4f7a';g.fillRect(w*(x-.03),h*(y+.01),w*.06,h*.05)}}],
  ['Ship, About to Regret It',(g,w,h,R)=>{sky(g,w,h,'#3a4450','#8a8e88',h*.6);daubs(g,w,h,R,260,['#2f4a50','#4a6a6c','#8aa09a','#1f3438'],h*.5,h,34,8);g.save();g.translate(w*.5,h*.56);g.rotate(-.18);g.fillStyle='#3a2618';g.beginPath();g.moveTo(-w*.2,0);g.lineTo(w*.22,0);g.lineTo(w*.15,h*.12);g.lineTo(-w*.14,h*.12);g.fill();for(const x of[-.1,.02,.13]){g.fillRect(w*x,-h*.42,w*.01,h*.42);g.fillStyle='#d8cdb0';g.fillRect(w*(x-.045),-h*.36,w*.1,h*.13);g.fillRect(w*(x-.055),-h*.2,w*.12,h*.14);g.fillStyle='#3a2618'}g.restore();daubs(g,w,h,R,40,['#dfe6e0'],h*.64,h*.78,40,4)}],
  ['Woman With a Blue Scarf',(g,w,h,R)=>{g.fillStyle='#b9a88a';g.fillRect(0,0,w,h);daubs(g,w,h,R,120,['#c4b496','#a8987a'],0,h,20,12);ell(g,w*.5,h*1.05,w*.4,h*.42,'#7a3430');ell(g,w*.5,h*.66,w*.06,h*.12,'#8a5a3c');ell(g,w*.5,h*.42,w*.15,h*.2,'#9a6846');ell(g,w*.5,h*.28,w*.2,h*.14,'#2f5a9a');ell(g,w*.64,h*.42,w*.06,h*.2,'#2a5088',-.2);for(const s of[-1,1])ell(g,w*(.5+s*.055),h*.42,w*.02,h*.011,'#1c130e');ell(g,w*.5,h*.53,w*.035,h*.011,'#7a342c')}],
  ['Untitled (Water Ice)',(g,w,h,R)=>{g.fillStyle='#f0e8dc';g.fillRect(0,0,w,h);['#d8324a','#2f8ac8','#f0b020','#58a848'].forEach((c,i)=>{g.globalAlpha=.82;g.fillStyle=c;g.fillRect(w*.08,h*(.08+i*.215),w*.84,h*.2);g.globalAlpha=.3;daubs(g,w,h,R,40,['#fff',c],h*(.08+i*.215),h*(.27+i*.215),50,6)});g.globalAlpha=1}]
 ];
 const painting=i=>{const p=PAINT[i%PAINT.length];return{n:p[0],draw:(g,w,h)=>p[1](g,w,h,new RNG(i*31+5))}};
 /* a framed picture that hangs at x, y, z and can hang crooked */
 function hang(B,i,x,y,z,ry,w,h){const k=new T3.Group(),f=new GB(),c=hash2(i,3)>.35?'#b58a38':'#3a2a1e';for(const s of[-1,1]){f.box(s*(w/2+.06),0,.03,.14,h+.26,.12,c);f.box(0,s*(h/2+.06),.03,w+.26,.14,.12,c);f.box(s*(w/2-.0),0,.07,.03,h,.04,shade(c,1.3));f.box(0,s*h/2,.07,w,.03,.04,shade(c,1.3))}const p=panel(canvasTex(320,Math.round(320*h/w),painting(i).draw),w,h,.42);p.position.z=.05;k.add(f.mesh(),p);k.position.set(x+Math.sin(ry)*.04,y,z+Math.cos(ry)*.04);k.rotation.order='YXZ';k.rotation.y=ry;live(B,k);k.traverse(o=>o.userData.live=1);return k}
 return{T,H,steps,frame,floor,ceil,block,run,door,window:window_,books,shelf,table,chair,armchair,lamp,pendant,vitrine,live,painting,hang,SPINE,ell,daubs,sky}
})();

(()=>{
 const K=RoomKit,H=K.H,{T}=K,add=(id,o)=>Indoors.add(id,o),sig=id=>s85().inn[id]?.sig;
 const stone='#dccba4',warm='#cfbb90',trim='#eadcb8',gold='#c9a040';

 /* ================= Philadelphia Museum of Art ================= */
 const TAP=k=>(g,w,h)=>{const R=new RNG(k*71+3);g.fillStyle='#5c4630';g.fillRect(0,0,w,h);g.fillStyle='#8c6a34';g.fillRect(w*.03,h*.03,w*.94,h*.94);K.daubs(g,w,h,R,120,['#b98a44','#5c6a44','#8a4434','#d0ac64'],h*.02,h*.98,8,5);g.save();g.beginPath();g.rect(w*.1,h*.11,w*.8,h*.78);g.clip();K.sky(g,w,h,'#8fa0a0','#c9b88c',h*.6);g.fillStyle='#6f7448';g.fillRect(0,h*.62,w,h);K.daubs(g,w,h,R,90,['#5c6a40','#8a8450','#a89a64'],h*.62,h,16,5);
  for(let i=0;i<11;i++){const x=w*R.r(.14,.86),y=h*R.r(.55,.74),s=h*R.r(.1,.14),c=R.pick(['#8a3430','#37507a','#b98a38','#d0c0a0','#5a3a4a']);K.ell(g,x,y+s*.6,s*.34,s*.85,c);K.ell(g,x,y-s*.42,s*.17,s*.2,'#c99a74');g.strokeStyle='#4a3420';g.lineWidth=3;if(R.chance(.5)){g.beginPath();g.moveTo(x+s*.3,y+s);g.lineTo(x+s*.5,y-s*1.9);g.stroke()}if(R.chance(.3)){K.ell(g,x+s*.5,y+s*.9,s*.8,s*.42,'#a88a68');K.ell(g,x+s*1.2,y+s*.4,s*.25,s*.36,'#a88a68')}}
  if(k%2){g.fillStyle='#b9a888';for(let i=0;i<4;i++)g.fillRect(w*(.16+i*.2),h*.16,w*.04,h*.34);g.fillRect(w*.13,h*.13,w*.72,h*.05)}g.restore()};
 add('art',{ll:[39.96555,-75.1802],start:[0,-2.2,0],hi:'You ran up the steps. Most people stop there.',aim:'The guard has <b>three crooked paintings</b>.',sky:1.3,hue:'#fff6ea',
  build(B){
   const g=B.g,I=B.I,W=13,HH=18,Y=6;
   /* the east foyer */
   K.floor(B,'marble',-W,-14,W,0,0,'#d6c6a2');K.run(B,'travertine','x',-W-.4,W+.4,.2,7,stone,[[0,4.4,4]],{trim,dado:warm});for(const s of[-1,1])K.run(B,'travertine','z',-14,0,s*(W+.2),7,stone,[],{trim,dado:warm});K.ceil(B,'plaster',-W,-14,W,0,7,'#e8dcc0');K.door(B,4.4,4,{frame:'#6b5a34'});
   for(const x of[-9.4,-3.8,3.8,9.4]){B.col(x,-13.6,7,0,7);if(Math.abs(x)>4)B.col(x,-5,7,0,7)}for(let i=0;i<4;i++)g.box(0,6.86,-2-i*3.6,26,.28,.5,'#b08a3c');
   B.m('i_infodesk',8.2,0,-9.2,-H,.85);B.sign('ADMISSIONS',12.94,3.6,-9.2,-H,3,.5,{bg:'#7a2430'});for(const x of[-8.6])B.m('i_waitbench',x,0,-9.4,H,.9);
   /* the Great Stair Hall: ground floor right through under the balcony */
   K.floor(B,'marble',-W,-58,W,-14,0,'#cdbb92');
   for(let z=-16;z>-58;z-=3)for(let x=-12;x<13;x+=3)if((Math.round(x/3)+Math.round(z/3))%2&&!(Math.abs(x)<6.6&&z<-23&&z>-40.5))g.box(x,.006,z,1.5,.012,1.5,'#a8926a',{ry:Math.PI/4});
   T(B,'travertine').bx(0,7,-14,26.8,HH-7,.5,stone);
   for(const s of[-1,1]){K.run(B,'travertine','z',-58,-14,s*(W+.2),Y,stone,[],{trim,dado:warm});K.run(B,'travertine','z',-58,-14,s*(W+.2),HH-Y,stone,[[-28,3.2,3.6]],{y:Y,trim,dado:warm})}
   K.run(B,'travertine','x',-W-.4,W+.4,-58.2,HH,stone,[],{trim,dado:warm});
   /* the stair: 2 flights of 3 m, a landing between */
   K.steps(B,-6,-31,6,-24,3,0,'#d9c9a4');K.block(B,'travertine',-6,-33,6,-31,0,2.7,stone,0);B.hit(0,-32,6,1,0,{y0:0,y1:2.75});I.fl.push({x0:-6,x1:6,z0:-33,z1:-31,y:3});g.box(0,2.88,-32,12,.24,2,'#d9c9a4');
   K.block(B,'travertine',-6,-40.2,6,-33,0,2.98,stone,0);B.hit(0,-36.6,6,3.6,0,{y0:0,y1:2.75});K.steps(B,-6,-40,6,-33,6,3,'#d9c9a4');
   const rise=z=>z>-31?(-24-z)*3/7:z>-33?3:3+(-33-z)*3/7;
   for(const s of[-1,1])for(let z=-24.5;z>-40;z--){const y=rise(z),x=s*6.3;T(B,'travertine').bx(x,0,z,.6,y+.95,1.01,stone);g.bx(x,y+.95,z,.76,.14,1.01,trim);B.hit(x,z,.3,.5,0,{y0:-1,y1:y+1.1})}
   for(const s of[-1,1]){T(B,'travertine').bx(s*6.3,0,-23.3,1.3,1.5,1.3,stone);g.bx(s*6.3,1.5,-23.3,1.5,.16,1.5,trim);B.hit(s*6.3,-23.3,.65,.65);g.cyl(s*6.3,1.66,-23.3,.1,1.9,'#8a6a2c');g.sph(s*6.3,3.75,-23.3,.32,'#fff2d0',{glow:1.9});B.light(s*6.3,4.2,-22.6,60)}
   /* the balcony: both sides and the back */
   for(const s of[-1,1])K.floor(B,'marble',s<0?-W:9.4,-40,s<0?-9.4:W,-14,Y,'#d2c09a',.5);K.floor(B,'marble',-W,-58,W,-40,Y,'#d2c09a',.5);
   for(const s of[-1,1]){B.rail(s*9.5,-40,s*9.5,-14.3,Y,gold,'#d9caa4');B.rail(s*6.6,-40.05,s*9.5,-40.05,Y,gold,'#d9caa4');for(const z of[-16,-22,-34,-40.2])B.col(s*9.8,z,Y-.5,0,5);for(const z of[-16,-22,-34,-40.6])B.col(s*9.9,z,HH-Y-.4,Y,7)}
   for(const x of[-9,-3,3,9])B.col(x,-49,Y-.5,0,5);
   /* polychrome coffers */
   K.ceil(B,'plaster',-W,-58,W,-14,HH,'#a8743e');for(let i=0;i<12;i++)g.box(0,HH-.2,-14.4-i*3.95,26,.4,.5,'#7a4a24');for(const x of[-13,-7.8,-2.6,2.6,7.8,13])g.box(x,HH-.2,-36,.5,.4,44,'#7a4a24');for(let i=0;i<11;i++)for(let j=0;j<5;j++){const x=-10.4+j*5.2,z=-16.4-i*3.95;g.box(x,HH-.03,z,3.6,.08,2.5,(i+j)%2?'#2f5688':'#8a2f2c');g.box(x,HH-.09,z,.9,.06,.9,gold,{ry:Math.PI/4,glow:.25})}
   for(let i=0;i<5;i++)for(const s of[-1,1])K.window(B,s*12.98,15.6,-19-i*8,-s*H,2.6,2.4);
   /* the tapestries, hung between the columns */
   const tap=[0,1,2,3].map(k=>{const q=panel(canvasTex(320,300,TAP(k)),4.9,4.5,.4).material;q.userData.own=true;return q}),geo=new T3.PlaneGeometry(4.9,4.5);let tn=0;
   for(const s of[-1,1])for(const z of[-19,-34.6,-44,-52]){const m=new T3.Mesh(geo,tap[tn++%4]);m.position.set(s*12.93,Y+(z>-20||z<-40?4.4:5.2),z);m.rotation.y=-s*H;B.G.add(m);g.box(s*12.9,m.position.y+2.3,z,.08,.08,5.2,gold)}
   /* Diana, regilded, on the balcony */
   g.cyl(0,Y,-50,1.5,.3,warm,{hi:1});g.cyl(0,Y+.3,-50,1.15,1.1,stone,{hi:1});g.cyl(0,Y+1.4,-50,1.3,.14,trim,{hi:1});B.hit(0,-50,1.4,1.4,0,{y0:Y,y1:Y+4});B.m('i_diana',0,Y+1.5,-50,0,.89,null,0);B.light(0,Y+5,-46.5,90,'#ffe0a0');
   B.plaque('diana',2.9,-47.6,0,'Diana','Augustus Saint-Gaudens made her as a weathervane for the tower of Madison Square Garden in New York: fourteen and a half feet of hollow copper. When the Garden came down in 1925 she went into storage, and nobody in New York found her a home. She has been here since 1932. In 2013 she got 180 square feet of new gold leaf. She used to turn with the wind. Now everybody else turns.',{y:Y});
   /* Ghost: white paddles on wires, turning */
   const gh=new T3.Group(),arm=(p,x,y,l,n,dir)=>{const A=new T3.Group(),q=new GB();A.position.set(x,y,0);q.rod(V3(0,0,0),V3(l*dir,-.25,0),.022,'#e8e8e6');q.add('cyl24',l*dir,-.35,0,.3+.07*n,.02,.22+.05*n,'#f6f6f2',{rz:.5*dir,glow:.15});A.add(K.live(B,q.mesh(MAT.vc)));p.add(A);A.userData.v=.12+.05*n;return A},arms=[];
   {const q=new GB();q.rod(V3(0,4,0),V3(0,0,0),.02,'#cfcfcc');q.rod(V3(-2.6,-.3,0),V3(3.2,.25,0),.03,'#e8e8e6');gh.add(K.live(B,q.mesh(MAT.vc)));let p=gh,x=-2.6,y=-.3;for(let i=0;i<6;i++){const a=arm(p,x,y,1.7-i*.12,6-i,i%2?1:-1);arms.push(a);p=a;x=(i%2?-1:1)*.7;y=-.55}for(let i=0;i<4;i++)arms.push(arm(gh,3.2-i*.9,.2-i*.1,1.2,i+1,1))}
   gh.position.set(0,13.4,-27);K.live(B,gh);I.tick.push(dt=>{gh.rotation.y+=dt*.07;for(const a of arms)a.rotation.y+=dt*a.userData.v*(a.userData.v>.25?-1:1)});
   B.plaque('ghost',-4.6,-20.6,0,'Look up: Ghost','Alexander Calder, 1964. His father made the Swann Fountain on Logan Circle and his grandfather made the William Penn on City Hall. Stand here and you can see one Calder indoors and, out of the front door, down the Parkway, the other two.');
   B.plaque('stair',4.6,-20.6,0,'The Great Stair Hall','The building opened in 1928. The tapestries tell the story of the Emperor Constantine; there are thirteen of them, from the Barberini palace in Rome. You’ve already climbed 72 steps outside. Nobody has ever written a trumpet part for these.');
   /* upstairs on the right: arms and armor */
   {const x0=W+.4,x1=29,z0=-38,z1=-18,h=6;K.floor(B,'wood',W,z0,x1,z1,Y,'#8a5f3a');K.ceil(B,'plaster',x0,z0,x1,z1,Y+h,'#e6dcc6');K.run(B,'plaster','x',x0,x1,z0-.2,h,'#6f2a2e',[],{y:Y,trim});K.run(B,'plaster','x',x0,x1,z1+.2,h,'#6f2a2e',[],{y:Y,trim});K.run(B,'plaster','z',z0,z1,x1+.2,h,'#6f2a2e',[],{y:Y,trim});
    g.box(21,Y+h-.05,-28,9,.08,10,'#eaf2f4',{glow:1.1});for(const [x,z,a] of[[17,-35.5,0],[21,-35.5,0],[25,-35.5,0],[17,-20.5,Math.PI],[21,-20.5,Math.PI],[25,-20.5,Math.PI]]){g.bx(x,Y,z,1.4,.3,1.4,'#3a2c24');B.m('i_armor',x,Y+.3,z,a,.72,null,[.7,.7,3])}
    /* a horse in plate, with somebody on it */
    K.frame(g,21.4,Y,-28,-H,q=>{const s='#aab0b6',d='#7a8188',b='#4a3428';q.bx(0,0,0,1.5,.35,3.4,'#3a2c24');for(const a of[-1,1])for(const c of[-1,1]){q.rod(V3(a*.27,1.35,c*.72),V3(a*.27,.85,c*.78),.11,b);q.rod(V3(a*.27,.85,c*.78),V3(a*.27,.4,c*.72),.07,b);q.cyl(a*.27,.35,c*.72,.1,.1,'#201812')}q.add('sph',0,1.68,0,.44,.47,1.02,s);q.add('sph',0,1.62,.82,.4,.46,.42,d);q.add('sph',0,1.66,-.78,.43,.48,.42,d);for(let i=0;i<5;i++)q.add('cyl',0,2+i*.13,1.05+i*.1,.26-i*.02,.15,.26-i*.02,i%2?s:d,{rx:.5});q.add('sph',0,2.66,1.62,.16,.19,.42,s,{rx:.55});for(const a of[-1,1])q.cone(a*.09,2.8,1.42,.05,.18,d);q.rod(V3(0,1.7,-1.15),V3(0,.9,-1.45),.09,'#2a1c14');q.bx(0,2.08,-.05,.5,.1,.6,'#7a2a2c');
     q.add('cyl24',0,2.62,-.05,.27,.62,.22,s);q.sph(0,3.16,-.05,.19,s);q.box(0,3.17,.12,.26,.03,.06,'#15181c');q.cone(0,3.3,-.05,.07,.3,'#a82a2c');for(const a of[-1,1]){q.sph(a*.33,2.84,-.05,.15,d);q.rod(V3(a*.34,2.8,-.05),V3(a*.4,2.45,.2),.085,s);q.rod(V3(a*.4,2.45,.2),V3(a*.22,2.35,.5),.07,s);q.rod(V3(a*.24,2.2,0),V3(a*.52,1.75,.3),.12,s);q.rod(V3(a*.52,1.75,.3),V3(a*.54,1.2,.15),.09,d);q.box(a*.54,1.14,.25,.13,.1,.3,d)}q.rod(V3(.42,1.5,-.1),V3(.42,4.2,1.1),.03,'#8a5a34')});B.hit(21.4,-28,1.9,.85,0,{y0:Y,y1:Y+3});
    for(const z of[-33,-23])K.vitrine(B,26.6,z,-H,2.6,.8,{y:Y,in:q=>{for(let i=0;i<4;i++){q.rod(V3(-1+i*.6,.95,-.2),V3(-.6+i*.6,.95,.28),.018,'#c8ced4');q.box(-.95+i*.6,.95,-.14,.2,.03,.03,gold)}}});
    for(const z of[-31.5,-28,-24.5]){g.box(28.92,Y+3.4,z,.05,1.5,1.1,['#2f4f86','#c9a040','#7d2f33'][Math.abs(z|0)%3]);g.box(28.88,Y+3.4,z,.04,1.3,.16,'#eee4cc')}B.light(21,Y+4.8,-28,90);B.light(17,Y+4.4,-34,40);B.light(25,Y+4.4,-22,40);B.sign('ARMS AND ARMOR',W-.03,Y+4.25,-28,-H,3,.45,{bg:'#3a2c24'});
    B.plaque('armor',16.2,-25.4,H,'Arms and armor','Carl Otto Kretzschmar von Kienbusch spent a lifetime collecting armor, and it came to this museum when he died in 1976. The horse’s suit takes longer to put on than the rider’s, and the horse doesn’t help.',{y:Y})}
   /* upstairs on the left: paintings */
   {const x1=-W-.4,x0=-29,z0=-38,z1=-18,h=6,c='#5d7468';K.floor(B,'wood',x0,z0,-W,z1,Y,'#8a5f3a');K.ceil(B,'plaster',x0,z0,x1,z1,Y+h,'#e6dcc6');K.run(B,'plaster','x',x0,x1,z0-.2,h,c,[],{y:Y,trim});K.run(B,'plaster','x',x0,x1,z1+.2,h,c,[],{y:Y,trim});K.run(B,'plaster','z',z0,z1,x0-.2,h,c,[],{y:Y,trim});g.box(-21,Y+h-.05,-28,9,.08,10,'#eaf2f4',{glow:1.1});
    for(const z of[-31,-25])B.m('i_waitbench',-21,Y,z,0,.9);B.light(-21,Y+4.8,-28,90);B.light(-25,Y+4.4,-34,40);B.light(-25,Y+4.4,-22,40);B.sign('PAINTINGS',-W+.03,Y+4.25,-28,H,3,.45,{bg:'#3a2c24'})}
   /* fifteen pictures. Until the job is done one in each part hangs crooked, another each visit */
   const P=[[-12.96,2.7,-18,H,0,0],[-12.96,2.7,-26,H,0,0],[-12.96,2.7,-36,H,0,0],[12.96,2.7,-18,-H,0,0],[12.96,2.7,-26,-H,0,0],[12.96,2.7,-36,-H,0,0],[-9,2.7,-57.96,0,0,1],[0,2.7,-57.96,0,0,1],[9,2.7,-57.96,0,0,1],[-28.96,Y+2.6,-22,H,Y,2],[-28.96,Y+2.6,-28,H,Y,2],[-28.96,Y+2.6,-34,H,Y,2],[-24,Y+2.6,-37.96,0,Y,2],[-18,Y+2.6,-37.96,0,Y,2],[-24,Y+2.6,-18.04,Math.PI,Y,2],[-18,Y+2.6,-18.04,Math.PI,Y,2]];
   const off=sig('art')?[]:[0,1,2].map(k=>pick(P.filter(p=>p[5]===k)));let n=0;
   P.forEach((p,i)=>{const [x,y,z,ry,fy]=p,wide=i%5!==3,w=wide?2.7:1.7,h=wide?1.9:2.2,k=K.hang(B,i,x,y,z,ry,w,h);
    if(off.includes(p)){let go=0;k.rotation.z=(Math.random()<.5?-1:1)*(.15+Math.random()*.07);B.use(x+Math.sin(ry)*1.3,z+Math.cos(ry)*1.3,1.8,'Straighten it',()=>{go=1;n++;Snd.play('ui');I.task=n<3?`<b>Art Museum</b>: ${n} of 3 paintings straightened.`:null;if(n===3)I.sig('All straight','The guard nodded. Guards don’t nod.',130);else{UI.toast('Better',`${3-n} more, somewhere.`,2);I.tell()}},{y:fy,off:()=>go});I.tick.push(dt=>{if(go&&k.rotation.z)k.rotation.z=Math.abs(k.rotation.z)<.002?0:damp(k.rotation.z,0,7,dt)})}
    B.sign(K.painting(i).n,x+Math.cos(ry)*(w/2+.55),y-h/2+.1,z-Math.sin(ry)*(w/2+.55),ry,.62,.16,{bg:'#f4efe2',ink:'#26221c',glow:.3})});
   B.npc(3.4,-16.2,.5,{shirt:'#24324a',pants:'#24324a',hat:'cap'},'Museum guard',['Three of them are crooked. One down here by the stairs, one in the back under the balcony, one upstairs. I’m not allowed to touch them. You didn’t hear me say you were.','Everybody runs up the steps, throws their arms up and goes home. There’s a whole building behind it.','The tapestries are Rubens. The bench is by me. I built the bench.']);
   for(const z of[-19,-34])for(const s of[-1,1])B.light(s*11,4.4,z,40);B.light(0,5,-7,70);B.light(-8,4.4,-52,50);B.light(8,4.4,-52,50);B.light(0,12,-20,120);B.light(0,13,-34,120);B.light(0,13,-52,90);B.light(-10,11,-28,60);B.light(10,11,-28,60);
   B.m('i_waitbench',-5,0,-54,0,.9);B.m('i_waitbench',5,0,-54,0,.9);B.crowd([[-10.6,-27.4,-H],[2.2,-55.6,Math.PI],[9.4,-55.4,Math.PI-.3]]);B.crowd([[-4.4,-46.4,2.6],[-26.4,-28.6,-H]],{y:Y});B.walker([[-3,-5],[-3,-19,3],[-9.5,-19],[-9.5,-38],[-10.8,-44,5],[-9.5,-38],[-9.5,-19]]);B.walker([[2.6,-22],[2.6,-42],[6,-44,6],[11.2,-43],[11.2,-28],[16,-31,7],[11.2,-28],[11.2,-43],[2.6,-42]],{from:3,y:Y})
  }});

 /* ================= The Franklin Institute ================= */
 /* quads that face inward, for the dome: GB.quad turns anything that faces down */
 const face=(g,P,N,c,glow=0)=>{const k=g.p.length/3,q=C(c);for(const p of P){g.p.push(...p);g.n.push(...N);g.c.push(q.r,q.g,q.b);g.g.push(glow)}g.i.push(k,k+1,k+2,k,k+2,k+3)};
 function dome(g,cx,y,cz,R){
  const n=32,m=9,top=1.38,at=(a,e,r=R)=>[cx+Math.cos(a)*Math.cos(e)*r,y+Math.sin(e)*r,cz+Math.sin(a)*Math.cos(e)*r],nm=(a,e)=>[-Math.cos(a)*Math.cos(e),-Math.sin(e),-Math.sin(a)*Math.cos(e)];
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,e=j/m*top,f=(j+1)/m*top;face(g,[at(a,e),at(b,e),at(b,f),at(a,f)],nm((a+b)/2,(e+f)/2),'#e2d8c2');
   if(j>0&&j<m-2){const q=(b-a)*.14,t=(f-e)*.14;face(g,[at(a+q,e+t,R-.06),at(b-q,e+t,R-.06),at(b-q,f-t,R-.06),at(a+q,f-t,R-.06)],nm((a+b)/2,(e+f)/2),'#b9aa8c');face(g,[at(a+q*2.4,e+t*2.4,R-.1),at(b-q*2.4,e+t*2.4,R-.1),at(b-q*2.4,f-t*2.4,R-.1),at(a+q*2.4,f-t*2.4,R-.1)],nm((a+b)/2,(e+f)/2),'#cfc2a6')}}
  const o=Math.cos(top)*R;g.add('torusT',cx,y+Math.sin(top)*R,cz,o,o,2,'#d0a648',{rx:H,glow:.3});g.cyl(cx,y+Math.sin(top)*R+.1,cz,o,.05,'#f2f8fb',{hi:1,glow:1.6});
  for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,sq=t=>{const c=Math.cos(t),s=Math.sin(t),k=R/Math.max(Math.abs(c),Math.abs(s));return[cx+c*k,y,cz+s*k]};face(g,[at(a,0),at(b,0),sq(b),sq(a)],[0,-1,0],'#d8ccb2')}
  g.add('torusT',cx,y,cz,R-.1,R-.1,4,'#efe6d2',{rx:H})
 }
 /* a wall of muscle: ribs of uneven thickness. Leaves [from,to] along its length open */
 function meat(B,x0,z0,x1,z1,h,cols,gaps=[]){
  const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.34),a=Math.atan2(x1-x0,z1-z0);let from=0;
  for(let i=0;i<=n;i++){const d=i/n*L,o=gaps.find(q=>d>q[0]&&d<q[1]),x=lerp(x0,x1,i/n),z=lerp(z0,z1,i/n),r=.2+hash2(i,Math.round(L*9+x0*3))*.13,c=cols[Math.floor(hash2(i,5)*cols.length)];B.g.add('cyl',x,o?(h+2.25)/2:h/2,z,r,o?h-2.25:h,r,c,{rx:(hash2(i,2)-.5)*.05});if(!o&&i%2)B.g.add('sph',x,.25+hash2(i,8)*h*.8,z,r*1.35,.42,r*1.35,c)}
  for(const q of[...gaps,[L,L]]){if(q[0]-from>.05){const m=(from+q[0])/2/L;B.hit(lerp(x0,x1,m),lerp(z0,z1,m),.28,(q[0]-from)/2,a)}from=q[1]}
  for(const q of gaps){const m=(q[0]+q[1])/2/L;K.frame(B.g,lerp(x0,x1,m),0,lerp(z0,z1,m),a+H,g=>{for(const s of[-1,1])for(let j=0;j<5;j++)g.add('sph',s*((q[1]-q[0])/2-.04-j*.05),2.25-j*.24,0,.14,.26,.3,'#f0c8b4');})}
 }
 const chart=(t,f)=>(c,w,h)=>{c.fillStyle='#10131a';c.fillRect(0,0,w,h);c.fillStyle='#f4efe2';c.font=`700 ${h*.13|0}px ${FONT}`;c.textAlign='center';c.fillText(t,w/2,h*.17);f(c,w,h)};
 add('frank',{ll:[39.9582,-75.1723],start:[0,-2,0],hi:'Please touch some of it.',aim:'Walk through the <b>Giant Heart</b>, the way the blood goes.',sky:1.35,hue:'#fff4e6',
  build(B){
   const g=B.g,I=B.I,m='#e6decb',tr='#f4eedf',P=Game.P,px=()=>P.x-IX;
   /* portico door and vestibule */
   K.floor(B,'marble',-4.5,-7,4.5,0,0,'#cfc2a8');K.run(B,'marble','x',-4.9,4.9,.2,6,m,[[0,3.6,3.6]],{trim:tr});for(const s of[-1,1])K.run(B,'marble','z',-7,0,s*4.7,6,m,[],{trim:tr});K.ceil(B,'plaster',-4.5,-7,4.5,0,6,tr);K.door(B,3.6,3.6,{frame:'#5a4a2c'});B.light(0,4.6,-3.4,50);
   /* the Franklin memorial: 25 metres each way, modelled on the Pantheon */
   const R=12.5,cz=-19.7;K.floor(B,'marble',-R,cz-R,R,cz+R,0,'#d4c6ae');g.cyl(0,-.02,cz,9.6,.03,'#a8705c',{hi:1});g.cyl(0,-.01,cz,8.9,.03,'#e2d8c2',{hi:1});for(let i=0;i<16;i++){const a=i/16*TAU;g.box(Math.sin(a)*6.4,.018,cz+Math.cos(a)*6.4,.5,.014,4.6,i%2?'#a8705c':'#6a7a70',{ry:a})}
   K.run(B,'marble','x',-R-.4,R+.4,cz+R+.2,12.5,m,[[0,4.6,4.6]],{trim:tr,dado:'#c9b394'});K.run(B,'marble','x',-R-.4,R+.4,cz-R-.2,12.5,m,[[0,5,4.2]],{trim:tr,dado:'#c9b394'});for(const s of[-1,1])K.run(B,'marble','z',cz-R,cz+R,s*(R+.2),12.5,m,[[cz,4,4]],{trim:tr,dado:'#c9b394'});
   dome(g,0,12.5,cz,R);for(const s of[-1,1])for(const u of[-10.6,-4.4,4.4,10.6]){B.col(s*11.6,cz+u,11.2,0,7.5);if(Math.abs(u)>5)B.col(u,cz+s*11.6,11.2,0,7.5);}for(const s of[-1,1]){g.box(s*11.6,11.6,cz,1.7,.8,25,tr);g.box(0,11.6,cz+s*11.6,25,.8,1.7,tr)}
   B.m('i_franklin',0,0,cz-1,0,1.21,null,[2.3,2.4,6]);for(const s of[-1,1])B.m('i_velvet',s*1.2,0,cz+3.4,0,1);
   B.plaque('ben',3.8,cz+3.6,0,'Benjamin Franklin','James Earle Fraser carved him 20 feet tall and sitting down. He weighs 30 tons, on a 92-ton pedestal of white marble, in a hall that is 82 feet long, 82 feet wide and 82 feet high. The dome alone is 1,600 tons, modeled on the Pantheon in Rome, and it holds itself up. So, by all accounts, did he.');
   for(const s of[-1,1]){B.light(s*7,7,cz+5,110);B.light(s*7,7,cz-5,110)}B.light(0,18,cz,160);B.light(0,5.5,cz+6,50);
   B.sign('THE GIANT HEART',0,4.95,cz-R+.02,0,6,.8,{bg:'#8d1a22',ink:'#fff'});B.sign('THE PENDULUM',R-.02,4.75,cz,-H,4.4,.6,{bg:'#24455c',ink:'#fff'});B.sign('LOCOMOTIVE 60000',-R+.02,4.75,cz,H,4.4,.6,{bg:'#24455c',ink:'#fff'});
   /* ---- the stair hall with the pendulum ---- */
   {const x0=R+.4,x1=25,a=cz-6.5,b=cz+6.5,h=16,cx=19;K.floor(B,'terrazzo',R,a,x1,b,0,'#b9ad98');K.run(B,'plaster','x',x0,x1,a-.2,h,'#e2dac8',[],{trim:tr,dado:'#8a7c68'});K.run(B,'plaster','x',x0,x1,b+.2,h,'#e2dac8',[],{trim:tr,dado:'#8a7c68'});K.run(B,'plaster','z',a,b,x1+.2,h,'#e2dac8',[],{trim:tr,dado:'#8a7c68'});T(B,'plaster').bx(x0-.1,12.5,cz,.4,h-12.5,13.4,'#e2dac8');K.ceil(B,'plaster',x0,a,x1,b,h,'#efe8d8');
    for(const y of[5,10]){for(const s of[-1,1])g.box(cx,y,cz+s*5.9,12,.35,1.2,'#d8ccb4');g.box(24.4,y,cz,1.2,.35,13,'#d8ccb4');for(const s of[-1,1]){g.box(cx-.3,y+1.1,cz+s*5.3,11,.08,.08,gold);for(let i=0;i<22;i++)g.bx(13.8+i*.5,y+.17,cz+s*5.3,.04,.95,.04,'#4a4238')}g.box(23.8,y+1.1,cz,.08,.08,10.6,gold);for(let i=0;i<21;i++)g.bx(23.8,y+.17,cz-5.2+i*.5,.04,.95,.04,'#4a4238');for(const z of[-3.4,0,3.4])K.window(B,24.98,y+2.8,cz+z,-H,1.9,3.2)}
    g.cyl(cx,0,cz,3.1,.5,'#8a7c68',{hi:1});g.cyl(cx,.45,cz,2.75,.08,'#24384a',{hi:1});for(let i=0;i<12;i++){const t=i/12*TAU;g.box(cx+Math.sin(t)*1.9,.54,cz+Math.cos(t)*1.9,.05,.01,1.5,'#c9a24a',{ry:t})}for(let i=0;i<8;i++){const t=(i+.5)/8*TAU;B.hit(cx+Math.sin(t)*2.2,cz+Math.cos(t)*2.2,1.3,.9,t,{low:1,y0:0,y1:1.1})}g.add('torusT',cx,1,cz,3.15,3.15,.6,gold,{rx:H});for(let i=0;i<16;i++){const t=i/16*TAU;g.bx(cx+Math.sin(t)*3.15,.3,cz+Math.cos(t)*3.15,.05,.7,.05,'#4a4238')}
    const bob=new GB(),pegs=[],top=15.6,L=14.7;bob.cyl(0,-L,0,.012,L,'#d8d8d4');bob.sph(0,-L-.1,0,.29,'#c9a24a');bob.cone(0,-L-.52,0,.05,.16,'#8a8f94',{rx:Math.PI});const sw=K.live(B,bob.mesh(MAT.shiny));sw.position.set(cx,top,cz);let t=0;
    for(let i=0;i<24;i++){const q=new GB();q.cyl(0,0,0,.035,.24,'#c8302a');const p=K.live(B,q.mesh(MAT.vc));p.position.set(cx+Math.sin(i/24*TAU)*2.2,.54,cz+Math.cos(i/24*TAU)*2.2);pegs.push([p,i/24*Math.PI*2,0])}
    /* it swings, and the floor (with you on it) turns under it: sped up so that a peg goes every half a minute */
    const turn=.0087;I.tick.push(dt=>{if(px()<8)return;t+=dt;const A=.155*Math.sin(t*TAU/7.7),d=.35+t*turn;sw.rotation.order='YXZ';sw.rotation.y=d;sw.rotation.x=-A;if(Math.abs(A)>.147){const a=(d+(A>0?0:Math.PI))%TAU;for(const q of pegs){const e=Math.abs(angDiff(q[1],a));if(!q[2]&&e<.035){q[2]=1;q[0].rotation.set(H*.96*Math.cos(q[1]),0,-H*.96*Math.sin(q[1]));Snd.tone(880,.08,{v:.12})}}}});
    B.plaque('pend',14.6,cz+3.9,H,'Foucault’s pendulum','The ball always swings the same way. The pegs fall because the building is turning underneath it, and so are you. The real one takes 20 minutes or so between pegs, and half of them are down by closing time. This one is in a hurry.');B.light(cx,4,cz,60);B.light(cx,13,cz,90);B.light(15,7.5,cz,40);B.crowd([[15.2,cz-3.6,1.2]])}
   /* ---- Baldwin 60000 ---- */
   {const x1=-R-.4,x0=-51,a=cz-9.5,b=cz+9.5,h=9.5,w='#59636a';K.floor(B,'concrete',x0,a,-R,b,0,'#8a8780');K.run(B,'brick','x',x0,x1,a-.2,h,'#8d5a48',[],{trim:'#4a4a4c'});K.run(B,'brick','x',x0,x1,b+.2,h,'#8d5a48',[],{trim:'#4a4a4c'});K.run(B,'brick','z',a,b,x0-.2,h,'#8d5a48',[],{trim:'#4a4a4c'});K.ceil(B,'concrete',x0,a,x1,b,h,'#3c4044');for(let i=0;i<8;i++){const x=x1-2.5-i*5;g.box(x,h-.35,cz,.22,.5,19,'#2c3034');for(const s of[-1,1])g.box(x,h-.7,cz+s*4.5,1.6,.08,.3,'#fff4dc',{glow:1.9})}for(let i=0;i<5;i++)B.light(-17-i*7.4,6.6,cz+(i%2?5.5:5.5),70);for(let i=0;i<4;i++)B.light(-20-i*8,5,cz-5.5,40);
    const z=cz-.6,X=-49,k='#1c2024',s='#8f979e',d='#2b3036',y0=.34;for(const e of[-1,1]){g.bx(-31.5,y0-.16,z+e*.72,36,.16,.08,s);}for(let i=0;i<50;i++)g.bx(-49.2+i*.72,0,z,.26,.18,2.7,'#4a3628');
    K.frame(g,0,y0,z,0,q=>{const cyl=(x0,x1,y,r,c,Z=0)=>q.add('cyl24',(x0+x1)/2,y,Z,r,Math.abs(x1-x0),r,c,{rz:H});
     /* five pairs of 1.61 m drivers, two small axles in front, one behind */
     const wheel=(x,r,Z,n)=>{q.add('torus',x,r,Z,r*.88,r*.88,.6,s);q.add('cyl24',x,r,Z,r*.2,.16,r*.2,s,{rx:H});for(let i=0;i<n;i++){const a=i/n*Math.PI;q.box(x,r,Z,r*1.7,.07,.07,d,{rz:a})}};
     const D=[-41.2,-39.5,-37.8,-36.1,-34.4];for(const e of[-1,1]){for(const x of D)wheel(x,.806,e*.78,6);for(const x of[-45.8,-43.9])wheel(x,.42,e*.78,4);wheel(-31.9,.56,e*.78,5);
      q.box(-37.8,.62,e*1.02,7.2,.17,.07,s);q.box(-41.6,.86,e*1.1,4.1,.15,.07,s);cyl(-45.6,-43.9,1.05,.42,k,e*1.12);cyl(-45.75,-45.6,1.05,.46,s,e*1.12);cyl(-45.5,-44,1.75,.26,k,e*1.12);q.box(-38.6,2.12,e*1.42,13,.06,.62,d);q.box(-38.6,3.05,e*1.62,13,.035,.035,s);
      for(let i=0;i<8;i++)q.bx(-44.8+i*1.8,2.14,e*1.62,.03,.92,.03,s)}
     q.box(-38,1.1,0,16,.5,1.1,d);cyl(-46.4,-44,3,1.03,k);cyl(-46.55,-46.4,3,.98,d);cyl(-46.62,-46.5,3,.34,s);cyl(-44,-35.4,3.02,1.1,'#23282d');for(let i=0;i<6;i++)cyl(-43.6+i*1.6,-43.54+i*1.6,3.02,1.13,s);q.box(-33.2,2.75,0,4.6,2.7,2.5,'#23282d');q.add('cyl24',-33.2,3.9,0,1.2,4.6,.55,'#23282d',{rz:H});
     q.cyl(-45.3,3.9,0,.36,.75,k);q.cyl(-45.3,4.6,0,.44,.1,k);q.add('sph',-41,4.15,0,.55,.42,.42,k);q.add('sph',-38.4,4.15,0,.6,.44,.44,k);cyl(-46.9,-46.55,4.2,.24,s);q.sph(-46.9,4.2,0,.18,'#fff4cc',{glow:1.8});q.cyl(-43.3,4.05,0,.18,.34,gold);
     q.box(-47.6,1.05,0,.3,.34,2.7,'#8d1f22');for(let i=-5;i<6;i++)q.box(-47.9,.58,i*.2,.6,.05,.05,d,{rz:.9});
     q.bx(-30,1.5,0,2.1,2.75,3,k);q.box(-30,4.32,0,2.7,.12,3.2,k);for(const e of[-1,1]){q.box(-30,3.3,e*1.51,1.2,.8,.03,'#9fb4bd',{glow:.3})}
     /* tender */
     q.bx(-22.5,1.15,0,11,2.5,3,k);q.box(-22.5,3.7,0,10.6,.12,2.7,d);q.add('sph',-25.5,3.66,0,2.4,.5,1.1,'#121314');for(const x of[-27,-25.2,-23.4,-21.6,-19.8,-18])for(const e of[-1,1])wheel(x,.42,e*.78,4);q.box(-22.5,.95,0,11.2,.4,1.6,d)});
    for(const e of[-1,1]){B.sign('60000',-30,3.05,z+e*1.54,e>0?0:Math.PI,1.3,.42,{bg:'#1c2024',ink:'#e8c668'});B.sign('BALDWIN',-22.5,2.9,z+e*1.54,e>0?0:Math.PI,5,.7,{bg:'#1c2024',ink:'#e8c668'})}B.hit(-32.6,z,15.4,1.8,0,{y0:0,y1:4});
    /* a platform and steps up into the cab */
    K.steps(B,-31,z+4.4,-29,z+7,1.8,0,'#5a5f64');K.floor(B,'concrete',-31.4,z+1.85,-28.6,z+4.4,1.8,'#6a6f74',.2);for(const x of[-31.4,-28.6])B.rail(x,z+1.9,x,z+4.4,1.8,'#e0b02a','#5a5f64');
    B.use(-30,z+2.3,1.7,'Blow the whistle',()=>{for(const f of[311,370,466])Snd.tone(f,1.5,{v:.09});UI.say('Somebody’s kid','Again! Do it again!')},{y:1.8});
    B.plaque('60000',-24,cz+5.4,0,'Baldwin 60000','The sixty-thousandth locomotive from Baldwin, which started out on North Broad Street. Built in 1926, here since 1933, and about 350 tons with its tender. No railroad ever bought it. For years it moved a few feet on its track to give visitors a ride. It’s retired from that now too.');B.npc(-17,cz+6.4,-2.2,{shirt:'#c8641a'},'Explainer',['They put it in first and finished the building around it. You don’t carry 350 tons through a gift shop.','Ten driving wheels, each one taller than a fourth grader. We check.']);B.crowd([[-36,cz+5.2,Math.PI],[-43,cz+6,2.7]]);B.m('i_waitbench',-36,0,cz+8.4,0,.9)}
   /* ---- the Giant Heart ---- */
   const Z0=cz-R-.4,Z1=-70,hc=-52,h=10.5;K.floor(B,'terrazzo',-16,Z1,16,Z0+.4,0,'#3f4654');for(const s of[-1,1])K.run(B,'plaster','z',Z1,Z0,s*16.2,h,'#343b4c',[],{trim:'#22262f'});K.run(B,'plaster','x',-16.4,16.4,Z1-.2,h,'#343b4c',[],{trim:'#22262f'});for(const s of[-1,1])K.run(B,'plaster','x',s<0?-16.4:R,s<0?-R:16.4,Z0,h,'#343b4c',[],{trim:'#22262f'});K.ceil(B,'plaster',-16,Z1,16,Z0,h,'#1c2028');
   const red=['#a8323a','#b83e42','#8f2832','#c04a48'],blu=['#3a4f92','#465ea6','#2f4180','#5468a8'],mix=['#7a3a62','#8f4468','#6a3458'],HW=6.6,zf=hc+6,zb=hc-5.4,hh=3.1;
   /* chambers: blue side in at the front, out of the back to the lungs, home to the red side and out by the aorta */
   meat(B,.2,zf,HW,zf,hh,blu,[[2.2,4]]);meat(B,-HW,zf,-.2,zf,hh,red,[[2.3,4.1]]);meat(B,HW,zf,HW+.5,hc,hh,blu);meat(B,HW+.5,hc,HW-.4,zb,hh,blu);meat(B,-HW,zf,-HW-.5,hc,hh,red);meat(B,-HW-.5,hc,-HW+.4,zb,hh,red);meat(B,0,zf,0,zb,hh,mix);meat(B,.2,hc+.3,HW+.3,hc+.3,hh,blu,[[2.3,4.1]]);meat(B,-HW-.3,hc+.3,-.2,hc+.3,hh,red,[[2.4,4.2]]);meat(B,.2,zb,HW-.4,zb,hh,blu,[[2,3.8]]);meat(B,-HW+.4,zb,-.2,zb,hh,red,[[2.3,4.1]]);
   for(const s of[-1,1])for(let i=0;i<22;i++)g.add('cyl',s*3.3,hh+.12+hash2(i,s+4)*.12,zb+.2+i*.52,.34,6.6,.34,(s<0?red:blu)[i%4],{rz:H});
   for(const s of[-1,1])for(let i=0;i<34;i++)g.add('sph',s*(.8+hash2(i,3)*5.2),2.45+hash2(i,9)*.35,zb+.8+hash2(i,5)*10,.15,.06,.15,s<0?'#e05058':'#5a78d8',{glow:.5,rx:hash2(i,1)*2});
   /* the outside: a loft with the two ways in front left open, and the big vessels on top */
   {const n=44,m=12,f=(a,v)=>{const c=Math.cos(a),s=Math.sin(a),e=v*H,w=Math.pow(Math.cos(e*.98),.42),lump=1+.035*Math.sin(a*5+v*6)+.03*Math.sin(a*3-v*9);return[c*8.4*w*lump+(.7*v*v),v*7.2,hc+.3+s*7.3*w*lump]};
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,v=j/m,w=(j+1)/m,p=f(a,v),q=f(b,v),r=f(b,w),o=f(a,w),mx=(p[0]+q[0])/2,mz=(p[2]+q[2])/2;if(v*7.2<3.1&&Math.abs(Math.abs(mx)-3.3)<2.1)continue;if(v*7.2<3.1&&mz<hc-4&&Math.abs(mx)<7)continue;const N=V3(...q).sub(V3(...p)).cross(V3(...o).sub(V3(...p))).normalize().multiplyScalar(-1);face(g,[p,q,r,o],[N.x,N.y,N.z],mx>.5+Math.sin(w*5)?shade('#9a3440',.9+hash2(i,j)*.2):shade('#b8343a',.9+hash2(i,j)*.2))}
    const tube=(pts,r,c)=>{for(let i=1;i<pts.length;i++){g.rod(V3(...pts[i-1]),V3(...pts[i]),r,c,{t:'cyl'});g.sph(...pts[i],r*1.01,c)}};
    tube([[-.6,6.4,hc],[-.6,7.8,hc+.2],[-.2,8.9,hc],[.9,9.4,hc-.6],[2,8.9,hc-1.6],[2.4,7.6,hc-2.6],[2.4,5.6,hc-4.6]],.85,'#c8323a');for(const x of[-.5,.5,1.4])tube([[x,9.1,hc-.3],[x-.1,10.4,hc-.3]],.28,'#c8323a');tube([[3.9,5.8,hc+.6],[3.9,10.4,hc+.8]],.7,'#3a58b0');tube([[-2.4,6,hc+2.6],[-1.6,7.5,hc+1.8],[.4,7.9,hc+1.4],[-2.8,7.7,hc-1.2]],.62,'#4a68c0');
    for(const [c,u] of[['#d8484a',0],['#3a58b0',.35]])for(const s of[-1,0,1]){const l=[];for(let i=0;i<8;i++){const v=.9-i*.065,a=H+s*.62+u*.3+Math.sin(i*1.3+s)*.09;const p=f(a,v);l.push([p[0]*1.012,p[1],hc+.3+(p[2]-hc-.3)*1.012])}tube(l,.1,c)}}
   B.sign('IN: FROM THE BODY',3.3,3.55,zf+1.6,0,3,.42,{bg:'#2f4a8a',ink:'#fff',glow:1});B.sign('OUT: TO THE BODY',-3.3,3.55,zf+1.6,0,3,.42,{bg:'#8d1a22',ink:'#fff',glow:1});
   B.sign('RIGHT ATRIUM',3.3,2.62,hc+.72,0,2.2,.3,{bg:'#2f4a8a',ink:'#fff',glow:1});B.sign('RIGHT VENTRICLE',3.3,2.62,zb+.42,0,2.2,.3,{bg:'#2f4a8a',ink:'#fff',glow:1});B.sign('LEFT ATRIUM',-3.3,2.62,hc-.12,Math.PI,2.2,.3,{bg:'#8d1a22',ink:'#fff',glow:1});B.sign('LEFT VENTRICLE',-3.3,2.62,zf-.42,Math.PI,2.2,.3,{bg:'#8d1a22',ink:'#fff',glow:1});
   /* the lungs, behind it */
   {const z=zb-5.4,l=new GB();for(const s of[-1,1]){for(let i=0;i<30;i++){const a=hash2(i,s+2)*TAU,r=Math.sqrt(hash2(i,s+7)),y=hash2(i,s+5);l.sph(s*(4.6+Math.cos(a)*r*(2-y*.9)),.9+y*3.6,Math.sin(a)*r*1.1,.62,['#e8a0a0','#dc8c92','#f0b4ac'][i%3])}B.hit(s*4.6,z,2.1,1.2)}const M=K.live(B,l.mesh(MAT.vc));M.position.set(0,0,z);g.cyl(0,1.2,z,.3,5.6,'#e6d8c8');for(const s of[-1,1])g.rod(V3(0,4,z),V3(s*3,3,z),.24,'#e6d8c8');for(let i=0;i<7;i++)g.add('torus',0,2+i*.6,z,.33,.33,.5,'#c8b4a0',{rx:H});B.hit(0,z,.35,.35);
    I.tick.push(()=>{const b=1+.03*Math.sin(U.time.value*1.3);M.scale.set(b,b,b)});B.sign('THE LUNGS',0,6.3,z+.5,0,3.2,.5,{bg:'#a8505a',ink:'#fff',glow:1});for(const s of[-1,1])for(let i=0;i<9;i++)g.box(s*3.3-s*i*.0,.02,zb-.6-i*.45,.5,.02,.2,s>0?'#5a78d8':'#e05058',{glow:1.2});for(let i=0;i<13;i++){const t=i/12;g.box(3.3-t*6.6,.02,zb-4.6+.9*0,.28,.02,.34,t<.5?'#5a78d8':'#e05058',{glow:1.2})}B.light(0,4,zb-3,60,'#ffc8c0')}
   for(const s of[-1,1]){B.light(s*3.4,2.2,hc+3,30,s<0?'#ff9a90':'#9ab4ff');B.light(s*3.4,2.2,hc-2.6,30,s<0?'#ff9a90':'#9ab4ff');B.light(s*12.6,6,hc+8,60);B.light(s*12.6,6,hc-8,60)}B.light(0,8.6,hc+12,90);B.light(0,9.4,hc+6.5,60);
   const seq=[[3.3,hc+3.1,'The right atrium',2.5],[3.3,hc-2.6,'The right ventricle',2.5],[0,zb-3.4,'The lungs',2.6],[-3.3,hc-2.6,'The left atrium',2.5],[-3.3,hc+3.1,'The left ventricle',2.5]];let at=0,bt=0,rush=0;
   I.tick.push(dt=>{const near=P.z<Z0&&Math.abs(px())<16;if(!near)return;bt-=dt;if(bt<0){bt=.95;const v=Math.abs(px())<7&&P.z>zb&&P.z<zf?.34:.16;Snd.tone(62,.16,{v});Snd.tone(52,.2,{v:v*.8,del:.28})}rush-=dt;
    for(let i=0;i<seq.length;i++){const q=seq[i];if(Math.hypot(px()-q[0],P.z-q[1])>q[3])continue;if(i===at){at++;rush=6;Snd.play('ui');UI.toast(q[2],['Blue: it’s been everywhere and it’s out of oxygen.','Next stop, the lungs.','Breathe in. Red again.','One more push.','And out through the aorta.'][i],2.2);I.task=at<5?`<b>Giant Heart</b>: next, <b>${seq[at][2].toLowerCase()}</b>.`:null;if(at===5)I.sig('Once around','That took you a minute. It takes blood about one as well.',130);else I.tell()}else if(i>at&&at<5&&rush<0){rush=7;UI.toast('You’re swimming upstream',`Blood goes to ${seq[at][2].toLowerCase()} first.`,2.6)}}});
   B.plaque('heart',0,zf+3.4,0,'The Giant Heart','It opened in January 1954 as a six-month exhibit called the Engine of Life, made of papier-mâché, chicken wire and lumber. People wouldn’t let it close. It was rebuilt in fiberglass in 1979, and it would fit a person about 220 feet tall. Nobody who grew up here got out of walking through it.');
   /* round the outside: a pulse you can take, how far it goes, and hearts by size */
   B.pic(-15.98,2.9,-41,H,4,2.4,chart('WHERE IT GOES',(c,w,h)=>{c.lineWidth=h*.04;for(const [x,k] of[[.3,'#3a62d0'],[.7,'#d02a38']]){c.strokeStyle=k;c.beginPath();c.moveTo(w*.5,h*.58);c.bezierCurveTo(w*x,h*.2,w*(x<.5?.05:.95),h*.7,w*.5,h*.92);c.stroke()}K.ell(c,w*.5,h*.55,h*.1,h*.1,'#d02a38');c.fillStyle='#f4efe2';c.font=`600 ${h*.08|0}px ${FONT}`;c.fillText('LUNGS',w*.5,h*.33);c.fillText('EVERYWHERE ELSE',w*.5,h*.985)}),{px:512,glow:.8});
   B.pic(15.98,2.9,-41,-H,4,2.4,chart('BEATS A MINUTE',(c,w,h)=>[['A mouse',600],['A cat',150],['You',72],['An elephant',30]].forEach(([n,v],i)=>{const y=h*(.33+i*.17);c.textAlign='left';c.font=`600 ${h*.08|0}px ${FONT}`;c.fillStyle='#f4efe2';c.fillText(n,w*.05,y);c.fillStyle='#d0404a';c.fillRect(w*.4,y-h*.07,w*.42*v/600+4,h*.08);c.fillStyle='#f4efe2';c.fillText(v,w*.42+w*.42*v/600+8,y)})),{px:512,glow:.8});
   {const cv=document.createElement('canvas');cv.width=512;cv.height=192;const c=cv.getContext('2d'),tx=new T3.CanvasTexture(cv);tx.colorSpace=T3.SRGBColorSpace;const pn=K.live(B,panel(tx,3.4,1.28,1));pn.position.set(15.9,3.1,-49);pn.rotation.y=-H;g.box(15.96,3.1,-49,.08,1.55,3.7,'#17191c');g.bx(15.2,0,-49,.6,.95,1.5,'#8b9197');g.box(15.2,.98,-49,.4,.06,1.3,'#d02a38',{glow:.8});B.hit(15.2,-49,.32,.76,0,{low:1,y0:0,y1:1});let t=0,hold=0,rd=0;
    I.tick.push(dt=>{t+=dt;hold-=dt;rd-=dt;if(rd>0||P.z>Z0)return;rd=.07;const bpm=hold>0?66+Math.round((1-clamp(Game.save.hp/Hero.stat('health')))*60):0;c.fillStyle='#08100c';c.fillRect(0,0,512,192);c.strokeStyle='#5cff9a';c.lineWidth=4;c.beginPath();for(let x=0;x<=380;x+=4){const u=bpm?((x/130+t*bpm/60)%1):.5,y=110-(u<.06?u/.06*80:u<.12?80-(u-.06)/.06*110:u<.17?-30+(u-.12)/.05*30:u>.4&&u<.55?Math.sin((u-.4)/.15*Math.PI)*14:0);x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.fillStyle='#5cff9a';c.font=`700 64px ${FONT}`;c.textAlign='right';c.fillText(bpm||'--',498,110);c.font=`600 22px ${FONT}`;c.fillText('BEATS / MIN',498,146);tx.needsUpdate=true});
    B.use(14.1,-49,1.6,'Take your pulse',()=>{hold=9;Snd.play('ui');UI.say('The machine',Game.save.hp<Hero.stat('health')*.5?'It thinks you should sit down.':'Steady. It says steady.')});B.sign('TAKE YOUR PULSE',15.96,4.3,-49,-H,3.4,.42,{bg:'#8d1a22',glow:1})}
   B.sign('WHOSE IS WHOSE?',-15.96,4.3,-50,H,3.4,.42,{bg:'#8d1a22',glow:1});[[-46.6,.1,'A MOUSE'],[-48.4,.2,'A CAT'],[-50.2,.34,'YOU'],[-52.6,.8,'A HORSE']].forEach(([z,s,n])=>{g.bx(-15.2,0,z,1,1,1,'#e9e4d8');B.m('i_heart',-15.2,1.05+s*.1,z,H,s*.5,q=>q===3?['#3a62d0']:q===0?['#d02a38']:propCol(q),0);B.sign(n,-14.68,.7,z,H,.9,.22,{bg:'#17191c',glow:.6});B.hit(-15.2,z,.5,.5,0,{low:1,y0:0,y1:1})});
   B.npc(5.6,zf+4.2,.4,{shirt:'#c8641a'},'Explainer',['In on the blue side, round the back to the lungs, and home on the red. Blue’s tired, red’s happy.','Third graders do it in nine seconds. I’ve had a man in here for forty minutes. He said it was peaceful.']);B.crowd([[-5,cz+6.6],[6.4,cz+7.4],[-8,cz-4.4],[11,-45,1.2],[-12.6,-50.6,-H]]);for(const s of[-1,1])B.m('i_waitbench',s*11,0,Z0-1.3,0,.9);
   B.walker([[-6,cz+8],[6,cz+8,4],[8,cz-6],[-8,cz-6,4]]);for(const f of[0,2])B.walker([[11,-38,2],[12.4,-64,3],[-12.4,-66,3],[-11,-38]],{from:f,h:.74+f*.02})
  }});
})();
