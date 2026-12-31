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
 // Scanned roofs that stand over a road, and links that cross the tracks or a road
 const SHELTER=[[-6787,8434],[-6935,8480],[-6668,8397],[-6839,8333],[-7172,8450]],LINK=[[-7209,8507],[-7171.5,8545.5],[-7195,8478]];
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
   for(const s of D.b){const at=L=>L.some(([x,z])=>Math.hypot(s.x-x,s.z-z)<9);
    if(s.s==='rest'&&at(SHELTER)){s.s='shelter';s.y=s.top-1-s.g}
    else if(s.s==='conc'&&at(LINK)){s.s='bridge';s.y=s.top>13?6.5:5.3}
    else if(s.y&&!s.e&&s.s!=='garage'){s.s='bridge';if(s.top>16)s.y=6.5}}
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
  // garage floors are concrete; the survey only saw the roof
  for(const s of D.b)if(s.s==='garage'&&Math.abs(s.x-i*128-64)<230&&Math.abs(s.z-j*128-64)<230)for(let y=0,n=0;y<256;y++)for(let x=0;x<256;x++,n++)if((q[n]>9&&q[n]<29||!q[n])&&!(out&&out[n]!==q[n])&&inside(s.r[0],i*128+(x+.5)/2,j*128+(y+.5)/2)){out??=q.slice();out[n]=31}
  return out||q
 }
 /* ---- the city's plain blocks give way to the real buildings ---- */
 const inside=(ring,x,z)=>{let hit=false;for(let n=0,m=ring.length-1;n<ring.length;m=n++){const [a,b]=ring[n],[c,d]=ring[m];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}return hit};
 function footprints(E,t){
  if(!ready||!t||!E?.b||!near(t.i,t.j)||E.phl)return;E.phl=true;
  E.b=E.b.filter(b=>{
   if(b[3]===9030)return false;const R=b[1][0];let x=0,z=0;for(const p of R){x+=p[0]/R.length;z+=p[1]/R.length}
   return !D.b.some(s=>Math.abs(s.x-x)<260&&Math.abs(s.z-z)<260&&(inside(s.r[0],x,z)||inside(R,s.x,s.z)||R.filter(p=>inside(s.r[0],p[0]*.9+x*.1,p[1]*.9+z*.1)).length>R.length*.4))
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
 // a lamp may show a second colour, or none, to whoever stands on the far side of it: seen from the (dx,dz) side it is c
 const lights=[],WARM=0xfff4dc,GREEN=0x35ff66,STOP=0xff3a28,AMBER=0xffb040;const lamp=(x,z,c,h=.35,back=c,dx=0,dz=0)=>lights.push([x,z,c,h,back,dx,dz]);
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
    const n=w>50?8:6;for(let k=0;k<n;k++)for(const o of[-1,1])bar(6,51.7,o*(2.63+k*3.5),1.75);stroke([P(1.5,-w/2+.8),P(1.5,w/2-.8)],3,WHITE);const ix=end?-ux:ux,iz=end?-uz:uz;
    // letter first, then the number, as a pilot reads them
    const rows=/[LR]/.test(name)?[name.at(-1),name.slice(0,-1)]:[name];rows.forEach((text,r)=>[...text].forEach((ch,k)=>{const x0=(k-(text.length-1)/2)*9-3;for(const g of DIGIT[ch])stroke(g.map(([u,v])=>P(60+r*25+v*17.5,x0+u*6)),1.6,WHITE)}));
    for(const o of[-1,1]){bar(311,356.7,o*(w>50?16:13.5),w>50?9.1:6.1);if(L>1700)for(const [s,c] of[[152.4,3],[457.2,2],[609.6,2],[762,1],[914.4,1]])for(let k=0;k<c;k++)bar(s,s+22.9,o*(11+k*3.3),1.83)}
    for(let o=-w/2;o<=w/2;o+=3){const [x,z]=P(-1,o);lamp(x,z,STOP,.35,GREEN,ix,iz)}
    for(let k=0;k<4;k++){const [x,z]=P(320,-w/2-15-k*9);lamp(x,z,0,.8,k>1?0xffffff:STOP,ix,iz)}
    D.windsock??=[];D.windsock.push(P(330,w/2+45))
   });
   for(let s=0;s<=L;s+=60.96)for(const o of[-1,1]){const [x,z]=at(s,o*(w/2+2));const e=s<610?1:s>L-610?-1:0;lamp(x,z,e?AMBER:WARM,.35,WARM,ux*e,uz*e)}
   if(L>2500)for(let s=15,k=0;s<L;s+=30.48,k++){const [x,z]=at(s,.6),e=s<L/2?1:-1,d=Math.min(s,L-s);lamp(x,z,d<305||d<915&&k%2?STOP:0xffffff,.2,0xffffff,ux*e,uz*e)}
   // Holding positions, 76 m from the centreline, where a taxiway comes in
   for(const o of[-76,76])for(const [name,lane,p] of D.taxi)for(let k=1;k<p.length;k++){
    const t=cross(p[k-1],p[k],at(-30,o),at(L+30,o));if(t===null)continue;
    const [a,b]=p[k-1],[c,d]=p[k],l=Math.hypot(c-a,d-b),vx=(c-a)/l,vz=(d-b)/l,x=a+(c-a)*t,z=b+(d-b)*t;if(Math.abs(vx*ux+vz*uz)>.8||holds.some(h=>Math.hypot(h.x-x,h.z-z)<25))continue;
    let s=(-(vx*uz)+vz*ux)*o>0?1:-1;holds.push({x,z,ref,name,vx:vx*s,vz:vz*s});       // s: along the taxiway, away from the runway
    for(const [q,dash] of[[0,1],[.6,1],[1.2,0],[1.8,0]]){const m=v=>[x+vx*s*q-vz*v,z+vz*s*q+vx*v],end=e=>{let v=6;while(v<32&&cls(...m(e*(v+1)))>1)v++;return m(e*v)};stroke([end(-1),end(1)],.3,YELLOW,dash?[.9,.9]:null)}
   }
  }
  // the yellow line stops short of the big numbers
  const onNumber=(x,z)=>D.run.some(([,A,B,w])=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L,s=(x-A[0])*ux+(z-A[1])*uz;return Math.abs((z-A[1])*ux-(x-A[0])*uz)<w/2&&Math.min(s,L-s)>-1&&Math.min(s,L-s)<108});
  for(const [,lane,p] of D.taxi){
   let run=[];const flush=()=>{if(run.length>1)stroke(run,.3,YELLOW,lane?[8,2]:null);run=[]};
   for(let k=0;k<p.length;k++){const q=p[k-1]||p[k],l=Math.hypot(p[k][0]-q[0],p[k][1]-q[1]),n=Math.max(1,Math.ceil(l/4));let last=null,cut=false;
    for(let i=1;i<=n;i++){const v=[q[0]+(p[k][0]-q[0])*i/n,q[1]+(p[k][1]-q[1])*i/n];if(onNumber(...v)){if(last)run.push(last);flush();last=null;cut=true}else{if(cut&&!run.length)run.push(v);last=v;cut=false}}
    if(last&&run.at(-1)!==last)run.push(last)}
   flush()
  }
  for(const p of D.stop){const L=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),[tip,end]=D.run.some(r=>Math.hypot(r[1][0]-p[0][0],r[1][1]-p[0][1])<3||Math.hypot(r[2][0]-p[0][0],r[2][1]-p[0][1])<3)?[p[0],p[1]]:[p[1],p[0]],ux=(end[0]-tip[0])/L,uz=(end[1]-tip[1])/L,m=(s,o)=>[tip[0]+ux*s-uz*o,tip[1]+uz*s+ux*o];
   for(let s=6;s<L-4;s+=22){const arm=e=>{let q=3;while(q<20&&cls(...m(s+q+1.5,e*(q+1.5)))>1)q++;return m(s+q,e*q)};stroke([arm(-1),m(s,0),arm(1)],1,YELLOW)}}
  for(const [ref,p] of D.stand){stroke(p,.25,YELLOW);const e=p.at(-1),f=p.at(-2),l=Math.hypot(e[0]-f[0],e[1]-f[1])||1,ux=(e[0]-f[0])/l,uz=(e[1]-f[1])/l;stroke([[e[0]-uz*1.6,e[1]+ux*1.6],[e[0]+uz*1.6,e[1]-ux*1.6]],.3,YELLOW)}
  // Safety lines round every parked aircraft
  for(const [t,x,z,h] of D.plane){const [L,s]=TYPE[t],c=Math.cos(h),q=Math.sin(h),m=(u,v)=>[x+u*c-v*q,z+u*q+v*c];stroke([m(-4,-5),m(L*.3,-s/2-3),m(L*.75,-s/2-3),m(L*.75,s/2+3),m(L*.3,s/2+3),m(-4,5),m(-4,-5)],.15,'#c23b2c')}
  // Taxiway edge lights where the pavement ends
  for(const [,lane,p] of D.taxi)if(!lane)for(let k=1;k<p.length;k++){
   const [a,b]=p[k-1],[c,d]=p[k],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/32));if(l<9)continue;
   for(let i=0;i<n;i++)for(const s of[-1,1]){const f=(i+.5)/n,x=a+(c-a)*f,z=b+(d-b)*f;for(let o=8;o<32;o++){const X=x-(d-b)/l*s*o,Z=z+(c-a)/l*s*o;if(cls(X,Z)===1){lamp(X+(d-b)/l*s,Z-(c-a)/l*s,0x3a6bff);break}}}
  }
  for(const [x,z] of D.nav.txc||[])lamp(x,z,0x35ff66,.2);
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
 const PRE=0xc9c2b2,DARK=0x8d887c,STEEL=0xdfe3e4,GLASS=0x6d8a96,FRAME=0x4a5054,CONC=0xc6b594,SKIN=0xc4c5c3,BRONZE=0x1b1a1b,ROOF=0x9da09f;
 const road=(x,z)=>GroundCover.at(x,z)==='road';
 const footing=(s,e)=>clamp(lvlSafe(e.x+e.n[0]*1.5,e.z+e.n[1]*1.5)??s.g,s.g,s.b);      // ground just outside one wall
 const area=R=>Math.abs(T.ShapeUtils.area(R.map(p=>new T.Vector2(...p))));
 /* garage: the first deck clears the highest ground, the rest are even up to the measured roof */
 const levels=s=>s.lv??=(()=>{const lo=s.b+3.6,n=Math.max(1,Math.round((s.top-lo)/3.1));return Array.from({length:n+1},(_,k)=>lo+(s.top-lo)*k/n)})();
 // roof parts the scan saw: more decks, stair and lift towers, or only parked cars
 const parts=s=>s.pt??=(()=>{const up=(s.t||[]).filter(([R])=>area(R)>1500),mid=R=>[0,1].map(k=>R.reduce((a,p)=>a+p[k],0)/R.length);return {up,core:(s.t||[]).filter(([R,top])=>{const a=area(R),m=mid(R);return a>=34&&a<=1500&&top-Math.max(s.top,...up.filter(u=>inside(u[0],...m)).map(u=>u[1]))>2.2})}})();
 const edge=(g,w,h)=>{g.box(0,w,h-.5,h+.95,-.22,0,CONC,0,'');if(!g.lod&&w>4)g.box(0,w,h+.95,h+1.02,-.25,.04,0x9d988c)};
 const CEILING=new T.Color(1.15,1.1,1),TUBE=new T.Color(3.4,3.3,3);
 const posts=s=>{const F=axes(s),P=[];for(let u=1.675;u<F.L;u+=7.95)for(let d=6.8;d<F.W;d+=17){const x=F.f[0]+u*F.f[2]+d*F.f[4],z=F.f[1]+u*F.f[3]+d*F.f[5];if(inside(s.r[0],x,z)&&!parts(s).core.some(([R])=>inside(R,x,z)))P.push([u,d,x,z,road(x,z)])}return [F,P]};
 function* garage(g,s,y){
  const L=levels(s),{up,core}=parts(s);
  L.forEach((h,k)=>{if(k<L.length-1)slab(g,s.r,h,0x9a958a);slab(g,s.r,h-.35,CEILING,-1)});yield;
  up.forEach(([R,top])=>{rings(g,{r:[R],turn:T.ShapeUtils.area(R.map(p=>new T.Vector2(...p)))>0?1:-1},w=>{edge(g,w,top);const n=Math.max(1,Math.round(w/8.6));if(w>3)for(let i=0;i<=n;i++){const u=.36+(w-.72)*i/n;g.box(u-.3,u+.3,top-3.4,top,-.5,-.02,0xb9a987,0,'')}});slab(g,[R],top+.02,0x9f9b92);slab(g,[R],top-.35,CEILING,-1)});yield;
  for(const [R,top] of core){
   const on=R.some(p=>road(...p)),q={r:[R],turn:T.ShapeUtils.area(R.map(p=>new T.Vector2(...p)))>0?1:-1};let wide=0;R.forEach((p,i)=>{const n=R[(i+1)%R.length];wide=Math.max(wide,Math.hypot(n[0]-p[0],n[1]-p[1]))});
   rings(g,q,(w,e)=>{const Y=footing(s,e),b=on?s.top-.2:y-1;g.face(0,w,b,top,0,0xcfc9bb);if(!g.lod)g.box(0,w,top-.35,top+.3,0,.15,0x8f8a7e);
    if(w>wide-.3){g.face(w/2-1,w/2+1,on?s.top+1.2:Y+3.4,top-.9,.05,GLASS,S.glazed,[[0,0],[2,0],[2,(top-Y-4.3)/3.1],[0,(top-Y-4.3)/3.1]]);if(!on)door(g,w/2,Y,2.4)}});
   slab(g,[R],top,0x928f88)
  }
  yield;if(g.lod)return;
  const [F,P]=posts(s),has=new Set(P.map(p=>p[0].toFixed(1)+'_'+p[1])),h=L[0]-.35;g.frame(...F.f);
  for(const [u,d,,,on] of P){
   g.box(u-.3,u+.3,on?h-.6:y-1,s.top-.3,d-.36,d+.36,0xb5b0a4,0,'tu');if(!on)g.box(u-.33,u+.33,y-1,s.b+1,d-.39,d+.39,0xd8a92a,0,'u');
   if(has.has((u+7.95).toFixed(1)+'_'+d))g.box(u,u+7.95,h-.45,h,d-.2,d+.2,0xc9c4b7,0,'tlr')
  }
  yield;
  // light tubes over the aisles, brightest where you can walk; upstairs only near the edge
  for(let k=0;k<L.length;k++)for(let u=5.65,i=0;u<F.L;u+=7.95,i++)for(let d=-1.7;d<F.W;d+=8.5){
   const [x,z]=g.at(u,d),In=o=>inside(s.r[0],...g.at(u+o[0],d+o[1]));if(!inside(s.r[0],x,z)||![[2,0],[-2,0],[0,1],[0,-1]].every(In)||k&&(i%2||[[13,0],[-13,0],[0,13],[0,-13]].every(In)))continue;
   const v=L[k]-.42;g.poly([[u-1.3,v,d-.14],[u+1.3,v,d-.14],[u+1.3,v,d+.14],[u-1.3,v,d+.14]],[0,-1,0],TUBE,S.glass,[[.2,0],[.2,0],[.2,0],[.2,0]])
  }
  g.world()
 }
 /* skylights and air units on the big flat roofs */
 function roofkit(g,s){
  const F=axes(s),y=s.top-.1,big=/ups|fedex|cargo/.test(s.s),du=big?16:9,dd=big?11:8,T_=(s.t||[]).map(t=>t[0]);g.frame(...F.f);
  for(let u=du/2,i=0;u<F.L;u+=du,i++)for(let d=dd/2,j=0;d<F.W;d+=dd,j++){
   if(![[4,0],[-4,0],[0,3.4],[0,-3.4]].every(([a,b])=>{const p=g.at(u+a,d+b);return inside(s.r[0],...p)&&!T_.some(R=>inside(R,...p))}))continue;
   const r=hash2(i+s.top|0,j*7+i);if(big&&r>.16)g.box(u-2.4,u+2.4,y,y+.28,d-.7,d+.7,0xa9c0c6,0,g.lod?'blrfu':'u');
   else if(r<.45){const w=1.2+r*2;g.box(u-w,u+w,y,y+1.7,d-1.1,d+1.1,0xb9bcb8,g.lod?0:S.siding,'u');if(!g.lod){g.box(u-w+.3,u-w+1.5,y+1.7,y+1.95,d-.6,d+.6,0x55595c,0,'u');g.box(u+w,u+w+1.6,y+.2,y+.8,d-.35,d+.35,0x9fa3a0,0,'u')}}
  }
  g.world()
 }
 /* hangars as plain sheds, sizes read off the scan: centre, frame, then
    [u0,u1,v0,v1, eave, ridge, 0 flat | 1 ridge along v | 2 ridge along u | 3 one slope, big doors at C (v0), D (v1) or B (u1)] */
 const SHED=[
  [-8580.9,8801.7,[-8502.2,8789,-.6472,.7623],[[15,107.7,1.4,86,29.6,36.6,3,'C'],[107.7,122.6,3.2,56,10,0,0],[0,107.9,86,102,14,0,0],[0,15,74,86,9.2,0,0]]],
  [-6145.2,9586.1,[-6085,9605.5,-.9614,.2753],[[0,44.5,9,60.5,13.9,16.1,1,'D'],[0,42.6,0,9,11.2,0,0],[48.8,93,14,60.5,13.6,16,1,'D'],[93,109.4,18,55.6,7.6,0,0],[57.1,101.3,8.8,14,7.3,0,0],[44.5,48.8,55.5,60.5,5.6,0,0]]],
  [-6039.6,9562.5,[-5974.5,9579.1,-.9671,.2545],[[14,56.2,12.6,61.6,13.6,15.9,1,'D'],[0,14,30.4,61.6,8,0,0],[8.3,14,12.6,30.4,8,0,0],[65.6,110.4,17.8,61.6,13.5,16.1,1,'D'],[70.7,110.4,7.5,17.8,11.4,0,0],[70.7,104,0,7.5,7.8,0,0],[56.2,65.6,35.8,61.6,6.9,0,0]]],
  [-5439.9,7896.6,[-5482.1,7872.8,.9688,-.248],[[6.5,55.1,24,63.2,13.7,16,1,'D'],[55.1,60.4,53.1,63.2,11.6,0,0],[0,6.5,58.9,63.2,5.2,0,0],[6.5,55.1,8.8,24,7.8,0,0],[10.5,55.1,0,8.8,5.4,0,0]]],
  [-5313.9,7833.1,[-5305.9,7796.8,.5119,.859],[[12,54.3,0,50.9,13.7,15.9,2,'B'],[0,12,0,50.9,6.9,0,0]]]];
 const shedOf=s=>s.s==='hangar'&&SHED.find(k=>Math.hypot(k[0]-s.x,k[1]-s.z)<12);
 function shed(g,s,[,,[ox,oz,ux,uz],L]){
  const Y=s.g,red=s.x>-6250&&s.x<-5950,skin=red?0xe0ddd0:0xd5d8d8,trim=red?0x74403b:0x5d7288;  // the pair by the control tower: cream with dark red
  for(const [a,b,c,d,h,H,m,dr] of L){
   const top=H||h,P=m===3?[[0,h],[1,H]]:m?[[0,h],[.25,h+(H-h)*.6],[.5,H],[.75,h+(H-h)*.6],[1,h]]:[[0,h],[1,h]],U=m===1;
   g.frame(ox,oz,ux,uz,-uz,ux);
   for(let k=1;k<P.length;k++){const [p,y]=P[k-1],[q,z]=P[k],A=U?a+(b-a)*p:c+(d-c)*p,B=U?a+(b-a)*q:c+(d-c)*q;
    const face=(l,t0,t1,e0,e1,col)=>{const f=t=>y+(z-y)*t+l,w=t=>A+(B-A)*t;g.poly(U?[[w(t0),f(t0),e0],[w(t1),f(t1),e0],[w(t1),f(t1),e1],[w(t0),f(t0),e1]]:[[e0,f(t0),w(t0)],[e0,f(t1),w(t1)],[e1,f(t1),w(t1)],[e1,f(t0),w(t0)]],U?[y-z,B-A,0]:[0,B-A,y-z],col,col===0xc6cbcc?S.metal:0,U?[[e0,0],[e0,1],[e1,1],[e1,0]]:[[e0,0],[e0,1],[e1,1],[e1,0]])};
    const lo=U?c:a,hi=U?d:b;face(0,0,1,lo-.25,hi+.25,m?0xc6cbcc:0xb4b6b2);
    if(m)for(let e=lo+8;e<hi-5;e+=12)for(const [i,j] of m===3?[[.2,.3],[.45,.55],[.7,.8]]:[[.3,.7]])face(.07,i,j,e,e+1.4,0xa9c0c6)}
   if(U)g.box((a+b)/2-.5,(a+b)/2+.5,H-.1,H+.5,c+3,d-3,0xaeb3b4,0,'u');if(m===2)g.box(a+3,b-3,H-.1,H+.5,(c+d)/2-.5,(c+d)/2+.5,0xaeb3b4,0,'u');
   if(!m&&!g.lod)for(let u=a+4;u<b-3;u+=11)g.box(u-1.1,u+1.1,h,h+1.2,(c+d)/2-.8,(c+d)/2+.8,0xb9bcb8,S.siding,'u');
   for(const [id,p,q,N] of[['C',[a,c],[b,c],-1],['D',[a,d],[b,d],1],['A',[a,c],[a,d],-1],['B',[b,c],[b,d],1]]){
    const end=id==='C'||id==='D',w=end?b-a:d-c,X=ox+ux*p[0]-uz*p[1],Z=oz+uz*p[0]+ux*p[1];end?g.frame(X,Z,ux,uz,-uz*N,ux*N):g.frame(X,Z,-uz,ux,ux*N,uz*N);
    const R=end===U?P:P.length<3&&m!==3?P:m===3&&end?(id==='C'?[[0,h],[1,h]]:[[0,H],[1,H]]):[[0,h],[1,h]],E=Math.min(...R.map(r=>r[1]));
    for(let k=1;k<R.length;k++){const [t,y]=R[k-1],[v,z]=R[k];g.poly([[w*t,Y-1,0],[w*v,Y-1,0],[w*v,z,0],[w*t,y,0]],[0,0,1],skin,S.metal);g.poly([[w*t,y-.7,.12],[w*v,z-.7,.12],[w*v,z+.12,.12],[w*t,y+.12,.12]],[0,0,1],trim,0)}
    g.face(0,w,Y-1,Y+1.1,.03,0x9b978d);
    if(id===dr){                                                // leaves that slide past each other
     const n=Math.max(4,Math.round((w-5)/8.5)),W_=(w-5)/n,t=E-1.7;g.box(1.6,w-1.6,t,t+.8,.03,.95,0x7f878b);for(const u of[1.7,w-2.5])g.box(u,u+.8,Y-1,t,.03,.95,0x7f878b);
     for(let k=0;k<n;k++){const u=2.5+k*W_,o=k%2?.7:.4;g.box(u,u+W_,Y-.4,t,.04,o,red?k%2?0xe3e0d2:0xd6d3c5:k%2?0xdfe4e6:0xcfd6d9,S.siding);g.face(u+(red?1.4:.5),u+W_-(red?1.4:.5),red?Y+1.5:t-3.4,red?Y+2.6:t-1.2,o+.02,0x5b7480,S.panes,[[0,0],[5,0],[5,red?1:2],[0,red?1:2]]);if(!g.lod){g.face(u,u+W_,Y+.1,Y+.7,o+.02,0xd9b02f);g.box(u-.05,u+.05,Y-.4,t,o-.3,o+.03,0x7f878b);if(k===1||k===n-2)g.face(u+.8,u+1.75,Y-.3,Y+2.05,o+.03,0x4d5a63)}}
    }else if(m&&E>12)band(g,w,E-3.2,E-1.9,.05,skin,S.ribbon,2.4,1.3);
    else if(!m&&w>7){band(g,w-1.6,Y+1.3,Y+2.9,.05,skin,S.ribbon,1.8,1.6);if(h>10)band(g,w-1.6,Y+5.2,Y+6.8,.05,skin,S.ribbon,1.8,1.6);if(w>12)door(g,w*.35,Y,2.2)}
   }
  }
  g.world()
 }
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
 const TERM=[['A',-7160,8560],['A',-7330,8610],['B',-6890,8480],['C',-6700,8440],['D',-6570,8340],['E',-6480,8230],['F',-6500,7990]];
 const letter=(x,z)=>TERM.reduce((a,t)=>Math.hypot(t[1]-x,t[2]-z)<Math.hypot(a[1]-x,a[2]-z)?t:a)[0];
 /* ---- the public side ---- */
 const isRoad=(x,z)=>/road|drive|lot|yard|stall/.test(GroundCover.at(x,z)||'');
 const taken=(x,z,s)=>D.b.some(o=>o!==s&&(!o.y||o.s==='garage')&&Math.abs(o.x-x)<300&&Math.abs(o.z-z)<300&&inside(o.r[0],x,z));
 const sheltered=(x,z)=>D.b.some(o=>o.s==='shelter'&&inside(o.r[0],x,z));
 const kerb=(g,u,max=9)=>{for(let d=.6;d<max;d+=.4)if(isRoad(...g.at(u,d)))return d;return 0};      // 0: no road within reach
 const track=(x,z)=>Rails.seek(x,z,2.4)||Rails.seek(x,z,.9);
 const railBy=(x,z)=>[[0,0],[2.2,0],[-2.2,0],[0,2.2],[0,-2.2]].some(([a,b])=>track(x+a,z+b));
 // the walk at a wall's own foot: the outlines' lowest ground can be metres lower
 const foot=(g,s,w)=>{const v=[.1,.5,.9].map(f=>Rebuild.surface(...g.at(w*f,1))).sort((a,b)=>a-b)[1];return clamp(v,s.g-.4,s.b+.5)};
 function front(g,s,w,e,y){
  const W3=[.2,.5,.8].map(f=>kerb(g,w*f)),L=W3.filter(Boolean),walk=L.length?Math.min(...L):0,hid=[.2,.5,.8].filter(f=>taken(...g.at(w*f,1.5),s)).length>1;
  let roof=w>6&&!hid&&!sheltered(...g.at(w/2,1.8))?(walk?Math.min(4.2,Math.max(1.6,walk+.5)):4.2):0;if(roof&&(!free(e,w,y,roof+1.2)||[.05,.5,.95].some(f=>taken(...g.at(w*f,roof),s))))roof=0;
  return {walk,hid,roof}
 }
 const door=(g,m,y,h=2.6)=>{g.face(m-1.5,m+1.5,y-.3,y+h,.09,0x1f3440);if(g.lod)return;for(const u of[-1.55,-.03,1.49])g.box(m+u,m+u+.07,y-.3,y+h,.05,.16,0xb8bec0);g.box(m-1.6,m+1.6,y+h,y+h+.14,.05,.2,0xb8bec0);g.box(m-1.3,m+1.3,y+h+.2,y+h+.5,.05,.14,0x173a6b)};
 const DOORS=w=>{const L=[];if(w>5)for(let u=Math.min(5,w/2);u<w-2;u+=14)L.push(u);return L};
 function curb(g,s,w,e,y,hall){                        // where cars pull up: glass, doors, canopy. Posts and benches: life()
  const F=front(g,s,w,e,y);if(F.hid)return;
  const top=Math.min(s.top-.9,y+4.4);band(g,w,y-.5,top,.05,/D\/E t/.test(s.n)?0x6c9c86:GLASS,S.glazed,1.5,2.2);  // D/E's entries have green glass (Airport Industry News)
  for(const u of DOORS(w))door(g,u,Rebuild.surface(...g.at(u,.8)));
  if(F.roof){const c=top-.5,r=F.roof;g.box(0,w,c,c+.62,0,r,hall?STEEL:0xd8d2c4,0,'b');g.box(0,w,c+.14,c+.42,r-.02,r+.03,hall?0x35557a:0x5d4a3a,0,'b');
   if(!g.lod)for(let u=3;u<w-1;u+=9)g.box(u+2,u+4.6,c-.06,c,r*.4,r*.4+.3,0xfff3cf,S.glass,'t')}
 }
 // precast panels with open joints between them
 const precast=(g,w,y0,y1,col)=>{g.face(0,w,y0,y1,0,col,S.plain);if(g.lod||w<3)return;const n=Math.round(w/4);for(let i=1;i<n;i++)g.face(i*w/n-.025,i*w/n+.025,y0,y1,.012,0x857f72);for(let h=y0+5.4;h<y1-1;h+=4)g.face(0,w,h-.02,h+.02,.012,0x857f72)};
 const WALL={
  conc(g,s,w,e,y,sd){
   // light grey ribbed panels, single dark windows with wall between them, open bays under: the airport's own photos
   if(land(e))return this.ticket(g,s,w,e,y,sd);const f=Math.min(y+4.1,s.top-1.2);g.face(0,w,y-1,s.top,0,SKIN,S.metal);
   const n=Math.floor(w/9.5),lo=f+.7,hi=Math.min(s.top-1,lo+3);
   for(let i=0;i<n;i++){
    const m=(i+.5)*w/n,q=hash2(i,sd),t=hash2(i,sd+31);
    if(q<.55){const h=q<.42?3.5:4.2;g.face(m-h,m+h,y-.4,f-.6,.03,0x25272a);if(!g.lod){g.box(m-h,m+h,f-.6,f-.35,0,.12,0x9b9d9b,0,'b');if(q<.42)g.box(m-.2,m+.2,y-.4,f-.6,0,.2,0x9b9d9b);g.box(m-.3,m+.3,f-.95,f-.75,.02,.2,0xffc46a,S.glass)}}
    else if(!g.lod&&q<.75)g.face(m-.5,m+.5,y-.4,y+2.1,.04,0x5c6f7c);
    if(t<.8&&hi>lo+.8){const h=t<.3?1.7:t<.6?2.6:3.4;if(!g.lod)g.box(m-h-.12,m+h+.12,lo-.12,hi+.12,0,.05,0x8f9290,0,'');g.face(m-h,m+h,lo,hi,.07,BRONZE,S.glazed,[[0,0],[h>2?3:2,0],[h>2?3:2,1],[0,1]])}
   }
   if(!g.lod&&w>40)for(let u=20;u<w-10;u+=46){g.bar([u,s.top,-1],[u,s.top+8,-1],.09,0x8b9092);g.box(u-.9,u+.9,s.top+8,s.top+8.15,-1.1,-.9,0x8b9092,0,'u');for(const o of[-.8,.8])g.box(u+o-.3,u+o+.3,s.top+7.7,s.top+8.05,-.9,-.4,0xffe2a8,S.glass,'u')}
   g.box(0,w,s.top-.5,s.top+.3,0,.12,0xd3d5d3,0,'b')
  },
  concf(g,s,w,e,y,sd){WALL.conc.call(WALL,g,s,w,e,y,sd);g.box(0,w,s.top-.05,s.top+.3,0,.2,0x35557a,0,'b')},
  ticket(g,s,w,e,y,sd){
   if(!land(e))return void(apronBase(g,w,y,Math.min(y+4.2,s.top-1),sd),g.face(0,w,Math.min(y+4.2,s.top-1),s.top,0,SKIN,S.metal),s.top>y+8&&w>3&&band(g,w,y+5.2,Math.min(s.top-1.2,y+8.2),.05,0xa39c8d,S.ribbon,1.8,3));
   const b=s.g-1;y=foot(g,s,w);precast(g,w,b,s.top,PRE);curb(g,s,w,e,y);
   // upstairs: deep windows between precast fins, a bronze band at the roof
   if(s.top>y+8.4&&w>4){const lo=y+5.5,hi=Math.min(s.top-1.5,y+9.1);band(g,w,lo,hi,.05,0xc4bcab,S.grid,1.7,3.4);if(!g.lod){g.box(0,w,lo-.25,lo,0,.35,0xb3ab9a,0,'b');for(let u=0;u<=w;u+=8)g.box(Math.max(0,u-.3),Math.min(w,u+.3),lo-.25,s.top-.6,0,.5,0xd2cbbc,0,'b')}}
   g.box(0,w,s.top-.9,s.top+.4,0,.35,0x6a594a,S.metal,'b')
  },
  bag(g,s,w,e,y,sd){
   const out=land(e),F=s.n[9]==='F';if(out)y=foot(g,s,w);precast(g,w,s.g-1,s.top,F?0xc6cbcd:0xbfbab0);
   // Terminal F's hall is glass with metal panels, clear and blue panes by turns
   if(out&&w>3){curb(g,s,w,e,y);if(F)for(let n=Math.round(w/3),k=0;k<n;k+=2)g.face(k*w/n+.05,(k+1)*w/n-.05,y-.4,Math.min(s.top-1,y+4.3),.065,0x2f6da3,S.glazed,[[0,0],[2,0],[2,2],[0,2]])}else if(w>4)band(g,w,y+1.2,Math.min(s.top-1,y+3.6),.05,0xaaa498,S.ribbon,1.8,2.4);
   g.box(0,w,s.top-.8,s.top+.3,0,.3,0x5d7288,S.metal,'b')
  },
  bridge(g,s,w,e,y){
   const f=s.y?y+s.y:Math.max(y,s.top-4.4);if(!s.y)g.face(0,w,y-1,f,0,0xb7b3a8);g.face(0,w,f,s.top,0,0xb7b3a8);
   if(w>3)for(let a=f;a<s.top-3;a+=4.2)band(g,w,a+1.1,Math.min(s.top-.7,a+3.6),.05,0x55656c,S.glazed,2.4,2.5);
   if(!g.lod){g.box(0,w,f,f+.55,0,.12,0x8f9698,0,'b');g.box(0,w,s.top-.4,s.top+.12,0,.16,0x8f9698,0,'b');if(w>8)for(let u=4;u<w-1;u+=4.8)g.box(u-.09,u+.09,f+.55,s.top-.4,.04,.14,0xe3e5e4,0,'b')}
  },
  shelter(g,s,w){const y=s.top-1;g.face(0,w,y,s.top+.25,0,0xd8d2c4,0);g.box(0,w,y+.3,y+.85,0,.05,0x5d4a3a,0,'b')},
  garage(g,s,w,e,y){
   const L=levels(s),n=Math.max(1,Math.round(w/8.6)),low=Math.max(L[0]-.5,y);
   for(const h of L)edge(g,w,h);
   // the side toward I-95 is painted: our own drifting colours, not a copy of the real dancers
   if(e.n[1]<-.6&&w>70&&![25,60,110].some(d=>taken(e.x+e.n[0]*d,e.z+e.n[1]*d,s)))for(const h of L){const m=Math.round(w/(g.lod?6:3));for(let i=0;i<m;i++){const u=(i+.5)*w/m,a=Math.sin(u*.045+h*.16)+.7*Math.sin(u*.021-h*.23+s.x),b=Math.sin(u*.11-h*.42);g.face(i*w/m,(i+1)*w/m,h-.5,h+.95,.03,a>.75?(b>.2?0xd98a3a:0xc65f38):a>.2?(b>0?0x8d3f52:0xb98a5a):a<-.8?(b>.1?0x3f7f8c:0x7fa7a0):0x3e4745)}}
   for(let i=0;i<=n;i++){const u=.36+(w-.72)*i/n,on=road(...g.at(u,.6));g.box(u-.35,u+.35,on?low:y-1,s.top,-.5,g.lod?0:.06,0xb9a987,0,'');
    // a hanging bar with the headroom where a street goes in
    if(!g.lod&&i&&road(...g.at(u-w/n/2,.6))){const m=u-w/n/2;g.box(m-2.6,m+2.6,L[0]-1,L[0]-.78,.12,.3,0xe8b52a,0,'');for(const o of[-2,2])g.bar([m+o,L[0]-.8,.2],[m+o,L[0]-.4,.2],.03,0x4a4d50)}}
  },
  cargo(g,s,w,e,y,sd){
   const c=[5,8,13].map(d=>cls(e.x+e.n[0]*d,e.z+e.n[1]*d)),most=k=>c.filter(v=>v===k).length>1,air=most(3),Y=footing(s,e),big=s.top-Y>14,trim=s.s==='ups'?0x5d4632:s.s==='fedex'?0x51487a:0x5d7288,F=(a,b,p,q)=>g.box(a,b,p,q,0,.35,0x2b2d2f);
   g.face(0,w,y-1,s.top,0,0xc9cbc8,S.metal);g.face(0,w,y-1,Y+1.15,.03,0xa39f95);g.box(0,w,s.top-.8,s.top+.25,0,.15,trim,0,'b');if(w<9)return;
   if(w>14)band(g,w,s.top-(big?6.4:2.5),s.top-(big?5:1.5),.05,0xc9cbc8,S.ribbon,2.4,1.4);
   if(most(1)){for(let u=6;u<w-3;u+=34)door(g,u,Y,2.2);return}                     // grass outside: only ways out
   if(air){                                                    // aircraft side: tall doors at ground level
    const n=Math.floor((w-3)/10.5),h=Math.min(5.2,s.top-Y-3);for(let k=0;k<n;k++){const u=w*(k+.5)/n,open=hash2(k,sd)<.18;g.face(u-2.5,u+2.5,Y-.4,Y+h,.06,open?0x24282b:0xe4e4df,open?0:S.siding);if(g.lod)continue;
     F(u-2.7,u-2.5,Y-.4,Y+h+.2);F(u+2.5,u+2.7,Y-.4,Y+h+.2);F(u-2.7,u+2.7,Y+h,Y+h+.25);if(!open)g.face(u-1.9,u+1.9,Y+1.6,Y+2.1,.08,0x33454f,S.glass,[[.2,0],[.2,0],[.2,1],[.2,1]]);
     for(const o of[-3.1,3.1])g.turn(u+o,.7,[[.13,Y-.5],[.13,Y+1.1],[0,Y+1.2]],6,0xe0b32a);if(k%2)g.box(w*(k+1)/n-.5,w*(k+1)/n+.5,Y+h+.4,Y+h+.65,0,.3,0xfff1c8,S.glass)}
    return}
   // truck side: tight row of docks 1.2 m up, under a canopy
   const n=Math.floor((w-6)/4.3),park=w>40&&!c.includes(1);for(let k=0;k<n;k++){const u=w/2+(k-(n-1)/2)*4.3,r=hash2(k,sd);if(k%14===13){door(g,u,Y,2.2);continue}
    g.face(u-1.3,u+1.3,Y+1.2,Y+4,.06,r<.15?0x24282b:0xe4e4df,r<.15?0:S.siding);if(g.lod)continue;
    F(u-1.62,u-1.3,Y+1.1,Y+4.3);F(u+1.3,u+1.62,Y+1.1,Y+4.3);F(u-1.62,u+1.62,Y+4,Y+4.4);g.box(u-1.2,u-.8,Y+.6,Y+1.1,0,.25,0x17181a);g.box(u+.8,u+1.2,Y+.6,Y+1.1,0,.25,0x17181a);
    if(park&&r>.72&&[1,6,13.5].every(d=>[-1.5,1.5].every(o=>!road(...g.at(u+o,d))))){const q=r>.93?0x8f969b:s.s==='ups'&&r>.8?0x5d4632:0xf0efea;g.box(u-1.25,u+1.25,Y+1.15,Y+3.95,.36,13.6,q,S.siding,'');for(const d of[10.6,11.8])for(const o of[-1.02,1.02])g.box(u+o-.2,u+o+.2,Y-.1,Y+.95,d-.48,d+.48,0x17181a,0,'');for(const o of[-.8,.8])g.box(u+o-.07,u+o+.07,Y,Y+1.2,3,3.14,0x55595c,0,'')}}
   if(n>2){const a=w/2-n*2.15,b=w/2+n*2.15;g.box(a,b,Y+4.75,Y+5,0,1.7,0xd9dbd8,0,'b')}
  },
  hangar(g,s,w,e,y,sd){
   const c=s.e?.[e.i]&&!e.ring?s.e[e.i]:null,wide=w>45&&!land(e);
   if(c){const n=c.length-1,v=e.back?c.slice().reverse():c;for(let k=0;k<n;k++)g.poly([[w*k/n,y-1,0],[w*(k+1)/n,y-1,0],[w*(k+1)/n,v[k+1],0],[w*k/n,v[k],0]],[0,0,1],0xd5d8d8,S.metal)}else g.face(0,w,y-1,s.top,0,0xd5d8d8,S.metal);
   if(wide){const h=(c?Math.min(...c):s.top)-1.6;for(let u=2,k=0;u<w-9;u+=9.2,k++){g.box(u,u+9,y-.3,h,.05,k%2?.35:.2,0xb9c3c9,S.siding,'b');if(!g.lod)g.face(u+1,u+8,h-2.6,h-1,k%2?.37:.22,0x5b7480,S.glazed,[[0,0],[4,0],[4,1],[0,1]])}}
  },
  office(g,s,w,e,y,sd){g.face(0,w,y-1,s.top,0,0xb9a68e,S.brick);if(w>3)band(g,w,y+.8,s.top-.8,.04,0xb9a68e,S.ribbon,1.8,3.4);if(w>22)door(g,w/2,footing(s,e));g.box(0,w,s.top-.4,s.top+.3,0,.16,0xd9d2c2,0,'b')},
  fire(g,s,w,e,y){
   const Y=footing(s,e);g.face(0,w,y-1,s.top,0,0x9b5a45,S.brick);g.box(0,w,s.top-.5,s.top+.2,0,.2,0xe8e3d6,0,'b');
   if(w>30)for(let u=4;u<w-3;u+=6.4){g.face(u-2.4,u+2.4,Y-.4,Y+4.4,.05,0xb02e24,S.siding);if(g.lod)continue;g.face(u-2,u+2,Y+1.9,Y+2.7,.07,0x33454f,S.panes,[[0,0],[4,0],[4,1],[0,1]]);g.box(u-2.7,u-2.4,Y-.4,Y+4.7,0,.2,0xe8e3d6);g.box(u+2.4,u+2.7,Y-.4,Y+4.7,0,.2,0xe8e3d6);g.box(u-2.7,u+2.7,Y+4.4,Y+4.75,0,.2,0xe8e3d6)}
   else if(w>5){for(let u=2;u<w-1.5;u+=3.2){g.face(u-.7,u+.7,Y+1,Y+2.5,.04,0xe8e3d6);g.face(u-.58,u+.58,Y+1.1,Y+2.4,.06,0x33454f,S.panes,[[0,0],[1,0],[1,1],[0,1]])}}
  },
  rest(g,s,w,e,y,sd){WALL.ticket.call(WALL,g,s,w,e,y,sd)}
 };
 WALL.fedex=WALL.ups=WALL.cargo;
 /* walls under a roof of any shape: glass between white steel ribs */
 function hall(g,s,w,e,y){
  const c=s.e[e.i];if(!c||e.ring)return g.face(0,w,y-1,s.top,0,STEEL);
  let v=e.back?c.slice().reverse():c,n=v.length-1;const f=s.y?y+s.y:y-1,curbside=!s.y&&land(e),k0=s.y?f:curbside?y-.3:Math.min(y+4.3,Math.min(...v)-1);
  const inner=s.in?.[e.i];if(inner){for(let k=0;k<n;k++)g.poly([[w*k/n,Math.max(y,v[k]-6),0],[w*(k+1)/n,Math.max(y,v[k+1]-6),0],[w*(k+1)/n,v[k+1],0],[w*k/n,v[k],0]],[0,0,1],0xe9ecec,0);return}
  if(curbside)y=foot(g,s,w);
  let gap=null;if(!s.y)for(let u=0;u<=w;u+=1.2)if(railBy(...g.at(u,0))){gap=track(...([...Array(25)].map((_,i)=>g.at(u+(i-12)*.2,0)).find(p=>track(...p))||g.at(u,0)))?.a[1]??2.4;break}
  if(gap!==null){const m=Math.max(n,Math.ceil(w/2)),o=v,q=n;v=Array.from({length:m+1},(_,i)=>{const x=i/m*q,k=Math.min(q-1,x|0);return lerp(o[k],o[k+1],x-k)});n=m}
  if(!s.y&&!curbside&&gap===null)apronBase(g,w,y,k0,e.i);
  for(let k=0;k<n;k++){const a=w*k/n,b=w*(k+1)/n,p=v[k],q=v[k+1],K=k0,open=gap!==null&&[a,b].some(u=>railBy(...g.at(u,0)));
   {const k0=open?Math.min(gap+7.3,p-1.2,q-1.2):K;if(gap!==null&&!open)g.face(a,b,s.g-1,k0,0,DARK,S.plain);
   const strip=(l,h,m,n,col,kind)=>{const t=(v,f)=>Math.max(k0,Math.min(v,f));if(t(m,p-1)-k0<=t(l,p-1)-k0)return;g.poly([[a,t(l,p-1),0],[b,t(l,q-1),0],[b,t(m,q-1),0],[a,t(m,p-1),0]],[0,0,1],col,kind,kind===S.glazed?[[a/1.8,0],[b/1.8,0],[b/1.8,h],[a/1.8,h]]:undefined)};
   if(s.n==='Customs hall'){                                   // insulated aluminum panels with strips of window; glass is the ticket hall's
    const Y=[k0,y+5,y+7.6,y+11.2,y+13.8,99];Y.slice(1).forEach((m,i)=>strip(Y[i],1,m,0,i%2?0x7f9ba6:0xc4cacd,i%2?S.glazed:0));
    if(!g.lod)for(const h of[y+3,y+9.4,y+15.5])if(h<Math.min(p,q)-1.2&&h>k0)g.face(a,b,h-.03,h+.03,.02,0x8f9699)
   }else g.poly([[a,k0,0],[b,k0,0],[b,Math.max(k0,q-1),0],[a,Math.max(k0,p-1),0]],[0,0,1],0x7f9ba6,S.glazed,[[a/1.8,0],[b/1.8,0],[b/1.8,(q-1-k0)/2.6],[a/1.8,(p-1-k0)/2.6]]);
   g.poly([[a,Math.max(k0,p-1.1),.12],[b,Math.max(k0,q-1.1),.12],[b,q+.1,.12],[a,p+.1,.12]],[0,0,1],0xf2f4f3,0);
   if(!g.lod&&(gap===null||k%3===0||open))g.box(a-.16,a+.16,k0,p,0,.5,0xf4f5f3)}
  }
  if(curbside&&w>6&&gap===null)curb(g,{top:y+6},w,e,y,1)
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
 // dark metal block, railed deck, small slanted cab with aerials
 function oldTower(g,s,R,top){
  const F=axes({r:[R]}),u=F.L/2,d=F.W/2,x=F.f[0]+u*F.f[2]+d*F.f[4],z=F.f[1]+u*F.f[3]+d*F.f[5],c=top-6.5,q=Math.min(u,d)-.9;
  rings(g,{r:[R],turn:T.ShapeUtils.area(R.map(p=>new T.Vector2(...p)))>0?1:-1},w=>g.face(0,w,s.top-.3,c-3.4,0,SKIN,S.siding));slab(g,[R],c-3.4,0x6d706f);
  g.frame(x,z,...F.f.slice(2));g.box(-q,q,c-3.4,c,-q,q,0x2f4340,S.siding,'');
  const P=[[-1,-1],[1,-1],[1,1],[-1,1]],a=q*.92,b=q*1.12;
  P.forEach((p,i)=>{const n=P[(i+1)%4];g.poly([[p[0]*a,c,p[1]*a],[n[0]*a,c,n[1]*a],[n[0]*b,c+2.7,n[1]*b],[p[0]*b,c+2.7,p[1]*b]],[(p[0]+n[0])/2,-.1,(p[1]+n[1])/2],0x4d6a6c,S.glazed,[[0,0],[3,0],[3,1],[0,1]]);
   if(!g.lod){g.bar([p[0]*a,c,p[1]*a],[p[0]*b,c+2.7,p[1]*b],.09,0x22302f);const e=q+1.1;for(const h of[-3.4,3])for(const o of[.55,1.1])g.bar([p[0]*e,c+h+o,p[1]*e],[n[0]*e,c+h+o,n[1]*e],.035,0x8b9092);for(const h of[-3.4,3])g.bar([p[0]*e,c+h,p[1]*e],[p[0]*e,c+h+1.1,p[1]*e],.04,0x8b9092)}});
  g.box(-b-.3,b+.3,c+2.7,c+3.1,-b-.3,b+.3,0xb9bcb8,0,'ud');
  if(!g.lod){g.turn(0,0,[[.5,c+3.1],[.9,c+3.8],[.9,c+5],[0,c+5.6]],8,0x6b4a35);for(const [i,j,h] of[[-1,-1,3.4],[1,-1,2.8],[1,1,3.4],[-1,1,2.2],[.2,1,3]])g.bar([i*a,c+3.1,j*a],[i*a,c+3.1+h,j*a],.05,0x4a4f50)}
  g.world()
 }
 // the controllers' tower: tan precast shaft, a dark strip up each side, dark flared cab, white radar dome
 function faaTower(g,s,y){
  const top=s.top-2,c=top-6.2,q=4.1,TAN=0xb39a80,DK=0x3a3532;g.frame(s.x,s.z,1,0,0,1);
  const ring=(a,b,y0,y1,col,kind=0,uv)=>{const k=.45,O=t=>[[-t,-t*k],[-t*k,-t],[t*k,-t],[t,-t*k],[t,t*k],[t*k,t],[-t*k,t],[-t,t*k]],A=O(a),B=O(b);A.forEach((p,i)=>{const j=(i+1)%8,n=A[j];g.poly([[p[0],y0,p[1]],[n[0],y0,n[1]],[B[j][0],y1,B[j][1]],[B[i][0],y1,B[i][1]]],[p[0]+n[0],0,p[1]+n[1]],col,kind,uv)})};
  const cap=(t,h,col)=>{const k=.45;g.poly([[-t,h,-t*k],[-t*k,h,-t],[t*k,h,-t],[t,h,-t*k],[t,h,t*k],[t*k,h,t],[-t*k,h,t],[-t,h,t*k]],[0,1,0],col)};
  ring(q,q,y-1,c-1.7,TAN);if(!g.lod)for(let h=y+5;h<c-3;h+=5)ring(q+.02,q+.02,h,h+.07,0x94806b);
  for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]])g.box(a*q-(a?.12:.75),a*q+(a?.12:.75),y+4.5,c-1.7,b*q-(b?.12:.75),b*q+(b?.12:.75),DK,0,'');
  ring(q+.35,q+.35,c-1.7,c,0x5a4b40);cap(q+.35,c,0x6d706f);
  ring(q*.86,q*1.12,c,c+3.9,0x45565b,S.glazed,[[0,0],[2,0],[2,1],[0,1]]);ring(q*1.12,q*1.02,c+3.9,c+5,DK);cap(q*1.02,c+5,0x55595a);
  g.turn(0,0,[[1.1,c+5],[1.1,c+5.6],[2,c+5.9],[2.1,c+6.8],[1.4,c+7.6],[0,c+7.9]],g.lod?8:14,0xe9ebea);
  if(!g.lod){for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]])g.bar([i*2.8,c+5,j*2.8],[i*2.8,c+9,j*2.8],.06,0x8b9092);const e=q+.3,k=.45,O=[[-e,-e*k],[-e*k,-e],[e*k,-e],[e,-e*k],[e,e*k],[e*k,e],[-e*k,e],[-e,e*k]];O.forEach((p,i)=>{const n=O[(i+1)%8];for(const h of[.55,1.1])g.bar([p[0],c+h,p[1]],[n[0],c+h,n[1]],.035,0xb5b7b4)});g.frame(s.x,s.z+q,1,0,0,1);door(g,0,y)}
  g.world()
 }
 function tower(g,s,y){
  if(s.s==='faa')return faaTower(g,s,y);
  const f=s.s==='faa',top=s.top,big=s.n[0]==='R',r=f?5.6:big?8.2:4.6,q=f?3.4:big?4.3:2.6,cx=s.x,cz=s.z,n=g.lod?8:16;g.frame(cx,cz,1,0,0,1);
  const c=top-(big||f?6:4.6);
  g.turn(0,0,[[q+.4,y-1],[q,y+5],[q,c-7],[r*.82,c-2.4],[r*.94,c-2.2],[r*.94,c-.9],[r*1.12,c-.9],[r*1.12,c]],n,big?0xd3d8d9:0xd5d0c4,big?S.metal:0);
  g.box(-q-1.6,q+1.6,y-1,y+4.2,-q-1.6,q+1.6,0xc3bdaf,0,'u');g.box(-q-1.8,q+1.8,y+4.2,y+4.5,-q-1.8,q+1.8,0x9a968c,0,'');
  if(!g.lod){for(let h=y+9;h<c-8;h+=4.2)g.turn(0,0,[[q+.05,h],[q+.05,h+.14]],n,0xb3ad9f);g.frame(cx,cz+q+1.6,1,0,0,1);door(g,0,y);g.frame(cx,cz,1,0,0,1)}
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
  if(s.s==='tank'){const R=s.r[0],r=Math.max(...R.map(p=>Math.hypot(p[0]-s.x,p[1]-s.z)));g.frame(s.x,s.z,1,0,0,1);g.turn(0,0,[[r,y-1],[r,s.top-1],[r*.5,s.top-.3],[0,s.top]],g.lod?12:28,0xeceae3);if(!g.lod){g.turn(0,0,[[r+.12,s.top-1.2],[r+.12,s.top-.9]],28,0xc9c7c0);g.turn(0,0,[[r+.05,y+2.4],[r+.05,y+2.7]],28,0xd6d3ca);const n=Math.ceil((s.top-y)/.55),P=k=>{const a=k*.55/r*1.3;return [(r+.55)*Math.cos(a),y+k*.55,(r+.55)*Math.sin(a)]};for(let k=0;k<n;k++){const p=P(k),q=P(k+1);g.poly([[p[0]*(r+.05)/(r+.55),p[1],p[2]*(r+.05)/(r+.55)],[p[0]*1.03,p[1],p[2]*1.03],[q[0]*1.03,p[1],q[2]*1.03],[q[0]*(r+.05)/(r+.55),p[1],q[2]*(r+.05)/(r+.55)]],[0,1,0],0x9aa0a2);g.bar([p[0]*1.03,p[1]+1,p[2]*1.03],[q[0]*1.03,q[1]+1,q[2]*1.03],.035,0x8b9193);if(k%3===0)g.bar([p[0]*1.03,p[1],p[2]*1.03],[p[0]*1.03,p[1]+1,p[2]*1.03],.03,0x8b9193)}}g.world();return}
  const plain=shedOf(s);if(plain)return shed(g,s,plain);
  let k=0;const E=[];rings(g,s,(w,e)=>E.push([g.f,w,e]));
  for(const [f,w,e] of E){g.frame(...f);s.e&&s.s!=='hangar'?hall(g,s,w,e,y):WALL[s.s].call(WALL,g,s,w,e,y,sd+e.i);if(++k%5===0)yield}
  g.world();
  if(s.saw)saw(g,s);
  if(s.f)shape(g,s,s.s==='hangar'?0xc6cbcc:s.s==='leaf'?0x9fb0b6:0xeff1ef,S.metal);
  else slab(g,s.r,s.s==='garage'?s.top+.02:s.top-.1,s.s==='garage'?0x9f9b92:/ups|fedex|cargo/.test(s.s)?0xd9d9d3:/conc|ticket/.test(s.s)?ROOF:0x8f8d86);
  yield;
  if(s.y&&s.s!=='garage')slab(g,s.r,y+s.y,0x8f8b81,-1);
  if(s.s==='garage')return yield*garage(g,s,y);
  if(/ups|fedex|cargo|office|fire/.test(s.s))roofkit(g,s);
  for(const [R,top,big] of s.t||[]){
   if(s.n[9]==='B'&&s.s==='ticket'&&top>30){oldTower(g,s,R,top);continue}      // the first ramp tower, still on the roof
   const brick=s.n[9]==='B'&&s.s==='ticket'&&big&&top>20;                      // the 1950s terminal: brick under a pale roof
   const a=Math.abs(T.ShapeUtils.area(R.map(p=>new T.Vector2(...p))));
   if(g.lod&&a<30)continue;
   const q={r:[R],turn:T.ShapeUtils.area(R.map(p=>new T.Vector2(...p)))>0?1:-1},low=s.top-.3;
   rings(g,q,(w,e)=>{
    if(brick){g.face(0,w,low,top,0,0x9a6247,S.brick);if(w>8)band(g,w,top-3.6,top-1.5,.05,0xe4e2da,S.ribbon,2.2,2.1);g.box(0,w,top-.5,top+.2,0,.3,0xd9dad6,0,'b')}
    else if(big&&top-low>3){g.face(0,w,low,top,0,/conc|ticket/.test(s.s)?SKIN:PRE,/conc|ticket/.test(s.s)?S.metal:S.stone);if(w>5)band(g,w,low+1.2,top-.9,.05,0xa9a294,S.ribbon,1.8,3);if(!g.lod)g.box(0,w,top-.3,top+.25,0,.18,0xa9a395)}
    else g.face(0,w,low,top,0,0xaeb1ad,a<60?S.siding:S.metal)});
   slab(g,[R],top,brick?0xb4b9bb:big&&/conc|ticket/.test(s.s)?ROOF:big&&/ups|cargo|fedex/.test(s.s)?0xcfcfc9:big?0x928f88:0xa3a5a1);if(++k%6===0)yield
  }
 }
 /* long direction of an outline: frame, length, width */
 function axes(s){
  const R=s.r[0];let a=0,l=0;for(let i=0;i<R.length;i++){const p=R[i],q=R[(i+1)%R.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d>l){l=d;a=Math.atan2(q[1]-p[1],q[0]-p[0])}}
  const c=Math.cos(a),n=Math.sin(a),U=R.map(p=>p[0]*c+p[1]*n),V=R.map(p=>-p[0]*n+p[1]*c),u=Math.min(...U),v=Math.min(...V);return {f:[u*c-v*n,u*n+v*c,c,n,-n,c],L:Math.max(...U)-u,W:Math.max(...V)-v,a}
 }
 /* ==== aircraft: length, span, body width, tail span, sweep, root chord, wing at, body height, tail top, engines ==== */
 const TYPE={crj:[32.5,24,2.7,8.5,5.2,5.5,.44,2.3,7.5,'tail'],e175:[31.7,28.7,3,10,5,5.6,.4,3,9.7,1],a319:[33.8,35.8,3.95,12.45,7.6,7,.36,3.6,11.8,1],b738:[39.5,35.8,3.76,14.3,8,7.8,.36,3.3,12.5,1],a321:[44.5,35.8,3.95,12.45,7.6,7,.39,3.6,11.8,1],b752:[47.3,38,3.76,15.2,9,8.6,.38,4,13.6,1.15],b763:[54.9,47.6,5.03,18.6,13.5,10.6,.36,4.5,15.9,1.35],a333:[63.7,60.3,5.64,19.4,17,11.5,.37,5.1,17,1.45],b789:[62.8,60.1,5.77,19.8,17.5,11.5,.36,5,17,1.6]};
 // Made-up colours: no name, logo or tail design of a real airline
 const LOOK={silver:[0xc9ced2,0xa9b0b6,0,['#24566b','#24566b','#e0694a','#dfe4e6']],blue:[0x3f7ba6,0xe6e9e8,0xf0b64a,['#3f7ba6','#f3efe4','#3f7ba6','#f0b64a']],white:[0xf3f1ea,0xf3f1ea,0xa23a48,['#a23a48','#a23a48','#f3f1ea','#30343c']],globe:[0xf1f1ee,0xc2c7cb,0,['#2b6f86','#3f94a4','#8cc5c4']],green:[0xf1f1ee,0xf1f1ee,0x2f7d56,['#f1f1ee','#2f7d56','#7db35a']],yellow:[0xf4efe2,0xf4efe2,0xd9982e,['#d9982e','#5a4a3c','#d9982e']],navy:[0xf1f1ee,0x39415e,0,['#39415e','#39415e','#c98b3a','#39415e']],brown:[0xeeeae0,0xa7a196,0x8a6a45,['#6b5644','#6b5644','#b08a5a','#6b5644']],purple:[0xf1f1ee,0xf1f1ee,0x5fa7a0,['#3f5168','#5fa7a0','#3f5168']]};
 function looks(ref,t,x){
  const r=hash2(Math.round(x),7);if(/UPS/.test(ref))return'brown';if(/FedEx/.test(ref))return'purple';if(/^H|^C4/.test(ref))return'globe';
  if(/a333|b789/.test(t))return r<.55?'silver':'navy';if(/^E/.test(ref))return r<.6?'blue':r<.8?'green':'yellow';if(/^D/.test(ref))return r<.4?'white':r<.75?'globe':'yellow';return'silver'
 }
 const planeGeo=new Map();
 function tube(g,st,n,paint){                    // st: [x, half width, half height, centre y]
  const slope=k=>{const p=st[Math.max(0,k-1)],q=st[Math.min(st.length-1,k+1)];return -(q[1]-p[1])/(q[0]-p[0]||1)};
  for(let k=1;k<st.length;k++){const [x,a,b,c]=st[k-1],[X,A,B,C_]=st[k],e=slope(k-1),E=slope(k);
   for(let i=0;i<n;i++){const p=i*TAU/n-Math.PI/2,q=p+TAU/n,t=(p+q)/2,V=(x,a,b,c,t,e)=>[x,c+b*Math.sin(t),a*Math.cos(t),e,t];
    const pts=[V(x,a,b,c,p,e),V(x,a,b,c,q,e),V(X,A,B,C_,q,E),V(X,A,B,C_,p,E)];if(a<.01)pts.shift();if(A<.01)pts.pop();const o=g.n.length,f=g.f;
    g.poly(pts,[-(A-a)/(X-x||1)*.9,Math.sin(t),Math.cos(t)],paint((x+X)/2,Math.sin(t)),0);
    // round shading
    pts.forEach(([,,,e,t],m)=>{const v=[e,Math.sin(t),Math.cos(t)],l=Math.hypot(...v);g.n[o+m*3]=(v[0]*f[2]+v[2]*f[4])/l;g.n[o+m*3+1]=v[1]/l;g.n[o+m*3+2]=(v[0]*f[3]+v[2]*f[5])/l})}}
 }
 function planeMesh(t,look,lod){
  const key=t+look+lod;if(planeGeo.has(key))return planeGeo.get(key);
  const [L,span,w,ts,sw,ch,at,cy,tall,eng]=TYPE[t],[top,belly,stripe,tail]=LOOK[look],r=w/2,g=new Mason.Builder(lod),n=lod?10:24,wing=0xb9bfc3;
  const st=[[0,0,0,cy-r*.32]];for(const f of lod?[.06,.25,.55,1]:[.015,.05,.11,.19,.3,.44,.6,.8,1])st.push([f*w*1.5,r*Math.sqrt(1-(1-f)**2),r*Math.sqrt(1-(1-f)**2),cy-r*.32*(1-f)**1.6]);
  const T0=L*.66;for(const f of lod?[0,.35,.7,1]:[0,.15,.3,.45,.6,.75,.88,.96,1])st.push([T0+(L-T0)*f,r*(1-.9*f**1.7),r*(1-.88*f**1.6),cy+r*.78*f**1.6]);
  tube(g,st,n,(x,s)=>s<-.45?belly:stripe&&Math.abs(s+.12)<.24?stripe:top);
  // windows, doors, cockpit
  const side=(x0,x1,y0,y1,col,k=0,o=.03)=>{for(const d of[-1,1]){const z=y=>d*(Math.sqrt(Math.max(0,r*r-(y-cy)**2))+o);g.poly([[x0,y0,z(y0)],[x1,y0,z(y0)],[x1,y1,z(y1)],[x0,y1,z(y1)]],[0,.15,d],col,k,k?[0,1,2,3].map(()=>[Math.round(x0/.56)+.5,.5]):undefined)}};
  const freight=/brown|purple/.test(look),wy=cy+r*.2;
  if(!freight){if(lod)side(w*1.7,T0+2,wy,wy+.36,0x4a555e);else for(let x=w*1.7;x<T0+(L-T0)*.18;x+=.56)side(x,x+.27,wy,wy+.38,0x222b33,S.glass)}
  for(const x of freight?[w*1.35]:[w*1.35,T0+(L-T0)*.22,L*at-1])if(!lod){side(x,x+.05,cy-r*.42,cy+r*.62,0x8b9298,0,.035);side(x+.85,x+.9,cy-r*.42,cy+r*.62,0x8b9298,0,.035)}
  if(freight&&!lod){side(w*2.1,w*2.1+.06,cy-r*.3,cy+r*.8,0x9aa0a5,0,.035);side(w*2.1+3.4,w*2.1+3.46,cy-r*.3,cy+r*.8,0x9aa0a5,0,.035)}
  // windscreen: three panes a side, each laid on the curve of the nose; corners as [x in body widths, angle from the top]
  {const on=(x,t,o)=>{let k=1;while(k<st.length-1&&st[k][0]<x)k++;const p=st[k-1],q=st[k],f=(x-p[0])/(q[0]-p[0]),m=j=>p[j]+(q[j]-p[j])*f;return [x-o*.5,m(3)+(m(2)+o)*Math.cos(t),(m(1)+o)*Math.sin(t)]},K=lod?1:3;
   for(const Z of[[[.3,.03],[.3,.5],[.52,.33],[.52,.03]],[[.32,.57],[.46,.89],[.66,.55],[.55,.36]],[[.49,.95],[.73,1.1],[.75,.74],[.68,.6]]])for(const d of[-1,1])for(let i=0;i<K;i++)for(let j=0;j<K;j++){
    const P=(u,v)=>{const q=k=>(Z[0][k]*(1-u)+Z[1][k]*u)*(1-v)+(Z[3][k]*(1-u)+Z[2][k]*u)*v;return on(q(0)*w,d*q(1),lod?.09:.035)},a=d*(Z[0][1]+Z[1][1])/2;
    g.poly([P(i/K,j/K),P((i+1)/K,j/K),P((i+1)/K,(j+1)/K),P(i/K,(j+1)/K)],[-.6,Math.cos(a),Math.sin(a)],0x151b21)}}
  // wings with dihedral
  const X=at*L,wx=[X,X+sw+1],wc=[ch*1.15,1.55],y0=cy-r*.62,y1=y0+span/2*.095,th=[ch*.085,.12];
  // fairing where the wing meets the body
  tube(g,[[X-1.6,.05,.05,y0],[X-.4,r*.8,r*.34,y0-.02],[X+ch*.35,r*1.04,r*.52,y0-.04],[X+ch*.9,r*1.02,r*.5,y0-.03],[X+ch*1.3,r*.7,r*.3,y0+.02],[X+ch*1.3+1.4,.05,.05,y0+.05]],lod?8:16,()=>belly);
  const lifting=(P0,P1,c0,c1,t0,t1,col)=>{for(const u of[1,-1])g.poly([[P0[0],P0[1],P0[2]],[P1[0],P1[1],P1[2]],[P1[0]+c1*.35,P1[1]+u*t1,P1[2]],[P0[0]+c0*.35,P0[1]+u*t0,P0[2]]],[0,u,0],0xd4d8da),g.poly([[P0[0]+c0*.35,P0[1]+u*t0,P0[2]],[P1[0]+c1*.35,P1[1]+u*t1,P1[2]],[P1[0]+c1,P1[1],P1[2]],[P0[0]+c0,P0[1],P0[2]]],[0,u,0],col)};
  for(const d of[-1,1]){
   const kink=span*.17,kx=X+(sw+1)*(kink-r*.6)/(span/2-r*.6);
   lifting([wx[0],y0,d*r*.6],[kx,y0+(y1-y0)*.34,d*kink],wc[0],wc[0]*.62,th[0],th[0]*.6,wing);lifting([kx,y0+(y1-y0)*.34,d*kink],[wx[1],y1,d*span/2],wc[0]*.62,wc[1],th[0]*.6,th[1],wing);
   {const a=wx[1],e=a+wc[1],m=a+wc[1]*.35,z=d*span/2;g.poly([[a,y1,z],[m,y1+th[1],z],[e,y1,z],[m,y1-th[1],z]],[0,0,d],wing);
    // upturned tips, except on the long raked wing of the b789
    if(t!=='b789'){const wl=span>28?2:1.2,Z=d*(span/2+.4);for(const o of[-1,1])g.poly([[a,y1,z+o*.05],[e,y1,z+o*.05],[e+.9,y1+wl,Z+o*.02],[a+1.25,y1+wl,Z+o*.02]],[0,0,o],C(tail[0]))}}
   // stabiliser
   const T=eng==='tail',hy=T?tall-.35:cy+r*.45,hx=T?L-2.6:L-ts*.28-3;lifting([hx,hy,d*(T?.1:r*.35)],[hx+ts*.3,hy+(T?0:ts*.05),d*ts/2],ts*.27,1.3,.2,.08,wing);
   // engine
   const er=T?.72:.98*eng*(w>5?1.1:1)*(L<33?.82:1),el=er*3.5,ex=T?L*.72:X+(sw+1)*.34-el*.62,ey=T?cy+r*.35:y0-er*.75,ez=d*(T?r+er*1.05:kink*(eng>1.2?1.02:.98)),f=g.f.slice();
   g.frame(0,ez,1,0,0,1);tube(g,[[ex,er*.84,er*.84,ey],[ex+.25,er,er,ey],[ex+el*.45,er*1.02,er*1.02,ey],[ex+el*.8,er*.8,er*.8,ey+er*.06],[ex+el,er*.5,er*.5,ey+er*.1]],lod?7:14,(x)=>x<ex+.3?0xd9dcde:x>ex+el*.8?0x6a6d70:C(look==='silver'?0xaeb5bb:top));
   const disc=[];for(let k=0;k<12;k++)disc.push([ex+.22,ey+er*.84*Math.sin(k*TAU/12),er*.84*Math.cos(k*TAU/12)]);g.poly(disc,[-1,0,0],0x17191c);if(!lod){g.poly(disc.map(p=>[p[0]-.05,ey+(p[1]-ey)*.28,p[2]*.28]),[-1,0,0],0xc9ccce);g.poly(disc.map(p=>[ex+el-.02,ey+er*.1+(p[1]-ey)*.55,p[2]*.55]),[1,0,0],0x1c1d1f)}
   if(!T)g.box(ex+el*.3,ex+el*.95,ey+er*.7,y0+(y1-y0)*.34+th[0]*.2,-.16,.16,0xb4bbbf,0,'');else g.box(ex+el*.2,ex+el*.7,ey-.12,ey+.12,-er*1.1*(d>0?1:0),er*1.1*(d<0?1:0),0xb4bbbf,0,'');g.frame(...f)
  }
  // fin: the bands of colour fan out towards the back
  {const b0=cy+r*.55,h=tall-b0,x0=L-ts*.28-ch*.62-1.5,x1=L-3.2+(eng==='tail'?.6:0),c0=L*.985-x0-1.4,c1=ts*.17+.6,m=tail.length*(lod?1:2),E=(f,e)=>{const x=x0+(x1-x0)*f,c=c0+(c1-c0)*f,k=1-f*.55;return [x+c*e[0],b0+h*f,e[1]*.02*c0*k]};
   for(let k=0;k<m;k++){const lo=k/m,hi=(k+1)/m,p=f=>f**1.35,col=C(tail[Math.floor(lo*tail.length)]);
    for(const d of[-1,1]){const S_=[[0,0],[.34,d],[1,0]],F=f=>[f,f+(p(f)-f)*.34,p(f)],a=F(lo),A=F(hi);for(let q=0;q<2;q++)g.poly([E(a[q],S_[q]),E(a[q+1],S_[q+1]),E(A[q+1],S_[q+1]),E(A[q],S_[q])],[q?0:-.35,0,d],col)}}
   g.poly([E(1,[0,0]),E(1,[.34,1]),E(1,[1,0]),E(1,[.34,-1])],[0,1,0],C(tail.at(-1)));
   if(eng!=='tail')for(const d of[-1,1])g.poly([[x0-ts*.3,cy+r*.93,0],E(.3,[.02,d*.3]),E(0,[.2,d])],[0,.3,d],C(tail[0]))}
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
  const F=axes(s),m=[],f=F.f,at=(u,d)=>[f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5]],L=levels(s),{up,core}=parts(s),near=[[0,0],[3.2,0],[-3.2,0],[0,3.4],[0,-3.4]];
  // double rows 17 m apart, as the scan shows them; lower levels only along the edge; 0 is the ground
  const decks=[[s.r[0],0,.45],...L.map((h,k)=>[s.r[0],h,k===L.length-1?.62:.74]),...up.map(([R,h])=>[R,h,.62])];
  decks.forEach(([R,h,full],k)=>{const roof=h>=s.top-.1,over=up.filter(u=>roof&&u[1]>h+1);
   for(let d=4;d<F.W-3;d+=17)for(const o of[0,5.6])for(let u=3;u<F.L-2;u+=2.65){
    const [x,z]=at(u,d+o);if(hash2(Math.round(u*9)+k*77,Math.round(d+o))>full)continue;
    if(!near.every(([a,b])=>inside(R,x+a,z+b))||core.some(([q])=>near.some(([a,b])=>inside(q,x+a,z+b))))continue;
    if((!roof||over.some(([q])=>inside(q,x,z)))&&[[9,0],[-9,0],[0,9],[0,-9]].every(([a,b])=>inside(R,x+a,z+b)))continue;
    if(!h&&[[0,0],[3,0],[-3,0],[0,3],[0,-3]].some(([a,b])=>road(x+a,z+b)))continue;
    m.push([x,h?h+.03:lvl(x,z)+.02,z,-F.a+(o?1:-1)*Math.PI/2,CAR[Math.floor(hash2(m.length,s.x|0)*CAR.length)]])
   }});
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
 const GATE={bg:'#1b1d20',ink:'#ffd23c'},BLUE={bg:'#173a6b',ink:'#ffffff',edge:'#ffffff'},RED={bg:'#b3221d',ink:'#ffffff'},TAXI={bg:'#f0c02c',ink:'#111111'},HERE={bg:'#15161a',ink:'#ffcf33',edge:'#ffcf33'};
 /* free space between a spot and a parked aircraft: body, swept wings with engines, tailplane */
 function gap(P,x,z,own){
  const [t,px,pz,h]=P,[L,sp,w,ts,sw,ch,at]=TYPE[t],c=Math.cos(h),q=Math.sin(h),U=(x-px)*c+(z-pz)*q,V=Math.abs((z-pz)*c-(x-px)*q),body=Math.hypot(U-clamp(U,0,L),V)-w/2;if(own)return body;
  const f=Math.min(1,V*2/sp),lo=at*L+(sw+1)*f-(f<.5?2.2:0),hi=at*L+(sw+1)*f+ch*1.15*(1-f)+1.55*f,u=L-ts*.28-3;
  return Math.min(body,Math.hypot(Math.max(lo-U,U-hi,0),Math.max(V-sp/2,0)),Math.hypot(Math.max(u-U,U-L,0),Math.max(V-ts/2,0)))
 }
 const beside=(P,u,d)=>[P[1]+u*Math.cos(P[3])-d*Math.sin(P[3]),P[2]+u*Math.sin(P[3])+d*Math.cos(P[3])];
 const along=(a,b,fn)=>{const l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.ceil(l/.7));for(let i=0;i<=n;i++)if(!fn(a[0]+(b[0]-a[0])*i/n,a[2]+(b[2]-a[2])*i/n))return i/n;return 1};
 /* jet bridges: a cab within reach goes to the front left door, any other pulls back clear of the aircraft */
 function dock(){
  const L=[];for(const j of D.jet)for(const P of D.plane){const w=TYPE[P[0]][2],e=j.at(-1),q=beside(P,w*1.35+.45,w/2),d=Math.hypot(q[0]-e[0],q[1]-e[2]);if(d<8)L.push([d,j,P])}
  const clear=(j,own)=>{for(let k=1;k<j.length;k++)if(along(j[k-1],j[k],(x,z)=>D.plane.every(P=>Math.abs(P[1]-x)>90||Math.abs(P[2]-z)>90||gap(P,x,z)>(P===own?1.9:2.3)))<1)return false;return true};
  for(const [,j,P] of L.sort((a,b)=>a[0]-b[0])){
   if(j.dock||P.bridge)continue;const w=TYPE[P[0]][2],u=w*1.35+.45,y=j.at(-1)[1],a=beside(P,u,w/2+4.4),b=beside(P,u,w/2+.1),n=[...j.slice(0,Math.max(1,j.length-2)),[a[0],y,a[1]]];
   if(!clear(n,P))continue;j.splice(0,j.length,...n,[b[0],y,b[1]]);j.dock=P;P.bridge=j
  }
  for(const j of D.jet)if(!j.dock)for(let k=1;k<j.length;k++){const f=along(j[k-1],j[k],(x,z)=>D.plane.every(P=>Math.abs(P[1]-x)>90||Math.abs(P[2]-z)>90||gap(P,x,z)>2.6));if(f<1){const a=j[k-1],b=j[k],l=Math.hypot(b[0]-a[0],b[2]-a[2]),g=Math.max(0,f-1/l);j.cut=true;j.length=k;if(g*l>1.5||k<2)j.push(a.map((v,i)=>v+(b[i]-v)*Math.max(g,.05)));break}}
 }
 /* ground vehicles stand on the right-hand side, away from the bridge, and only where there is room */
 const SIZE={tug:[-11.8,1.8,1],belt:[-3.9,4,1],cater:[-3.9,3.5,1.25],stairs:[-6.6,2.6,1.15],fuel:[-4.7,4.6,1.2]};
 function service(){
  const all=[],pts=([k,x,z,a])=>{const [p,q,w]=SIZE[k],o=[],c=Math.cos(a),s=Math.sin(a);for(let i=0;i<=6;i++)for(const v of[-w,0,w]){const u=p+(q-p)*i/6;o.push([x+u*c-v*s,z+u*s+v*c])}return o};
  const hits=([k,x,z,a],[X,Z])=>{const [p,q,w]=SIZE[k],u=(X-x)*Math.cos(a)+(Z-z)*Math.sin(a),v=(Z-z)*Math.cos(a)-(X-x)*Math.sin(a);return u>p-.5&&u<q+.5&&Math.abs(v)<w+.5};
  for(const P of D.plane){
   const [t,x,z,h,ref]=P,[L,sp,w,,sw,,at]=TYPE[t],r=hash2(x|0,z|0);P.cars=[];const steps=!P.bridge&&!/UPS|FedEx/.test(ref)&&(ref||r<.5);if(!ref&&!steps)continue;
   for(const [ok,k,u,d,a] of[[r<.8,'belt',L*.25,w/2+5,Math.PI/2],[r>.3,'fuel',at*L+(sw+1)*.72-6,sp*.36,Math.PI],[r>.5&&t!=='crj','cater',L*.7,w/2+4.4,Math.PI/2],[r<.65,'tug',L*.22,w/2+13,-.2],[steps,'stairs',w*1.35+.45,-w/2-2.75,-Math.PI/2]]){
    if(!ok||!ref&&k!=='stairs')continue;const v=[k,...beside(P,u,-d),h+a,TYPE[t][7]-w*.21],Q=pts(v);
    if(Q.every(q=>cls(...q)>1&&D.plane.every(o=>o===P&&k==='stairs'||Math.abs(o[1]-q[0])>90||Math.abs(o[2]-q[1])>90||gap(o,...q)>.6)&&!D.b.some(s=>Math.abs(s.x-q[0])<300&&Math.abs(s.z-q[1])<300&&inside(s.r[0],...q)))&&!all.some(o=>Math.hypot(o[1]-v[1],o[2]-v[2])<28&&(Q.some(q=>hits(o,q))||pts(o).some(q=>hits(v,q))))&&D.jet.every(j=>j.every((e,i)=>!i||along(j[i-1],e,(X,Z)=>Q.every(q=>Math.hypot(q[0]-X,q[1]-Z)>2.6))===1))){all.push(v);P.cars.push(v)}
   }
  }
 }
 const STOPS=[['DROP-OFF ONLY','ACTIVE UNLOADING','SKYCAP'],['TAXI','BUS','SHUTTLES','RIDE APP PICK-UP','PICK-UP ONLY']];
 function cells(){
  dock();service();
  for(const j of D.jet){const e=j.at(-1);put(e[0],e[2],'jet',j)}
  for(const p of D.plane)put(p[1],p[2],'plane',p);
  for(const [r,x,z] of D.gate){let best=null;for(const j of D.jet){const d=Math.hypot(j[0][0]-x,j[0][2]-z);if(d<26&&(!best||d<best[0]))best=[d,j]}if(best&&!best[1].gate){best[1].gate=r;wantSign(r,GATE)}}
  for(const h of holds){put(h.x,h.z,'hold',h);wantSign(h.ref.replace(/0(\d)/g,'$1').replace('/','-'),RED);if(h.name)wantSign(h.name,HERE)}
  for(const s of D.b){
   if(/^(ramp|faa)$/.test(s.s))lamp(s.x,s.z,0xff3020,s.top+3.4-s.g);
   if(s.s==='garage'){put(s.x,s.z,'cars',s);wantSign('GARAGE '+s.n,BLUE);put(s.x,s.z,'label',s)}
   if(s.s==='bridge'?s.y:/ticket|bag|westhall|leaf|rest|shelter|conc/.test(s.s)&&(!s.y||s.s==='shelter'))put(s.x,s.z,'curb',s);
  }
  for(const v of['A','B','C','D','E','F','A-WEST'])wantSign('TERMINAL '+v,BLUE);for(const v of['DEPARTURES','ARRIVALS','INTL ARRIVALS','BAGGAGE CLAIM'])wantSign(v,BLUE);for(const v of STOPS.flat())wantSign(v,v==='TAXI'?TAXI:BLUE);
  for(const p of D.windsock||[])put(p[0],p[1],'sock',p);
  // Name boards on the two real gantries (OpenStreetMap ways 951684923 and 951684924)
  for(const [a,b,t] of[[[-7170,8027.9],[-7148.6,8049.2],['DEPARTURES','ARRIVALS']],[[-7050.3,8111.9],[-7066.5,8094.7],['TERMINALS A B C','TERMINALS D E F']]]){put(a[0],a[1],'gantry',[a,b,t]);t.forEach(v=>wantSign(v,BLUE))}
 }
 const lvl=(x,z)=>Rebuild.surface(x,z);
 function vehicle(g,kind,x,z,a,sill=3){
  const c=Math.cos(a),s=Math.sin(a),y=lvl(x,z);g.frame(x,z,c,s,-s,c);const wh=(L,q=.38,o=.88)=>{for(const u of L)for(const d of[-1,1]){const P=Array.from({length:8},(_,k)=>[u+q*Math.cos((k+.5)*TAU/8),y+q*.93+q*Math.sin((k+.5)*TAU/8)]);g.poly(P.map(p=>[...p,d*o]),[0,0,d],0x17181a);P.forEach((p,k)=>{const n=P[(k+1)%8];g.poly([[...p,d*o],[...n,d*o],[...n,d*(o-.3)],[...p,d*(o-.3)]],[p[0]+n[0]-2*u,p[1]+n[1]-2*(y+q*.93),0],0x232427)})}};
  if(kind==='tug'){g.box(-1.7,1.7,y+.4,y+1.1,-.85,.85,0xe8e6df,0,'');g.box(-.4,.5,y+1.1,y+1.9,-.7,.7,0x2b343a,0,'');g.box(-.5,.6,y+1.9,y+2,-.8,.8,0xe8e6df,0,'');wh([-1.1,1.1]);for(let k=1;k<4;k++){const u=-1.7-k*3.3;g.box(u,u+2.6,y+.5,y+.7,-.8,.8,0x5b6065,0,'');g.box(u+.1,u+2.5,y+1.9,y+2,-.8,.8,0x3d5f86,0,'');for(const p of[u+.1,u+2.45])for(const d of[-.75,.7])g.box(p,p+.06,y+.7,y+1.9,d,d+.05,0x3d5f86,0,'');for(let q=0;q<4;q++)g.box(u+.2+q*.56,u+.68+q*.56,y+.7,y+1.05+hash2(q+k,x|0)*.7,-.6,.55,[0x26282c,0x2c4a78,0x7a2a2c,0x4b5a3a][q],0,'');wh([u+.5,u+2.1],.27,.78)}}
  // boarding stairs on a small truck, for aircraft that no bridge reaches: steps up to the front door
  if(kind==='stairs'){g.box(-6.3,1.2,y+.45,y+.75,-.95,.95,0x3a3d40,0,'');g.box(-6.5,-5,y+.75,y+1.95,-.95,.95,0xf0efe9,0,'');g.box(-6.53,-6.4,y+1.2,y+1.8,-.8,.8,0x26323a,0,'');wh([-5.4,.4]);
   const n=Math.ceil((sill-.8)/.22),u0=-4.7,run=(1-u0)/n;for(let k=0;k<n;k++)g.box(u0+k*run,u0+(k+1)*run,y+.8+k*(sill-.8)/n,y+.8+(k+1)*(sill-.8)/n,-.75,.75,0xc9cdcf,0,'t');
   g.box(1,2.6,y+sill-.12,y+sill,-.85,.85,0xc9cdcf,0,'');for(const d of[-.8,.8]){g.poly([[u0,y+.75,d],[1,y+sill-.1,d],[1,y+sill+1,d],[u0,y+1.85,d]],[0,0,d],0xe8eaea);g.poly([[u0,y+.75,d*.97],[1,y+sill-.1,d*.97],[1,y+sill+1,d*.97],[u0,y+1.85,d*.97]],[0,0,-d],0xe8eaea);g.box(1,2.6,y+sill,y+sill+1,d-.03,d+.03,0xe8eaea,0,'');g.bar([.6,y+.7,d],[1.6,y+sill-.1,d],.07,0x8c9194)}}
  if(kind==='belt'){g.box(-3.2,2.2,y+.45,y+.95,-.9,.9,0xdedbd2,0,'');wh([-2.4,1.4]);for(const d of[-.55,.55])g.bar([-3.8,y+.9,d],[3.9,y+2.6,d],.09,0x8a8f92);g.poly([[-3.8,y+1,-.5],[-3.8,y+1,.5],[3.9,y+2.7,.5],[3.9,y+2.7,-.5]],[0,1,0],0x222427)}
  if(kind==='fuel'){g.box(-4.6,4.4,y+.6,y+.9,-1.15,1.15,0x3a3d40,0,'');g.box(2.4,4.5,y+.9,y+2.7,-1.15,1.15,0xf0efe9,0,'');g.box(4.3,4.53,y+1.7,y+2.5,-1,1,0x26323a,0,'');tube(g,[[-4.75,0,0,y+1.9],[-4.7,.8,.7,y+1.9],[-4.4,1.15,1.05,y+1.9],[1.95,1.15,1.05,y+1.9],[2.2,.8,.7,y+1.9],[2.25,0,0,y+1.9]],12,()=>0xe9e8e2);wh([-3.4,-2.2,3.3],.5,1.17)}
  if(kind==='cater'){g.box(-3.6,1.2,y+2.6,y+5,-1.2,1.2,0xf3f2ed,S.siding,'');for(const e of[-1,1])g.bar([-3.2,y+1+(e>0?0:1.6),.6],[.9,y+1+(e>0?1.6:0),.6],.08,0x8c9194);g.box(-3.8,3,y+.6,y+.95,-1.1,1.1,0x3a3d40,0,'');g.box(1.5,3.3,y+.9,y+2.5,-1.1,1.1,0xf0efe9,0,'');g.box(3.2,3.33,y+1.6,y+2.3,-.95,.95,0x26323a,0,'');wh([-2.8,2.3],.48,1.12)}
  g.world()
 }
 function jet(g,j){
  const W_=1.65,H=2.9,white=0xe2e2dc,n=j.length;
  for(let k=1;k<n;k++){const [a,y,b]=j[k-1],[c,Y,d]=j[k],l=Math.hypot(c-a,d-b);if(l<.4)continue;const ux=(c-a)/l,uz=(d-b)/l;g.frame(a,b,ux,uz,-uz,ux);
   const w=k===n-1&&l<6&&!j.cut?1.75:W_,P=(u,h,q)=>[u,(u/l*(Y-y)+y)+h,q];
   for(const s of[-1,1]){g.poly([P(0,-H,s*w),P(l,-H,s*w),P(l,0,s*w),P(0,0,s*w)],[0,0,s],white,S.metal);if(l>4)g.poly([P(.6,-1.75,s*(w+.03)),P(l-.6,-1.75,s*(w+.03)),P(l-.6,-.75,s*(w+.03)),P(.6,-.75,s*(w+.03))],[0,0,s],0x37474f,S.glass,[[.3,0],[.3,0],[.3,1],[.3,1]])}
   g.poly([P(0,0,-w),P(l,0,-w),P(l,0,w),P(0,0,w)],[0,1,0],0xcfd0ca);g.poly([P(0,-H,-w),P(l,-H,-w),P(l,-H,w),P(0,-H,w)],[0,-1,0],0x7b7e7e);
   for(const [u,q] of[[0,-1],[l,1]])g.poly([P(u,-H,-w),P(u,-H,w),P(u,0,w),P(u,0,-w)],[q,0,0],0x3b3f42);
   if(j.dock?k===n-2:k===n-1&&l>5||l>16){const u=Math.max(1,l-(k===n-1?4:3)),gy=lvl(...g.at(u,0)),h=P(u,-H,0)[1];for(const s of[-1,1]){g.box(u-.14,u+.14,gy+.5,h,s*1.2-.14,s*1.2+.14,0x9a9d9c,0,'');g.box(u-.5,u+.5,gy,gy+1,s*1.2-.2,s*1.2+.2,0x1c1d1f,0,'')}g.box(u-.2,u+.2,gy+.5,gy+.85,-1.4,1.4,0xd9b02f,0,'')}
  }
  for(const k of new Set([0,n-2])){const v=j[Math.max(0,k)];g.frame(v[0],v[2],1,0,0,1);const y=v[1],q=2.25;g.turn(0,0,[[q,y-H-.1],[q,y+.15],[0,y+.4]],14,0xd6d6cf,S.metal);g.poly(Array.from({length:14},(_,i)=>[q*Math.cos((i+.5)*TAU/14),y-H-.1,q*Math.sin((i+.5)*TAU/14)]),[0,-1,0],0x7b7e7e);if(!k||!j.dock)g.turn(0,0,[[.55,lvl(v[0],v[2])-.5],[.55,y-H]],10,0xa5a6a2)}
  g.world()
 }
 function board(Q,text,o,x,y,z,ry,w,h){const i=wantSign(text,o),R=atlas?.rows||Math.ceil(SIGNS.length/8),u=i%8/8,v=1-((i>>3)+1)/R,n=Q.p.length/3,c=Math.cos(ry),s=Math.sin(ry);for(const [a,b,e,f] of[[-1,0,0,0],[1,0,1,0],[1,1,1,1],[-1,1,0,1]]){Q.p.push(x+c*a*w/2,y+b*h,z-s*a*w/2);Q.n.push(s,0,c);Q.u.push(u+e/8,v+f/R)}Q.i.push(n,n+1,n+2,n,n+2,n+3)}
 const wallBoard=(s,top,fn)=>{let best=null;const X=s.r[0];X.forEach((a,i)=>{const b=X[(i+1)%X.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/w*s.turn,nz=-(b[0]-a[0])/w*s.turn,e={x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,n:[nx,nz]};if(land(e)&&w>9)fn(e,w)})};
 /* Signs, canopy posts, bollards, benches, bins, cart racks, skycap stands and
    bridge piers. Everything keeps to the walk: nothing goes where cars drive. */
 const doors=[];                       // [x,z,side,terminal], filled in as cells are built; raw/rig/airport.cjs walks to them
 function life(g,Q,s,solid){
  const post=(u,d,r,y1,col,k=0)=>{const [x,z]=g.at(u,d),y=lvl(x,z);g.box(u-r,u+r,y-.3,y1,d-r,d+r,col,k,'tu');solid(x,z,r,r,Math.atan2(-g.f[3],g.f[2]),y-.3,y1)};
  const good=(x,z)=>!isRoad(x,z)&&!railBy(x,z)&&!taken(x,z,s);
  if(s.s==='bridge'){
   const F=axes(s);g.frame(...F.f);let last=-99;
   for(let u=2;u<F.L-1;u+=1){if(u-last<11)continue;let L=null;for(let d=0;d<F.W;d+=.5)if(inside(s.r[0],...g.at(u,d)))(L??=[d,d])[1]=d;if(!L)continue;const m=(L[0]+L[1])/2;if([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!good(...g.at(u+a,m+b))))continue;last=u;post(u,m,.45,s.g+s.y,0xb0aca2);g.box(u-.5,u+.5,s.g+s.y-.7,s.g+s.y,L[0]+.2,L[1]-.2,0xb0aca2,0,'t')}
   return g.world()
  }
  const plate=(text,u,d,y,w,h,o=BLUE)=>{const [x,z]=g.at(u,d);board(Q,text,o,x,y,z,Math.atan2(g.f[4],g.f[5]),w,h);g.box(u-w/2-.06,u+w/2+.06,y-.06,y+h+.06,d-.12,d-.02,0x2a3036,0,'')};
  const pair=(u,d,y,w)=>{const [x,z]=g.at(u,0),A=s.s==='westhall'||s.s==='leaf',a='TERMINAL '+(A?'A-WEST':letter(x,z)),b=A?(s.g>1&&s.s!=='leaf'?'DEPARTURES':'INTL ARRIVALS'):s.s==='bag'?'ARRIVALS':'DEPARTURES';if(w>15){plate(a,u-3.3,d,y,6.2,1.55);plate(b,u+3.3,d,y,6.2,1.55)}else{plate(a,u,d,y+1.4,5,1.25);plate(b,u,d,y,5,1.25)}};
  const seen=[],far=(u)=>{const [x,z]=g.at(u,0);if(seen.some(p=>Math.hypot(p[0]-x,p[1]-z)<34))return false;seen.push([x,z]);return true};
  if(s.s==='shelter'){
   const F=axes(s);g.frame(...F.f);
   for(let u=2.5;u<F.L-1;u+=8.5){let best=null,L=null;for(let d=.3;d<F.W;d+=.35){const p=g.at(u,d);if(!inside(s.r[0],...p))continue;(L??=[d,d])[1]=d;if(good(...p)&&[-.5,.5].every(b=>!isRoad(...g.at(u,d+b))))best=d}
    if(!L)continue;if(best!==null)post(u,best,.24,s.top-1,0xb0aca2);g.box(u-.2,u+.2,s.top-1.4,s.top-1,L[0],L[1],0xc4bdae,0,'t');g.box(u+3,u+5.4,s.top-1.07,s.top-1,(L[0]+L[1])/2-.15,(L[0]+L[1])/2+.15,0xfff3cf,S.glass,'t')}
   g.world();if(s.top<8)return;
   const own=[];rings(g,s,(w,e)=>{if(w>16&&!taken(...g.at(w/2,2),s)&&!taken(...g.at(w/2,4),s))own.push([g.f,w])});
   for(const [f,w] of own){g.frame(...f);for(let u=Math.min(w/2,14);u<w-7;u+=42)if(far(u))pair(u,.2,s.top-.85,20)}
   return g.world()
  }
  const list=[];rings(g,s,(w,e)=>{if(!e.ring&&w>=4&&land(e)&&!(s.e&&(!s.e[e.i]||s.in?.[e.i])))list.push([g.f,w,e])});
  list.sort((a,b)=>b[1]-a[1]);
  for(const [f,w,e] of list){
   g.frame(...f);const y=foot(g,s,w),F=front(g,s,w,e,y);if(F.hid||s.s==='conc'&&!F.roof||s.e&&Array.from({length:Math.ceil(w/1.2)},(_,i)=>g.at(i*1.2,0)).some(p=>railBy(...p)))continue;   // no kerb where the trains go in
   const top=Math.min((s.e?y+6:s.top)-.9,y+4.4),arr=s.s==='bag'||s.s==='leaf'||s.s==='westhall'&&s.g<1;
   if(/ticket|bag|westhall|leaf/.test(s.s))for(const u of DOORS(w)){const p=g.at(u,1.2);if(!taken(...p,s)&&!doors.some(q=>q[0]===p[0]))doors.push([...p,arr?'arrivals':'departures',letter(...p)])}
   if(F.roof&&/ticket|bag|westhall|leaf/.test(s.s)&&w>8)for(let u=w<40?w/2:15;u<w-5;u+=44)if(far(u))pair(u,F.roof+.18,top+.2,w);
   const d0=F.roof?Math.min(F.roof-.35,F.walk?F.walk-.75:9):0;
   if(d0>1.3)for(let u=3;u<w-1;u+=9)if(good(...g.at(u,d0)))post(u,d0,.17,top-.4,0xb0aca2);
   if(!s.s.match(/ticket|bag|westhall|leaf/))continue;
   if(F.walk>2.4)for(let u=1.5;u<w-.5;u+=3){const k=kerb(g,u);if(k<1.6||Math.abs(u-3)%9<.5)continue;const p=g.at(u,k-.4);if(!good(...p))continue;const q=lvl(...p);g.turn(u,k-.4,[[.11,q-.3],[.11,q+.85],[0,q+.93]],6,0xd6c13c);solid(...p,.1,.1,0,q-.3,q+.9)}
   if(F.walk&&F.walk<2.6)continue;const D0=DOORS(w),R=(u0,u1,d0,d1,y0,y1)=>solid(...g.at((u0+u1)/2,(d0+d1)/2),(u1-u0)/2,(d1-d0)/2,Math.atan2(-g.f[3],g.f[2]),y0,y1);
   D0.forEach((m,k)=>{if(m+12.5>w-1)return;const q=lvl(...g.at(m+7,.8)),r=hash2(Math.round(g.at(m,0)[0]),k);if(taken(...g.at(m+7,1),s)||!good(...g.at(m+7,1)))return;
    {const a=m+3.2;g.box(a,a+3,q+.42,q+.5,.35,.85,0x3f4a50,0,'');g.box(a,a+3,q+.55,q+.95,.3,.37,0x3f4a50,0,'');for(const o of[.3,1.5,2.6])g.box(a+o,a+o+.1,q,q+.42,.4,.8,0x9da2a4,0,'u');R(a,a+3,.3,.85,q,q+.95)}
    {const a=m+6.9;g.turn(a,.6,[[.27,q],[.3,q+.85],[.31,q+.95],[.15,q+1.02],[.15,q+.98]],8,r<.5?0x35557a:0x4a4f52);R(a-.28,a+.28,.32,.88,q,q+1)}
    if(!arr&&r<.55){const a=m+9.6;g.box(a-.8,a+.8,q,q+1.05,.55,1.05,0x173a6b,0,'u');g.box(a-.9,a+.9,q+1.05,q+1.12,.45,1.15,0xd9dcdc,0,'');R(a-.8,a+.8,.55,1.05,q,q+1.1);plate('SKYCAP',a,1.1,q+.35,1.4,.35)}
    else for(let i=0;i<5;i++){const a=m+8.6+i*.42;g.box(a,a+.05,q+.12,q+1,.35,1.15,0xa8aeb0,0,'');g.box(a,a+.36,q+.16,q+.2,.35,1.1,0x8a9093,0,'');g.box(a,a+.4,q+.95,q+1.02,.3,.36,0xc23b2c,0,'');if(!i)R(a,a+2.1,.3,1.15,q,q+1)}
    if(F.walk>2.9&&k%2===0){const K=kerb(g,m+7.5),p=g.at(m+7.5,K-.55);if(K>2.4&&good(...p)){const v=STOPS[arr?1:0][(k/2+(r*3|0))%(arr?5:2)],h=lvl(...p);post(m+7.5,K-.55,.045,h+2.55,0x8f9698);for(const o of[1,-1]){const c=g.at(m+7.5+.95*0,K-.55),ry=Math.atan2(g.f[2]*o,g.f[3]*o);board(Q,v,v==='TAXI'?TAXI:BLUE,c[0]+g.f[2]*o*.06,h+2.1,c[1]+g.f[3]*o*.06,ry,1.7,.45)}}}
   })
  }
  g.world()
 }
 const poolGeo=new T.CircleGeometry(1,28);poolGeo.rotateX(-Math.PI/2);
 const poolMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,uniforms:{n:U.night},
  vertexShader:'varying vec2 p;varying float f;void main(){p=position.xz;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);f=exp(q.z*.0022);gl_Position=projectionMatrix*q;}',
  fragmentShader:'varying vec2 p;varying float f;uniform float n;void main(){float d=clamp(1.-dot(p,p),0.,1.);gl_FragColor=vec4(vec3(1.,.9,.72)*d*d*.3*n*f,1.);}'});
 function* cell(c){
  const g=new Mason.Builder(0),Q={p:[],n:[],u:[],i:[]},grp=new T.Group(),col=[],planes=[];c.grp=grp;c.col=col;c.planes=planes;grp.name='Airport ground';
  const solid=(x,z,w,d,ry,y0,y1)=>{const o=addCol(x,z,w,d,ry,'airport');o.y0=y0;o.y1=y1;col.push(o)};
  for(const [kind,v] of c.L){
   if(kind==='jet'){if(v.dock){const [t,x,z,h]=v.dock,[L,,w,,,,,cy]=TYPE[t],n=v.length;v[n-1][1]=v[n-2][1]=lvl(x+Math.cos(h)*L*.4,z+Math.sin(h)*L*.4)+cy-w*.21+2.78}jet(g,v);for(let k=1;k<v.length;k++){const [a,y,b]=v[k-1],[d,Y,e]=v[k];solid((a+d)/2,(b+e)/2,Math.hypot(d-a,e-b)/2,1.6,Math.atan2(-(e-b),d-a),Math.min(y,Y)-3,Math.max(y,Y))}
    if(v.gate){const [x,y,z]=v[0],[X,,Z]=v[1],l=Math.hypot(X-x,Z-z)||1,ux=(X-x)/l,uz=(Z-z)/l;for(const s of[-1,1])board(Q,v.gate,GATE,x+ux*3-uz*s*2.4,y+.2,z+uz*3+ux*s*2.4,Math.atan2(-uz*s,ux*s),2.8,1.1);g.frame(x+ux*3,z+uz*3,ux,uz,-uz,ux);g.box(-1.4,1.4,y,y+1.4,-2.35,2.35,0x1b1d20,0,'');g.world()}}
   if(kind==='plane'){
    const [t,x,z,h,ref]=v,[L,sp,w,,,ch,at,cy,tall]=TYPE[t],y=lvl(x+Math.cos(h)*L*.4,z+Math.sin(h)*L*.4),m=new T.Mesh(planeMesh(t,looks(ref,t,x),1),Mason.material());m.position.set(x,y,z);m.rotation.y=-h;m.castShadow=m.receiveShadow=true;m.name='Aircraft';m.userData.look=[t,looks(ref,t,x)];m.userData.lod=1;grp.add(m);planes.push(m);
    const p=(u,d=0)=>[x+u*Math.cos(h)-d*Math.sin(h),z+u*Math.sin(h)+d*Math.cos(h)];solid(...p(L/2),L/2,w/2,-h,y+cy-w/2,y+cy+w/2);for(const d of[-1,1])solid(...p(L*at+2,d*sp*.17),2.2,1.2,-h,y,y+cy);
    for(const [k,X,Z,a,sill] of v.cars){vehicle(g,k,X,Z,a,sill);const [p,q,b]=SIZE[k],m=(p+q)/2,Y=lvl(X,Z);solid(X+m*Math.cos(a),Z+m*Math.sin(a),(q-p)/2,b,-a,Y,Y+2.4)}
   }
   if(kind==='hold'){                        // signs beside the holding line, on the grass, read from the taxiway
    const p=v,R=p.ref.replace(/0(\d)/g,'$1').replace('/','-');
    for(const e of[-1,1]){let d=12,o;do{o=[p.x-p.vz*d*e,p.z+p.vx*d*e]}while(cls(...o)!==1&&++d<40);if(d>39)continue;
     o=[o[0]-p.vz*2.4*e,o[1]+p.vx*2.4*e];const y=lvl(...o),ry=Math.atan2(p.vx,p.vz),n=p.name?1:0,w=2.7+n*1.3;g.frame(...o,p.vz,-p.vx,p.vx,p.vz);
     g.box(-w/2-.06,w/2+.06,y+.3,y+1.36,-.11,.11,0x24262a,0,'');for(const u of[-w*.32,w*.32])g.box(u-.05,u+.05,y-.1,y+.3,-.05,.05,0xd98a2b,0,'');g.world();
     const at=(u,k)=>[o[0]+p.vz*u+p.vx*.13*k,y+.35,o[1]-p.vx*u+p.vz*.13*k];board(Q,R,RED,...at(n*.65,1),ry,2.6,.95);if(n){board(Q,p.name,HERE,...at(-1.35,1),ry,1.25,.95);board(Q,p.name,HERE,...at(0,-1),ry+Math.PI,1.25,.95)}}}
   if(kind==='cars'){const L=parked(v);if(L.length){const m=instanced(carShape(),L);m.userData.at=tkey(Math.floor(v.x/128),Math.floor(v.z/128));grp.add(m)}yield;const [F,P]=posts(v);for(const [,,x,z,on] of P)if(!on)solid(x,z,.3,.36,-F.a,v.g-1,levels(v)[0]);for(const [R] of parts(v).core)if(!R.some(p=>road(...p)))R.forEach((a,i)=>{const b=R[(i+1)%R.length];solid((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])/2,.08,Math.atan2(a[1]-b[1],b[0]-a[0]),v.g-1,levels(v)[0])})}
   if(kind==='label'){const big=v.s==='garage';let n=0;wallBoard(v,0,(e,w)=>{if(big?w<30||[2,5,9].some(d=>taken(e.x+e.n[0]*d,e.z+e.n[1]*d,v)):n>5)return;n++;const ry=Math.atan2(e.n[0],e.n[1]),o=big?.35:4.3,y=big?v.top-1.7:v.g+4.65;if(big){const t='GARAGE '+v.n;board(Q,t,BLUE,e.x+e.n[0]*o,y,e.z+e.n[1]*o,ry,11,2.75);board(Q,t,BLUE,e.x+e.n[0]*.16,levels(v)[0]-.42,e.z+e.n[1]*.16,ry,5.2,1.3)}else if(free(e,w,v.g,6.4)){board(Q,v.sign,BLUE,e.x+e.n[0]*o,y,e.z+e.n[1]*o,ry,5.2,1.3);board(Q,v.sub,BLUE,e.x+e.n[0]*o,y-1.25,e.z+e.n[1]*o,ry,5.2,1.2)}})}
   if(kind==='curb'){life(g,Q,v,solid);yield}
   if(kind==='gantry'){const [a,b,t]=v,l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,y=Math.max(lvl(...a),lvl(...b));g.frame(...a,ux,uz,-uz,ux);for(const u of[0,l])g.box(u-.22,u+.22,Math.min(lvl(...a),lvl(...b))-1,y+8.6,-.22,.22,0x9da2a4,0,'');for(const h of[7,8.4])g.box(0,l,y+h,y+h+.18,-.12,.12,0x9da2a4,0,'');g.world();const s=(a[0]+7010)*-uz+(a[1]-8350)*ux>0?1:-1;t.forEach((n,k)=>{const f=(k+.5)/2;for(const e of[s])board(Q,n,BLUE,a[0]+ux*l*f-uz*e*.3,y+6.3,a[1]+uz*l*f+ux*e*.3,Math.atan2(-uz*e,ux*e),l*.42,l*.105)})}
   if(kind==='sock'){const [x,z]=v,y=lvl(x,z);g.bar([x,y,z],[x,y+6,z],.09,0xe8e8e4);g.frame(x,z,.97,.24,-.24,.97);tube(g,[[.1,.45,.45,y+5.8],[1.2,.4,.4,y+5.75],[2.4,.32,.32,y+5.6],[3.6,.22,.22,y+5.35]],8,u=>u>1.2&&u<2.4?0xf3f1ea:0xe8662a);g.world()}
   yield
  }
  if(g.p.length)grp.add(yield*g.slowMesh('Airport equipment'));
  if(Q.i.length){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(Q.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(Q.n,3));b.setAttribute('uv',new T.Float32BufferAttribute(Q.u,2));b.setIndex(Q.i);const m=new T.Mesh(b,atlasMat());m.name='Airport signs';grp.add(m)}
  // Floodlit stands after dark: one pool of light under every gate
  const J=c.L.filter(q=>q[0]==='jet').map(q=>q[1]);
  if(J.length){const M=new T.InstancedMesh(poolGeo,poolMat,J.length*2),o=new T.Object3D();let n=0;for(const j of J)for(const f of[.35,1.25]){const a=j[0],b=j.at(-1),x=a[0]+(b[0]-a[0])*f,z=a[2]+(b[2]-a[2])*f;o.position.set(x,lvl(x,z)+.09,z);o.scale.setScalar(f<1?21:27);o.updateMatrix();M.setMatrixAt(n++,o.matrix)}M.name='Apron light';M.renderOrder=3;grp.add(M)}
  root.add(grp)
 }
 /* ==== lights: small in daylight, bright at night ==== */
 function lamps(){
  const P=[],K=[],B=[],A=[];for(const [x,z,c,h,b,dx,dz] of lights){P.push(x,(lvlSafe(x,z)??3)+h,z);const q=C(c),r=C(b);K.push(q.r,q.g,q.b);B.push(r.r,r.g,r.b);A.push(dx,dz)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setAttribute('back',new T.Float32BufferAttribute(B,3));g.setAttribute('aim',new T.Float32BufferAttribute(A,2));
  const o=new T.Points(g,glow());o.name='Airfield lights';o.frustumCulled=false;return o
 }
 let glowMat;
 function glow(){
  return glowMat??=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,uniforms:{night:U.night},
   vertexShader:'attribute vec3 back;attribute vec2 aim;varying vec3 c;varying float a;uniform float night;void main(){c=dot(cameraPosition.xz-position.xz,aim)<0.?back:color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp(mix(190.,1500.,night)/d,mix(1.6,4.,night),mix(9.,30.,night));a=mix(.4,1.,night)*exp(-d*d*mix(1.6e-6,2e-7,night));if(c.r+c.g+c.b<.01)gl_Position=vec4(2.,2.,2.,1.);}',
   fragmentShader:'varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*5.),w=exp(-r*r*40.);if(k*a<.01)discard;gl_FragColor=vec4((c*k*1.9+w*.8)*a,k*a);}'})
 }
 // The terrain loads by page, so heights of far lamps are filled in as it arrives
 const lvlSafe=(x,z)=>Survey.at?.(x,z)?Rebuild.surface(x,z):null;
 let points,lampAt='';
 function setLamps(p){const k=Math.floor(p.x/512)+'_'+Math.floor(p.z/512);if(k!==lampAt)setLamps.n=0;else if(points&&(!setLamps.again||(setLamps.t=(setLamps.t||0)+1)%20))return;lampAt=k;if(!points)root.add(points=lamps());const a=points.geometry.attributes.position;let miss=0;lights.forEach(([x,z,,h],i)=>{const y=lvlSafe(x,z);if(y!==null)a.setY(i,y+h);else if(Math.hypot(x-p.x,z-p.z)<700)miss++});a.needsUpdate=true;setLamps.again=miss&&(setLamps.n=(setLamps.n||0)+1)<40}
 /* ==== two aircraft on the move: one landing on 27R, one leaving from 27L ==== */
 const movers=[];
 function traffic(){
  if(!movers.length)for(const [t,l] of[['a321','silver'],['b738','blue']]){const m=new T.Mesh(planeMesh(t,l,0),Mason.material());m.rotation.order='YXZ';m.castShadow=true;m.name='Aircraft in flight';root.add(m);movers.push(m);
   const [L,sp,w,,sw,ch,at,cy,tall]=TYPE[t],q=new T.BufferGeometry(),y1=cy-w*.31+sp*.0475;m.userData.gear=at*L+ch*.82;
   q.setAttribute('position',new T.Float32BufferAttribute([w*1.25,1.2,.3,w*1.25,1.2,-.3,at*L+1,cy-w*.3,w*.55,at*L+1,cy-w*.3,-w*.55,at*L+sw+1,y1,sp/2,at*L+sw+1,y1,-sp/2,L,cy+w*.4,0],3));q.setAttribute('color',new T.Float32BufferAttribute([1,1,.95,1,1,.95,1,1,.95,1,1,.95,1,.1,.08,.1,1,.3,1,1,1],3));const o=new T.Points(q,glow());o.name='Aircraft lights';o.frustumCulled=false;m.add(o)}
  const now=Date.now()/1000,place=(m,r,s,h,pitch)=>{const [,A,B]=D.run.find(q=>q[0]===r),L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(A[0]-B[0])/L,uz=(A[1]-B[1])/L,x=B[0]+ux*s,z=B[1]+uz*s,g=m.userData.gear,lv=(s,k)=>{const f=clamp(s,0,L),v=lvlSafe(B[0]+ux*f,B[1]+uz*f);return v===null?m.userData[k]??3:m.userData[k]=v},a=lv(s,'n'),b=lv(s-g,'r');
   // it turns about the main wheels, which stay on the runway until h says otherwise
   pitch+=Math.atan2(b-a,g);m.position.set(x,b+h-g*Math.sin(pitch),z);m.rotation.y=Math.atan2(uz,-ux);m.rotation.z=pitch;m.visible=true};
  // every two minutes, by the clock, so everyone sees the same one
  {const t=now%120,v=70,td=320,far=2600,down=(far+td)/v,a=1.6,slow=(v-24)/a;let s,h=0,p=0;
   if(t<down){s=v*t-far;const d=td-s;h=d>200?d*.0524-3.4:7.08*(d/200)**1.48;p=-.045-.05*clamp((260-d)/260,0,1)}
   else{const q=t-down,e=Math.min(q,slow);s=td+v*e-a*e*e/2+(q-e)*24;p=-.095*Math.max(0,1-q/5)}
   place(movers[0],'09L/27R',s,h,p)}
  {const t=(now+55)%120,a=2.3,vr=76,tr=vr/a;let s=60,h=0,p=0;
   if(t<tr)s=60+a*t*t/2;else if(t<100){const q=t-tr;s=60+vr*tr/2+vr*q+.4*q*q;h=Math.max(0,q-2)**1.35*2.2;p=-Math.min(.2,q*.06)}
   place(movers[1],'09R/27L',s,h,p)}
 }
 let job;
 function stream(p,all){
  if(!ready||!W.scene)return;if(!root){root=new T.Group();root.name='Airport';W.city.add(root)}
  const off=Math.max(BOX[0]-p.x,p.x-BOX[2],BOX[1]-p.z,p.z-BOX[3]);root.visible=off<2500;if(root.visible)traffic();if(off>900&&!live.size)return;
  if(off<900)setLamps(p);
  for(const [k,c] of live)if(Math.hypot(c.x-p.x,c.z-p.z)>680){if(job?.c===c)job=null;c.grp?.removeFromParent();c.grp?.traverse(o=>{if(o.name!=='Aircraft'&&o.isMesh&&o.geometry!==carGeo&&o.geometry!==poolGeo)o.geometry.dispose()});c.col?.forEach(rmCol);live.delete(k)}
  const t0=performance.now();
  do{
   if(!job){let best=null;for(const [k,c] of plan){const d=Math.hypot(c.x-p.x,c.z-p.z);if(d<560&&!live.has(k)&&Survey.at(c.x,c.z)&&(!best||d<best[0]))best=[d,k,c]}if(!best)break;live.set(best[1],best[2]);job={c:best[2],it:cell(best[2])}}
   if(job.it.next().done)job=null
  }while(all||performance.now()-t0<3.5);
  // nothing stands on a tile that hasn't arrived
  for(const c of live.values())if(c.grp){c.grp.visible=Rebuild.tiles.has(tkey(Math.floor(c.x/128),Math.floor(c.z/128)));for(const m of c.grp.children)if(m.userData.at||m.userData.look){const k=m.userData.at??=tkey(Math.floor(m.position.x/128),Math.floor(m.position.z/128));m.visible=Rebuild.tiles.has(k)}}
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
 return {ground,cls,stream,STARTS,planeMesh,TYPE,LOOK,get data(){return D},get live(){return live},get doors(){return doors},get ready(){return ready},get root(){return root}}
})();
