/* Philadelphia International Airport at real size: airfield, terminals, garages,
   jet bridges, parked aircraft and lights. map/airport holds outlines, roof
   heights and pavement measured in the 2022 laser survey (raw/rebuild/airport).
   Roads, ramps, tracks and the four train stations belong to other files and
   are not touched. This one hooks in by wrapping, so nothing calls it. See
   docs/airport.md. `?noairport` turns it off. */
'use strict';
const Airport=(()=>{
 const T=T3,S=FINISH,params=typeof location==='undefined'?new URLSearchParams():new URLSearchParams(location.search);
 const BOX=[-9760,7040,-4040,10560],WHITE='#eceae2',YELLOW='#e8b52a',CELL=192;
 let D,G,ready=false,root;
 const SPEC={},homes=new Map(),marks=new Map();
 const unzip=async n=>{const r=await fetch('map/airport/'+n+'.bin');if(!r.ok)throw Error('map/airport/'+n);return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw')))};
 const near=(i,j)=>i*128+128>BOX[0]&&i*128<BOX[2]&&j*128+128>BOX[1]&&j*128<BOX[3];
 async function load(){
  if(params.has('noairport'))return;
  try{
   D=await(await unzip('airport')).json();G=new Uint8Array(await(await unzip('ground')).arrayBuffer());
   D.b.forEach((s,i)=>{
    const R=s.r[0],X=R.map(p=>p[0]),Z=R.map(p=>p[1]);s.fid='phl'+i;s.x=(Math.min(...X)+Math.max(...X))/2;s.z=(Math.min(...Z)+Math.max(...Z))/2;
    let a=0;R.forEach((p,n)=>{const q=R[(n+1)%R.length];a+=p[0]*q[1]-q[0]*p[1]});s.turn=a>0?1:-1;
    SPEC[s.fid]=s;Landmarks.BY_ID[s.fid]='phl';const k=tkey(Math.floor(s.x/128),Math.floor(s.z/128));(homes.get(k)||homes.set(k,[]).get(k)).push(s)
   });
   paintPlan();cells();ready=true
  }catch(e){console.warn('No airport',e)}
 }
 /* ---- ground: 0 leave alone, 1 grass, 2 asphalt, 3 concrete ---- */
 const cls=(x,z)=>{const [X,Z,W,H]=D.origin,i=Math.floor(x-X),j=Math.floor(z-Z);return i<0||j<0||i>=W||j>=H?0:G[j*W+i]};
 const KIND=[0,17,28,31,2];
 function ground(i,j,q){
  if(!ready||!near(i,j)||!q)return q;
  let out=null;
  for(let y=0,n=0;y<256;y++)for(let x=0;x<256;x++,n++){const c=cls(i*128+(x+.5)/2,j*128+(y+.5)/2);if(c){out??=q.slice();out[n]=KIND[c]}}
  return out||q
 }
 /* ---- the city's plain blocks give way to the real buildings ---- */
 const inside=(ring,x,z)=>{let hit=false;for(let n=0,m=ring.length-1;n<ring.length;m=n++){const [a,b]=ring[n],[c,d]=ring[m];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}return hit};
 function footprints(E,t){
  if(!ready||!t||!E?.b||!near(t.i,t.j)||E.phl)return;E.phl=true;
  E.b=E.b.filter(b=>{
   if(b[3]===9030)return false;const R=b[1][0];let x=0,z=0;for(const p of R){x+=p[0]/R.length;z+=p[1]/R.length}
   return !D.b.some(s=>Math.abs(s.x-x)<260&&Math.abs(s.z-z)<260&&(inside(s.r[0],x,z)||inside(R,s.x,s.z)))
  });
  for(const s of homes.get(tkey(t.i,t.j))||[]){
   const base=Math.max(...s.r.flat().map(p=>Rebuild.surface(p[0],p[1])));
   E.b.push([Math.max(1,s.top-base),s.r,s.r[0].map(()=>1),s.fid]);Survey.data.uses[s.fid]=['civic','','landmark',0]
  }
 }
 const lift=f=>SPEC[f]?.y||0;
 /* ==== markings, laid like street paint ==== */
 const DIGIT={0:[[[0,0],[1,0],[1,1],[0,1],[0,0]]],1:[[[.5,0],[.5,1]],[[.15,.78],[.5,1]]],2:[[[1,0],[0,0],[0,.5],[1,.5],[1,1],[0,1]]],3:[[[0,0],[1,0],[1,1],[0,1]],[[.2,.52],[1,.52]]],5:[[[0,0],[1,0],[1,.52],[0,.52],[0,1],[1,1]]],6:[[[1,1],[0,1],[0,0],[1,0],[1,.5],[0,.5]]],7:[[[.25,0],[1,1],[0,1]]],8:[[[0,0],[1,0],[1,1],[0,1],[0,0]],[[0,.5],[1,.5]]],9:[[[0,0],[1,0],[1,1],[0,1],[0,.48],[1,.48]]],L:[[[0,1],[0,0],[1,0]]],R:[[[0,0],[0,1],[1,1],[1,.5],[0,.5]],[[.35,.5],[1,0]]]};
 const paint=[];                       // [box, points, width, colour, dash]
 function stroke(p,w,c,dash){const X=p.map(v=>v[0]),Z=p.map(v=>v[1]);paint.push([[Math.min(...X)-w,Math.min(...Z)-w,Math.max(...X)+w,Math.max(...Z)+w],p,w,c,dash])}
 const lights=[];const lamp=(x,z,c,h=.35)=>lights.push([x,z,c,h]);
 const holds=[];
 function cross(p,q,a,b){const d=(q[0]-p[0])*(b[1]-a[1])-(q[1]-p[1])*(b[0]-a[0]);if(Math.abs(d)<1e-9)return null;const s=((a[0]-p[0])*(b[1]-a[1])-(a[1]-p[1])*(b[0]-a[0]))/d,t=((a[0]-p[0])*(q[1]-p[1])-(a[1]-p[1])*(q[0]-p[0]))/d;return s>=0&&s<=1&&t>=0&&t<=1?s:null}
 function paintPlan(){
  for(const [ref,A,B,w] of D.run){
   const L=Math.hypot(B[0]-A[0],B[1]-A[1]),names=ref==='17/35'?['17','35']:ref.replace(/0(\d)/g,'$1').split('/'),ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L;
   const at=(s,o)=>[A[0]+ux*s-uz*o,A[1]+uz*s+ux*o],line=(s,e,o,wd,c=WHITE,dash)=>stroke([at(s,o),at(e,o)],wd,c,dash);
   for(const o of[-1,1])line(0,L,o*(w/2-1.2),.92);
   for(let s=115;s<L-130;s+=60.96)line(s,s+36.6,0,.92);
   names.forEach((name,end)=>{
    const P=(s,o)=>end?at(L-s,-o):at(s,o),bar=(s,e,o,wd)=>stroke([P(s,o),P(e,o)],wd,WHITE);
    const n=w>50?8:6;for(let k=0;k<n;k++)for(const o of[-1,1])bar(6,51.7,o*(1.75+k*3.5),1.75);
    // letter first, then the number, as a pilot reads them
    const rows=/[LR]/.test(name)?[name.at(-1),name.slice(0,-1)]:[name];rows.forEach((text,r)=>[...text].forEach((ch,k)=>{const x0=(k-(text.length-1)/2)*9-3;for(const g of DIGIT[ch])stroke(g.map(([u,v])=>P(60+r*25+v*17.5,x0+u*6)),1.6,WHITE)}));
    for(const o of[-1,1]){bar(311,356.7,o*(w>50?16:13.5),w>50?9.1:6.1);if(L>1700)for(const [s,c] of[[152.4,3],[457.2,2],[609.6,2],[762,1],[914.4,1]])for(let k=0;k<c;k++)bar(s,s+22.9,o*(11+k*3.3),1.83)}
    for(let o=-w/2;o<=w/2;o+=3){const [x,z]=P(-1,o);lamp(x,z,0x35ff66)}
    for(let k=0;k<4;k++){const [x,z]=P(320,-w/2-15-k*9);lamp(x,z,k<2?0xffffff:0xff3a28,.8)}
    D.windsock??=[];D.windsock.push(P(330,w/2+45))
   });
   for(let s=0;s<=L;s+=60.96)for(const o of[-1,1]){const [x,z]=at(s,o*(w/2+2));lamp(x,z,s<610||s>L-610?0xffc45a:0xfff4dc)}
   for(let s=15;s<L;s+=30.48){const [x,z]=at(s,.6);lamp(x,z,0xffffff,.06)}
   // Holding positions, 76 m from the centreline, where a taxiway comes in
   for(const o of[-76,76])for(const [name,lane,p] of D.taxi)for(let k=1;k<p.length;k++){
    const t=cross(p[k-1],p[k],at(-30,o),at(L+30,o));if(t===null)continue;
    const [a,b]=p[k-1],[c,d]=p[k],l=Math.hypot(c-a,d-b),vx=(c-a)/l,vz=(d-b)/l,x=a+(c-a)*t,z=b+(d-b)*t;if(Math.abs(vx*ux+vz*uz)>.8||holds.some(h=>Math.hypot(h.x-x,h.z-z)<25))continue;
    let s=(-(vx*uz)+vz*ux)*o>0?1:-1;holds.push({x,z,ref,name});       // s: along the taxiway, away from the runway
    for(const [q,dash] of[[0,1],[.6,1],[1.2,0],[1.8,0]]){const m=v=>[x+vx*s*q-vz*v,z+vz*s*q+vx*v];stroke([m(-11),m(11)],.3,YELLOW,dash?[.9,.9]:null)}
   }
  }
  for(const [,lane,p] of D.taxi)stroke(p,.3,YELLOW,lane?[8,2]:null);
  for(const p of D.stop){const L=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),[tip,end]=D.run.some(r=>Math.hypot(r[1][0]-p[0][0],r[1][1]-p[0][1])<3||Math.hypot(r[2][0]-p[0][0],r[2][1]-p[0][1])<3)?[p[0],p[1]]:[p[1],p[0]],ux=(end[0]-tip[0])/L,uz=(end[1]-tip[1])/L,m=(s,o)=>[tip[0]+ux*s-uz*o,tip[1]+uz*s+ux*o];
   for(let s=6;s<L-4;s+=22)stroke([m(s+20,-20),m(s,0),m(s+20,20)],1,YELLOW)}
  for(const [ref,p] of D.stand){stroke(p,.25,YELLOW);const e=p.at(-1),f=p.at(-2),l=Math.hypot(e[0]-f[0],e[1]-f[1])||1,ux=(e[0]-f[0])/l,uz=(e[1]-f[1])/l;stroke([[e[0]-uz*1.6,e[1]+ux*1.6],[e[0]+uz*1.6,e[1]-ux*1.6]],.3,YELLOW)}
  // Safety lines round every parked aircraft
  for(const [t,x,z,h] of D.plane){const [L,s]=TYPE[t],c=Math.cos(h),q=Math.sin(h),m=(u,v)=>[x+u*c-v*q,z+u*q+v*c];stroke([m(-4,-5),m(L*.3,-s/2-3),m(L*.75,-s/2-3),m(L*.75,s/2+3),m(L*.3,s/2+3),m(-4,5),m(-4,-5)],.15,'#c23b2c')}
  // Taxiway edge lights where the pavement ends
  for(const [,lane,p] of D.taxi)if(!lane)for(let k=1;k<p.length;k++){
   const [a,b]=p[k-1],[c,d]=p[k],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/32));if(l<9)continue;
   for(let i=0;i<n;i++)for(const s of[-1,1]){const f=(i+.5)/n,x=a+(c-a)*f,z=b+(d-b)*f;for(let o=8;o<32;o++){const X=x-(d-b)/l*s*o,Z=z+(c-a)/l*s*o;if(cls(X,Z)===1){lamp(X+(d-b)/l*s,Z-(c-a)/l*s,0x3a6bff);break}}}
  }
  for(const [x,z] of D.nav.txc||[])lamp(x,z,0x35ff66,.06);
  for(const [x,z] of D.nav.als||[])lamp(x,z,0xffffff,1.2);
  for(const s of paint){const [a,b,c,d]=s[0];for(let i=Math.floor(a/128);i<=Math.floor(c/128);i++)for(let j=Math.floor(b/128);j<=Math.floor(d/128);j++){const k=tkey(i,j);(marks.get(k)||marks.set(k,[]).get(k)).push(s)}}
 }
 function markings(t,g){
  const L=ready&&marks.get(tkey(t.i,t.j));if(!L)return;
  const r=new RoadSurface.Drape(t.i*128,t.j*128,(a,b)=>Rebuild.sample(a,b,0));r.pass=1;r.lineCap='butt';
  for(const [,p,w,c,dash] of L){r.setLineDash(dash||[]);r.pass=c===WHITE?1:2;r.line(p,w,c)}
  r.build(g,'Airfield markings')
 }
 /* ==== buildings ==== */
 const PRE=0xc9c2b2,DARK=0x8d887c,STEEL=0xdfe3e4,GLASS=0x6d8a96,FRAME=0x4a5054,CONC=0xb9b3a6;
 function rings(g,s,fn){
  for(const [n,R] of s.r.entries())for(let i=0;i<R.length;i++){
   const a=R[i],b=R[(i+1)%R.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.08)continue;
   const u=[(b[0]-a[0])/w,(b[1]-a[1])/w];let ar=0;if(n)R.forEach((p,k)=>{const q=R[(k+1)%R.length];ar+=p[0]*q[1]-q[0]*p[1]});
   const o=n?(ar>0?-1:1):s.turn,N=[u[1]*o,-u[0]*o];
   // left to right as seen from outside
   o>0?g.frame(b[0],b[1],-u[0],-u[1],...N):g.frame(...a,...u,...N);
   fn(w,{x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,n:N,i,ring:n,back:o>0})
  }
  g.world()
 }
 function slab(g,R,y,col,up=1,kind=0){const v=R.map(r=>r.map(p=>new T.Vector2(...p))),flat=R.flat();for(const f of T.ShapeUtils.triangulateShape(v[0],v.slice(1)))g.poly(f.map(i=>[flat[i][0],y,flat[i][1]]),[0,up,0],col,kind)}
 const land=e=>[8,13].every(d=>!cls(e.x+e.n[0]*d,e.z+e.n[1]*d));
 const free=(e,w,y,d)=>{for(let k=0;k<=4;k++)for(let q=1;q<=d;q+=1.5){const o=(k/4-.5)*w,x=e.x+e.n[0]*q-e.n[1]*o,z=e.z+e.n[1]*q+e.n[0]*o;if(Rails.seek(x,z,2))return false}return true};
 /* window band: S.ribbon, S.glazed and S.grid count bays across and floors up */
 const band=(g,w,y0,y1,d,col,kind,bay,floor)=>g.face(0,w,y0,y1,d,col,kind,[[0,0],[Math.max(1,Math.round(w/bay)),0],[Math.max(1,Math.round(w/bay)),Math.max(1,Math.round((y1-y0)/floor))],[0,Math.max(1,Math.round((y1-y0)/floor))]]);
 function apronBase(g,w,y0,y1,seed){              // ramp level: painted block, doors, bag rooms
  g.face(0,w,y0-1,y1,0,DARK,S.plain);if(w<5)return;
  const n=Math.floor(w/7);for(let i=0;i<n;i++){const m=(i+.5)*w/n,r=hash2(i,seed);if(r<.34)g.face(m-2,m+2,y0-.4,y0+3,.04,r<.17?0x2d3236:0x9da3a4,r<.17?S.plain:S.siding);else if(r<.55){g.face(m-.5,m+.5,y0-.4,y0+2.1,.04,0x5c6f7c);if(!g.lod)g.box(m-.25,m+.25,y0+2.4,y0+2.6,0,.2,0xfff1c8,S.glass)}if(!g.lod&&r>.6)g.box(m-.09,m+.09,y0-.4,y1,0,.18,0x77736a)}
 }
 const door=(g,m,y,h=2.6)=>{g.face(m-1.5,m+1.5,y-.3,y+h,.09,0x2a363c);if(g.lod)return;for(const u of[-1.55,-.03,1.49])g.box(m+u,m+u+.07,y-.3,y+h,.05,.16,0xb8bec0);g.box(m-1.6,m+1.6,y+h,y+h+.14,.05,.2,0xb8bec0)};
 const TERM=[['A',-7160,8560],['A',-7330,8610],['B',-6890,8480],['C',-6700,8440],['D',-6570,8340],['E',-6480,8230],['F',-6500,7990]];
 const letter=(x,z)=>TERM.reduce((a,t)=>Math.hypot(t[1]-x,t[2]-z)<Math.hypot(a[1]-x,a[2]-z)?t:a)[0];
 function curb(g,s,w,e,y,hall){                        // where cars pull up: glass, doors, canopy
  const top=Math.min(s.top-.9,y+4.4);band(g,w,y-.3,top,.05,GLASS,S.glazed,1.5,2.2);
  if(w>5)for(let u=5;u<w-3;u+=14)door(g,u,y);
  if(w>6&&free(e,w,y,6.4)){const c=top-.5;g.box(0,w,c,c+.55,0,4.2,hall?STEEL:PRE,0,'b');if(!g.lod)for(let u=3;u<w-1;u+=9){g.box(u-.17,u+.17,y-1,c,3.5,3.84,0xb0aca2);g.box(u+2,u+4.6,c-.06,c,1.6,1.9,0xfff3cf,S.glass,'t')}
   for(let u=2;u<w&&!g.lod;u+=2.4)g.turn(u,4.6,[[.11,y-.6],[.11,y+.85],[0,y+.93]],6,0xd6c13c)}
 }
 const WALL={
  conc(g,s,w,e,y,sd){
   if(land(e))return this.ticket(g,s,w,e,y,sd);const f=Math.min(y+4.1,s.top-1.2);apronBase(g,w,y,f,sd);g.face(0,w,f,s.top,0,PRE,S.stone);
   const lo=f+.85,hi=Math.min(s.top-1.3,lo+3.2);if(w>2.4&&hi>lo+.8){band(g,w-.8,lo,hi,.05,0x9c978b,S.glazed,1.8,3.2);if(!g.lod){g.box(0,w,lo-.22,lo,0,.2,0xa9a294);g.box(0,w,hi,hi+.3,0,.32,0xa9a294)}}
   g.box(0,w,s.top-.45,s.top+.35,0,.14,0xb5ae9f,0,'b')
  },
  concf(g,s,w,e,y,sd){WALL.conc.call(WALL,g,s,w,e,y,sd);g.box(0,w,s.top-.05,s.top+.3,0,.2,0x35557a,0,'b')},
  ticket(g,s,w,e,y,sd){
   if(!land(e))return void(apronBase(g,w,y,Math.min(y+4.2,s.top-1),sd),g.face(0,w,Math.min(y+4.2,s.top-1),s.top,0,PRE,S.stone),s.top>y+8&&w>3&&band(g,w,y+5.2,Math.min(s.top-1.2,y+8.2),.05,0xa39c8d,S.ribbon,1.8,3));
   g.face(0,w,y-1,s.top,0,PRE,S.stone);curb(g,s,w,e,y);
   if(s.top>y+8.4&&w>4){band(g,w,y+5.6,Math.min(s.top-1.3,y+9),.05,0xb1aa9b,S.ribbon,1.6,3.2);if(!g.lod)for(let u=0;u<=w;u+=8)g.box(Math.max(0,u-.35),Math.min(w,u+.35),y+4.6,s.top-.6,0,.45,0xbdb6a6,S.stone)}
   g.box(0,w,s.top-.6,s.top+.4,0,.3,0xa9a395,0,'b')
  },
  bag(g,s,w,e,y,sd){g.face(0,w,y-1,s.top,0,0xbfbab0,S.stone);if(land(e)&&w>3)curb(g,s,w,e,y);else if(w>4)band(g,w,y+1.2,Math.min(s.top-1,y+3.6),.05,0xaaa498,S.ribbon,1.8,2.4);g.box(0,w,s.top-.7,s.top+.3,0,.25,0x8a9298,S.metal,'b')},
  bridge(g,s,w,e,y){const f=s.y?y+s.y:Math.max(y,s.top-4.4);if(!s.y)g.face(0,w,y-1,f,0,0xb7b3a8);g.face(0,w,f,s.top,0,0xb7b3a8);if(w>3)band(g,w,f+1.1,s.top-.8,.05,0x55656c,S.glazed,2.4,2)},
  garage(g,s,w,e,y){
   const N=Math.max(2,Math.round((s.top-y)/3.25)),h=(s.top-y)/N;
   for(let k=1;k<=N;k++){const f=y+k*h;g.box(0,w,f-.5,f+.95,-.22,0,CONC,S.stone,'');if(!g.lod&&w>4)g.box(0,w,f+.95,f+1.02,-.25,.04,0x9d988c)}
   for(let u=.5;u<w;u+=8.6)g.box(u-.35,u+.35,y-1,s.top,-.5,g.lod?0:.06,0xada799,S.stone,'')
  },
  cargo(g,s,w,e,y,sd){g.face(0,w,y-1,s.top,0,0xc9cbc8,S.metal);g.face(0,w,y-1,y+1.1,.03,0x8e8b84,S.stone);if(w>14)for(let u=5;u<w-4;u+=8.5){g.face(u-1.9,u+1.9,y+.9,y+4.5,.06,hash2(u|0,sd)<.2?0x24282b:0xe4e4df,S.siding);if(!g.lod){g.box(u-2.1,u-1.9,y+.7,y+4.7,0,.35,0x2b2d2f);g.box(u+1.9,u+2.1,y+.7,y+4.7,0,.35,0x2b2d2f);g.box(u-2.1,u+2.1,y+4.5,y+4.8,0,.35,0x2b2d2f)}}g.box(0,w,s.top-.5,s.top+.2,0,.15,s.trim||0x5d7288,0,'b')},
  hangar(g,s,w,e,y,sd){
   const c=s.e?.[e.i]&&!e.ring?s.e[e.i]:null,wide=w>45&&!land(e);
   if(c){const n=c.length-1,v=e.back?c.slice().reverse():c;for(let k=0;k<n;k++)g.poly([[w*k/n,y-1,0],[w*(k+1)/n,y-1,0],[w*(k+1)/n,v[k+1],0],[w*k/n,v[k],0]],[0,0,1],0xd5d8d8,S.metal)}else g.face(0,w,y-1,s.top,0,0xd5d8d8,S.metal);
   if(wide){const h=(c?Math.min(...c):s.top)-1.6;for(let u=2,k=0;u<w-9;u+=9.2,k++){g.box(u,u+9,y-.3,h,.05,k%2?.35:.2,0xb9c3c9,S.siding,'b');if(!g.lod)g.face(u+1,u+8,h-2.6,h-1,k%2?.37:.22,0x5b7480,S.glazed,[[0,0],[4,0],[4,1],[0,1]])}}
  },
  office(g,s,w,e,y){g.face(0,w,y-1,s.top,0,0xb9a68e,S.brick);if(w>3)band(g,w,y+.8,s.top-.8,.04,0xb9a68e,S.ribbon,1.8,3.4)},
  fire(g,s,w,e,y){g.face(0,w,y-1,s.top,0,0x9b5a45,S.brick);if(w>20)for(let u=4;u<w-4;u+=6.4)g.face(u-2.4,u+2.4,y-.3,y+4.6,.05,0xb02e24,S.siding);g.box(0,w,s.top-.5,s.top+.2,0,.2,0xe8e3d6,0,'b')},
  rest(g,s,w,e,y,sd){WALL.ticket.call(WALL,g,s,w,e,y,sd)}
 };
 WALL.fedex=WALL.ups=WALL.cargo;
 /* walls under a roof of any shape: glass between white steel ribs */
 function hall(g,s,w,e,y){
  const c=s.e[e.i];if(!c||e.ring)return g.face(0,w,y-1,s.top,0,STEEL);
  const v=e.back?c.slice().reverse():c,n=v.length-1,f=s.y?y+s.y:y-1,curbside=!s.y&&land(e),k0=s.y?f:curbside?y-.3:Math.min(y+4.3,Math.min(...v)-1);
  const inner=s.in?.[e.i];if(inner){for(let k=0;k<n;k++)g.poly([[w*k/n,Math.max(y,v[k]-6),0],[w*(k+1)/n,Math.max(y,v[k+1]-6),0],[w*(k+1)/n,v[k+1],0],[w*k/n,v[k],0]],[0,0,1],0xe9ecec,0);return}
  if(!s.y&&!curbside)apronBase(g,w,y,k0,e.i);
  for(let k=0;k<n;k++){const a=w*k/n,b=w*(k+1)/n,p=v[k],q=v[k+1];
   g.poly([[a,k0,0],[b,k0,0],[b,Math.max(k0,q-1),0],[a,Math.max(k0,p-1),0]],[0,0,1],0x7f9ba6,S.glazed,[[a/1.8,0],[b/1.8,0],[b/1.8,(q-1-k0)/2.6],[a/1.8,(p-1-k0)/2.6]]);
   g.poly([[a,Math.max(k0,p-1.1),.12],[b,Math.max(k0,q-1.1),.12],[b,q+.1,.12],[a,p+.1,.12]],[0,0,1],0xf2f4f3,0);
   if(!g.lod)g.box(a-.16,a+.16,k0,p,0,.5,0xf4f5f3)
  }
  if(curbside&&w>6)curb(g,{top:y+6},w,e,y,1)
 }
 function shape(g,s,col,kind){
  const X=s.r[0][0];for(const f of s.f){const p=f.map(i=>[X[0]+s.v[i*3]/100,s.v[i*3+1]/100,X[1]+s.v[i*3+2]/100]),a=p[0],b=p[1],c=p[2],n=[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];if(n[1]<0)for(let k=0;k<3;k++)n[k]=-n[k];g.poly(p,n,col,kind,p.map(q=>[q[0],q[2]]))}
 }
 /* The ticket hall's roof: rows of glass facing north between tall fins, from the scan */
 function saw(g,s){
  const [N,S]=s.saw,X=s.r[0],inn=p=>inside(X,...p),mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],on=(p,y)=>[p[0],y,p[1]];
  for(let i=0;i<N.length;i++){
   const a=N[i],b=S[i],n=6;if(!inn(mix(mix(a,b,.5),[s.x,s.z],.03)))continue;
   const l=Math.hypot(b[0]-a[0],b[1]-a[1]);g.frame(...a,(b[0]-a[0])/l,(b[1]-a[1])/l,-(b[1]-a[1])/l,(b[0]-a[0])/l);g.box(0,l,18,26.6,-.55,.55,0xf2f4f3,0,'');g.world();
   const c=N[i+1],d=S[i+1];if(!c||!inn(mix(mix(a,b,.5),mix(c,d,.5),.5)))continue;
   for(let k=0;k<n;k++){const p=mix(a,b,k/n),q=mix(c,d,k/n),P=mix(a,b,(k+1)/n),Q=mix(c,d,(k+1)/n),hi=25.1+k*.36,nn=[a[0]-b[0],0,a[1]-b[1]];
    g.poly([on(p,21.5),on(q,21.5),on(q,hi),on(p,hi)],nn,0x7f9ba6,S_GLASS,[[0,0],[10,0],[10,1.5],[0,1.5]]);
    g.poly([on(p,hi),on(q,hi),on(Q,22.4),on(P,22.4)],[0,1,0],0xe9ecec,FINISH.metal,[p,q,Q,P])}
  }
 }
 const S_GLASS=S.glazed;
 function tower(g,s,y){
  const f=s.s==='faa',top=s.top,big=s.n[0]==='R',r=f?5.6:big?8.2:4.6,q=f?3.4:big?4.3:2.6,cx=s.x,cz=s.z,n=g.lod?8:16;g.frame(cx,cz,1,0,0,1);
  const c=top-(big||f?6:4.6);
  g.turn(0,0,[[q+.4,y-1],[q,y+5],[q,c-7],[r*.82,c-2.4],[r*.94,c-2.2],[r*.94,c-.9],[r*1.12,c-.9],[r*1.12,c]],n,0xd5d0c4,S.stone);
  if(!g.lod)for(let k=0;k<4;k++){const a=k*Math.PI/2;for(let h=y+7;h<c-9;h+=4.2)g.box(Math.cos(a)*q-.35,Math.cos(a)*q+.35,h,h+2,Math.sin(a)*q-.35,Math.sin(a)*q+.35,0x33454f,S.glass,'')}
  g.turn(0,0,[[r*.86,c],[r*1.04,top-1.1]],n,0x48656f,S.glazed);
  g.turn(0,0,[[r*1.04,top-1.1],[r*1.2,top-1],[r*1.2,top-.2],[r*.8,top+.3],[0,top+.4]],n,0xe6e3da);
  g.turn(0,0,[[r*1.12,c],[r*.86,c+.02]],n,0x9a968c);
  if(!g.lod)for(let k=0;k<n;k++){const a=k*TAU/n;g.bar([Math.cos(a)*r*.88,c,Math.sin(a)*r*.88],[Math.cos(a)*r*1.06,top-1,Math.sin(a)*r*1.06],.07,0xdcdad2);const b=a+TAU/n;g.bar([Math.cos(a)*r*1.1,c+1,Math.sin(a)*r*1.1],[Math.cos(b)*r*1.1,c+1,Math.sin(b)*r*1.1],.03,0xc9c7bf)}
  for(const [u,d,h] of[[-1,0,5],[1.6,.8,3.4],[.4,-1.6,4.2]])g.bar([u,top,d],[u,top+h,d],.06,0xe6e6e6);g.turn(2,-1,[[0,top],[.9,top+.3],[1.1,top+1.1],[.8,top+1.9],[0,top+2.2]],8,0xf2f2ee);g.world()
 }
 function* phl(g,b){
  const s=SPEC[b.fid],y=s.g,sd=s.fid.length*7+(s.x|0);
  if(s.s==='ramp'||s.s==='faa')return tower(g,s,y);
  if(s.s==='tank'){const R=s.r[0],r=Math.max(...R.map(p=>Math.hypot(p[0]-s.x,p[1]-s.z)));g.frame(s.x,s.z,1,0,0,1);g.turn(0,0,[[r,y-1],[r,s.top-1],[r*.5,s.top-.3],[0,s.top]],g.lod?12:28,0xeceae3);if(!g.lod){g.turn(0,0,[[r+.12,s.top-1.2],[r+.12,s.top-.9]],28,0xc9c7c0);g.bar([r+.3,y,0],[r+.3,s.top,0],.12,0x9aa0a2)}g.world();return}
  let k=0;const E=[];rings(g,s,(w,e)=>E.push([g.f,w,e]));
  for(const [f,w,e] of E){g.frame(...f);s.e&&s.s!=='hangar'?hall(g,s,w,e,y):WALL[s.s].call(WALL,g,s,w,e,y,sd+e.i);if(++k%5===0)yield}
  g.world();
  if(s.saw)saw(g,s);
  if(s.f)shape(g,s,s.s==='hangar'?0xc6cbcc:s.s==='leaf'?0x9fb0b6:0xeff1ef,S.metal);
  else slab(g,s.r,s.s==='garage'?s.top+.02:s.top-.1,s.s==='garage'?0x9f9b92:/ups|fedex|cargo/.test(s.s)?0xd9d9d3:0x8f8d86);
  yield;
  if(s.y)slab(g,s.r,y+s.y,0x8f8b81,-1);
  if(s.s==='garage'){
   const N=Math.max(2,Math.round((s.top-y)/3.25)),h=(s.top-y)/N;
   for(let q=1;q<N;q++){slab(g,s.r,y+q*h,0x86827a,1);slab(g,s.r,y+q*h-.35,0xd3cfc2,-1);yield}
   slab(g,s.r,s.top-.35,0xd3cfc2,-1);
   if(!g.lod){const F=axes(s),n=Math.ceil(F.L/17),m=Math.ceil(F.W/9);g.frame(...F.f);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=(i+.5)*17,d=(j+.5)*9;if(inside(s.r[0],...g.at(u,d))&&!s.r.slice(1).some(r=>inside(r,...g.at(u,d))))g.box(u-.35,u+.35,y-1,s.top-.3,d-.35,d+.35,0xa39e92,0,'tu')}g.world()}
  }
  for(const [R,top,big] of s.t||[]){
   const a=Math.abs(T.ShapeUtils.area(R.map(p=>new T.Vector2(...p))));
   if(s.s==='garage'&&a<34)continue;                  // cars the scan saw on the roof
   if(g.lod&&a<30)continue;
   const q={r:[R],turn:T.ShapeUtils.area(R.map(p=>new T.Vector2(...p)))>0?1:-1},low=s.top-.3;
   rings(g,q,(w,e)=>{
    if(big&&top-low>3){g.face(0,w,low,top,0,s.s==='garage'?CONC:PRE,S.stone);if(w>5&&s.s!=='garage')band(g,w,low+1.2,top-.9,.05,0xa9a294,S.ribbon,1.8,3);if(!g.lod)g.box(0,w,top-.3,top+.25,0,.18,0xa9a395)}
    else g.face(0,w,low,top,0,s.s==='garage'?CONC:0xaeb1ad,s.s==='garage'?S.stone:a<60?S.siding:S.metal)});
   slab(g,[R],top,big?0x928f88:0xa3a5a1);if(++k%6===0)yield
  }
 }
 /* long direction of an outline: frame, length, width */
 function axes(s){
  const R=s.r[0];let a=0,l=0;for(let i=0;i<R.length;i++){const p=R[i],q=R[(i+1)%R.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d>l){l=d;a=Math.atan2(q[1]-p[1],q[0]-p[0])}}
  const c=Math.cos(a),n=Math.sin(a),U=R.map(p=>p[0]*c+p[1]*n),V=R.map(p=>-p[0]*n+p[1]*c),u=Math.min(...U),v=Math.min(...V);return {f:[u*c-v*n,u*n+v*c,c,n,-n,c],L:Math.max(...U)-u,W:Math.max(...V)-v,a}
 }
 /* ==== aircraft: length, span, body width, tail span, sweep, root chord, wing at, body height, tail top, engines ==== */
 const TYPE={crj:[32.5,24,2.7,8.5,5.2,5.5,.44,2.3,7.5,'tail'],e175:[31.7,28.7,3,10,5,5.6,.4,3,9.7,1],a319:[33.8,35.8,3.95,12.45,7.6,7,.36,3.6,11.8,1],b738:[39.5,35.8,3.76,14.3,8,7.8,.36,3.3,12.5,1],a321:[44.5,35.8,3.95,12.45,7.6,7,.39,3.6,11.8,1],b752:[47.3,38,3.76,15.2,9,8.6,.38,4,13.6,1.15],b763:[54.9,47.6,5.03,18.6,13.5,10.6,.36,4.5,15.9,1.35],a333:[63.7,60.3,5.64,19.4,17,11.5,.37,5.1,17,1.45],b789:[62.8,60.1,5.77,19.8,17.5,11.5,.36,5,17,1.6]};
 // Colours only, in the manner of the airlines at each terminal: no names or logos
 const LOOK={silver:[0xc6ccd1,0xb4bbc1,0,['#b7202e','#f0f0ee','#1d4f91','#f0f0ee','#b7202e','#1d4f91']],blue:[0x2f4fa8,0x2f4fa8,0xd8352b,['#e8a92c','#d8352b','#2f4fa8','#2f4fa8']],white:[0xf1f1ee,0x27407a,0,['#b3202c','#8f1522','#27407a']],globe:[0xf1f1ee,0xb7bcc2,0x1f3f7d,['#1d4fa0','#1b3f86','#173268']],green:[0xf1f1ee,0xf1f1ee,0x1f8a4c,['#1f8a4c','#2aa35c','#1f8a4c']],yellow:[0xf3d21c,0xf3d21c,0,['#f3d21c','#26262a','#f3d21c']],navy:[0xf1f1ee,0x1f2c55,0x1f2c55,['#1f2c55','#c9303a','#1f2c55']],brown:[0xf1f1ee,0x8d9196,0,['#4b2f1e','#4b2f1e','#d9a32a']],purple:[0xf1f1ee,0xf1f1ee,0,['#4d2a86','#4d2a86','#e8702a']]};
 function looks(ref,t,x){
  const r=hash2(Math.round(x),7);if(/UPS/.test(ref))return'brown';if(/FedEx/.test(ref))return'purple';if(/^H|^C4/.test(ref))return'globe';
  if(/a333|b789/.test(t))return r<.55?'silver':'navy';if(/^E/.test(ref))return r<.6?'blue':r<.8?'green':'yellow';if(/^D/.test(ref))return r<.4?'white':r<.75?'globe':'yellow';return'silver'
 }
 const planeGeo=new Map();
 function tube(g,st,n,paint){                    // st: [x, half width, half height, centre y]
  for(let k=1;k<st.length;k++){const [x,a,b,c]=st[k-1],[X,A,B,C_]=st[k];
   for(let i=0;i<n;i++){const t=(i+.5)*TAU/n-Math.PI/2,p=i*TAU/n-Math.PI/2+TAU/n*.0,q=p+TAU/n,V=(x,a,b,c,t)=>[x,c+b*Math.sin(t),a*Math.cos(t)];
    const pts=[V(x,a,b,c,p),V(x,a,b,c,q),V(X,A,B,C_,q),V(X,A,B,C_,p)];if(a<.01)pts.shift();if(A<.01)pts.pop();
    g.poly(pts,[-(A-a)/(X-x||1)*.9,Math.sin(t),Math.cos(t)],paint((x+X)/2,Math.sin(t)),0)}}
 }
 function planeMesh(t,look,lod){
  const key=t+look+lod;if(planeGeo.has(key))return planeGeo.get(key);
  const [L,span,w,ts,sw,ch,at,cy,tall,eng]=TYPE[t],[top,belly,stripe,tail]=LOOK[look],r=w/2,g=new Mason.Builder(lod),n=lod?8:18,wing=0xb9bfc3;
  const st=[[0,0,0,cy-r*.32]];for(const f of lod?[.12,.5,1]:[.03,.1,.22,.4,.62,.85,1])st.push([f*w*1.5,r*Math.sqrt(1-(1-f)**2),r*Math.sqrt(1-(1-f)**2),cy-r*.32*(1-f)**1.6]);
  const T0=L*.66;for(const f of lod?[0,.5,1]:[0,.2,.4,.6,.8,.93,1])st.push([T0+(L-T0)*f,r*(1-.9*f**1.7),r*(1-.88*f**1.6),cy+r*.78*f**1.6]);
  tube(g,st,n,(x,s)=>s<-.45?belly:stripe&&Math.abs(s+.12)<.24?stripe:top);
  // windows, doors, cockpit
  const side=(x0,x1,y0,y1,col,k=0,o=.03)=>{for(const d of[-1,1]){const z=y=>d*(Math.sqrt(Math.max(0,r*r-(y-cy)**2))+o);g.poly([[x0,y0,z(y0)],[x1,y0,z(y0)],[x1,y1,z(y1)],[x0,y1,z(y1)]],[0,.15,d],col,k)}};
  const freight=/brown|purple/.test(look),wy=cy+r*.2;
  if(!freight){if(lod)side(w*1.7,T0+2,wy,wy+.36,0x4a555e);else for(let x=w*1.7;x<T0+(L-T0)*.18;x+=.56)side(x,x+.27,wy,wy+.38,0x222b33,S.glass)}
  for(const x of freight?[w*1.35]:[w*1.35,T0+(L-T0)*.22,L*at-1])if(!lod){side(x,x+.05,cy-r*.42,cy+r*.62,0x8b9298,0,.035);side(x+.85,x+.9,cy-r*.42,cy+r*.62,0x8b9298,0,.035)}
  if(freight&&!lod){side(w*2.1,w*2.1+.06,cy-r*.3,cy+r*.8,0x9aa0a5,0,.035);side(w*2.1+3.4,w*2.1+3.46,cy-r*.3,cy+r*.8,0x9aa0a5,0,.035)}
  {const x0=w*.32,x1=w*.68,rr=x=>{const f=Math.min(1,x/(w*1.5));return [r*Math.sqrt(1-(1-f)**2)+.03,cy-r*.32*(1-f)**1.6]};const A=[];for(let i=-3;i<3;i++){const a=i/3*1.12,b=(i+.88)/3*1.12,P=(x,t)=>{const [q,c]=rr(x);return [x+Math.abs(t)*w*.22,c+rr(x+Math.abs(t)*w*.22)[0]*Math.sin(Math.PI/2-Math.abs(t)*.72),rr(x+Math.abs(t)*w*.22)[0]*Math.cos(Math.PI/2-Math.abs(t)*.72)*Math.sign(t||1)]};g.poly([P(x0,a),P(x0,b),P(x1,b),P(x1,a)],[-.7,.7,(a+b)/2],0x151b21,S.glass)}}
  // wings with dihedral
  const X=at*L,wx=[X,X+sw+1],wc=[ch*1.15,1.55],y0=cy-r*.62,y1=y0+span/2*.095,th=[ch*.11,.16];
  const lifting=(P0,P1,c0,c1,t0,t1,col)=>{for(const u of[1,-1])g.poly([[P0[0],P0[1],P0[2]],[P1[0],P1[1],P1[2]],[P1[0]+c1*.35,P1[1]+u*t1,P1[2]],[P0[0]+c0*.35,P0[1]+u*t0,P0[2]]],[0,u,0],0xd4d8da),g.poly([[P0[0]+c0*.35,P0[1]+u*t0,P0[2]],[P1[0]+c1*.35,P1[1]+u*t1,P1[2]],[P1[0]+c1,P1[1],P1[2]],[P0[0]+c0,P0[1],P0[2]]],[0,u,0],col)};
  for(const d of[-1,1]){
   const kink=span*.17,kx=X+(sw+1)*(kink-r*.6)/(span/2-r*.6);
   lifting([wx[0],y0,d*r*.6],[kx,y0+(y1-y0)*.34,d*kink],wc[0],wc[0]*.62,th[0],th[0]*.6,wing);lifting([kx,y0+(y1-y0)*.34,d*kink],[wx[1],y1,d*span/2],wc[0]*.62,wc[1],th[0]*.6,th[1],wing);
   const wl=span>28?2:1.2;for(const o of[-1,1])g.poly([[wx[1],y1,d*span/2],[wx[1]+wc[1],y1,d*span/2],[wx[1]+wc[1]+.9,y1+wl,d*(span/2+.35)],[wx[1]+.95,y1+wl,d*(span/2+.35)]],[0,0,o],C(tail[0]));
   // stabiliser
   const T=eng==='tail',hy=T?tall-.35:cy+r*.45,hx=T?L-2.6:L-ts*.28-3;lifting([hx,hy,d*(T?.1:r*.35)],[hx+ts*.3,hy+(T?0:ts*.05),d*ts/2],ts*.27,1.3,.2,.08,wing);
   // engine
   const er=T?.72:.98*eng*(w>5?1.1:1)*(L<33?.82:1),el=er*3.5,ex=T?L*.72:X+(sw+1)*.34-el*.62,ey=T?cy+r*.35:y0-er*.75,ez=d*(T?r+er*1.05:kink*(eng>1.2?1.02:.98)),f=g.f.slice();
   g.frame(0,ez,1,0,0,1);tube(g,[[ex,er*.84,er*.84,ey],[ex+.25,er,er,ey],[ex+el*.45,er*1.02,er*1.02,ey],[ex+el*.8,er*.8,er*.8,ey+er*.06],[ex+el,er*.5,er*.5,ey+er*.1]],lod?7:14,(x)=>x<ex+.3?0xd9dcde:x>ex+el*.8?0x6a6d70:C(look==='silver'?0xaeb5bb:top));
   const disc=[];for(let k=0;k<12;k++)disc.push([ex+.22,ey+er*.84*Math.sin(k*TAU/12),er*.84*Math.cos(k*TAU/12)]);g.poly(disc,[-1,0,0],0x17191c);if(!lod){g.poly(disc.map(p=>[p[0]-.05,ey+(p[1]-ey)*.28,p[2]*.28]),[-1,0,0],0xc9ccce);g.poly(disc.map(p=>[ex+el-.02,ey+er*.1+(p[1]-ey)*.55,p[2]*.55]),[1,0,0],0x1c1d1f)}
   if(!T)g.box(ex+el*.3,ex+el*.95,ey+er*.7,y0+er*.2,-.16,.16,0xb4bbbf,0,'');else g.box(ex+el*.2,ex+el*.7,ey-.12,ey+.12,-er*1.1*(d>0?1:0),er*1.1*(d<0?1:0),0xb4bbbf,0,'');g.frame(...f)
  }
  // fin, in level bands of the tail colours
  {const b0=cy+r*.55,h=tall-b0,x0=L-ts*.28-ch*.62-1.5,x1=L-3.2+(eng==='tail'?.6:0),c0=L*.985-x0-1.4,c1=ts*.17+.6,m=lod?3:tail.length*2,F=f=>[x0+(x1-x0)*f,b0+h*f,c0+(c1-c0)*f];
   for(let k=0;k<m;k++){const [a,y,c]=F(k/m),[A,Y,E]=F((k+1)/m),col=C(tail[Math.floor(k/m*tail.length)]);for(const d of[-1,1])g.poly([[a,y,d*.16*(1-k/m*.5)],[a+c,y,0],[A+E,Y,0],[A,Y,d*.16*(1-k/m*.5)]],[0,0,d],col)}}
  // gear
  const wheel=(x,z,q)=>{const f=g.f.slice();for(const o of[-.24,.24]){const P=[];for(let k=0;k<10;k++)P.push([x+q*Math.cos(k*TAU/10),q+q*Math.sin(k*TAU/10),z+o]);g.poly(P,[0,0,Math.sign(o)],0x1d1e20);for(let k=0;k<10;k++){const a=P[k],b=P[(k+1)%10];g.poly([a,b,[b[0],b[1],z],[a[0],a[1],z]],[Math.cos((k+.5)*TAU/10),Math.sin((k+.5)*TAU/10),0],0x26272a)}}g.f=f};
  const q=w>5?.62:w>3.5?.52:.4;wheel(w*1.25,0,q*.75);g.bar([w*1.25,q,0],[w*1.25,cy-r*.7,0],.09,0xc9ccce);
  for(const d of[-1,1]){const z=d*r*(w>5?1.9:1.6),x=X+ch*.82;if(w>5)wheel(x-.75,z,q),wheel(x+.75,z,q);else wheel(x,z,q);g.bar([x,q,z],[x-.2,y0+.1,z],.13,0xc9ccce)}
  const geo=g.geometry();geo.computeBoundingSphere();planeGeo.set(key,geo);return geo
 }
 /* ==== cars on the garage roofs, one shape in many colours ==== */
 let carGeo;const CAR=['#e9e9e6','#1c1d20','#8d9297','#b9bdc0','#56606b','#7e1f22','#22395e','#4a4b4d','#d5d0c3'];
 function carShape(){
  if(carGeo)return carGeo;const g=new Mason.Builder(1);g.box(-2.3,2.3,.32,.95,-.92,.92,0xffffff,0,'u');
  const c=[[-1.75,.95],[-1.05,1.48],[.75,1.48],[1.5,.95]];for(const d of[-1,1])g.poly(c.map(([u,y])=>[u,y,d*(y>1?.72:.9)]),[0,.3,d],0x20272c);
  for(let k=1;k<4;k++){const [a,y]=c[k-1],[b,Y]=c[k],p=y>1?.72:.9,q=Y>1?.72:.9;g.poly([[a,y,-p],[a,y,p],[b,Y,q],[b,Y,-q]],[k-2,1,0],k===2?0xffffff:0x20272c)}
  for(const u of[-1.45,1.45])for(const d of[-.93,.93])g.poly(Array.from({length:8},(_,k)=>[u+.33*Math.cos(k*TAU/8),.33+.33*Math.sin(k*TAU/8),d]),[0,0,Math.sign(d)],0x141516);
  return carGeo=g.geometry()
 }
 function parked(s){
  const F=axes(s),m=[],N=Math.max(2,Math.round((s.top-s.g)/3.25)),h=(s.top-s.g)/N,f=F.f,at=(u,d)=>[f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5]],tall=(s.t||[]).filter(([R])=>Math.abs(T.ShapeUtils.area(R.map(p=>new T.Vector2(...p))))>=34);
  // double rows 17 m apart, as the scan shows them; lower levels only along the edge
  for(let k=N;k>0;k--)for(let d=4;d<F.W-3;d+=17)for(const o of[0,5.6])for(let u=3;u<F.L-2;u+=2.65){
   const [x,z]=at(u,d+o);if(hash2(Math.round(u*9)+k*77,Math.round(d+o))>(k===N?.62:.74))continue;
   if(![[0,0],[3.2,0],[-3.2,0],[0,3.4],[0,-3.4]].every(([a,b])=>inside(s.r[0],x+a,z+b))||s.r.slice(1).some(r=>inside(r,x,z))||tall.some(([R])=>inside(R,x,z)))continue;
   if(k<N&&[[9,0],[-9,0],[0,9],[0,-9]].every(([a,b])=>inside(s.r[0],x+a,z+b)))continue;
   m.push([x,s.g+k*h+.03,z,-F.a+(o?1:-1)*Math.PI/2,CAR[Math.floor(hash2(m.length,s.x|0)*CAR.length)]])
  }
  return m
 }
 function instanced(geo,list){
  const M=new T.InstancedMesh(geo,Mason.material(),list.length),o=new T.Object3D();list.forEach(([x,y,z,a,c],i)=>{o.position.set(x,y,z);o.rotation.y=a;o.updateMatrix();M.setMatrixAt(i,o.matrix);M.setColorAt(i,C(c))});M.computeBoundingSphere?.();M.receiveShadow=true;return M
 }
 /* ==== signs: one picture for all of them ==== */
 let atlas;const cellsOf=new Map(),SIGNS=[];
 const wantSign=(text,o)=>{const k=text+JSON.stringify(o);if(!cellsOf.has(k)){cellsOf.set(k,SIGNS.length);SIGNS.push([text,o])}return cellsOf.get(k)};
 function atlasMat(){
  if(atlas)return atlas;const c=document.createElement('canvas');c.width=2048;c.height=Math.ceil(SIGNS.length/8)*64;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  SIGNS.forEach(([t,o],i)=>{const u=i%8*256,v=(i>>3)*64;x.fillStyle=o.bg;x.fillRect(u,v,256,64);if(o.edge){x.strokeStyle=o.edge;x.lineWidth=5;x.strokeRect(u+4,v+4,248,56)}x.fillStyle=o.ink;let z=44;do{x.font=`700 ${z}px "Barlow Condensed",Arial,sans-serif`;z-=2}while(x.measureText(t).width>236);x.fillText(t,u+128,v+34)});
  const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;atlas=new T.MeshLambertMaterial({map:m,emissiveMap:m,emissive:0xffffff,emissiveIntensity:.25});atlas.userData.shared=true;atlas.rows=Math.ceil(SIGNS.length/8);return atlas
 }
 /* ==== everything outside: jet bridges, aircraft, vehicles, lights, by 192 m cell ==== */
 const plan=new Map(),live=new Map();
 const put=(x,z,kind,v)=>{const k=tkey(Math.floor(x/CELL),Math.floor(z/CELL)+4000);(plan.get(k)||plan.set(k,{x:(Math.floor(x/CELL)+.5)*CELL,z:(Math.floor(z/CELL)+.5)*CELL,L:[]}).get(k)).L.push([kind,v])};
 const GATE={bg:'#1b1d20',ink:'#ffd23c'},BLUE={bg:'#173a6b',ink:'#ffffff',edge:'#ffffff'},RED={bg:'#b3221d',ink:'#ffffff'},TAXI={bg:'#f0c02c',ink:'#111111'};
 function cells(){
  for(const j of D.jet){const e=j.at(-1);put(e[0],e[2],'jet',j)}
  for(const p of D.plane)put(p[1],p[2],'plane',p);
  for(const [r,x,z] of D.gate){let best=null;for(const j of D.jet){const d=Math.hypot(j[0][0]-x,j[0][2]-z);if(d<26&&(!best||d<best[0]))best=[d,j]}if(best&&!best[1].gate){best[1].gate=r;wantSign(r,GATE)}}
  for(const h of holds){put(h.x,h.z,'hold',h);wantSign(h.ref.replace(/0(\d)/g,'$1').replace('/','-'),RED);if(h.name)wantSign(h.name,TAXI)}
  for(const s of D.b){
   if(s.s==='garage'){put(s.x,s.z,'cars',s);wantSign('GARAGE '+s.n,BLUE);put(s.x,s.z,'label',s)}
   if(/ticket|bag|westhall/.test(s.s)&&!s.y){s.sign='TERMINAL '+letter(s.x,s.z)+(s.s==='westhall'?'-WEST':'');s.sub=s.s==='bag'?'ARRIVALS · BAGGAGE CLAIM':'DEPARTURES';wantSign(s.sign,BLUE);wantSign(s.sub,BLUE);put(s.x,s.z,'label',s)}
  }
  for(const p of D.windsock||[])put(p[0],p[1],'sock',p);
  // Name boards on the two real gantries (OpenStreetMap ways 951684923 and 951684924)
  for(const [a,b,t] of[[[-7170,8027.9],[-7148.6,8049.2],['DEPARTURES','ARRIVALS']],[[-7050.3,8111.9],[-7066.5,8094.7],['TERMINALS A B C','TERMINALS D E F']]]){put(a[0],a[1],'gantry',[a,b,t]);t.forEach(v=>wantSign(v,BLUE))}
 }
 const lvl=(x,z)=>Rebuild.surface(x,z);
 function vehicle(g,kind,x,z,a){
  const c=Math.cos(a),s=Math.sin(a),y=lvl(x,z);g.frame(x,z,c,s,-s,c);const wh=(L,q=.38)=>{for(const u of L)for(const d of[-.95,.95])g.box(u-q,u+q,y,y+q*2,d-.12,d+.12,0x17181a,0,'')};
  if(kind==='tug'){g.box(-1.7,1.7,y+.4,y+1.1,-.85,.85,0xe8e6df,0,'');g.box(-.4,.5,y+1.1,y+1.9,-.7,.7,0x2b343a,S.glass,'');g.box(-.5,.6,y+1.9,y+2,-.8,.8,0xe8e6df,0,'');wh([-1.1,1.1]);for(let k=1;k<4;k++){const u=-1.7-k*3.3;g.box(u,u+2.6,y+.5,y+.7,-.8,.8,0x5b6065,0,'');g.box(u+.1,u+2.5,y+1.9,y+2,-.8,.8,0x3d5f86,0,'');for(const p of[u+.1,u+2.45])for(const d of[-.75,.7])g.box(p,p+.06,y+.7,y+1.9,d,d+.05,0x3d5f86,0,'');for(let q=0;q<4;q++)g.box(u+.2+q*.56,u+.68+q*.56,y+.7,y+1.05+hash2(q+k,x|0)*.7,-.6,.55,[0x26282c,0x2c4a78,0x7a2a2c,0x4b5a3a][q],0,'');wh([u+.5,u+2.1],.22)}}
  if(kind==='belt'){g.box(-3.2,2.2,y+.45,y+.95,-.9,.9,0xdedbd2,0,'');wh([-2.4,1.4]);for(const d of[-.55,.55])g.bar([-3.8,y+.9,d],[3.9,y+2.6,d],.09,0x8a8f92);g.poly([[-3.8,y+1,-.5],[-3.8,y+1,.5],[3.9,y+2.7,.5],[3.9,y+2.7,-.5]],[0,1,0],0x222427)}
  if(kind==='fuel'){g.box(-4.6,4.4,y+.6,y+.9,-1.15,1.15,0x3a3d40,0,'');g.box(2.4,4.5,y+.9,y+2.7,-1.15,1.15,0xf0efe9,0,'');g.box(4.3,4.53,y+1.7,y+2.5,-1,1,0x26323a,S.glass,'');tube(g,[[-4.6,1.05,.95,y+1.9],[-4.5,1.15,1.05,y+1.9],[2,1.15,1.05,y+1.9],[2.1,1.05,.95,y+1.9]],12,()=>0xe9e8e2);wh([-3.4,-2.2,3.3],.5)}
  if(kind==='cater'){g.box(-3.6,1.2,y+2.6,y+5,-1.2,1.2,0xf3f2ed,S.siding,'');for(const e of[-1,1])g.bar([-3.2,y+1+(e>0?0:1.6),.6],[.9,y+1+(e>0?1.6:0),.6],.08,0x8c9194);g.box(-3.8,3,y+.6,y+.95,-1.1,1.1,0x3a3d40,0,'');g.box(1.5,3.3,y+.9,y+2.5,-1.1,1.1,0xf0efe9,0,'');g.box(3.2,3.33,y+1.6,y+2.3,-.95,.95,0x26323a,S.glass,'');wh([-2.8,2.3],.48)}
  g.world()
 }
 function jet(g,j){
  const W_=1.65,H=2.9,white=0xe2e2dc,n=j.length;
  for(let k=1;k<n;k++){const [a,y,b]=j[k-1],[c,Y,d]=j[k],l=Math.hypot(c-a,d-b);if(l<.4)continue;const ux=(c-a)/l,uz=(d-b)/l;g.frame(a,b,ux,uz,-uz,ux);
   const w=k===n-1&&l<6?1.9:W_,P=(u,h,q)=>[u,(u/l*(Y-y)+y)+h,q];
   for(const s of[-1,1]){g.poly([P(0,-H,s*w),P(l,-H,s*w),P(l,0,s*w),P(0,0,s*w)],[0,0,s],white,S.metal);if(l>4)g.poly([P(.6,-1.75,s*(w+.03)),P(l-.6,-1.75,s*(w+.03)),P(l-.6,-.75,s*(w+.03)),P(.6,-.75,s*(w+.03))],[0,0,s],0x37474f,S.glass,[[.3,0],[.3,0],[.3,1],[.3,1]])}
   g.poly([P(0,0,-w),P(l,0,-w),P(l,0,w),P(0,0,w)],[0,1,0],0xcfd0ca);g.poly([P(0,-H,-w),P(l,-H,-w),P(l,-H,w),P(0,-H,w)],[0,-1,0],0x7b7e7e);
   for(const [u,q] of[[0,-1],[l,1]])g.poly([P(u,-H,-w),P(u,-H,w),P(u,0,w),P(u,0,-w)],[q,0,0],0x3b3f42);
   if(k===n-1||l>16){const u=Math.max(1,l-(k===n-1?4:2)),gy=lvl(...g.at(u,0)),h=P(u,-H,0)[1];for(const s of[-1,1]){g.box(u-.14,u+.14,gy+.5,h,s*1.2-.14,s*1.2+.14,0x9a9d9c,0,'');g.box(u-.5,u+.5,gy,gy+1,s*1.2-.2,s*1.2+.2,0x1c1d1f,0,'')}g.box(u-.2,u+.2,gy+.5,gy+.85,-1.4,1.4,0xd9b02f,0,'')}
  }
  for(const k of new Set([0,n-2])){const v=j[Math.max(0,k)];g.frame(v[0],v[2],1,0,0,1);const y=v[1],q=2.25;g.turn(0,0,[[q,y-H-.1],[q,y+.15],[0,y+.4]],14,0xd6d6cf,S.metal);g.turn(0,0,[[.55,lvl(v[0],v[2])-.5],[.55,y-H]],10,0xa5a6a2)}
  g.world()
 }
 function board(Q,text,o,x,y,z,ry,w,h){const i=wantSign(text,o),R=atlas?.rows||Math.ceil(SIGNS.length/8),u=i%8/8,v=1-((i>>3)+1)/R,n=Q.p.length/3,c=Math.cos(ry),s=Math.sin(ry);for(const [a,b,e,f] of[[-1,0,0,0],[1,0,1,0],[1,1,1,1],[-1,1,0,1]]){Q.p.push(x+c*a*w/2,y+b*h,z-s*a*w/2);Q.n.push(s,0,c);Q.u.push(u+e/8,v+f/R)}Q.i.push(n,n+1,n+2,n,n+2,n+3)}
 const wallBoard=(s,top,fn)=>{let best=null;const X=s.r[0];X.forEach((a,i)=>{const b=X[(i+1)%X.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/w*s.turn,nz=-(b[0]-a[0])/w*s.turn,e={x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,n:[nx,nz]};if(land(e)&&w>9)fn(e,w)})};
 function* cell(c){
  const g=new Mason.Builder(0),Q={p:[],n:[],u:[],i:[]},grp=new T.Group(),col=[],planes=[];c.grp=grp;c.col=col;c.planes=planes;grp.name='Airport ground';
  const solid=(x,z,w,d,ry,y0,y1)=>{const o=addCol(x,z,w,d,ry,'airport');o.y0=y0;o.y1=y1;col.push(o)};
  for(const [kind,v] of c.L){
   if(kind==='jet'){jet(g,v);for(let k=1;k<v.length;k++){const [a,y,b]=v[k-1],[d,Y,e]=v[k];solid((a+d)/2,(b+e)/2,Math.hypot(d-a,e-b)/2,1.6,Math.atan2(-(e-b),d-a),Math.min(y,Y)-3,Math.max(y,Y))}
    if(v.gate){const [x,y,z]=v[0],[X,,Z]=v[1],l=Math.hypot(X-x,Z-z)||1,ux=(X-x)/l,uz=(Z-z)/l;for(const s of[-1,1])board(Q,v.gate,GATE,x+ux*3-uz*s*2.4,y+.2,z+uz*3+ux*s*2.4,Math.atan2(-uz*s,ux*s),2.8,1.1);g.frame(x+ux*3,z+uz*3,ux,uz,-uz,ux);g.box(-1.4,1.4,y,y+1.4,-2.35,2.35,0x1b1d20,0,'');g.world()}}
   if(kind==='plane'){
    const [t,x,z,h,ref]=v,[L,sp,w,,,ch,at,cy,tall]=TYPE[t],y=lvl(x+Math.cos(h)*L*.4,z+Math.sin(h)*L*.4),m=new T.Mesh(planeMesh(t,looks(ref,t,x),1),Mason.material());m.position.set(x,y,z);m.rotation.y=-h;m.castShadow=m.receiveShadow=true;m.name='Aircraft';m.userData.look=[t,looks(ref,t,x)];m.userData.lod=1;grp.add(m);planes.push(m);
    const p=(u,d=0)=>[x+u*Math.cos(h)-d*Math.sin(h),z+u*Math.sin(h)+d*Math.cos(h)];solid(...p(L/2),L/2,w/2,-h,y+cy-w/2,y+cy+w/2);for(const d of[-1,1])solid(...p(L*at+2,d*sp*.17),2.2,1.2,-h,y,y+cy);
    if(ref){const r=hash2(x|0,z|0),V=(k,u,d,a)=>{const q=p(u,d);if(cls(...q)>1&&!D.b.some(s=>Math.abs(s.x-q[0])<200&&Math.abs(s.z-q[1])<200&&inside(s.r[0],...q))){vehicle(g,k,...q,h+a);solid(...q,k==='tug'?2:4,1.1,-h-a,y,y+2.4)}};
     if(r<.8)V('belt',L*.26,w/2+5.2,-Math.PI/2);if(r<.65)V('tug',L*.22,w/2+13,.2);if(r>.35)V('fuel',L*at+1,sp*.36,Math.PI);if(r>.55)V('cater',L*.72,w/2+4.6,-Math.PI/2)}
   }
   if(kind==='hold'){const p=v,o=[[13,0],[-13,0],[0,13],[0,-13]].map(([a,b])=>[p.x+a,p.z+b]).find(q=>cls(...q)===1);if(o){const y=lvl(...o),ry=Math.atan2(p.x-o[0],p.z-o[1])+Math.PI/2,R=p.ref.replace(/0(\d)/g,'$1').replace('/','-');g.box(o[0]-.12,o[0]+.12,y,y+.45,o[1]-.12,o[1]+.12,0x333333,0,'');for(const e of[0,Math.PI]){board(Q,R,RED,o[0]+Math.sin(ry+e)*.13,y+.4,o[1]+Math.cos(ry+e)*.13,ry+e,2.6,.95);if(p.name)board(Q,p.name,TAXI,o[0]+Math.sin(ry+e)*.13+Math.cos(ry)*2,y+.4,o[1]+Math.cos(ry+e)*.13-Math.sin(ry)*2,ry+e,1.3,.95)}}}
   if(kind==='cars'){const L=parked(v);if(L.length)grp.add(instanced(carShape(),L))}
   if(kind==='label'){const big=v.s==='garage';let n=0;wallBoard(v,0,(e,w)=>{if(big?w<30:n>5)return;n++;const ry=Math.atan2(e.n[0],e.n[1]),o=big?.35:4.3,y=big?v.top-2.9:v.g+4.65;if(big)board(Q,'GARAGE '+v.n,BLUE,e.x+e.n[0]*o,y,e.z+e.n[1]*o,ry,9,2.3);else if(free(e,w,v.g,6.4)){board(Q,v.sign,BLUE,e.x+e.n[0]*o,y,e.z+e.n[1]*o,ry,5.2,1.3);board(Q,v.sub,BLUE,e.x+e.n[0]*o,y-1.25,e.z+e.n[1]*o,ry,5.2,1.2)}})}
   if(kind==='gantry'){const [a,b,t]=v,l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,y=Math.max(lvl(...a),lvl(...b));g.frame(...a,ux,uz,-uz,ux);for(const u of[0,l])g.box(u-.22,u+.22,Math.min(lvl(...a),lvl(...b))-1,y+8.6,-.22,.22,0x9da2a4,0,'');for(const h of[7,8.4])g.box(0,l,y+h,y+h+.18,-.12,.12,0x9da2a4,0,'');g.world();const s=(a[0]+7010)*-uz+(a[1]-8350)*ux>0?1:-1;t.forEach((n,k)=>{const f=(k+.5)/2;for(const e of[s])board(Q,n,BLUE,a[0]+ux*l*f-uz*e*.3,y+6.3,a[1]+uz*l*f+ux*e*.3,Math.atan2(-uz*e,ux*e),l*.42,l*.105)})}
   if(kind==='sock'){const [x,z]=v,y=lvl(x,z);g.bar([x,y,z],[x,y+6,z],.09,0xe8e8e4);g.frame(x,z,.97,.24,-.24,.97);tube(g,[[.1,.45,.45,y+5.8],[1.2,.4,.4,y+5.75],[2.4,.32,.32,y+5.6],[3.6,.22,.22,y+5.35]],8,u=>u>1.2&&u<2.4?0xf3f1ea:0xe8662a);g.world()}
   yield
  }
  if(g.p.length)grp.add(yield*g.slowMesh('Airport equipment'));
  if(Q.i.length){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(Q.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(Q.n,3));b.setAttribute('uv',new T.Float32BufferAttribute(Q.u,2));b.setIndex(Q.i);const m=new T.Mesh(b,atlasMat());m.name='Airport signs';grp.add(m)}
  root.add(grp)
 }
 /* ==== lights: small in daylight, bright at night ==== */
 function lamps(){
  const P=[],K=[];for(const [x,z,c,h] of lights){P.push(x,(lvlSafe(x,z)??3)+h,z);const q=C(c);K.push(q.r,q.g,q.b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,uniforms:{night:U.night},
   vertexShader:'varying vec3 c;varying float a;uniform float night;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp(mix(190.,620.,night)/d,1.6,mix(9.,26.,night));a=mix(.4,1.,night)*exp(-d*d*mix(1.6e-6,2.5e-7,night));}',
   fragmentShader:'varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*5.);if(k*a<.01)discard;gl_FragColor=vec4(c*k*a*1.6,k*a);}'});
  const o=new T.Points(g,m);o.name='Airfield lights';o.frustumCulled=false;return o
 }
 // The terrain loads by page, so heights of far lamps are filled in as it arrives
 const lvlSafe=(x,z)=>Survey.at?.(x,z)?Rebuild.surface(x,z):null;
 let points,lampAt='';
 function setLamps(p){const k=Math.floor(p.x/512)+'_'+Math.floor(p.z/512);if(points&&k===lampAt&&!setLamps.again)return;lampAt=k;if(!points)root.add(points=lamps());const a=points.geometry.attributes.position;let miss=0;lights.forEach(([x,z,,h],i)=>{const y=lvlSafe(x,z);if(y!==null)a.setY(i,y+h);else if(Math.hypot(x-p.x,z-p.z)<700)miss++});a.needsUpdate=true;setLamps.again=miss&&(setLamps.n=(setLamps.n||0)+1)<40}
 /* ==== two aircraft on the move: one landing on 27R, one leaving from 27L ==== */
 const movers=[];
 function traffic(){
  if(!movers.length)for(const [t,l] of[['a321','silver'],['b738','blue']]){const m=new T.Mesh(planeMesh(t,l,0),Mason.material());m.rotation.order='YXZ';m.castShadow=true;m.name='Aircraft in flight';root.add(m);movers.push(m)}
  const now=Date.now()/1000,place=(m,r,s,h,pitch)=>{const [,A,B]=D.run.find(q=>q[0]===r),L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(A[0]-B[0])/L,uz=(A[1]-B[1])/L,x=B[0]+ux*s,z=B[1]+uz*s;m.position.set(x,(lvlSafe(clamp(x,A[0],B[0]),clamp(z,Math.min(A[1],B[1]),Math.max(A[1],B[1])))??3)+h,z);m.rotation.y=Math.atan2(uz,-ux);m.rotation.z=pitch;m.visible=true};
  // every two minutes, by the clock, so everyone sees the same one
  {const t=now%120,v=70,td=320;if(t<75){const flare=(td+3800)/v;let s,h,p;if(t<flare){s=-3800+v*t;const d=td-s;h=Math.max(0,d*.0524-(d<260?0:0));p=d<260?-.06:-.035}else{const q=t-flare,a=2.1,e=Math.min(q,(v-8)/a);s=td+v*e-a*e*e/2+(q-e)*8;h=0;p=Math.max(-.06+.02*q,0)*-1*(q<3)}place(movers[0],'09L/27R',s,h,p)}else movers[0].visible=false}
  {const t=(now+55)%120;if(t<70){const a=2.3,vr=76,tr=vr/a;let s,h=0,p=0;if(t<tr)s=60+a*t*t/2;else{const q=t-tr;s=60+vr*tr/2+vr*q+.4*q*q;h=Math.max(0,q-2)**1.35*2.2;p=-Math.min(.22,q*.07)}place(movers[1],'09R/27L',s,h,p)}else movers[1].visible=false}
 }
 let job;
 function stream(p,all){
  if(!ready||!W.scene)return;if(!root){root=new T.Group();root.name='Airport';W.city.add(root)}
  const off=Math.max(BOX[0]-p.x,p.x-BOX[2],BOX[1]-p.z,p.z-BOX[3]);root.visible=off<2500;if(off>900&&!live.size)return;
  if(off<900){setLamps(p);traffic()}
  for(const [k,c] of live)if(Math.hypot(c.x-p.x,c.z-p.z)>680){if(job?.c===c)job=null;c.grp?.removeFromParent();c.grp?.traverse(o=>{if(o.name!=='Aircraft'&&o.isMesh&&o.geometry!==carGeo)o.geometry.dispose()});c.col?.forEach(rmCol);live.delete(k)}
  const t0=performance.now();
  do{
   if(!job){let best=null;for(const [k,c] of plan){const d=Math.hypot(c.x-p.x,c.z-p.z);if(d<560&&!live.has(k)&&Survey.at(c.x,c.z)&&(!best||d<best[0]))best=[d,k,c]}if(!best)break;live.set(best[1],best[2]);job={c:best[2],it:cell(best[2])}}
   if(job.it.next().done)job=null
  }while(all||performance.now()-t0<3.5);
  for(const c of live.values())for(const m of c.planes||[]){const d=Math.hypot(m.position.x-p.x,m.position.z-p.z,(p.y||0)-m.position.y),want=d<(m.userData.lod?120:150)?0:1;if(want!==m.userData.lod){m.userData.lod=want;m.geometry=planeMesh(...m.userData.look,want)}}
 }
 /* ==== where to stand: ?airport=departures and so on ==== */
 const STARTS={departures:['Airport · Departures',-6905,8468,0,1.32],arrivals:['Airport · Arrivals',-6880,8411,0,1.32],apron:['Airport · Apron',-6740,8640,0,2.4],runway:['Airport · Runway 27R',-5110,8578.2,0,1.317],west:['Airport · Terminal A-West',-7330,8700,0,.1]};
 /* ==== hooks ==== */
 const wrap=(o,k,fn)=>{const f=o[k];o[k]=function(...a){return fn.call(this,f,a)}};
 if(!params.has('noairport')){
  wrap(Rails,'load',async function(f,a){const r=await f.apply(this,a);await load();return r});
  wrap(Rails,'footprints',function(f,a){const r=f.apply(this,a);footprints(...a);return r});
  wrap(Rails,'stream',function(f,a){const r=f.apply(this,a);stream(...a);return r});
  wrap(Survey,'build',function(f,a){const r=f.apply(this,a);markings(...a);return r});
  wrap(OuterLandmarks,'lift',function(f,a){return lift(a[0])||f.apply(this,a)});
  Landmarks.phl=phl;
  wrap(Rebuild,'boot',async function(f,a){const r=await f.apply(this,a),s=ready&&STARTS[params.get('airport')];if(s)await Rebuild.start(0,s);return r})
 }
 return {ground,cls,stream,STARTS,planeMesh,TYPE,LOOK,get data(){return D},get live(){return live},get ready(){return ready},get root(){return root}}
})();
