/* What makes a surveyed shed or mill read as industry: north-light roofs, ridge
   monitors, ventilators, brick stacks, dust collectors, bins, ducts and rooftop
   signs. The walls stay BlockTypes' own; this only wraps its warehouse and mill
   for outlines the city records as factories (all) or as large industrial
   buildings (a share). Every piece is fitted inside the real outline.
   ?noworks turns it off. */
'use strict';
const Works=(()=>{
 const S=FINISH,K=BlockTypes.KINDS,on=typeof location==='undefined'||!new URLSearchParams(location.search).has('noworks'),stats={plants:0,tris:0};
 const R=(b,n)=>hash2(b.seed&65535,n*131+7);
 /* the old brick works: Kensington, Port Richmond, Nicetown, Frankford, Tacony, and South Philly's rowhouse blocks */
 const OLDTOWN=[[3300,-3900,2600],[-600,-6600,1500],[5400,-6300,1900],[9100,-8200,1200],[1200,-1700,1500],[600,2300,1300]];
 const old=(x,z)=>OLDTOWN.some(([a,c,r])=>Math.hypot(x-a,z-c)<r);
 function applies(b){
  if(b.kind==='factory')return true;
  if(!(/industrial/.test(b.use)||/^I/.test(b.zone||''))||b.area<900||b.kind&&!/^(warehouse|loft)$/.test(b.kind))return false;
  return R(b,1)<.6
 }
 /* the outline in the frame of its longest wall, and what of it is free */
 function plan(b){
  const r=b.rings[0];let L=0,ux=1,uz=0;
  r.forEach((p,i)=>{const q=r[(i+1)%r.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>L){L=l;ux=(q[0]-p[0])/l;uz=(q[1]-p[1])/l}});
  [ux,uz]=[[ux,uz],[-ux,-uz],[-uz,ux],[uz,-ux]].sort((a,c)=>a[1]-c[1])[0];        // u looks as far north as the walls allow
  const nx=-uz,nz=ux,o=r[0],W=b.rings.map(q=>q.map(p=>[(p[0]-o[0])*ux+(p[1]-o[1])*uz,(p[0]-o[0])*nx+(p[1]-o[1])*nz])),A=W[0];
  const P={f:[o[0],o[1],ux,uz,nx,nz],W,u0:Math.min(...A.map(p=>p[0])),u1:Math.max(...A.map(p=>p[0])),d0:Math.min(...A.map(p=>p[1])),d1:Math.max(...A.map(p=>p[1])),taken:[]};
  const row=u=>{const x=[];for(const w of W)for(let i=0;i<w.length;i++){const p=w[i],q=w[(i+1)%w.length];if((p[0]>u)!==(q[0]>u))x.push(p[1]+(q[1]-p[1])*(u-p[0])/(q[0]-p[0]))}x.sort((a,c)=>a-c);const s=[];for(let i=1;i<x.length;i+=2)s.push([x[i-1],x[i]]);return s};
  /* stretches of d that lie inside the outline for the whole of u = a..c */
  P.spans=(a,c)=>{
   const at=[a,c];for(const w of W)for(const p of w)if(p[0]>a&&p[0]<c)at.push(p[0]-1e-3,p[0]+1e-3);
   let s=row(a);for(const u of at){const t=row(u),n=[];for(const p of s)for(const q of t){const x=Math.max(p[0],q[0]),y=Math.min(p[1],q[1]);if(y>x)n.push([x,y])}s=n;if(!s.length)break}
   return s
  };
  P.free=(u,d,r,s=r)=>P.spans(u-r,u+r).some(q=>q[0]<=d-s&&q[1]>=d+s)&&!P.taken.some(t=>Math.abs(t[0]-u)<t[2]+r&&Math.abs(t[1]-d)<t[3]+s);
  P.take=(u,d,r,s=r)=>P.taken.push([u,d,r,s]);
  /* a seeded free spot; far: prefer the middle or the back */
  P.spot=(b,n,r,s=r)=>{for(let i=0;i<14;i++){const u=lerp(P.u0+r+1,P.u1-r-1,R(b,n+i*2)),d=lerp(P.d0+s+1,P.d1-s-1,R(b,n+i*2+1));if(P.free(u,d,r+.5,s+.5)){P.take(u,d,r,s);return [u,d]}}return null};
  return P
 }
 const SINK=2.3;
 function choose(b){
  const h=b.h,big=b.area>1100,v=R(b,2),fac=b.kind==='factory';
  const roof=big&&h>6.4&&h<17&&v<(fac?.5:.28)?'saw':b.area>700&&h>5&&v<(fac?.78:.6)?'monitor':'flat';
  const brick=R(b,3)<(old(b.cx,b.cz)?.88:.3),near=(typeof Industry!=='undefined'&&Industry.data?.chimneys||[]).some(c=>Math.hypot(c[0]-b.cx,c[1]-b.cz)<80);
  const stack=!near&&b.area>650&&h>5&&(old(b.cx,b.cz)||h>9.5)&&R(b,4)<(fac?.34:.12);
  return {roof,brick,stack,fac,big}
 }
 /* the seed the wall code would need to come out in brick or in sheet metal */
 function dress(b,brick){let s=b.seed;for(let i=0;i<24;i++,s+=977)if(new RNG(s+41).chance(.45)!==brick)return s;return b.seed}

 const GREY=[0xb9bdbd,0x9aa1a3,0xc6c7c0,0x8b9291],GALV=0xb4babb;
 function saw(g,b,P,y){
  const W=P.u1-P.u0,n=Math.max(2,Math.round((W-2)/(W>110?10:7.6))),p=(W-2)/n,H=SINK-.25,col=GREY[R(b,5)*4|0],wall=P.brick?0x8f5a48:0x9aa19f,k=.42;
  for(let i=0;i<n;i++){
   const a=P.u0+1+i*p,c=a+p;
   for(const [s,t] of P.spans(a,c)){
    const d0=s+.9,d1=t-.9;if(d1-d0<5)continue;P.saws++;
    g.poly([[a,y,d0],[c,y+H,d0],[c,y+H,d1],[a,y,d1]],[-H,p,0],col,S.metal,[[d0,0],[d0,p],[d1,p],[d1,0]]);
    g.poly([[c,y,d0],[c,y,d1],[c,y+k,d1],[c,y+k,d0]],[1,0,0],wall);
    g.poly([[c,y+k,d0],[c,y+k,d1],[c,y+H,d1],[c,y+H,d0]],[1,0,0],0x5d6a66,S.sash,[[0,0],[Math.max(1,Math.round((d1-d0)/2.6)),0],[Math.max(1,Math.round((d1-d0)/2.6)),1],[0,1]]);
    for(const [d,e] of [[d0,-1],[d1,1]])g.poly([[a,y,d],[c,y,d],[c,y+H,d]],[0,0,e],wall,P.brick?S.brick:S.metal);
    if(!g.lod&&d1-d0<90)g.box(c-.14,c+.12,y+H-.03,y+H+.1,d0-.1,d1+.1,0x6e7577,0,'u')
   }
  }
 }
 function monitors(g,b,P,y){
  const W=P.u1-P.u0,D=P.d1-P.d0,across=W>D,run=across?W:D,n=Math.max(1,Math.min(6,Math.round((across?D:W)/24))),col=GREY[R(b,6)*4|0],w=1.9,H=1.9;
  /* the ridge follows the long side; cut into lengths so it fits an L or a U */
  const put=(a,c,d)=>{ // a..c along the run, d across
   const f=P.f;across?g.frame(...f):g.frame(f[0],f[1],f[4],f[5],f[2],f[3]);
   const q=Math.max(1,Math.round((c-a)/2.4));for(const s of [-1,1]){g.poly([[a,y,d+s*w],[c,y,d+s*w],[c,y+.4,d+s*w],[a,y+.4,d+s*w]],[0,0,s],col);g.poly([[a,y+.4,d+s*w],[c,y+.4,d+s*w],[c,y+H,d+s*w],[a,y+H,d+s*w]],[0,0,s],0x5d6a66,S.sash,[[0,0],[q,0],[q,1],[0,1]]);
    g.poly([[a-.2,y+H-.05,d+s*(w+.35)],[c+.2,y+H-.05,d+s*(w+.35)],[c+.2,y+H+.65,d],[a-.2,y+H+.65,d]],[0,w,s*.65],col,S.metal)}
   for(const [u,s] of [[a,-1],[c,1]])g.poly([[u,y,d-w],[u,y,d+w],[u,y+H,d+w],[u,y+H+.6,d],[u,y+H,d-w]],[s,0,0],col,S.metal);
   if(!g.lod)for(let u=a+3;u<c-2;u+=7)g.turn(u,d,[[.3,y+H+.5],[.3,y+H+1],[.52,y+H+1.1],[.4,y+H+1.4],[0,y+H+1.5]],7,GALV)
  };
  for(let i=0;i<n;i++){
   const v=across?lerp(P.d0,P.d1,(i+.5)/n):lerp(P.u0,P.u1,(i+.5)/n);
   if(across){const N=Math.max(1,Math.round((run-6)/12)),L=(run-6)/N;let from=null;for(let k=0;k<=N;k++){const a=P.u0+3+k*L,ok=k<N&&P.spans(a-1,a+L+1).some(s=>s[0]<=v-w-1&&s[1]>=v+w+1);if(ok)from??=a;else if(from!==null){put(from,a,v);P.take((from+a)/2,v,(a-from)/2,w+.4);from=null}}}
   else for(const [s,t] of P.spans(v-w-1,v+w+1))if(t-s>10){put(s+2.5,t-2.5,v);P.take(v,(s+t)/2,w+.4,(t-s)/2-2.5)}
  }
  g.frame(...P.f)
 }
 function stack(g,b,P,y){
  const h=clamp(13+R(b,20)*13+b.h*.3,14,30),r=h>22?1.45:1.15;let at=null;
  /* against a wall, never in the middle of the roof */
  for(let i=0;i<20&&!at;i++){const w=P.W[0],k=(R(b,21)*w.length+i|0)%w.length,p=w[k],q=w[(k+1)%w.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<6)continue;const t=.2+.6*R(b,23+i),m=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],n=[-(q[1]-p[1])/l,(q[0]-p[0])/l];for(const s of [1,-1]){const c=[m[0]+n[0]*s*(r+1.4),m[1]+n[1]*s*(r+1.4)];if(P.free(...c,r+.5)){at=c;break}}}
  if(!at)return;const [u,d]=at,n=g.lod>1?7:14,c=[0x9a5a45,0x8a4a3c,0xa56a50][R(b,22)*3|0],cream=R(b,24)<.4;P.take(u,d,r+.6);
  g.box(u-r-.35,u+r+.35,y-.2,y+2.6,d-r-.35,d+r+.35,c,S.brick,'u');
  g.turn(u,d,[[r,y+2.6],[r*.72,y+h]],n,c,S.brick);
  if(cream)g.turn(u,d,[[r*.84,y+h*.74],[r*.77,y+h*.9]],n,0xd9cfb8,S.brick);
  if(g.lod<2){g.turn(u,d,[[r*.74,y+h-1.3],[r*.9,y+h-.9],[r*.9,y+h-.35],[r*.78,y+h]],n,c,S.brick);for(const k of [.42,.62])g.turn(u,d,[[r*(1-.28*k)+.05,y+h*k],[r*(1-.28*k)+.05,y+h*k+.12]],n,0x3d4042)}
  g.turn(u,d,[[r*.74,y+h],[.5,y+h],[0,y+h-.05]],n,0x1a1b1c);
  if(!g.lod)for(let q=y+2.8;q<y+h-1.5;q+=.55){const e=r*(1-.28*(q-y)/h)+.12;g.box(u-.2,u+.2,q,q+.04,d+e-.02,d+e+.05,0x55595b,0,'')}
 }
 /* dust collector: filter house on legs, hoppers under it, a duct in and a stack out */
 function baghouse(g,b,P,y){
  const at=P.spot(b,30,2.6,1.7);if(!at)return;const [u,d]=at,c=[0x8fa4ae,0xc2c4ba,0x6f8f86,0xb98a4a][R(b,31)*4|0];
  g.box(u-2.2,u+2.2,y+1.7,y+4.4,d-1.25,d+1.25,c,S.metal,g.lod>1?'u':'');
  g.turn(u+1.5,d,[[.38,y+4.4],[.38,y+7.4]],g.lod>1?5:9,GALV);
  if(g.lod>1)return;for(const s of [-1.1,1.1]){g.poly([[u+s-1.05,y+1.7,d+1.2],[u+s+1.05,y+1.7,d+1.2],[u+s+.2,y+.6,d],[u+s-.2,y+.6,d]],[0,-.6,1],c);g.poly([[u+s-1.05,y+1.7,d-1.2],[u+s+1.05,y+1.7,d-1.2],[u+s+.2,y+.6,d],[u+s-.2,y+.6,d]],[0,-.6,-1],c)}
  for(const p of [-2.1,2.1])for(const q of [-1.15,1.15])g.bar([u+p,y,d+q],[u+p,y+1.8,d+q],.07,0x55595b);
  const s=P.spans(u-3.4,u-2.4).find(s=>s[0]<d-1&&s[1]>d+1);if(s){const e=d-s[0]>s[1]-d?Math.max(s[0]+1.4,d-9):Math.min(s[1]-1.4,d+9);if(!P.taken.some(t=>t[0]!==u&&Math.abs(t[0]-u+2.9)<t[2]+.5&&Math.min(d,e)<t[1]+t[3]&&Math.max(d,e)>t[1]-t[3])){g.bar([u-2.2,y+3.4,d],[u-2.9,y+3.4,d],.33,GALV);g.bar([u-2.9,y+3.4,d],[u-2.9,y+3.4,e],.33,GALV);g.bar([u-2.9,y+3.7,e],[u-2.9,y-.1,e],.33,GALV)}}
  if(!g.lod){g.box(u-2.3,u+2.3,y+4.4,y+4.46,d-1.35,d+1.35,0x7c8385,0,'u');for(const q of [-1.3,1.3])g.bar([u-2.3,y+5.4,d+q],[u+2.3,y+5.4,d+q],.03,0xd9b233)}
 }
 function bins(g,b,P,y){
  const n=2+(R(b,40)*3|0),at=P.spot(b,41,n*1.45,1.6);if(!at)return;const c=[0xd4d5cd,0xb7bfc1,0xcdc3a8][R(b,42)*3|0];
  for(let i=0;i<n;i++){const u=at[0]+(i-(n-1)/2)*2.75,d=at[1];g.turn(u,d,[[.25,y+.8],[1.25,y+2.3],[1.25,y+6.2],[.3,y+7],[0,y+7]],g.lod>1?7:12,c,S.siding);if(g.lod<2)for(const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]])g.bar([u+p*.85,y,d+q*.85],[u+p*.85,y+2.6,d+q*.85],.07,0x55595b)}
  if(g.lod<2){g.box(at[0]-n*1.375,at[0]+n*1.375,y+7,y+7.1,at[1]-.35,at[1]+.35,0x7c8385,0,'');if(!g.lod)g.bar([at[0]-n*1.375,y+8,at[1]],[at[0]+n*1.375,y+8,at[1]],.03,0xd9b233)}
 }
 function vents(g,b,P,y){
  if(g.lod>1)return;const rows=b.area>6000?3:b.area>1500?2:1,n=Math.min(12*rows,Math.ceil(b.area/210));
  for(let i=0;i<n;i++){const u=lerp(P.u0,P.u1,(Math.floor(i/rows)+.5)/Math.ceil(n/rows)),s=P.spans(u-.8,u+.8).sort((p,q)=>q[1]-q[0]-p[1]+p[0])[0];if(!s||s[1]-s[0]<3)continue;const d=lerp(s[0],s[1],(i%rows+.5)/rows);if(!P.free(u,d,.8))continue;
   g.turn(u,d,[[.34,y],[.34,y+.7],[.62,y+.85],[.66,y+1.2],[.3,y+1.5],[0,y+1.52]],g.lod?6:10,GALV)}
 }
 function units(g,b,P,y){ // rooftop air handlers on big flat roofs
  if(g.lod>1)return;const n=Math.min(8,Math.floor(b.area/900));
  for(let i=0;i<n;i++){const at=P.spot(b,70+i*30,1.7,1.1);if(!at)continue;const [u,d]=at,h=1.5+R(b,71+i)*.6;g.box(u-1.6,u+1.6,y+.2,y+h,d-1,d+1,0xbcc0be,S.metal,'');if(!g.lod)for(const s of [-.7,.7])g.turn(u+s,d,[[.45,y+h],[.45,y+h+.14],[0,y+h+.14]],9,0x4c4f52)}
 }
 function pipes(g,b,P,y){ // plain exhaust stacks, in a row
  const n=1+(R(b,50)*3|0),at=P.spot(b,51,n*.8+.4,.8);if(!at)return;const h=3+R(b,52)*3.5;
  for(let i=0;i<n;i++){const u=at[0]+(i-(n-1)/2)*1.6;g.turn(u,at[1],[[.3,y],[.3,y+h],[0,y+h]],g.lod>1?4:8,0x9da3a4);if(!g.lod){g.box(u-.5,u+.5,y,y+.5,at[1]-.5,at[1]+.5,0x7c8385,0,'u');g.turn(u,at[1],[[.42,y+h+.12],[0,y+h+.4]],8,0x7c8385)}}
 }
 /* ---- rooftop letters on a steel frame, facing the street; all firms are made up ---- */
 const FONT={A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',C:'01111100001000010000100001000001111',D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',G:'01111100001000010011100011000101111',H:'10001100011000111111100011000110001',I:'11111001000010000100001000010011111',K:'10001100101010011000101001001010001',L:'10000100001000010000100001000011111',M:'10001110111010110101100011000110001',N:'10001110011010110011100011000110001',O:'01110100011000110001100011000101110',P:'11110100011000111110100001000010000',R:'11110100011000111110101001001010001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',V:'10001100011000110001100010101000100',W:'10001100011000110101101011101110001',X:'10001100010101000100010101000110001',Y:'10001100010101000100001000010000100','&':'01100100101010001000101011001001101',' ':'0'.repeat(35)};
 const FIRMS=['KESSLER HOSIERY','DOBRO TOOL & DIE','ALLEGHENY AVE IRON','WISSINOMING CASTING','LEHIGH RIVET','ORTHODOX ST PAPER','BRIDESBURG BOLT','ARAMINGO LACE','MIFFLIN GASKET','TULIP ST DYE','BYBERRY SPRING','ERIE AVE BOILER','PASSYUNK BOX','GILLINGHAM ROPE','KENSINGTON CARPET','COTTMAN VALVE'];
 const glyphs={};
 const glyph=c=>glyphs[c]??=(()=>{const m=[...FONT[c]].map(Number),o=[];for(let i=0;i<35;i++){if(!m[i])continue;const x=i%5,y=i/5|0;let w=1,h=1;while(x+w<5&&m[i+w])w++;while(y+h<7&&m[i+h*5])h++;if(h>w)w=1;else h=1;for(let a=0;a<w;a++)for(let b=0;b<h;b++)m[i+a+b*5]=0;o.push([x,6-y-h+1,w,h])}return o})();
 function sign(g,b,O,y){
  const e=O.main;if(!e.f||e.w<16)return false;const t=FIRMS[R(b,60)*FIRMS.length|0],s=Math.min(.3,(e.w-3)/(t.length*6)),w=t.length*6*s,a=(e.w-w)/2,c=[0xc23a2c,0xf0e9d8,0xe0b22c,0xf0e9d8][R(b,61)*4|0];if(s<.16)return false;
  const flip=e.u[0]*e.n[1]-e.u[1]*e.n[0]<0; // letters run left to right for someone facing the wall
  flip?g.frame(e.b[0],e.b[1],-e.u[0],-e.u[1],e.n[0],e.n[1]):g.frame(e.a[0],e.a[1],e.u[0],e.u[1],e.n[0],e.n[1]);const d=-1,Y=y+1;
  if(g.lod>1){g.face(a,a+w,Y+s,Y+6*s,d,dark(c,.7));return true}
  for(let i=0;i<t.length;i++)for(const [p,q,l,h] of glyph(t[i]))g.lod?g.face(a+(i*6+p)*s,a+(i*6+p+l)*s,Y+q*s,Y+(q+h)*s,d,c):g.box(a+(i*6+p)*s,a+(i*6+p+l)*s,Y+q*s,Y+(q+h)*s,d-.1,d,c,0,'');
  for(const q of [0,3.4,7])g.bar([a-.2,Y+q*s,d-.2],[a+w+.2,Y+q*s,d-.2],.04,0x3d4042);
  const n=Math.max(2,Math.round(w/3));for(let i=0;i<=n;i++){const u=a+w*i/n;g.bar([u,y-.2,d-.2],[u,Y+7*s,d-.2],.05,0x3d4042);if(!g.lod)g.bar([u,y-.2,d-1.7],[u,Y+5*s,d-.2],.04,0x3d4042)}
  return true
 }
 const dark=(c,k)=>new T3.Color(c).multiplyScalar(k);
 function make(base,g,b,ctx,kind){
  if(!on||b.claim?.special||!applies(b))return base(g,b,ctx);
  const C=choose(b),from=g.i.length,sink=C.roof==='saw'?SINK:0;
  const q={...b,area:0,top:b.top-sink,h:b.h-sink};if(kind==='warehouse')q.seed=dress(b,C.brick);
  base(g,q,ctx);if(q.streets)b.streets=q.streets;
  stats.from=g.p.length;const at=g.i.length,P=plan(b),y=q.top-(g.lod>1?0:.3);P.saws=0;P.brick=kind==='mill'||C.brick;
  /* the same order at every distance, so the same spots come out */
  g.frame(...P.f);
  if(C.stack)stack(g,b,P,y);
  const lit=b.area>1100&&R(b,8)<(C.fac?.16:.07)&&C.roof!=='saw';
  if(C.roof==='saw')saw(g,b,P,y);else if(C.roof==='monitor')monitors(g,b,P,y);
  if(!P.saws){
   if(b.area>420&&R(b,9)<(C.fac?.42:.16))baghouse(g,b,P,y);
   if(b.area>800&&R(b,10)<(C.fac?.22:.05))bins(g,b,P,y);
   if(R(b,11)<(C.fac?.6:.25))pipes(g,b,P,y);
   units(g,b,P,y);vents(g,b,P,y)
  }
  if(lit)sign(g,b,BlockTypes.parts.outline(b,ctx),y);
  g.world();stats.plants++;stats.tris+=(g.i.length-at)/3;stats.base=(stats.base||0)+(at-from)/3
 }
 for(const k of ['warehouse','mill']){const base=K[k];K[k]=(g,b,ctx)=>make(base,g,b,ctx,k)}
 return {applies,choose,plan,stats}
})();
