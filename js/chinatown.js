/* Chinatown, 9th to 11th and Arch to Vine: the Friendship Gate over 10th Street,
   tiled roofs and red balconies on the shops, signs in two languages, lanterns
   and the plaza at Vine. See docs/chinatown.md.

   dress() adds to a shop after js/block-types.js has drawn it, in the same mesh,
   so it costs no draw calls and thins out with the building. What belongs to no
   building (gate, lanterns, lions) is one mesh a tile, put up once. */
'use strict';
const Chinatown=(()=>{
 const on=typeof location==='undefined'||!new URLSearchParams(location.search).has('nochinatown');
 const A={x0:490,x1:830,z0:-475,z1:-85},inside=(x,z)=>x>A.x0&&x<A.x1&&z>A.z0&&z<A.z1;
 const RED=0xa3261f,MAROON=0x7a1f22,GOLD=0xd9a53a,JADE=0x2c7a5b,BLUE=0x2a5f93,STONE=0xbfbab0,CREAM=0xe9e0cc;
 const {outline}=BlockTypes.parts,CENTER=492830;
 /* the frame of 10th Street at the gate: u to the east kerb, d to the north */
 const GATE={x:626.5,z:-146.5,u:[.9865,.1638],n:[0,0],leg:4.83};
 {const l=Math.hypot(...GATE.u);GATE.u=GATE.u.map(v=>v/l);GATE.n=[GATE.u[1],-GATE.u[0]]}

 /* ---------- curved tile roofs ---------- */
 const rise=t=>.6*t+.4*t*t;
 function face3(g,a,b,c,d,col){ /* seen from above */
  const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
  let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];if(n[1]<0)n=n.map(v=>-v);
  g.poly([a,b,c,d],n,col)
 }
 const shade=(c,k)=>{const q=C(c);return new T3.Color(q.r*k,q.g*k,q.b*k)};
 /* One slope: at(a,t) gives the point `a` metres along the eave and t of the way up.
    Round tiles run up it, each a ridge with a dark gutter beside it. */
 function slope(g,at,a0,a1,top,col,row=.34){
  const lod=g.lod,n=Math.max(2,Math.round((a1-a0)/(lod?lod>1?2.2:.7:row))),m=lod>1?1:lod?2:4,w=(a1-a0)/n,dk=shade(col,.52),lt=shade(col,1.12);
  const strip=(a,b,ha,hb,c)=>{for(let j=0;j<m;j++){const ta=top(a),tb=top(b),p=(x,t,h)=>{const q=at(x,t);q[1]+=h;return q};
   face3(g,p(a,ta*j/m,ha),p(b,tb*j/m,hb),p(b,tb*(j+1)/m,hb),p(a,ta*(j+1)/m,ha),c)}};
  for(let i=0;i<n;i++){const a=a0+w*i;
   if(lod>1)strip(a,a+w,0,0,col);
   else if(lod){strip(a,a+w*.5,.03,.03,lt);strip(a+w*.5,a+w,0,0,dk)}
   else{strip(a,a+w*.3,0,.06,col);strip(a+w*.3,a+w*.6,.06,0,lt);strip(a+w*.6,a+w,0,0,dk)}}
 }
 /* A hipped roof: eaves u0..u1 by d0..d1 at height y, ridge r0..r1, h above. The corners sweep up by `lift`. */
 function hipped(g,{u0,u1,d0,d1,r0,r1,y,h,lift=.55,col,ridge=JADE,beasts=3}){
  const dm=(d0+d1)/2,tip=(k,t)=>lift*Math.max(0,k)**5*(1-t)**2;
  const sides=[[u0,u1,r0,r1,d1,dm,(a,d)=>[a,d]],[u0,u1,r0,r1,d0,dm,(a,d)=>[a,d]],[d0,d1,dm,dm,u0,r0,(a,d)=>[d,a]],[d0,d1,dm,dm,u1,r1,(a,d)=>[d,a]]];
  for(const [a0,a1,b0,b1,e,r,put] of sides){
   const half=(a1-a0)/2,at=(a,t)=>{const lo=lerp(a0,b0,t),hi=lerp(a1,b1,t),k=1-Math.min(a-lo,hi-a)/half,q=put(a,lerp(e,r,t));return [q[0],y+h*rise(t)+tip(k,t),q[1]]};
   slope(g,at,a0,a1,a=>a<b0?(a-a0)/(b0-a0||1):a>b1?(a1-a)/(a1-b1||1):1,col);
   /* underside, and the painted edge of the eave */
   const n=10,o=(a,t,v)=>{const q=at(a,t);q[1]-=v;return q},out=put(0,Math.sign(e-r)),N=[out[0],0,out[1]];
   for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n),ai=lerp(a,(a0+a1)/2,.28),bi=lerp(b,(a0+a1)/2,.28);
    g.poly([o(a,0,0),o(b,0,0),o(b,0,.17),o(a,0,.17)],N,i%2?GOLD:0xc08a2c);
    g.poly([o(a,0,.17),o(b,0,.17),[o(bi,.34,0)[0],y-.1,o(bi,.34,0)[2]],[o(ai,.34,0)[0],y-.1,o(ai,.34,0)[2]]],[0,-1,0],0x2f6a55)}
   if(!g.lod){const k=Math.round((a1-a0)/.42);for(let i=1;i<k;i++){const a=lerp(a0,a1,i/k),p=o(a,.02,.2),q=o(lerp(a,(a0+a1)/2,.25),.32,0);q[1]=y-.14;g.bar(p,q,.045,i%2?RED:0xb8452f)}}
  }
  for(const [e,r] of [[u0,r0],[u1,r1]])for(const d of [d0,d1]){
   const at=t=>[lerp(e,r,t),y+h*rise(t)+tip(1,t)+.07,lerp(d,dm,t)];
   for(let i=0;i<6;i++)g.bar(at(i/6),at((i+1)/6),.085,ridge);
   const p=at(0),q=at(.16),v=[p[0]-q[0],0,p[2]-q[2]],l=Math.hypot(v[0],v[2]);g.bar(p,[p[0]+v[0]/l*.3,p[1]+.3,p[2]+v[2]/l*.3],.06,GOLD);
   for(let i=0;i<beasts;i++){const b=at(.07+i*.07);g.turn(b[0],b[2],[[.075,b[1]],[.085,b[1]+.13],[.04,b[1]+.19],[.065,b[1]+.27],[0,b[1]+.34]],5,i?GOLD:0xc77f35)}
  }
  const t=y+h;g.box(r0-.12,r1+.12,t-.1,t+.24,dm-.09,dm+.09,ridge,0,'u');g.box(r0-.16,r1+.16,t+.24,t+.31,dm-.13,dm+.13,GOLD,0,'');
  for(const [r,s] of [[r0,-1],[r1,1]]){ /* the dragon-fish that bite the ridge ends */
   const b=(a,c,p,q,w,k)=>g.box(Math.min(r+s*a,r+s*c),Math.max(r+s*a,r+s*c),t+p,t+q,dm-w,dm+w,k,0,'');
   b(-.3,.2,.02,.42,.15,ridge);b(.0,.24,.42,.68,.1,ridge);b(-.16,.14,.66,.8,.07,GOLD)}
 }
 /* a strip of roof along a wall: from `out` at height y up to the wall at y+h */
 function pent(g,u0,u1,y,h,out,col,{back=0,lift=.28,ridge=JADE,trim=RED,din=0}={}){
  const W=u1-u0,at=(a,t)=>{const k=Math.abs((a-(u0+u1)/2)/(W/2));return [a,y+h*rise(t)+lift*k**6*(1-t)**2*(W>3?1:.5),lerp(out,din,t)]};
  slope(g,at,u0,u1,()=>1,col);const n=g.lod>1?1:6;
  const o=(a,v)=>{const q=at(a,0);q[1]-=v;return q};
  for(let i=0;i<n;i++){const a=lerp(u0,u1,i/n),b=lerp(u0,u1,(i+1)/n);g.poly([o(a,0),o(b,0),o(b,.13),o(a,.13)],[0,0,1],trim);if(g.lod<2)g.poly([o(a,.13),o(b,.13),[b,y-.02,0],[a,y-.02,0]],[0,-1,0],0x54443a)}
  for(const [u,s] of [[u0,-1],[u1,1]])g.poly([at(u,0),at(u,.5),at(u,1),[u,y-.02,Math.min(0,din)],o(u,.13)],[s,0,0],trim);
  if(back){const p=at(u0,1);g.poly([[u0,p[1],din],[u1,p[1],din],[u1,y,din-back],[u0,y,din-back]],[0,.6,-1],shade(col,.8));for(const [u,s] of [[u0,-1],[u1,1]])g.poly([[u,p[1],din],[u,y,din-back],[u,y,din]],[s,0,0],trim)}
  if(g.lod>1)return;
  const t=y+h;g.box(u0-.06,u1+.06,t-.04,t+.16,din-.02,din+.14,ridge,0,'');
  for(const u of [u0+.06,u1-.06]){const q=k=>{const v=at(u,k);v[1]+=.07;return v};for(let i=0;i<3;i++)g.bar(q(i/3),q((i+1)/3),.06,ridge);const p=q(0);g.bar(p,[p[0]+(u<(u0+u1)/2?-.16:.16),p[1]+.24,p[2]+.12],.045,GOLD)}
  if(!g.lod)for(const u of [u0+.08,u1-.08]){g.box(u-.09,u+.09,t+.1,t+.42,din-.04,din+.16,ridge,0,'');for(let k=u0+.5;k<u1;k+=.55)g.bar([k,y-.12,out-.12],[k,y-.05,.05],.035,trim)}
 }
 /* lattice railing of a balcony, in red wood */
 function balcony(g,u0,u1,y,out=.85,col=RED,posts=0){
  g.box(u0,u1,y-.14,y,0,out,col,0,'b');g.box(u0,u1,y-.22,y-.14,0,out-.08,GOLD,0,'b');
  const rail=(a,b,d,h,t=.06)=>g.box(a,b,y+h,y+h+t,d-.035,d+.035,col,0,'');
  rail(u0,u1,out-.04,.98,.08);if(g.lod>1)return;rail(u0,u1,out-.04,.08);rail(u0,u1,out-.04,.74);
  const n=Math.max(1,Math.round((u1-u0)/1.1));
  for(let i=0;i<=n;i++){const u=clamp(lerp(u0,u1,i/n),u0+.05,u1-.05);g.box(u-.05,u+.05,y,y+(posts&&(i===0||i===n)?posts:1.12),out-.09,out+.01,col,0,'u');if(!g.lod&&!posts)g.turn(u,out-.04,[[.06,y+1.12],[.075,y+1.2],[0,y+1.28]],6,GOLD)}
  for(const u of [u0+.035,u1-.035])g.box(u-.035,u+.035,y+.98,y+1.06,0,out,col,0,'');
  if(g.lod)return;
  for(let i=0;i<n;i++){const a=lerp(u0,u1,i/n)+.1,b=lerp(u0,u1,(i+1)/n)-.1,m=(a+b)/2,w=(b-a)/2,z=out-.04,q=(p,r)=>g.bar(p,r,.016,col); /* a square key pattern */
   for(const s of [-1,1]){q([m+s*w*.45,y+.1,z],[m+s*w*.45,y+.76,z]);q([m+s*w*.45,y+.3,z],[m+s*w,y+.3,z]);q([m+s*w*.45,y+.56,z],[m+s*w,y+.56,z])}
   q([m-w*.45,y+.3,z],[m+w*.45,y+.3,z]);q([m-w*.45,y+.56,z],[m+w*.45,y+.56,z]);g.box(m-.1,m+.1,y+.34,y+.52,z-.02,z+.02,GOLD,0,'')}
 }
 /* rows of stepped brackets under an eave */
 function brackets(g,u0,u1,y,h,d,s=1,step=.62){
  const n=Math.max(1,Math.round((u1-u0)/step));
  for(let i=0;i<n;i++){const u=lerp(u0,u1,(i+.5)/n);
   for(let j=0;j<3;j++){const w=.1+.075*j,a=.1+.17*j,p=y+h*j/3,c=(i+j)%2?BLUE:JADE;
    g.box(u-w,u+w,p,p+h/3-.03,Math.min(d,d+s*a),Math.max(d,d+s*a),c,0,'');g.box(u-w-.02,u+w+.02,p+h/3-.03,p+h/3,Math.min(d,d+s*(a+.03)),Math.max(d,d+s*(a+.03)),GOLD,0,'')}}
 }

 /* ---------- paintings, drawn here ---------- */
 const KAI='"Kaiti TC","STKaiti","KaiTi","BiauKai","Songti TC","Noto Serif CJK TC",serif',HEI='"PingFang TC","Heiti TC","Microsoft JhengHei","Noto Sans CJK TC","WenQuanYi Zen Hei","Microsoft YaHei",sans-serif';
 function dragon(g,x,y,w,h,flip,col='#f0c34e'){
  g.save();g.translate(x+w/2,y+h/2);g.scale(flip?-1:1,1);g.lineCap='round';
  const P=t=>[-w*.44+w*.72*t,Math.sin(t*9.5)*h*.24*(1-.25*t)],path=()=>{g.beginPath();for(let i=0;i<=60;i++)g[i?'lineTo':'moveTo'](...P(i/60));g.stroke()};
  for(const t of [.2,.42,.66,.86]){const [a,b]=P(t);g.strokeStyle=col;g.lineWidth=h*.05;g.beginPath();g.moveTo(a,b);g.lineTo(a+h*.16,b+h*.26);g.moveTo(a+h*.16,b+h*.26);g.lineTo(a+h*.3,b+h*.22);g.moveTo(a+h*.16,b+h*.26);g.lineTo(a+h*.2,b+h*.36);g.stroke()}
  g.strokeStyle='#6a1712';g.lineWidth=h*.2;path();g.strokeStyle=col;g.lineWidth=h*.15;path();
  g.strokeStyle='#b0701c';g.lineWidth=h*.15;g.setLineDash([2,h*.07]);g.lineCap='butt';path();g.setLineDash([]);g.lineCap='round';
  const [a,b]=P(1);g.fillStyle=col;g.beginPath();g.ellipse(a+h*.13,b,h*.17,h*.12,-.2,0,7);g.fill();g.beginPath();g.ellipse(a+h*.3,b+h*.02,h*.12,h*.07,0,0,7);g.fill();
  g.strokeStyle=col;g.lineWidth=h*.03;g.beginPath();g.moveTo(a+h*.08,b-h*.08);g.quadraticCurveTo(a-h*.04,b-h*.3,a-h*.18,b-h*.28);g.moveTo(a+h*.36,b);g.quadraticCurveTo(a+h*.48,b-h*.22,a+h*.34,b-h*.3);g.stroke();
  g.fillStyle='#16110d';g.beginPath();g.arc(a+h*.16,b-h*.04,h*.03,0,7);g.fill();
  g.fillStyle='#d8362a';g.beginPath();g.arc(w*.45,-h*.02,h*.1,0,7);g.fill();g.fillStyle='#ffe6a0';g.beginPath();g.arc(w*.45,-h*.02,h*.055,0,7);g.fill();g.restore()
 }
 function phoenix(g,x,y,w,h,flip){
  g.save();g.translate(x+w/2,y+h/2);g.scale(flip?-1:1,1);g.lineCap='round';
  for(const [i,c] of ['#d8442f','#e9b744','#3d9a6d','#e9b744','#4d8fc4'].entries()){g.strokeStyle=c;g.lineWidth=h*.05;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w*.15,-h*.1+i*h*.05,-w*.3,-h*.35+i*h*.18,-w*.45,-h*.3+i*h*.15);g.stroke();g.fillStyle=c;g.beginPath();g.arc(-w*.45,-h*.3+i*h*.15,h*.05,0,7);g.fill()}
  g.fillStyle='#e0532f';g.beginPath();g.ellipse(w*.05,0,w*.1,h*.15,-.4,0,7);g.fill();g.fillStyle='#e9b744';g.beginPath();g.moveTo(0,0);g.lineTo(-w*.08,-h*.42);g.lineTo(w*.1,-h*.08);g.fill();
  g.strokeStyle='#e9b744';g.lineWidth=h*.08;g.beginPath();g.moveTo(w*.1,-h*.05);g.quadraticCurveTo(w*.22,-h*.05,w*.2,-h*.28);g.stroke();g.fillStyle='#e9b744';g.beginPath();g.moveTo(w*.18,-h*.32);g.lineTo(w*.29,-h*.25);g.lineTo(w*.19,-h*.22);g.fill();g.restore()
 }
 const cloud=(g,x,y,r,c)=>{g.strokeStyle=c;g.lineWidth=r*.2;g.beginPath();g.arc(x,y,r,0,5);g.arc(x+r*.2,y,r*.5,5,9);g.stroke()};
 /* blue and green beam paint: diamonds at the ends, a dragon in the middle */
 function beam(g,x,y,w,h,art){
  g.fillStyle='#23588c';g.fillRect(x,y,w,h);
  for(let i=0;i<2;i++){g.save();g.translate(i?x+w:x,y);g.scale(i?-1:1,1);
   for(const [a,b,c] of [[0,.05,'#8d1f1c'],[.05,.1,'#2c8a63'],[.1,.19,'#23588c'],[.19,.26,'#2c8a63']]){g.fillStyle=c;g.fillRect(a*w,0,(b-a)*w,h);g.fillStyle='#e7bd52';g.fillRect(b*w-3,0,3,h)}
   g.strokeStyle='#e7bd52';g.lineWidth=3;g.fillStyle='#b8312a';g.beginPath();g.moveTo(.145*w,h*.12);g.lineTo(.182*w,h/2);g.lineTo(.145*w,h*.88);g.lineTo(.108*w,h/2);g.closePath();g.fill();g.stroke();cloud(g,.225*w,h/2,h*.22,'#e7bd52');cloud(g,.075*w,h/2,h*.16,'#e7bd52');g.restore()}
  g.fillStyle=art?'#8d1f1c':'#1f6e52';g.strokeStyle='#e7bd52';g.lineWidth=4;g.beginPath();g.moveTo(x+.29*w,y+h/2);g.lineTo(x+.32*w,y+h*.1);g.lineTo(x+.68*w,y+h*.1);g.lineTo(x+.71*w,y+h/2);g.lineTo(x+.68*w,y+h*.9);g.lineTo(x+.32*w,y+h*.9);g.closePath();g.fill();g.stroke();
  if(art){dragon(g,x+.33*w,y+h*.08,w*.165,h*.84);dragon(g,x+.505*w,y+h*.08,w*.165,h*.84,1)}else for(let i=0;i<5;i++)cloud(g,x+(.36+.07*i)*w,y+h/2,h*.2,'#e7bd52');
  g.fillStyle='#e7bd52';g.fillRect(x,y,w,4);g.fillRect(x,y+h-4,w,4)
 }
 function carving(g,x,y,w,h,art){ /* flowers cut in the stone */
  const v=g.createLinearGradient(0,y,0,y+h);v.addColorStop(0,'#c9c4b8');v.addColorStop(1,'#aaa598');g.fillStyle=v;g.fillRect(x,y,w,h);
  for(const [o,c] of [[2,'#77736a'],[0,'#e3dfd4']]){g.strokeStyle=c;g.lineWidth=3;g.strokeRect(x+10+o,y+10+o,w-20,h-20);
   const R=(a,b,r)=>{for(let k=0;k<7;k++){g.beginPath();g.ellipse(x+a+o+Math.cos(k*.9)*r*.55,y+b+o+Math.sin(k*.9)*r*.55,r*.45,r*.26,k*.9,0,7);g.stroke()}g.beginPath();g.arc(x+a+o,y+b+o,r*.2,0,7);g.stroke()};
   R(w*.5,h*.5,h*.28);if(!art){R(w*.2,h*.5,h*.17);R(w*.8,h*.5,h*.17)}g.beginPath();g.moveTo(x+w*.08+o,y+h*.8+o);g.bezierCurveTo(x+w*.3,y+h*.95,x+w*.35,y+h*.1,x+w*.5,y+h*.15);g.bezierCurveTo(x+w*.65,y+h*.2,x+w*.7,y+h*.95,x+w*.92,y+h*.8);g.stroke()}
 }
 const UV={low:[0,0,1024,104],mid:[0,104,1024,104],panel:[0,208,1024,136],board:[0,344,512,176],stone:[512,344,512,176],small:[0,520,512,88],shou:[512,520,128,128],side:[640,520,256,128]};
 function paint(g){
  beam(g,...UV.low,1);beam(g,...UV.mid,0);beam(g,...UV.small,0);
  let [x,y,w,h]=UV.panel;g.fillStyle='#7d1a1a';g.fillRect(x,y,w,h);for(let i=0;i<5;i++){const a=x+w*i/5;g.fillStyle=i%2?'#1e5d8d':'#1f6e52';g.fillRect(a+10,y+10,w/5-20,h-20);g.strokeStyle='#e7bd52';g.lineWidth=5;g.strokeRect(a+10,y+10,w/5-20,h-20);
   i%2?phoenix(g,a+22,y+16,w/5-44,h-32,i>2):dragon(g,a+18,y+16,w/5-36,h-32,i>2)}
  [x,y,w,h]=UV.board;g.fillStyle='#d3a038';g.fillRect(x,y,w,h);g.fillStyle='#7b1a18';g.fillRect(x+12,y+12,w-24,h-24);g.strokeStyle='#f2cf73';g.lineWidth=3;g.strokeRect(x+19,y+19,w-38,h-38);
  g.fillStyle='#f6cf5f';g.font=`900 104px ${KAI}`;g.textAlign='center';g.textBaseline='middle';[...'費城華埠'].forEach((c,i)=>{g.fillText(c,x+w*(i+.72)/4.44,y+h*.53);g.strokeStyle='#f6cf5f';g.lineWidth=2.5;g.strokeText(c,x+w*(i+.72)/4.44,y+h*.53)});
  carving(g,...UV.stone);[x,y,w,h]=UV.shou;g.fillStyle='#8f4a3a';g.fillRect(x,y,w,h);g.strokeStyle='#d9cfb9';g.lineWidth=7;g.beginPath();g.arc(x+64,y+64,54,0,7);g.stroke();g.fillStyle='#d9cfb9';g.font=`900 74px ${KAI}`;g.fillText('壽',x+64,y+68);
  [x,y,w,h]=UV.side;carving(g,x,y,w,h,1)
 }
 let art=null;
 const artMat=()=>{if(art)return art;const t=canvasTex(1024,1024,paint);return art=new T3.MeshStandardMaterial({map:t,emissiveMap:t,emissive:new T3.Color(1,1,1),emissiveIntensity:.14,roughness:.7})};
 class Pictures{
  constructor(W=1024,H=1024){this.W=W;this.H=H;this.p=[];this.n=[];this.u=[];this.i=[]}
  /* corners in order: bottom left, bottom right, top right, top left, as you look at it */
  quad(v,n,[x,y,w,h]){const k=this.p.length/3,{W,H}=this,a=x/W,b=(x+w)/W,c=1-(y+h)/H,d=1-y/H;for(const q of v){this.p.push(...q);this.n.push(...n)}this.u.push(a,c,b,c,b,d,a,d);this.i.push(k,k+1,k+2,k,k+2,k+3)}
  /* on a wall of g's frame, facing out (s=1) or in (-1) */
  on(g,u0,u1,y0,y1,d,uv,s=1){const f=g.f,a=g.at(s>0?u0:u1,d),b=g.at(s>0?u1:u0,d),turn=f[2]*f[5]-f[3]*f[4];const [l,r]=turn>0?[a,b]:[b,a];this.quad([[l[0],y0,l[1]],[r[0],y0,r[1]],[r[0],y1,r[1]],[l[0],y1,l[1]]],[f[4]*s,0,f[5]*s],uv)}
  end(g,d0,d1,y0,y1,u,uv,s){const f=g.f,a=g.at(u,s>0?d1:d0),b=g.at(u,s>0?d0:d1),turn=f[2]*f[5]-f[3]*f[4];const [l,r]=turn>0?[a,b]:[b,a];this.quad([[l[0],y0,l[1]],[r[0],y0,r[1]],[r[0],y1,r[1]],[l[0],y1,l[1]]],[f[2]*s,0,f[3]*s],uv)}
  mesh(mat,name){const g=new T3.BufferGeometry(),a=(k,v,n)=>g.setAttribute(k,new T3.Float32BufferAttribute(v,n));a('position',this.p,3);a('normal',this.n,3);a('uv',this.u,2);g.setIndex(this.i);const m=new T3.Mesh(g,mat);m.name=name;m.receiveShadow=true;return m}
 }

 /* the survey has the gate's outline too, as if it were a house: that one is not built */
 if(on&&typeof Industry!=='undefined'){const omit=Industry.omit;Industry.omit=fid=>fid===5367||omit(fid)}

 /* ---------- the Friendship Gate, 40 feet tall, 1984 ---------- */
 const col=(t,x,z,hw,hd,ry,y0,y1,tag='tower')=>{const o=addCol(x,z,hw,hd,ry,tag);o.y0=y0;o.y1=y1;t.colO.push(o);return o};
 function gate(g,P,t){
  const G=GATE,L=G.leg,TILE=0x8a5f38,F=1.02;g.frame(G.x,G.z,G.u[0],G.u[1],G.n[0],G.n[1]);
  const Y=Rebuild.surface(G.x,G.z),ry=Math.atan2(-G.u[1],G.u[0]),at=(u,d)=>g.at(u,d);
  for(const s of [-1,1]){
   const u=s*L,y=Math.min(...[[-.5,-1.6],[.5,1.6],[-.5,1.6],[.5,-1.6]].map(([a,d])=>Rebuild.surface(...at(u+a,d))))-.25;
   g.box(u-.56,u+.56,y,Y+.34,-1.66,1.66,0xa9a499,0,'u');g.box(u-.48,u+.48,Y+.34,Y+1.74,-1.56,1.56,STONE,0,'u');g.box(u-.56,u+.56,Y+1.74,Y+1.98,-1.66,1.66,0xcdc8bc,0,'');
   P.on(g,u-.46,u+.46,Y+.4,Y+1.7,1.57,UV.side,1);P.on(g,u-.46,u+.46,Y+.4,Y+1.7,-1.57,UV.side,-1);P.end(g,-1.52,1.52,Y+.4,Y+1.7,u+.49,UV.stone,1);P.end(g,-1.52,1.52,Y+.4,Y+1.7,u-.49,UV.stone,-1);
   for(const d of [-F,F]){
    g.turn(u,d,[[.42,Y+1.98],[.44,Y+2.1],[.34,Y+2.26]],12,0xcdc8bc);g.turn(u,d,[[.3,Y+2.26],[.29,Y+7.95]],14,MAROON);
    for(const h of [2.32,5.25,7.2])g.turn(u,d,[[.315,Y+h],[.315,Y+h+.12]],14,GOLD)}
   for(const [a,b] of [[2.3,2.55],[5.5,5.9],[7.35,7.85]])g.box(u-.14,u+.14,Y+a,Y+b,-F,F,a>5?BLUE:MAROON,0,'');
   g.box(u-.05,u+.05,Y+5.9,Y+7.35,-F+.2,F-.2,MAROON,0,'');
   const c=at(u,0);col(t,...c,.56,1.66,ry,y-1,Y+1.98);for(const d of [-F,F])col(t,...at(u,d),.28,.28,ry,Y+1.9,Y+8)
  }
  const box=(u0,u1,a,b,d,w,c,skip='')=>g.box(u0,u1,Y+a,Y+b,d-w,d+w,c,0,skip),W=L+.72;
  for(const d of [-F,F]){const s=Math.sign(d),f=d+s*.235;
   box(-W,W,5.5,6.12,d,.22,0x23588c);P.on(g,-W,W,Y+5.5,Y+6.12,f,UV.low,s);P.on(g,-W,W,Y+5.5,Y+6.12,d-s*.235,UV.mid,-s);
   box(-L,L,6.12,7.15,d,.06,0x7d1a1a);P.on(g,-L+.3,L-.3,Y+6.16,Y+7.11,d+s*.075,UV.panel,s);P.on(g,-L+.3,L-.3,Y+6.16,Y+7.11,d-s*.075,UV.panel,-s);
   for(let i=1;i<5;i++){const u=lerp(-L+.3,L-.3,i/5);box(u-.07,u+.07,6.12,7.15,d,.14,MAROON)}
   box(-W-.1,W+.1,7.15,7.75,d,.24,0x1f6e52);P.on(g,-W-.1,W+.1,Y+7.15,Y+7.75,d+s*.255,UV.mid,s);box(-W-.16,W+.16,7.75,7.88,d,.34,GOLD);
   /* carved corner pieces where the lower beam meets the columns */
   for(const k of [-1,1])for(let i=0;i<4;i++){const a=k*(L-.28-.3*i),b=k*(L-.28-.3*(i+1));box(Math.min(a,b),Math.max(a,b),5.5-.62+.15*i,5.5,d,.06,i%2?JADE:GOLD)}
   brackets(g,-W-.05,-2.75,Y+7.88,.72,d,s);brackets(g,2.75,W+.05,Y+7.88,.72,d,s);
   /* the raised middle */
   for(const u of [-2.62,2.62])g.turn(u,d,[[.2,Y+7.88],[.2,Y+9.6]],10,MAROON);
   box(-2.9,2.9,9.28,9.68,d,.2,0x23588c);P.on(g,-2.9,2.9,Y+9.28,Y+9.68,d+s*.215,UV.small,s);box(-2.62,2.62,7.9,9.28,d,.05,MAROON);
   box(-1.95,1.95,7.96,9.22,d+s*.16,.1,GOLD);P.on(g,-1.9,1.9,Y+7.99,Y+9.19,d+s*.275,UV.board,s);
   for(const k of [-1,1]){const a=k>0?2.02:-2.5;P.on(g,a,a+.48,Y+8.05,Y+9.15,d+s*.06,[20,218,165,116],s)}
   box(-3,3,9.68,9.78,d,.28,GOLD);brackets(g,-2.95,2.95,Y+9.78,.62,d,s)
  }
  g.box(-W,W,Y+8.56,Y+8.62,-F,F,0x2f6a55,0,'');g.box(-2.62,2.62,Y+7.9,Y+10.3,-.4,.4,0x5b1718,0,'');for(const u of [-2.62,2.62])g.box(u-.05,u+.05,Y+7.9,Y+10.3,-F,F,MAROON,0,'');
  hipped(g,{u0:-W-1.05,u1:-2.3,d0:-2.25,d1:2.25,r0:-W-.1,r1:-2.7,y:Y+8.62,h:1.28,lift:.5,col:TILE});
  hipped(g,{u0:2.3,u1:W+1.05,d0:-2.25,d1:2.25,r0:2.7,r1:W+.1,y:Y+8.62,h:1.28,lift:.5,col:TILE});
  hipped(g,{u0:-4,u1:4,d0:-2.5,d1:2.5,r0:-2.5,r1:2.5,y:Y+10.38,h:1.42,lift:.66,col:TILE});
  g.turn(0,0,[[.16,Y+12.05],[.24,Y+12.2],[.16,Y+12.38],[.05,Y+12.5],[0,Y+12.62]],8,GOLD);
  for(const d of [-F,F])for(const u of [-3.1,3.1]){const s=Math.sign(d);lantern(g,u,d+s*.05,Y+5.42,.27)}
  col(t,...at(0,0),W,F+.25,ry,Y+5.5,Y+8.6);col(t,...at(0,0),3,F+.25,ry,Y+8.6,Y+11);g.world()
 }
 /* hangs from y */
 function lantern(g,u,d,y,r=.24,c=0xd8241a){
  const lit=(prof,k)=>{const n=8;for(let j=1;j<prof.length;j++){const [a,p]=prof[j-1],[b,q]=prof[j];for(let i=0;i<n;i++){const A=i*TAU/n,B=A+TAU/n,m=(A+B)/2,P=(w,h,t)=>[u+Math.cos(t)*w,h,d+Math.sin(t)*w];g.poly([P(a,p,A),P(a,p,B),P(b,q,B),P(b,q,A)],[Math.cos(m),(a-b)*.9/(q-p||1),Math.sin(m)],k,FINISH.lamp,[[.5,.5],[.5,.5],[.5,.5],[.5,.5]])}}};
  const t=y-.16;g.bar([u,y,d],[u,t,d],.012,0x2b2624);lit([[r*.55,t-r*1.7],[r,t-r*1.15],[r,t-r*.6],[r*.55,t-.03]],c);
  g.box(u-r*.45,u+r*.45,t-.05,t,d-r*.45,d+r*.45,GOLD,0,'');g.box(u-r*.42,u+r*.42,t-r*1.7-.05,t-r*1.7,d-r*.42,d+r*.42,GOLD,0,'');g.box(u-.025,u+.025,t-r*1.7-.34,t-r*1.7-.05,d-.025,d+.025,0xc9281d,0,'')
 }
 /* how high the walls within `r` metres of a spot go */
 const wallTop=(x,z,r)=>{let y=-1e9;for(let i=Math.floor((x-r)/CC);i<=Math.floor((x+r)/CC);i++)for(let j=Math.floor((z-r)/CC);j<=Math.floor((z+r)/CC);j++)for(const o of COL.get(ckey(i,j))||[]){if(o.fid===undefined)continue;const a=x-o.x,b=z-o.z;if(Math.abs(a*o.c-b*o.s)<o.w+r&&Math.abs(a*o.s+b*o.c)<o.d+r)y=Math.max(y,o.y1)}return y};
 /* lanterns on a wire from one shopfront to the other */
 const WIRES=[[629.4,-170,8.2],[632.4,-188,8],[635.6,-207,8.3],[638.8,-226,8.1],[641.6,-243,8.3],[649.3,-289,8.2],[652.6,-313,8],[596,-341.5,8,1],[615,-338.6,8.2,1],[675,-329.2,8.1,1],[693,-326.4,8,1]]; /* 1: over Race Street */
 function wires(g,t){
  for(const [x,z,h,race] of WIRES){const dir=race?GATE.n:GATE.u;if(Math.floor(x/128)!==t.i||Math.floor(z/128)!==t.j)continue;
   const y=Rebuild.surface(x,z),end=s=>{for(let k=4.5;k<15;k+=.15)if(wallTop(x+dir[0]*k*s,z+dir[1]*k*s,.1)>y+h+.6)return k;return 0},a=end(-1),b=end(1);if(!a||!b)continue;
   g.frame(x,z,dir[0],dir[1],-dir[1],dir[0]);const n=9,p=i=>{const k=i/n*2-1;return [lerp(-a,b,i/n),y+h-.75*(1-k*k),0]};
   for(let i=0;i<n;i++)g.bar(p(i),p(i+1),.012,0x25211f);for(let i=1;i<n;i++){const q=p(i);lantern(g,q[0],0,q[1],.25,i%3?0xd8241a:0xe08a1c)}}
  g.world()
 }
 /* a seated guardian lion, facing +d of its frame */
 function lion(g,x,z,a,y,big=1){
  g.frame(x,z,Math.cos(a),-Math.sin(a),Math.sin(a),Math.cos(a));const c=0xb9b3a5,k=big,T=(u,d,p,n=9)=>g.turn(u,d,p.map(([r,h])=>[r*k,y+.95+h*k]),n,c);
  g.box(-.48,.48,y-.2,y+.2,-.68,.68,0x9d978a,0,'u');g.box(-.4,.4,y+.2,y+.8,-.6,.6,0xaaa497,0,'u');g.box(-.47,.47,y+.8,y+.95,-.67,.67,0x9d978a,0,'');
  T(0,-.22,[[.3,0],[.38,.2],[.34,.5],[.22,.8],[0,.95]]);T(0,.02,[[.2,.15],[.27,.45],[.26,.75],[0,.9]]);T(0,.12,[[0,.62],[.25,.72],[.34,.92],[.31,1.1],[.16,1.25],[0,1.3]],11);
  for(const u of [-.17,.17]){T(u*k,.3*k,[[.1,0],[.085,.3],[.11,.62],[0,.7]],7);g.box(u*k-.09,u*k+.09,y+.95,y+1.04,.28*k,.55*k,c,0,'')}
  g.box(-.14*k,.14*k,y+.95+.78*k,y+.95+.98*k,.36*k,.56*k,c,0,'');for(const u of [-.09,.09])g.box(u*k-.03,u*k+.03,y+.95+1.02*k,y+.95+1.08*k,.42*k,.47*k,0x3b3833,0,'');T(0,-.52,[[.06,.1],[.14,.4],[.11,.7],[0,.9]],7);g.world()
 }
 const LIONS=[[673.8,-497.9],[678.25,-526.2]],STATUE=[670.4,-500.6];
 function plaza(g,t){
  const here=(x,z)=>Math.floor(x/128)===t.i&&Math.floor(z/128)===t.j;
  for(const [x,z] of LIONS)if(here(x,z)){const y=Rebuild.surface(x,z);lion(g,x,z,-1.73,y);col(t,x,z,.5,.7,-1.73,y-.3,y+2.2,'prop')}
  if(here(...STATUE)){const [x,z]=STATUE,y=Rebuild.surface(x,z),c=0x8c8a80;g.frame(x,z,.17,-.985,-.985,-.17); /* Lin Zexu, looking over 10th */
   g.box(-.8,.8,y-.2,y+.25,-.8,.8,0x8f8a80,0,'u');g.box(-.55,.55,y+.25,y+1.7,-.55,.55,0xb7b1a4,0,'u');g.box(-.64,.64,y+1.7,y+1.86,-.64,.64,0x9d978a,0,'');const Y=y+1.86;
   g.turn(0,0,[[.46,Y],[.42,Y+.5],[.34,Y+1.1],[.37,Y+1.5],[.3,Y+1.72],[.1,Y+1.82]],12,c);g.turn(0,.02,[[.1,Y+1.8],[.145,Y+1.92],[.14,Y+2.1],[.06,Y+2.2]],10,c);g.turn(0,0,[[.27,Y+2.1],[.25,Y+2.16],[.14,Y+2.22],[.1,Y+2.34],[0,Y+2.4]],12,c);
   g.turn(0,.1,[[.03,Y+1.5],[.08,Y+1.85]],6,c);for(const s of [-1,1]){g.bar([s*.36,Y+1.55,0],[s*.4,Y+1.05,.16],.1,c);g.bar([s*.4,Y+1.05,.16],[s*.1,Y+1.02,.42],.09,c)}g.world();col(t,x,z,.8,.8,0,y-.3,y+4.2,'prop')}
 }

 /* ---------- what the shops get ---------- */
 const TILES=[0x2e6e50,0x2e6e50,0x9a6a30,0x56605f,0x7d3a2a];
 const look=b=>{const h=hash2(Math.abs(b.fid)%65521,71);return h<.3?'temple':h<.56?'pent':h<.68?'eave':h<.82?'balcony':'plain'};
 const wears=b=>on&&inside(b.cx,b.cz)&&b.fid!==CENTER&&(b.claim?.block==='storefront'||b.claim?.block==='flats'&&b.h<30);
 function front(b,ctx){ /* the same walls js/block-types.js gives shop windows */
  const O=outline(b,ctx),{streets,low}=O;if(!streets.length)return null;let main=streets[0];for(const e of streets)if(e.w<main.w*.7&&e.w>3.4)main=e;
  return {low,main,sides:streets.filter(e=>e===main||e.w>2.8&&e.w<main.w*1.7)}
 }
 function dress(g,b,ctx){
  const kind=look(b),f=front(b,ctx);if(!f||kind==='plain')return;
  const R=new RNG(b.seed+911),tile=R.pick(TILES),ridge=tile===0x2e6e50?0x8c6a2c:JADE,trim=R.pick([RED,RED,0x7d2020,0x1f5a44]),one=b.h<5.6,flats=b.claim.block==='flats';
  const y1=f.low+(one?b.top-f.low-.55:clamp(b.h*.4,3.7,4.5)),floors=Math.max(1,Math.round((b.top-y1-.6)/3.15)),fh=(b.top-.75-y1)/floors,bay=floors>1&&f.main.w>5&&b.seed%5===0;
  for(const e of f.sides){Rowhomes.put(g,e);const w=e.w;
   if(one){pent(g,-.05,w+.05,b.top-.1,.8,.75,tile,{back:1.2,din:-.5,ridge,trim});continue}
   const low=!flats&&!(bay&&e===f.main)&&(kind==='temple'||kind==='pent');
   if(low)pent(g,.05,w-.05,y1+.27,.52,1.02,tile,{ridge,trim});
   if(kind==='temple'||kind==='eave'||flats&&kind==='pent'){
    if(b.h<22)pent(g,-.12,w+.12,b.top+.02,1,.95,tile,{back:1.5,din:-.7,lift:.45,ridge,trim});
    if(g.lod<1&&b.h<22)brackets(g,.1,w-.1,b.top-.5,.5,.1,1,.8)}
   if(kind==='balcony'&&!(bay&&e===f.main)&&!flats&&w<16)for(let k=0;k<Math.min(floors,2);k++)balcony(g,.35,w-.35,y1+fh*k+.28,.85,trim);
   if(kind==='temple'&&g.lod<2&&!flats){ /* lacquered columns either side of the shop, gold at top and bottom */
    for(const u of [.16,w-.16]){const y=ctx.y(...g.at(u,.3));g.turn(u,.2,[[.17,y-.2],[.17,y+.28]],8,STONE);g.turn(u,.2,[[.125,y+.28],[.12,y1-.95]],8,RED);g.turn(u,.2,[[.14,y1-1.1],[.14,y1-.95]],8,GOLD)}}
   if(!g.lod&&!flats&&kind!=='eave')for(const u of w>5?[.75,w-.75]:[.55])lantern(g,u,low?.9:.55,y1+(low?.22:-.95),.19)
  }
 }
 const inner=BlockTypes.draw;BlockTypes.draw=(g,b,ctx)=>{inner(g,b,ctx);if(wears(b)){dress(g,b,ctx);g.world()}};

 /* ---------- 125 N 10th: the old Chinese Cultural Center ---------- */
 if(on){
  Landmarks.chineseCenter=function*(g,b){
   const ctx={streets:[],y:Rebuild.surface},O=outline(b,ctx),WHITE=0xe8e3d6,GREEN=0x2f7f5c;
   let m=O.E[0],best=1e9;for(const e of O.E){if(e.w<4)continue;const x=(e.a[0]+e.b[0])/2,z=(e.a[1]+e.b[1])/2,d=Math.hypot(x-643.4,z+204.6);if(d<best){best=d;m=e}}
   const top=b.top-1.2,w=m.w;yield;
   for(const e of O.E)if(e!==m){Rowhomes.put(g,e);g.face(0,e.w,b.bottom,top,0,e.f?0xa4583f:WHITE,e.f?FINISH.brick:0)}
   BlockTypes.parts.cap(g,O,top,0x77746d);Rowhomes.put(g,m);
   const gy=ctx.y(...g.at(w/2,.4)),y2=gy+4.7,fh=(top-y2)/2-.1,c=w/2,holes=[[c-1,c+1,b.bottom,gy+2.9]];
   for(let k=0;k<2;k++)for(const u of [.18,.5,.82]){const a=w*u,h=y2+.35+fh*k;holes.push([a-.55,a+.55,h,h+2.15])}
   for(const u of [.14,.86])holes.push([w*u-.42,w*u+.42,gy+1.1,gy+2.6]);
   g.wall(0,w,b.bottom,top,holes,WHITE,0);
   holes.forEach(([a,c2,p,q],i)=>{const s=i*.13%1;if(!i){g.face(a,c2,p,q,-.2,0xa52a20);if(g.lod<1){for(let x=0;x<2;x++)for(let y=0;y<6;y++)for(let z=0;z<4;z++)g.box(a+.14+x+z*.22,a+.2+x+z*.22,gy+.35+y*.4,gy+.41+y*.4,-.2,-.16,GOLD,0,'');for(const x of [a+.82,a+1.18])g.turn(x,-.17,[[0,gy+1.2],[.1,gy+1.25],[.1,gy+1.4],[0,gy+1.46]],8,0xb98a3c)}g.box(a+.98,a+1.02,gy,q,-.2,-.14,0x5f1512,0,'')}
    else{g.face(a,c2,p,q,-.14,0x33434d,FINISH.glass,[[s,0],[s,0],[s,.4],[s,.4]]);if(g.lod<2){for(const x of [a+.02,(a+c2)/2,c2-.02])g.box(x-.035,x+.035,p,q,-.14,-.07,RED,0,'');for(const y of [p,p+.7,q-.5,q-.06])g.box(a,c2,y,y+.06,-.14,-.07,RED,0,'')}}
    g.box(a-.1,c2+.1,q,q+.14,-.14,.07,RED,0,'');for(const [l,r] of [[a-.1,a],[c2,c2+.1]])g.box(l,r,Math.max(p,gy),q,-.2,.07,RED,0,'u')});
   for(const s of [-1,1]){const u=c+s*1.35;g.box(u-.24,u+.24,gy-.3,gy+1.05,0,.5,STONE,0,'b');g.box(u-.28,u+.28,gy+1.05,gy+1.16,0,.55,0xcdc8bc,0,'b');g.turn(u,.26,[[.14,gy+1.16],[.13,gy+3.4]],9,RED)}
   g.box(c-1.75,c+1.75,gy+3.4,gy+3.62,0,.95,BLUE,0,'b');if(g.lod<2)brackets(g,c-1.7,c+1.7,gy+3.62,.36,.5,1,.45);
   pent(g,.1,w-.1,gy+4,.62,1.5,GREEN,{lift:.5,ridge:0x8c6a2c});yield;
   for(let k=0;k<2;k++){balcony(g,.12,w-.12,y2+.2+fh*k,1,RED,k?0:fh);if(g.lod<2){g.box(.1,w-.1,y2+fh*(k+1)-.2,y2+fh*(k+1)+.04,.6,.92,k%2?JADE:BLUE,0,'');g.box(.1,w-.1,y2+fh*(k+1)+.04,y2+fh*(k+1)+.1,.55,.96,GOLD,0,'')}}
   for(const u of [.2,w-.2])g.box(u-.07,u+.07,y2+fh+.2,top,.8,.94,RED,0,'');
   pent(g,-.15,w+.15,top,.5,1.35,GREEN,{lift:.4,ridge:0x8c6a2c});
   /* the gabled room on the roof */
   const d1=-1.1,d0=-7,y=top,h=2.1;g.box(.5,w-.5,y,y+h,d0,d1,WHITE,0,'u');
   if(g.lod<2)for(const u of [.3,.5,.7])g.box(w*u-.42,w*u+.42,y+.7,y+1.8,d1,d1+.05,0x4b2a22,0,'');
   hipped(g,{u0:-.1,u1:w+.1,d0:d0-.7,d1:d1+.75,r0:.9,r1:w-.9,y:y+h,h:1.9,lift:.55,col:GREEN,ridge:0x8c6a2c,beasts:g.lod?0:3});g.world();yield
  };
  Landmarks.BY_ID[CENTER]='chineseCenter'
 }

 /* ---------- signs in two languages ---------- */
 /* real names as the shops write them (OpenStreetMap); any other shop gets the word for what it sells */
 const REAL={'Siu Kee Duck House':'趙記港式燒臘',"K C's Pastries":'大家樂餅家','Lanzhou hand-pulled noodles':'蘭州拉麵','Pho Cali':'加州粉王','Abacus Federal Savings Bank':'國寶銀行','M Kee':'文旺大飯店','Ting Wong':'天旺大飯店','Asianfresh Food Market':'家和超市','Jade Harbor':'銀泉海鮮酒家','Hong Kong Bakery Shop':'新香港餅家','Dim Sum Garden':'點園','EMei 峨嵋':'峨嵋山莊','Heng Fa Food Market':'恒發超市','Vietnam House Restaurant':'越之家','Arch Pharmacy':'費城華埠大藥房','Ocean City Restaurant':'東方明珠酒家','Kung Fu Tea':'功夫茶','Asia Crafts':'亞洲工藝','Chinatown Dollar':'華埠百貨'};
 const WORDS=[[/dim sum/i,'點心'],[/seafood|ocean/i,'海鮮酒家'],[/pho\b|viet|saigon|banh mi/i,'越南粉'],[/ramen|noodle/i,'麵家'],[/hot ?pot|shabu/i,'火鍋'],[/dumpling/i,'餃子館'],[/bbq|duck/i,'燒臘'],[/bake|sweet|bread|paris|papa/i,'餅家'],[/hair|lash/i,'髮廊'],[/bank/i,'銀行'],[/tea\b|tea |cha\b|boba|bubble/i,'奶茶'],[/dessert|cream|matcha|poke|frozen|ice/i,'甜品'],[/ktv|karaoke/i,'卡拉OK'],[/market|grocery|produce/i,'超級市場'],[/spa\b/i,'按摩']];
 const KIND={r:['餐館','酒家','菜館','大飯店'],x:['快餐','小食'],b:['酒吧'],c:['咖啡','奶茶'],y:['餅家'],i:['甜品'],a:['超級市場'],n:['美容'],p:['藥房'],k:['銀行'],s:['眼鏡'],f:['禮品','工藝'],z:['百貨'],d:['服裝'],e:['手機'],A:['單車']};
 const MADE=['三文治','刨冰','啤酒','雜貨','美甲','中餐館','薄餅','理髮店','洗衣店','百貨','雜貨店','舊衣店','鮮花','唱片'];
 const HAN=/[\u3400-\u9fff]+/g;
 function chinese(n,k,seed){
  if(REAL[n])return REAL[n];const own=n.match(HAN);if(own)return own.join('');
  for(const [re,w] of WORDS)if(re.test(n))return w;const l=KIND[k]||['商店'];return l[seed%l.length]
 }
 const FITS=ShopNames.fit;
 ShopNames.fit=(b,boards,surface)=>{const out=FITS(b,boards,surface);if(on&&inside(b.cx,b.cz))for(const s of out)s.han=chinese(s.n,s.k,b.seed);return out};
 const TWO=[['#a11d1a','#ffd65c'],['#8c1816','#fff3d6'],['#f0bb2f','#9a1712'],['#14532f','#ffe08a'],['#191614','#f1c04a'],['#f4ecd8','#a51c18'],['#a11d1a','#ffffff']];
 /* js/model-stream.js asks whether a nameless shop's board is ours */
 function sign(t,[p,e,y,w,s]){if(!on||!inside(...p))return false;(t.hanSigns??=[]).push({x:p[0],z:p[1],y:y+.1,w,e,n:SHOPN[s%14],han:MADE[s%14]});return true}
 const BW=448,BH=112,VW=112,VH=448;
 function letters(t){
  const all=[...t.shops.filter(s=>s.han),...t.hanSigns||[],...FIXED.filter(f=>Math.floor(f.x/128)===t.i&&Math.floor(f.z/128)===t.j).map(f=>({...f,y:Rebuild.surface(f.gx??f.x,f.gz??f.z)+f.up}))];if(!all.length)return null;
  const key=s=>s.han+'|'+s.n,list=[...new Map(all.map(s=>[key(s),s])).values()],row=new Map(list.map((s,i)=>[key(s),i])),hash=s=>[...key(s)].reduce((h,c)=>h*31+c.charCodeAt(0)>>>0,7);
  const bar=s=>s.up===undefined&&[...s.han].length>1&&hash(s)%5<3,tall=list.filter(bar),vr=new Map(tall.map((s,i)=>[key(s),i])),H0=Math.ceil(list.length/2)*BH,W=BW*2,H=H0+Math.ceil(tall.length/8)*VH;
  const tex=canvasTex(W,H,g=>{g.textAlign='center';g.textBaseline='middle';
   list.forEach((s,i)=>{const x=i%2*BW,y=(i>>1)*BH,[bg,fg]=s.ink||TWO[hash(s)%TWO.length],n=s.n.replace(HAN,'').trim();g.fillStyle=bg;g.fillRect(x,y,BW,BH);g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(x+6,y+6,BW-12,BH-12);g.fillStyle=fg;
    const size=Math.min(n?60:78,(BW-50)/[...s.han].length);g.font=`900 ${size}px ${hash(s)%3?KAI:HEI}`;g.fillText([...s.han].join(s.han.length<5?' ':''),x+BW/2,y+(n?42:BH/2+3));if(n){fitText(g,n.toUpperCase(),BW-60,28,800);g.fillText(n.toUpperCase(),x+BW/2,y+88)}});
   tall.forEach((s,i)=>{const x=i%8*VW,y=H0+(i>>3)*VH,[bg,fg]=TWO[(hash(s)>>>4)%TWO.length],q=[...s.han].slice(0,6),z=Math.min(88,(VH-36)/q.length);g.fillStyle=bg;g.fillRect(x,y,VW,VH);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(x+6,y+6,VW-12,VH-12);g.fillStyle=fg;g.font=`900 ${Math.min(84,z*.96)}px ${hash(s)%2?KAI:HEI}`;q.forEach((c,j)=>g.fillText(c,x+VW/2,y+VH/2+(j-(q.length-1)/2)*z+3))})});
  const P=new Pictures(W,H),B=new GB(),hung=new Set();
  for(const s of all){const i=row.get(key(s)),uv=[i%2*BW,(i>>1)*BH,BW,BH],f=new Mason.Builder(0),h=Math.min(1.06,s.w/4),a=Math.atan2(s.e.n[0],s.e.n[1]),b=new T3.Matrix4();
   f.frame(s.x,s.z,s.e.u[0],s.e.u[1],s.e.n[0],s.e.n[1]);const y=s.up===undefined?s.y-.12:s.y,D=s.up===undefined?.2:.04;
   P.on(f,-h*2,h*2,y-h/2,y+h/2,D+.05,uv,1);B.box(s.x+s.e.n[0]*D,y,s.z+s.e.n[1]*D,h*4+.08,h+.08,.08,'#3a2a22',{ry:a});
   /* a tall sign stands out from the wall over some of the shops, lit at night */
   if(!bar(s))continue;const u=s.w/2-.25,c=f.at(u,0),id=Math.round(c[0]/3)+','+Math.round(c[1]/3);if(hung.has(id)||wallTop(...c,.5)<y+4.3)continue;hung.add(id);
   const k=vr.get(key(s)),v=[k%8*VW,H0+(k>>3)*VH,VW,VH],y0=y+1.15,d0=.02,d1=.72,T=2.8;
   P.end(f,d0,d1,y0,y0+T,u+.085,v,1);P.end(f,d0,d1,y0,y0+T,u-.085,v,-1);const m=f.at(u,(d0+d1)/2);B.box(m[0],y0+T/2,m[1],.16,T+.06,d1-d0+.05,'#3a2a22',{ry:a});for(const q of [.35,T-.35]){const r=f.at(u,-.15);B.box(r[0],y0+q,r[1],.05,.05,.5,'#3a2a22',{ry:a})}
  }
  const mat=new T3.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:new T3.Color(1,1,1),emissiveIntensity:.2,roughness:.75});mat.userData.own=true;
  const G=new T3.Group();G.name='Chinatown signs';G.add(P.mesh(mat,'Chinese signs'),B.mesh());return G
 }
 const WEST={u:[-GATE.n[0],-GATE.n[1]],n:[-GATE.u[0],-GATE.u[1]]};
 const FIXED=[ /* boards that belong to a building, not a shop */
  {x:642.28,z:-204.75,gx:641,gz:-204.5,up:3.0,w:1.9,e:WEST,han:'中國文化中心',n:'Chinese Cultural Center',ink:['#171412','#f0c14b']},
  {x:673,z:-232.55,gx:672.6,gz:-230,up:4.75,w:3.6,e:{u:[.9864,.1647],n:[-.1647,.9864]},han:'龍之家',n:'House of Dragons · Engine 20',ink:['#a11d1a','#ffd65c']}
 ];

 /* ---------- keeping it up to date ---------- */
 const near=(t,p)=>Math.hypot(Math.max(0,Math.abs(t.i*128+64-p.x)-64),Math.max(0,Math.abs(t.j*128+64-p.z)-64));
 function props(t){
  const g=new Mason.Builder(0),P=new Pictures();t.hanProps=true;
  if(Math.floor(GATE.x/128)===t.i&&Math.floor(GATE.z/128)===t.j)gate(g,P,t);
  plaza(g,t);
  if(g.p.length)t.group.add(g.mesh('Chinatown'));if(P.p.length)t.group.add(P.mesh(artMat(),'Chinatown paintings'))
 }
 function update(){
  if(!on||!W.cam)return;const p=W.cam.position;if(p.x<A.x0-420||p.x>A.x1+420||p.z<A.z0-460||p.z>A.z1+420)return;
  if(art)art.emissiveIntensity=.14+.55*U.night.value;
  for(let i=3;i<=6;i++)for(let j=-5;j<=-1;j++){
   const t=Rebuild.tiles.get(tkey(i,j));if(!t?.cells)continue;
   if(!t.hanProps){props(t);return}
   if(!t.hanWires&&[4,5].every(a=>Rebuild.tiles.get(tkey(a,j))?.cells)){t.hanWires=true;const g=new Mason.Builder(0);wires(g,t);if(g.p.length){t.group.add(g.mesh('Chinatown lanterns'));return}}
   if(!t.far||!t.shops)continue;const d=near(t,p);
   if(t.hanMesh){const m=t.hanMesh.children[0].material;m.emissiveIntensity=.2+.55*U.night.value;if(d>310){t.hanMesh.removeFromParent();disposeTree(t.hanMesh);t.hanMesh=null}}
   else if(d<250&&t.hanMesh!==0){const m=letters(t);t.hanMesh=m||0;if(m)t.group.add(m);return}
  }
 }
 if(on)StreetPlace.reserve((i,j)=>{const G=GATE;if(i!==Math.floor(G.x/128)||j!==Math.floor(G.z/128))return [];return [-1,1].map(s=>({x:G.x+G.u[0]*G.leg*s,z:G.z+G.u[1]*G.leg*s,ry:Math.atan2(G.u[0]*s,G.u[1]*s),hw:1.9,hl:.8}))});
 return {on,GATE,inside,update,sign,chinese,look,wears}
})();
{
 const world=updateWorld;updateWorld=function(dt){world(dt);Chinatown.update()};
 const spot=['Chinatown · Friendship Gate',622.3,-122,0,-.16,undefined,.13];Rebuild.starts?.push(spot);
 if(new URLSearchParams(location.search).get('start')==='chinatown'){const boot=Rebuild.boot;Rebuild.boot=async()=>{await boot();await Rebuild.start(0,spot)}}
}
