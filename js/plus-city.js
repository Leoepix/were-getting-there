/* plus-city.js: SEPTA+ on the 1:1 map. After the story the player builds lines and runs them.
   The kinds, prices, riders and words are the first game's (air.js, plus.js, pitts.js).

   PlusLand  (plus-land.js) works out where a line runs
   Trains    runs every line, buses too: Trains.lay() takes the same timetable as the real ones
   Stations  holds the platforms: Stations.add()
   here      the saved lines, the control room in the city map, guideways, tunnels, stops,
             lifts, fares, and the flight to Pittsburgh

   Saved in Game.save.plus, as in the first game: r (the lines), lv, tot, free, seen, box, pg.
   sync() makes the city match it. See docs/septa-plus.md. */
'use strict';
const PlusCity=(()=>{
 const T=T3,P=Game.P,K=FriendKit,L=PlusLand,S=()=>Game.save,hyp=Math.hypot;
 const FRESH=()=>({r:[],n:0,lv:0,free:0,seen:0,tot:0,box:0,pg:{}});
 const num=(v,a,b,d=0)=>Number.isFinite(v)?clamp(v,a,b):d,line1=v=>String(v||'').slice(0,80);
 /* What a saved game may bring back. */
 function check(v){
  const o=FRESH();if(!v||typeof v!=='object')return o;
  for(const k of['n','tot','box'])o[k]=num(v[k],0,1e9);o.lv=Math.floor(num(v.lv,0,3));o.free=v.free?1:0;o.seen=v.seen?1:0;for(const k of['eat','view','coin','all'])if(v.pg?.[k])o.pg[k]=1;
  const ids=new Set();for(const r of Array.isArray(v.r)?v.r.slice(0,MAXR):[]){
   if(!r||!/^S\d{1,3}$/.test(r.id)||ids.has(r.id)||!PT[r.t]||!/^#[0-9a-f]{6}$/i.test(r.c)||!Array.isArray(r.p)||r.p.length>MAXP||r.p.some(p=>!Array.isArray(p)||!(Math.abs(p[0])<6e4&&Math.abs(p[1])<6e4)))continue;
   ids.add(r.id);o.r.push({id:r.id,t:r.t,c:r.c,p:r.p.map(p=>[+p[0],+p[1],p[2]?1:0,p[2]?line1(p[3]):'']),far:r.far&&r.t==='bullet'?1:0,paid:num(r.paid,0,1e9),free:r.free?1:0,n:line1(r.n),q:num(r.q,0,1e6)})
  }
  return o
 }
 Ride.FIELDS.plus=check;
 const X=()=>{const s=S();if(!s.plus||!Array.isArray(s.plus.r))s.plus=FRESH();s.plus.pg||={};return s.plus};
 const over0=()=>!!S().done||s8().end>0,can=()=>over0()||Dev.on,lv=()=>X().free?3:X().lv;
 /* ---- what each kind is made of ---- */
 const SHOW={rail:{spec:'R',kind:1},metro:{spec:'P',kind:3},sky:{kind:1},bullet:{kind:1},tram:{spec:'T'},bus:{}};
 const SLEEK={sides:'LR',dw:1.35,sill:.86,head:1.98,y1:2.24,skirt:-.34,taper:.3,rake:.5,front:'#1a2430',wall:'#d6dcdf',floorC:'#4a5058',under:'#2b2d31',seats:'pair',low:0,glide:1};
 function spec(r){
  const c=r.c,own=SHOW[r.t].spec;let s;
  if(own)s={...RailCars.SPEC[own],bands:r.t==='rail'?[[-.2,.2,c],[.02,.06,'#1f4f9e']]:r.t==='metro'?[[.58,.16,c]]:[[.42,.17,c],[.26,.08,'#2b2f33']],...r.t==='tram'?{ahead:6.6}:{seat:c}};
  else if(r.t==='sky')s={...SLEEK,L:17.5,W:2.7,floor:.62,doors:[-5,0,5],truck:6,top:2.5,nose:1.7,shell:'#dde3e6',roof:'#c3cbd0',bands:[[.56,.22,c]],seat:c};
  else if(r.t==='bullet')s={...SLEEK,L:24,W:3,floor:.7,doors:[-5.4,5.4],truck:8.4,top:2.56,nose:3.4,taper:.62,rake:1.5,shell:'#e6ebee',roof:'#cfd8de',bands:[[.58,.14,c],[.38,.05,c]],seat:c};
  else s={L:12.5,W:2.59,floor:BusCars.SPEC.F40.floor,doors:[-4.9,.97],dw:1.5,sides:'R',truck:3.3,nose:.9,taper:.1,low:1,ahead:5.35,back:1.55,seat:c,
   make(car){
    const b=BusCars.make('F40'),G=new T.Group();b.grp.position.set(0,-s.floor,3.27);G.add(b.grp);b.lights?.(true);
    return Object.assign(car,{grp:G,near:v=>b.near(v),open:(side,e)=>b.open(side>0?e:0),sign:(a,d)=>b.sign(a,d),drop:()=>b.dispose()})
   }};
  return s
 }
 /* ---- the lines that exist ---- */
 const lines=new Map(),failed=new Map();let root,ready=false,waiting=false;
 const key=r=>JSON.stringify([r.id,r.t,r.c,r.far?1:0,r.p]),others=id=>{const o=[];for(const r of X().r){if(r.id===id)break;const l=lines.get(r.id);if(l)o.push(l)}return o};
 function lay(l){
  const r=l.r,art=l.sv.art,k=L.KIND[r.t];RailCars.SPEC[art]=spec(r);RailPlan.rule(art,{v:k.V,acc:k.acc,lat:k.lat,dwell:k.dwell,pitch:k.pitch});
  CityMap.stations; // the real ones are read once, before any of these join them
  const kd=SHOW[r.t].kind;l.key=key(r);l.q=Trains.lay(l.sv,{color:r.c,plus:1,surf:(s,x,z,y)=>pave(l,L.spot(l,s).i,x,z,y),...kd===undefined?{}:{kind:kd}});l.chunks=new Map();l.access=[];l.floor=RailCars.SPEC[art].floor;
  const n=l.X.length;l.N=Array.from({length:n},(_,i)=>L.normal(l,i));l.parts=[];
  for(let i=0;i<n-1;){let j=i;while(j<n-1&&l.S[j]-l.S[i]<(l.street?60:96))j++;const m=i+j>>1;l.parts.push({i,j,x:l.X[m],z:l.Z[m],y:l.Y[m]});i=j}
  if(!l.street){const half=k.cars*k.pitch/2+3;l.half=half;l.inner=k.off+RailCars.SPEC[art].W/2+.09;l.near=new Float32Array(n).fill(1e9);for(let i=0;i<n;i++)for(const s of l.st)l.near[i]=Math.min(l.near[i],Math.abs(l.S[i]-s.s));for(const s of l.st)platform(l,s,k)}
  lines.set(r.id,l)
 }
 function platform(l,s,k){
  const plats=[1,-1].map(e=>{const c=[];for(let m=-l.half;m<=l.half+.1;m+=6){const q=L.spot(l,s.s+m*e),o=(l.inner+k.wide/2)*e;c.push([q.x+q.nx*o,q.z+q.nz*o,s.y])}return {c,w:c.map(()=>k.wide),isl:0,g:1,up:l.floor,pad:[]}});
  const y=s.y+l.floor,ring=p=>{const a=[],b=[];p.c.forEach((q,i)=>{const u=p.c[Math.max(0,i-1)],v=p.c[Math.min(p.c.length-1,i+1)],d=hyp(v[0]-u[0],v[1]-u[1]),nx=-(v[1]-u[1])/d*k.wide/2,nz=(v[0]-u[0])/d*k.wide/2;a.push([q[0]-nx,y,q[1]-nz]);b.unshift([q[0]+nx,y,q[1]+nz])});return [...a,...b]};
  s.P=plats;s.sta={n:s.name,m:l.r.t==='metro'?'S':'R',l:[l.r.id],u:l.up?0:1,plus:l.r.id,c:[s.x,s.z],y,mezz:null,F:plats.map(p=>['p',[ring(p)]]),S:[],W:[],E:[],C:[],P:plats,
   fact:{style:'modern',canopy:.7,label:s.name,roof:'#dfe4e6',post:'#8d969a',tile:'white',band:l.r.c}};
  Stations.add(s.sta,s.id)
 }
 function lift(id){
  const l=lines.get(id);if(!l)return;const on=Trains.ride?.q===l.q,at=on?{...P}:Stations.on?.plus===id?{...P}:null;
  if(at){const s=l.st.reduce((a,b)=>hyp(a.x-P.x,a.z-P.z)<hyp(b.x-P.x,b.z-P.z)?a:b);if(on)Trains.reset();Stations.reset();ground(s.gate?.x??s.x,s.gate?.z??s.z)}
  Trains.lift(id);for(const s of l.st)if(s.sta)Stations.drop(s.sta);for(const c of l.chunks.values())scrap(c);for(const s of l.st)if(s.house){scrap(s.house);s.house=null}
  delete RailCars.SPEC[l.sv.art];lines.delete(id)
 }
 /* The street's height. Lanes on big bridges and ramps know theirs; the others lie on what is drawn there,
    but a boulevard's fast lanes (2) go under the cross streets. */
 const pave=(l,i,x,z,y)=>{const h=l.soft[i]===1||l.soft[i]&&Rebuild.deckAt(x,z)==null?Rebuild.surface(x,z):Buses.surf(x,z,y);if(h===y&&Rebuild.deckAt(x,z,y+1)==null){const g=Rebuild.surface(x,z);if(Math.abs(g-y)<8)return g}return Number.isFinite(h)?h:y};
 const scrap=c=>{c.g.removeFromParent();disposeTree(c.g);c.col.forEach(rmCol)};
 const ground=(x,z)=>Rebuild.go({x,z}).catch(e=>console.warn(e));
 /* The saved game decides what exists: after loading, after a change, and when dev mode gives the save back. */
 function sync(){
  const s=X();for(const [id,l] of lines)if(!s.r.some(r=>r.id===id&&key(r)===l.key)){lift(id);return}
  for(const r of s.r){
   if(lines.has(r.id)||failed.get(r.id)===key(r))continue;if(!L.ready){L.load().catch(e=>console.warn(e));return}
   if(L.KIND[r.t].street&&!Traffic.ready){waiting=true;continue}
   const m=L.make(r,others(r.id));if(!m.l){failed.set(r.id,key(r));console.warn('SEPTA+ could not lay',r.id,m.bad);continue}
   lay(m.l);count();return
  }
 }
 /* ---- money and riders, as in the first game ---- */
 const stopsOf=r=>r.p.filter(p=>p[2]),hubs=()=>Quests.list.filter(q=>q.kind==='fun'||q.kind==='food');
 function cost(r,l){if(!l)return 0;const ty=PT[r.t];return Math.round((l.L/1000*ty.km+stopsOf(r).length*ty.st+(r.far?PGH.cost:0))/10)*10}
 function riders(r,l){
  if(!l)return 0;const ty=PT[r.t],A=stopsOf(r),H=hubs();let sum=0;
  A.forEach((p,i)=>{
   let v=(PCROWD[hoodAt(p[0],p[1])?.k]||2)*62,h=0,x=0,w=0,rival=0;for(const q of H)if(hyp(q.x-p[0],q.z-p[1])<316)h++;
   for(const q of CityMap.stations){const d=hyp(q.x-p[0],q.z-p[1]);if(d<173)x++;else if(d<316)w++;if(d<233&&({rail:'R',metro:'LBP'}[r.t]||'-').includes(q.mode))rival=1}
   for(const q of CityMap.stops){const d=hyp(q.x-p[0],q.z-p[1]);if(d<316)w++;if(d<233&&r.t==='tram')rival=1}
   for(const o of lines.values())if(o.r.id!==r.id)for(const q of o.st)if(!q.back){const d=hyp(q.x-p[0],q.z-p[1]);if(d<173)x++;else if(d<316)w++;if(d<233&&o.r.t===r.t)rival=1}
   v+=Math.min(3,h)*260+Math.min(3,x)*320+Math.min(6,w)*55;if(rival)v*=.7;const q=A[i-1];if(q&&hyp(q[0]-p[0],q[1]-p[1])<300)v*=.75;sum+=v
  });
  const n=A.length+(r.far?1:0),span=hyp(A[0][0]-A.at(-1)[0],A[0][1]-A.at(-1)[1]);
  sum=sum*ty.k*(.45+.55*clamp((n-1)/5))*(.7+.5*smooth(500,6000,span))*(r.t==='bullet'?2.1:1)+(r.far?PGH.pull:0);return Math.round(Math.min(sum,ty.cap)/10)*10
 }
 let total=0;
 function count(){
  const s=X();let t=0;for(const r of s.r){const l=lines.get(r.id);if(l)r.q=riders(r,l);t+=r.q||0}total=t;if(!s.free&&t>s.tot)s.tot=t;
  while(!s.free&&s.lv<3&&s.tot>=PLV[s.lv+1]){s.lv++;const k=PT[['','metro','sky','bullet'][s.lv]];setTimeout(()=>{UI.toast('Unlocked: '+(s.lv===1?'Subway and regional rail':k.n),k.d,7);Snd.play('stamp')},700)}
  return t
 }
 const pay=()=>X().r.reduce((a,r)=>a+(r.free?0:(r.q||0)*.011),0);
 /* ---- drawing what a line runs on ---- */
 const at=(l,i,o,y)=>{const n=l.N[i];return [l.X[i]+n[0]*o,l.Y[i]+y,l.Z[i]+n[1]*o]};
 /* A cross-section pulled along the line. Points go clockwise, seen looking ahead. */
 function sweep(g,l,i,j,pts,cols,glow=0){for(let k=1;k<pts.length;k++){const a=pts[k-1],b=pts[k],c=Array.isArray(cols)?cols[k-1]:cols;if(c)for(let n=i;n<j;n++)g.quad(at(l,n,a[0],a[1]),at(l,n,b[0],b[1]),at(l,n+1,b[0],b[1]),at(l,n+1,a[0],a[1]),c,glow)}}
 const zone=(l,i)=>l.near[i]<l.half+2&&l.near[i+1]<l.half+2;
 function runs(l,c,f){for(let i=c.i;i<c.j;){const z=zone(l,i);let j=i;while(j<c.j&&zone(l,j)===z)j++;f(i,j,z);i=j}}
 const yawAt=(l,i)=>{const n=l.N[i];return Math.atan2(n[1],-n[0])};
 const tileAt=(x,z)=>Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128)));
 function footing(x,z){ // the land, if a leg can stand on it
  if(!tileAt(x,z))return null;const y=Rebuild.surface(x,z);if(!Number.isFinite(y))return null;
  for(const [a,b] of[[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(GroundCover.at(x+a,z+b)==='road')return null;
  if(Rebuild.indoors(x,z,y)||Rails.below(x,y,z,1.5,9)||collide({x,y:y+1,z},1.1))return null;return y
 }
 function legs(l,c,g,col){
  const K0=l.r.t,w=K0==='bullet'?l.inner+2:K0==='rail'?3.1:2.6,under=K0==='rail'?2.3:K0==='sky'?1.55:1.5,stone='#b9bdb9',gap=K0==='rail'?30:26,end=(y,x,z)=>{const d=y-L.land(x,z);return d>1.5};
  for(let m=Math.ceil(l.S[c.i]/gap)*gap;m<l.S[c.j];m+=gap){
   const q=L.spot(l,m),st=l.st.find(s=>Math.abs(s.s-m)<l.half);if(K0==='bullet'&&!st)continue;
   let done=null;for(const u of[0,3,-3,6,-6,9,-9]){const p=L.spot(l,m+u),y=footing(p.x,p.z);if(y!==null){done={p,f:[[p.x,p.z,y]]};break}}
   if(!done)for(const u of[0,5,-5,10,-10]){const p=L.spot(l,m+u),f=[];for(const e of[-1,1])for(let o=3.5;o<20;o+=1.2){const x=p.x+p.nx*o*e,z=p.z+p.nz*o*e,y=footing(x,z);if(y!==null){f.push([x,z,y]);break}}if(f.length===2){done={p,f};break}}
   if(!done||!end(done.p.y,done.p.x,done.p.z))continue;
   const {p,f}=done,top=p.y-under,ry=Math.atan2(p.nz,-p.nx),wide=st?l.inner+L.KIND[K0].wide:w;
   // The cap that carries the deck, and the legs under it, a little wider at the foot.
   if(f.length===1){g.box(p.x,top-.45,p.z,wide*2,.9,1.7,stone,{ry});g.box(p.x,top-1.2,p.z,wide*1.1,.7,1.5,stone,{ry})}
   else{const [a,b]=f;g.rod(V3(a[0],top-.6,a[1]),V3(b[0],top-.6,b[1]),1.5,stone,{t:'box'});g.box(p.x,top-.3,p.z,wide*2,.7,1.5,stone,{ry})}
   for(const [x,z,y] of f){const r=f.length===1?1.05:.8;g.cyl(x,y-1.5,z,r,top-y+.9,stone);g.cyl(x,y-1,z,r+.35,1.25,'#a5a9a5');const o=addCol(x,z,r*.9,r*.9,ry,'prop');o.y0=y-2;o.y1=top;col.push(o)}
  }
 }
 const GUIDE={
  rail(l,c,g,w){
   runs(l,c,(i,j,z)=>{const e=z?3.72:4.5,top=z?-.3:.95;
    sweep(g,l,i,j,[[-e,-.3],[-e,top],[-e+.28,top],[-e+.28,-.3],[e-.28,-.3],[e-.28,top],[e,top],[e,-.9],[e-1,-2.3],[-e+1,-2.3],[-e,-.9],[-e,-.3]],['#c6c9c4',l.r.c,'#b9bcb7','#77726b','#b9bcb7',l.r.c,'#c6c9c4','#aeb2ad','#8f938f','#aeb2ad','#c6c9c4'])});
   const off=L.KIND.rail.off;for(const s of[-1,1])for(const r of[-.7175,.7175]){const o=s*off+r;sweep(g,l,c.i,c.j,[[o-.04,-.3],[o-.04,0],[o+.04,0],[o+.04,-.3]],['#6b5140','#c9cdd0','#6b5140'])}
   for(let i=c.i;i<c.j;i++)for(let k=0;k<5;k++)for(const s of[-1,1]){const p=at(l,i,s*off,-.24),q=at(l,i+1,s*off,-.24);g.box(lerp(p[0],q[0],k/5),lerp(p[1],q[1],k/5),lerp(p[2],q[2],k/5),2.5,.1,.24,'#8d8a83',{ry:yawAt(l,i)})}
   // Wires, and a mast each 50 m on both sides.
   for(const s of[-1,1])for(const [y,k] of[[5.97,.014],[7.1,.012]])for(let i=c.i;i<c.j;i++)w.rod(V3(...at(l,i,s*off,y)),V3(...at(l,i+1,s*off,y)),k,'#3a3d40');
   for(let i=c.i;i<c.j;i++)if(i%10===0&&!(l.near[i]<l.half+4)){for(const s of[-1,1]){g.rod(V3(...at(l,i,s*4.3,-.3)),V3(...at(l,i,s*4.3,7.7)),.12,'#6c7478');g.rod(V3(...at(l,i,s*4.3,7.1)),V3(...at(l,i,s*off,7.1)),.05,'#6c7478');g.rod(V3(...at(l,i,s*4.3,6.1)),V3(...at(l,i,s*off,5.97)),.04,'#6c7478')}}
  },
  sky(l,c,g){
   const e=3.75,off=L.KIND.sky.off;runs(l,c,(i,j,z)=>{const w=z?3.3:e;sweep(g,l,i,j,[[-w,-.3],[-w,.25],[-w+.16,.25],[-w+.16,-.22],[w-.16,-.22],[w-.16,.25],[w,.25],[w,-.35],[w*.72,-1.5],[-w*.72,-1.5],[-w,-.35]],[l.r.c,'#f4f6f6','#d5dadc','#8f969a','#d5dadc','#f4f6f6',l.r.c,'#e8ebec','#7d8589','#e8ebec'])});
   for(const s of[-1,1])for(const r of[-.72,.72]){const o=s*off+r;sweep(g,l,c.i,c.j,[[o-.15,-.22],[o-.15,-.02],[o+.15,-.02],[o+.15,-.22]],['#3d4449','#4b5359','#3d4449'])}
   for(let i=c.i;i<c.j;i++)if(i%5===0)for(const s of[-1,1]){const p=at(l,i,s*3.78,-.02);g.box(p[0],p[1],p[2],.05,.09,.5,'#ffe2ae',{glow:2.6,ry:yawAt(l,i)})}
  },
  bullet(l,c,g){
   const off=L.KIND.bullet.off;for(const s of[-1,1])for(const r of[-.72,.72]){const o=s*off+r;sweep(g,l,c.i,c.j,[[o-.07,.02],[o+.07,.02],[o+.07,-.1],[o-.07,-.1],[o-.07,.02]],l.r.c,2.4)}
   runs(l,c,(i,j,z)=>{if(z)sweep(g,l,i,j,[[-l.inner+.15,-.5],[l.inner-.15,-.5],[l.inner-.15,-1.5],[-l.inner+.15,-1.5],[-l.inner+.15,-.5]],['#9aa3a8','#e8ebec','#7d8589','#e8ebec'])});
   // Rings of light to fly through.
   for(let i=c.i;i<c.j;i++)if(i%16===0&&l.near[i]>l.half+20){const n=28,R=8.2,p=k=>{const a=k/n*TAU;return V3(...at(l,i,Math.cos(a)*R,1.7+Math.sin(a)*R))};for(let k=0;k<n;k++)g.rod(p(k),p(k+1),.19,k%7<1?'#ffffff':l.r.c,{glow:k%7<1?3.4:1.9})}
  },
  metro(l,c,g){
   const off=L.KIND.metro.off,H=Rails.CEIL.S,A='#c9ccc6',side=z=>z?l.inner+L.KIND.metro.wide+.04:4.2;
   runs(l,c,(i,j,z)=>{const w=side(z),a=z?'#e3e4de':'#8b8c87',b=z?l.r.c:'#73746f';
    sweep(g,l,i,j,[[-w,-.62],[w,-.62]],'#55534e');sweep(g,l,i,j,[[w,H],[-w,H]],z?'#b4b6b1':'#6d6e6a');
    for(const s of[-1,1]){sweep(g,l,i,j,[[s*w,-.62],[s*w,z?l.floor+2.25:1.1],[s*w,z?l.floor+2.6:1.3],[s*w,H]],[a,b,a]);if(z){const q=s*l.inner;sweep(g,l,i,j,[[q,-.62],[q,l.floor-.12],[q,l.floor+.004]],['#4a4a47','#8b8d8c']);sweep(g,l,i,j,[[q,l.floor+.012],[q+s*.5,l.floor+.012]],'#e2ba34')}}
    // The end walls of a station, beside the running tunnel.
    for(const [n,edge] of[[i,i>0&&zone(l,i-1)!==z],[j,j<l.X.length-1&&zone(l,j)!==z]])if(z&&edge)for(const s of[-1,1])g.quad(at(l,n,s*4.2,-.62),at(l,n,s*w,-.62),at(l,n,s*w,H),at(l,n,s*4.2,H),'#d5d6d0')
   });
   for(const e of[0,l.X.length-1])if(e===c.i||e===c.j)g.quad(at(l,e,-4.2,-.62),at(l,e,4.2,-.62),at(l,e,4.2,H),at(l,e,-4.2,H),'#5d5e5a');
   for(const s of[-1,1])for(const r of[-.7175,.7175]){const o=s*off+r;sweep(g,l,c.i,c.j,[[o-.04,-.4],[o-.04,0],[o+.04,0],[o+.04,-.4]],['#5b4a3e','#c3c8ca','#5b4a3e'])}
   for(let i=c.i;i<c.j;i++){if(i%3===0&&!zone(l,i))for(const s of[-1,1]){const p=at(l,i,s*4.1,2.5);g.box(p[0],p[1],p[2],.1,.16,.9,'#fff1cf',{ry:yawAt(l,i)})}if(i%4===0&&l.near[i]>l.half){const p=at(l,i,0,H/2-.3);g.box(p[0],p[1],p[2],.4,H+.62,.5,'#7c7d78',{ry:yawAt(l,i)})}}
  }
 };
 /* Platforms in the air: the slab, a yellow edge, and a glass rail at the back. */
 function slab(l,c,g){
  const f=l.floor,w=L.KIND[l.r.t].wide;runs(l,c,(i,j,z)=>{
   if(!z)return;for(const s of[-1,1]){const a=s*l.inner,b=a+s*w,lo=Math.min(a,b),hi=Math.max(a,b);sweep(g,l,i,j,[[hi,f-.02],[hi,f-.55],[lo,f-.55],[lo,f-.02]],['#d8dcdb','#8d9394','#d8dcdb']);sweep(g,l,i,j,s>0?[[a,f+.015],[a+.5,f+.015]]:[[a-.5,f+.015],[a,f+.015]],'#e2ba34');
    const e=b-s*.07;for(const k of[0,1]){const q=[[e,f],[e,f+1.15]];sweep(g,l,i,j,k?q:q.reverse(),'#a9c4cc')}for(let n=i;n<j;n++)g.rod(V3(...at(l,n,e,f+1.17)),V3(...at(l,n+1,e,f+1.17)),.045,'#3a4042');
    for(const [n,end] of[[i,!i||!zone(l,i-1)],[j,j>=l.X.length-1||!zone(l,j)]])if(end){const u=at(l,n,lo,f-.55),v=at(l,n,hi,f-.55),x=at(l,n,hi,f+1.15),y=at(l,n,lo,f+1.15);g.quad(u,v,x,y,'#c3cccf');g.quad(v,u,y,x,'#c3cccf')}}
  })
 }
 /* Trolley track in the pavement, and the wire over it. */
 function rails(l,c,g){
  const q=[];for(let m=l.S[c.i];m<=l.S[c.j]+.01;m+=Math.min(4,Math.max(.1,l.S[c.j]-m)||5)){const p=L.spot(l,m);p.h=pave(l,p.i,p.x,p.z,p.y)+.045;q.push(p)}
  for(let k=1;k<q.length;k++){const a=q[k-1],b=q[k];for(const r of[-.7175,.7175]){const s=(o,e,h)=>[[a.x+a.nx*(o-e),a.h+h,a.z+a.nz*(o-e)],[a.x+a.nx*(o+e),a.h+h,a.z+a.nz*(o+e)],[b.x+b.nx*(o+e),b.h+h,b.z+b.nz*(o+e)],[b.x+b.nx*(o-e),b.h+h,b.z+b.nz*(o-e)]];g.quad(...s(r,.15,0),'#33343a');g.quad(...s(r,.045,.008),'#b9bec1')}
   g.rod(V3(a.x,a.h+5.52,a.z),V3(b.x,b.h+5.52,b.z),.012,'#2e3134');if(k%8===1){const e=walkway(a,2,13);if(e){g.cyl(e.x,e.y,e.z,.11,6.2,'#4e5658');g.rod(V3(e.x,e.y+6,e.z),V3(a.x,a.h+5.56,a.z),.03,'#4e5658')}}}
 }
 /* The sidewalk to the right of a spot in the street. */
 function walkway(p,a,b){for(let o=a;o<b;o+=.35){const x=p.x+p.nx*o,z=p.z+p.nz*o;if(GroundCover.at(x,z)==='walk'){const u=x+p.nx*.45,v=z+p.nz*.45,y=Rebuild.surface(u,v);return Number.isFinite(y)?{x:u,y,z:v}:null}}return null}
 function chunk(l,c){
  const o={g:new T.Group(),col:[],full:tileAt(c.x,c.z)},g=new GB(),w=new GB();o.g.name='SEPTA+ '+l.r.id;
  if(l.street){if(l.r.t==='tram')rails(l,c,g)}
  else{GUIDE[l.r.t](l,c,g,w);if(l.up){slab(l,c,g);if(o.full)legs(l,c,g,o.col)}}
  if(g.p.length)o.g.add(l.up?g.mesh(MAT.vc):new T.Mesh(g.geo(),Rails.lit));if(w.p.length){const m=w.mesh(MAT.vc);m.castShadow=false;o.g.add(m)}
  o.g.traverse(m=>{m.matrixAutoUpdate=false});root.add(o.g);return o
 }
 /* ---- the way in: a lift on the sidewalk, or a stop sign ---- */
 function gate(s){
  if(s.gate)return true;const q=s.ask??={x:s.x,z:s.z};if(Quests.settle(q)&&q.spot&&hyp(q.spot.x-s.x,q.spot.z-s.z)<130){s.gate=q.spot;return true}
  // No sidewalk there: the edge of the nearest street.
  if((s.tries=(s.tries||0)+1)>40){const e=L.lanes(s.x,s.z,170)[0];if(e){const p=Traffic.at(e.e.lanes[0],e.s,{}),x=p.x-p.dz*4.5,z=p.z+p.dx*4.5,y=Rebuild.surface(x,z);if(Number.isFinite(y))s.gate={x,y,z,a:Math.atan2(-p.dz,p.dx)}}}
  return !!s.gate
 }
 const badge=(l,text,w=768)=>Stations.sign(text,{badge:l.r.id,color:l.r.c,dark:lum(l.r.c)>.5,bg:'#14161a',w});
 function house(l,s){
  const o={g:new T.Group(),col:[]},g=new GB(),gl=new GB(),G=s.gate,c=l.r.c,a=G.a,A=(u,v)=>{const p=L2W({x:G.x,z:G.z,ry:a},u,v);return [p.x,p.z]},box=(u,y,v,w,h,d,k,e)=>{const [x,z]=A(u,v);g.box(x,y,z,w,h,d,k,{ry:a,...e})};
  // The lift stands behind the spot you walk up to.
  const v=-1.9,f=G.y,top=l.up?s.y+l.floor:f,H=l.up?top+3.2:f+3.3;s.liftAt=A(0,v);
  for(const x of[-1.25,1.25])for(const z of[-1.25,1.25]){const [p,q]=A(x,v+z);g.bx(p,f-.5,q,.2,H-f+.5,.2,'#7c868b',{ry:a})}
  for(const [x,z,w,d] of[[-1.2,0,.05,2.3],[1.2,0,.05,2.3],[0,-1.2,2.3,.05]]){const [p,q]=A(x,v+z);gl.bx(p,f,q,w,H-f,d,'#9fc0cc',{ry:a})}
  {const [p,q]=A(0,v+1.2);gl.bx(p,f+2.5,q,2.3,H-f-2.5,.05,'#9fc0cc',{ry:a})}
  box(0,f+.06,v,2.9,.14,2.9,'#8f9698');box(0,H+.1,v,3.1,.24,3.1,c);box(0,f+1.2,v+1.16,1.5,2.4,.06,'#c3cbd0');box(0,f+1.2,v+1.2,.04,2.4,.03,'#3a4042');box(.95,f+1.2,v+1.24,.12,.22,.04,'#ffe2ae',{glow:2});
  for(let y=f+4;y<H-1;y+=4)box(0,y,v,2.66,.14,2.66,'#7c868b');
  {const q=addCol(...A(0,v),1.4,1.4,a,'prop');q.y0=f-2;q.y1=f+4;o.col.push(q)}
  const e=(G.x-s.x)*L.spot(l,s.s).nx+(G.z-s.z)*L.spot(l,s.s).nz>0?0:1,p=s.P[e],i=p.c.length>>1,m=p.c[i],n=L.spot(l,s.s),sg=e?-1:1,back=[m[0]+n.nx*sg*(p.w[i]/2-.2),m[1]+n.nz*sg*(p.w[i]/2-.2)];
  s.doors=s.P.map((p,k)=>{const m=p.c[i],b=k?-1:1,d=p.w[i]/2-.95;return {x:m[0]+n.nx*b*d,z:m[1]+n.nz*b*d,y:s.y+l.floor}});
  // A covered bridge from the top of the lift to the platform on its side.
  if(l.up){const [x,z]=A(0,v),dx=back[0]-x,dz=back[1]-z,d=hyp(dx,dz);if(d>1.5){const ry=Math.atan2(-dz,dx),u=x+dx/2,w=z+dz/2;g.box(u,top-.25,w,d,.4,2.3,'#d8dcdb',{ry});g.box(u,top+2.95,w,d,.16,2.5,c,{ry});for(const k of[-1.1,1.1]){gl.box(u+Math.sin(ry)*k,top+1.4,w+Math.cos(ry)*k,d,2.8,.05,'#9fc0cc',{ry});for(let t=0;t<=d;t+=4)g.bx(x+dx*t/d+Math.sin(ry)*k,top,z+dz*t/d+Math.cos(ry)*k,.1,2.9,.1,'#7c868b',{ry})}}}
  // And its door on each platform.
  for(const q of s.doors){const t=Math.atan2(n.nz,-n.nx),b=q===s.doors[0]?1:-1,x=q.x+n.nx*b*.72,z=q.z+n.nz*b*.72;g.bx(x,q.y,z,.16,2.5,1.9,c,{ry:t+Math.PI});g.bx(x-n.nx*b*.07,q.y,z-n.nz*b*.07,.1,2.2,1.4,'#c3cbd0',{ry:t+Math.PI})}
  if(l.up)o.g.add(g.mesh(MAT.vc));else{const top=new GB();o.g.add(g.mesh(MAT.vc));top.p.length}
  if(gl.p.length){const q=gl.mesh(glass??=new T.MeshStandardMaterial({color:'#a9c8d2',transparent:true,opacity:.28,roughness:.1,metalness:.2,depthWrite:false}));q.castShadow=false;o.g.add(q)}
  {const [x,z]=A(0,v+1.34);Stations.hang(o.g,badge(l,s.name),x,f+2.82,z,a,2.7,true)}
  root.add(o.g);return o
 }
 let glass=null;
 function pole(l,s){
  const e=walkway(s,1.6,14)||(()=>{const x=s.x+s.nx*5,z=s.z+s.nz*5,y=Rebuild.surface(x,z);return Number.isFinite(y)?{x,y,z}:null})();if(!e)return null;
  const o={g:new T.Group(),col:[]},g=new GB(),a=Math.atan2(s.tx,s.tz),x=e.x+s.tx*5.4,z=e.z+s.tz*5.4;s.gate={x,y:e.y,z,a:Math.atan2(-s.nx,-s.nz)};
  g.cyl(x,e.y,z,.05,3,'#4e5658');g.box(x,e.y+2.1,z,.5,.05,.03,l.r.c,{ry:a});g.box(x-s.tx*2.4,e.y+.45,z-s.tz*2.4,.42,.07,1.9,l.r.c,{ry:a});for(const k of[-.75,.75])g.bx(x-s.tx*(2.4+k),e.y,z-s.tz*(2.4+k),.36,.43,.07,'#3a4042',{ry:a});
  o.g.add(g.mesh(MAT.vc));Stations.hang(o.g,badge(l,s.name),x,e.y+2.6,z,a,1.9,true);root.add(o.g);return o
 }
 /* ---- every frame ---- */
 const near=(l,c,v)=>hyp(c.x-v.x,c.z-v.z);
 let tick=0,slow=0,box=0;
 function stream(view){
  const under=Trains.under||Stations.on&&Stations.on.u;let made=false;
  for(const l of lines.values()){
   const far=l.street?280:l.up?1250:560;
   if(l.street&&l.r.t==='bus')l.parts.length=0;
   l.parts.forEach((c,i)=>{
    const d=near(l,c,view),has=l.chunks.get(i);
    if(has){if(d>far+180||has.full===false&&d<700&&tileAt(c.x,c.z)){scrap(has);l.chunks.delete(i)}else if(!l.up)has.g.visible=!!under}
    else if(!made&&d<far&&(l.up&&!l.street||under||l.street&&tileAt(c.x,c.z))){l.chunks.set(i,chunk(l,c));made=true}
   });
   for(const s of l.st){
    const d=hyp(s.x-view.x,s.z-view.z);
    if(s.house){if(d>800){scrap(s.house);s.house=null}}
    else if(!made&&d<(l.street?200:420)&&tileAt(s.x,s.z)){if(l.street){if((s.tries=(s.tries||0)+1)<60)s.house=pole(l,s)}else if(gate(s))s.house=house(l,s);made=!!s.house}
   }
  }
 }
 function update(dt){
  if(!ready)return;if((slow-=dt)<=0){slow=.6;sync()}
  const s=X();hello(dt);if(!lines.size){Hud.board('plus-board',null);return}
  if((tick-=dt)<=0){tick=.05;stream(Rebuild.flight||P)}
  if((box-=dt)<=0){box=.4;board()}
  if(!(dt>0)||Hud.paused)return;s.box+=pay()/60*dt;wait+=dt;if(wait>150){wait=0;const n=Math.floor(s.box);if(n>0){s.box-=n;Ride.earn(n,'',true,1);UI.toast('SEPTA+ fares: '+$n(n),total.toLocaleString('en-US')+' riders a day',3)}}
 }
 let wait=0;
 /* What comes next, at a stop in the street. */
 function board(){
  let b=null,bd=9;if(!Hero.inside()&&!Driver.on)for(const l of lines.values())if(l.street)for(const s of l.st)if(s.gate){const d=hyp(s.gate.x-P.x,s.gate.z-P.z);if(d<bd){bd=d;b=[l,s]}}
  Hud.board('plus-board',b&&{tag:b[0].r.id,tone:b[0].r.c,title:b[1].name,rows:Trains.arrivals(b[1].id).slice(0,2).map(a=>({tag:b[0].r.id,tone:b[0].r.c,to:a.to,say:a.say}))})
 }
 /* ---- E ---- */
 function stand(l,s,k=0){
  const q=s.doors?.[k]||(()=>{const p=s.P[k],m=p.c[p.c.length>>1];return {x:m[0],z:m[1],y:s.y+l.floor}})(),n=L.spot(l,s.s);
  Metro.reset();Stations.on=s.sta;Object.assign(P,{x:q.x-n.nx*(k?-1:1)*.7,y:q.y,z:q.z-n.nz*(k?-1:1)*.7,vy:0,kx:0,kz:0,yaw:Math.atan2(-n.tx*(k?-1:1),-n.tz*(k?-1:1)),pitch:-.05})
 }
 const street=s=>{const g=s.gate;Stations.reset();Metro.reset();Object.assign(P,{x:g.x+Math.sin(g.a)*.4,y:g.y,z:g.z+Math.cos(g.a)*.4,vy:0,kx:0,kz:0,yaw:g.a+Math.PI})};
 function prompts(put){
  if(!lines.size||UI.fading||Depths.on)return;
  const r=Trains.ride,here=Stations.on?.plus;
  if(r){const l=[...lines.values()].find(l=>l.q===r.q);if(l?.r.far&&r.o.stop&&r.o.stop.id===l.st.at(-1).id)put(P.x,P.y,P.z,3,'Stay on to Pittsburgh',()=>West.go(l));return}
  for(const l of lines.values())if(!l.street)for(const s of l.st){
   if(!s.house||hyp(s.x-P.x,s.z-P.z)>170)continue;
   if(here===l.r.id&&Stations.on===s.sta)s.doors.forEach((d,k)=>{put(d.x,d.y,d.z,1.5,'Lift to the street',()=>UI.fade(()=>street(s),'',.1));const n=L.spot(l,s.s),e=k?-1:1;put(d.x+n.tx*4,d.y,d.z+n.tz*4,1.5,'Cross to trains to '+l.sv.to[1-k],()=>UI.fade(()=>stand(l,s,1-k),'',.1));if(l.r.far&&s===l.st.at(-1))put(d.x-n.tx*4,d.y,d.z-n.tz*4,1.6,'Fly on to Pittsburgh',()=>West.go(l))});
   else if(!here)put(s.gate.x,s.gate.y,s.gate.z,1.9,`${l.r.id} ${l.up?'up':'down'} to the platforms`,()=>UI.fade(()=>stand(l,s,0),`<small>${esc(PT[l.r.t].n)} ${l.r.id}</small>${esc(s.name)}`,.3))
  }
 }
 /* To a stop from anywhere: the map's "Take me there" and dev mode. */
 async function go(id,k=0){
  const l=lines.get(id),s=l?.st[k];if(!s)return false;
  if(l.street){const ok=await Rebuild.go({x:s.x+s.nx*6,z:s.z+s.nz*6});return ok}
  return Rebuild.aboard({x:s.x,z:s.z},()=>{stand(l,s,0);return true})
 }
 /* ---- trees keep clear of anything low enough to reach (city-trees.js) ---- */
 function room(i,j,A){
  const x=i*128,z=j*128;for(const l of lines.values())if(!l.street&&l.up)for(const c of l.parts){if(hyp(c.x-x-64,c.z-z-64)>190)continue;for(let n=c.i;n<c.j;n+=2){if(l.Y[n]-L.land(l.X[n],l.Z[n])>26)continue;const m=Math.min(n+2,l.X.length-1);A.push([l.X[n],l.Z[n],l.X[m],l.Z[m],zone(l,n)?l.inner+5:5.5])}}
 }
 /* ---- names ---- */
 const short=n=>n.replace(/Christopher Columbus/,'Columbus').replace(/^(North|South|East|West) /,(m,a)=>a[0]+' ').replace(/ (Street|Avenue|Boulevard|Road|Lane|Drive|Pike|Parkway)$/,'').replace(/ (St|Ave|Av|Blvd|Rd|Ln|Dr|Pkwy)\.?$/i,'');
 const streetName=(x,z)=>{const q=Rebuild.nearestStreet(x,z);return q&&hyp(q[1]-x,q[2]-z)<70&&q[0]!=='Philadelphia'?title(short(q[0])):null};
 const title=n=>n===n.toUpperCase()?n.toLowerCase().replace(/(^|[\s\-'.])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/'S\b/g,'’s'):n;
 function name(x,z,used){
  let n=null,b=130;for(const q of hubs()){const d=hyp(q.x-x,q.z-z);if(d<b){b=d;n=q.n}}for(const q of CityMap.stations){const d=hyp(q.x-x,q.z-z);if(d<b){b=d;n=q.name}}
  if(!n){const a=streetName(x,z);if(a){let c=null;for(const u of[25,50,80,120]){for(const [i,j] of[[u,0],[-u,0],[0,u],[0,-u],[u,u],[-u,-u],[u,-u],[-u,u]]){const w=streetName(x+i,z+j);if(w&&w!==a){c=w;break}}if(c)break}n=a+(c?' & '+c:'')}}
  n||=OuterMap.town?.(x,z)?.n||hoodAt(x,z)?.n||'Stop';let m=n,k=2;while(used.includes(m))m=n+' '+k++;return m
 }
 /* ---- the control room: a page of the city map ---- */
 let on=false,ed=null,old=null,plan=null,tool=1,sel=-1,pick=null,un=[],el,dialog,tab;
 const Kn=n=>Math.round(n).toLocaleString('en-US'),ask=()=>CityMap.ask();
 function show(v){on=v;dialog.classList.toggle('plus',v);tab.setAttribute('aria-pressed',String(v));if(!v){ed=old=plan=null;sel=-1}else{L.load().then(()=>{if(on)panel()}).catch(e=>UI.toast('The land survey didn’t load',e.message,4));count();panel()}ask()}
 function open(){if(!dialog.open)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG',key:'g'}));if(!on)show(true)}
 function start(id){
  const s=X();if(id){old=s.r.find(r=>r.id===id);ed=JSON.parse(JSON.stringify(old))}
  else{let n=1;while(s.r.some(r=>r.id==='S'+n))n++;ed={id:'S'+n,t:lv()>=2?'sky':lv()>=1?'metro':'bus',c:PCOL[(n-1)%PCOL.length],p:[]};old=null}
  un=[];sel=-1;tool=1;calc();panel();ask()
 }
 const push=()=>{un.push(JSON.stringify(ed));if(un.length>60)un.shift()};
 function undo(){const s=un.pop();if(!s)return;ed=JSON.parse(s);sel=-1;Snd.play('ui');calc();panel();ask()}
 function calc(){plan=L.make(ed,others(old?ed.id:null));if(plan.l){plan.cost=cost(ed,plan.l);plan.riders=riders(ed,plan.l)}if(ed.p.length>MAXP)plan.bad.push({x:ed.p[0][0],z:ed.p[0][1],b:1,t:`Too many points. ${MAXP} is the limit.`})}
 const price=()=>{if(X().free)return 0;const n=plan?.cost||0;return old&&!old.free?n-Math.round((old.paid||0)*.85):n};
 const snap=(x,z)=>L.KIND[ed.t].street?L.snap(x,z):[x,z];
 function tap(x,z,reach){
  if(!on)return false;if(!L.ready)return true;
  if(!ed){let b=null,bd=reach*2;for(const l of lines.values())for(let i=0;i<l.X.length;i+=3){const d=hyp(l.X[i]-x,l.Z[i]-z);if(d<bd){bd=d;b=l.r.id}}pick=b===pick?null:b;panel();ask();return true}
  let hit=-1,bd=reach*1.3;ed.p.forEach((p,i)=>{const d=hyp(p[0]-x,p[1]-z);if(d<bd){bd=d;hit=i}});
  if(hit>=0&&tool!=='move'){sel=sel===hit?-1:hit;Snd.play('ui');panel();ask();return true}
  if(!L.known(x,z)){UI.toast('Off the edge of the map','',1.6);return true}
  const stop=tool==='move'?ed.p[sel][2]:tool,q=snap(x,z);if(!q){UI.toast('No street there','Buses and trolleys need one.',1.8);return true}
  push();const pt=[+q[0].toFixed(1),+q[1].toFixed(1),stop?1:0,stop?name(q[0],q[1],ed.p.filter((p,i)=>p[2]&&i!==(tool==='move'?sel:-1)).map(p=>p[3])):''];
  if(tool==='move'){ed.p[sel]=pt;tool=1}else if(sel>=0&&sel<ed.p.length-1)ed.p.splice(++sel,0,pt);else{ed.p.push(pt);if(sel>=0)sel=ed.p.length-1}
  Snd.play('sel');calc();panel();ask();return true
 }
 function build(){
  const s=X();calc();if(!plan.l||plan.bad.some(b=>b.b))return;const c=price(),e=ed,l=plan.l;if(s.r.length>=MAXR&&!old)return;
  if(c>0&&!Ride.pay(c))return;if(c<0)Ride.earn(-c,'',true);
  e.paid=s.free?0:plan.cost;e.free=s.free?1:0;e.n=`${e.id} ${PT[e.t].n}`;if(old){lift(e.id);s.r[s.r.findIndex(r=>r.id===e.id)]=e}else s.r.push(e);
  failed.delete(e.id);l.r=e;lay(l);count();const A=stopsOf(e);ed=old=plan=null;sel=-1;pick=e.id;Ride.store();Snd.play('stamp');Snd.play('crowd');
  UI.toast(`${e.id} is open`,`${A[0][3]} to ${e.far?'Pittsburgh':A.at(-1)[3]}. ${e.t==='bus'?'Buses are':'Trains are'} running.`,4);panel();ask()
 }
 function takeDown(id){const s=X(),i=s.r.findIndex(r=>r.id===id);if(i<0)return;const b=Math.round((s.r[i].paid||0)*.6);lift(id);s.r.splice(i,1);count();pick=null;if(b)Ride.earn(b,'',true,1);UI.toast(id+' taken down',b?$n(b)+' back for parts.':'Every bolt.',2.6);Ride.store();panel();ask()}
 const bul=r=>`<span class="bul" style="--c:${r.c};--ci:${lum(r.c)>.5?'#14161a':'#fff'}">${r.id}</span>`;
 function panel(){
  if(!on||!el)return;const s=X(),money=Ride.cash,e=ed;let h='';
  if(!e){
   const nx=s.lv<3&&!s.free?s.lv+1:0,what=['','subways and regional rail','skytrains','flying bullets'][nx];
   h=`<h3>SEPTA+ control room</h3><p>Build a line anywhere. Pick a kind, tap the map to place stops, and open it.</p><div class="pst"><div><b>${Kn(total)}</b>riders a day</div><div><b>$${Kn(pay())}</b>fares a minute</div></div>`;
   if(nx)h+=`<div class="pun"><i style="width:${clamp(s.tot/PLV[nx])*100}%"></i></div><p class="dim">${Kn(PLV[nx])} riders a day unlocks ${what}.</p>`;
   h+=`<button type="button" class="big" data-do="new" ${s.r.length>=MAXR||!L.ready?'disabled':''}>${L.ready?'New line':'Reading the land…'}</button><div class="prs">`;
   for(const r of s.r){const A=stopsOf(r),v=pick===r.id;h+=`<div class="pr ${v?'on':''}" data-r="${r.id}"><button type="button" class="prh">${bul(r)}<em>${PT[r.t].n}<small>${esc(A[0]?.[3]||'?')} to ${esc(r.far?'Pittsburgh':A.at(-1)?.[3]||'?')}</small></em><u>${Kn(r.q||0)}</u></button>${v?'<div class="pra"><button type="button" data-a="ride">Take me there</button><button type="button" data-a="edit">Change</button><button type="button" data-a="del">Take down</button></div>':''}</div>`}
   h+=`</div><label class="ck"><input type="checkbox" ${s.free?'checked':''}> Free build: every kind unlocked, everything costs nothing. Lines built this way earn nothing.</label>${s.r.length>=MAXR?`<p class="dim">${MAXR} lines is the limit. Take one down to build another.</p>`:''}`
  }else{
   const m=plan||{bad:[]},ty=PT[e.t],A=stopsOf(e).length,c=price(),hard=m.bad.some(b=>b.b),p=sel>=0&&e.p[sel];
   h=`<h3>${bul(e)} ${old?'Change this line':'New line'}</h3><div class="pty">${Object.keys(PT).map(k=>{const t=PT[k],no=t.lv>lv();return `<button type="button" data-t="${k}" class="${k===e.t?'on':''}" ${no?'disabled':''}>${k==='rail'?'Regional rail':t.n}${no?`<small>${Kn(PLV[t.lv])} riders</small>`:''}</button>`}).join('')}</div><p class="dim">${e.t==='rail'?'Double track on a viaduct, with wires. Long platforms, long trains, long distances.':ty.d}</p><div class="pco">${PCOL.map(q=>`<button type="button" data-c="${q}" style="background:${q}" class="${q===e.c?'on':''}" aria-label="Line color ${q}"></button>`).join('')}</div>`;
   h+=p?`<div class="psel"><b>${p[2]?esc(p[3]):'Bend'}</b><div class="ptl"><button type="button" data-s="move" class="${tool==='move'?'on':''}">Move</button><button type="button" data-s="turn">${p[2]?'Make it a bend':'Make it a stop'}</button><button type="button" data-s="del">Remove</button><button type="button" data-s="done">Done</button></div><small>${tool==='move'?'Tap where it should go.':'Tap the map to add the next point after this one.'}</small></div>`:`<div class="ptl"><button type="button" data-m="1" class="${tool?'on':''}">Tap adds a stop</button><button type="button" data-m="0" class="${tool?'':'on'}">Tap adds a bend</button></div>`;
   if(e.t==='bullet'){const no=!s.free&&s.tot<PGH.need&&!e.far;h+=`<button type="button" data-do="far" class="pfar ${e.far?'on':''}" ${no?'disabled':''}>${e.far?'✓ Flies on to Pittsburgh':'Fly on to Pittsburgh'}<small>${no?`at ${Kn(PGH.need)} riders a day`:e.far?'from the last stop, west over the mountains':s.free?'free':'$'+Kn(PGH.cost)}</small></button>`}
   h+=`<div class="ptl"><button type="button" data-do="undo" ${un.length?'':'disabled'}>Undo</button><button type="button" data-do="clear" ${e.p.length?'':'disabled'}>Clear</button><button type="button" data-do="leave">Leave it</button></div>`;
   h+=m.l?`<div class="pst"><div><b>${(m.l.L/1000).toFixed(1)} km</b>${A+(e.far?1:0)} stops</div><div><b>${Kn(m.riders)}</b>riders a day</div></div>`:`<p>${A<2?`Place at least two stops. ${A?'One more.':'Tap the map to start.'}`:''}</p>`;
   if(m.bad.length)h+=`<ul class="pbad">${m.bad.filter((b,i)=>m.bad.findIndex(q=>q.t===b.t)===i).slice(0,5).map(b=>`<li data-b="${m.bad.indexOf(b)}">${esc(b.t)}</li>`).join('')}</ul>`;
   const ok=m.l&&!hard;h+=`<button type="button" class="big" data-do="build" ${ok&&c<=money?'':'disabled'}>${old?c<0?`Rebuild, $${Kn(-c)} back`:c?`Rebuild for $${Kn(c)}`:'Rebuild':c?`Open it for $${Kn(c)}`:'Open it'}</button><p class="dim">You have $${Kn(money)}.${ok&&c>money?` That’s $${Kn(c-money)} short.`:''}</p>`
  }
  const y=el.scrollTop;el.innerHTML=h;el.scrollTop=y
 }
 function press(b){
  const d=b.dataset,e=ed,s=X(),re=()=>{calc();panel();ask()};
  if(d.do==='new'){Snd.play('sel');start()}else if(d.do==='undo')undo();else if(d.do==='build')build();
  else if(d.do==='clear'){push();e.p=[];e.far=0;sel=-1;re()}else if(d.do==='leave'){Snd.play('ui');ed=old=plan=null;sel=-1;panel();ask()}
  else if(d.do==='far'){push();e.far=e.far?0:1;Snd.play('sel');re()}
  else if(d.t){push();e.t=d.t;if(e.t!=='bullet')e.far=0;e.p=e.p.map(p=>{const q=snap(p[0],p[1]);return q?[+q[0].toFixed(1),+q[1].toFixed(1),p[2],p[3]]:p});Snd.play('ui');re()}
  else if(d.c){push();e.c=d.c;Snd.play('ui');panel();ask()}else if(d.m){tool=+d.m;Snd.play('ui');panel()}
  else if(d.s){
   Snd.play('ui');if(d.s==='move')tool=tool==='move'?1:'move';else{if(tool==='move')tool=1;if(d.s==='done')sel=-1;else{push();if(d.s==='del'){e.p.splice(sel,1);sel=-1}else{const p=e.p[sel];p[2]=p[2]?0:1;p[3]=p[2]?name(p[0],p[1],e.p.filter(q=>q[2]&&q!==p).map(q=>q[3])):''}calc()}}
   panel();ask()
  }else if(b.classList.contains('prh')){const r=b.parentNode.dataset.r;pick=pick===r?null:r;Snd.play('ui');const l=lines.get(r);if(pick&&l)CityMap.look(l.X[l.X.length>>1],l.Z[l.X.length>>1]);panel();ask()}
  else if(d.a){const r=b.closest('.pr').dataset.r;if(d.a==='ride'){dialog.close();UI.fade(()=>go(r),`<small>${r}</small>${esc(stopsOf(s.r.find(q=>q.id===r))[0][3])}`,.4)}else if(d.a==='edit'){Snd.play('sel');start(r)}else if(d.sure)takeDown(r);else{d.sure=1;const q=s.r.find(q=>q.id===r);b.textContent=q.paid?`Sure? $${Kn(q.paid*.6)} back`:'Sure?'}}
 }
 function over(g,{X:U,Y:V,k,d,text,disc}){
  g.save();g.lineCap=g.lineJoin='round';
  const draw=(l,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();const n=l.street?l.st[l.st.length-1]&&l.X.length:l.X.length,a=l.street?0:L.KIND[l.r.t].tail||0;for(let i=a;i<n-a;i+=l.street?1:3)g.lineTo(U(l.X[i]),V(l.Z[i]));g.stroke()};
  for(const l of lines.values()){
   if(ed&&l.r.id===ed.id)continue;const hot=on&&pick===l.r.id;if(hot)draw(l,'#ffffffb0',9*d);g.setLineDash(l.up?[]:[9*d,6*d]);draw(l,l.r.c,(hot?5:3.2)*d);g.setLineDash([]);
   if(k/d>.03||hot)for(const s of l.st)if(!s.back){disc(U(s.x),V(s.z),3.6*d,'#0c1b23');disc(U(s.x),V(s.z),2.5*d,'#fff')}
   const s=l.st[0];text(l.r.id,U(s.x),V(s.z)-10*d,11,l.r.c)
  }
  if(on&&(ed?ed.t==='bullet':X().r.some(r=>r.far)))text('← Pittsburgh',U(-26500),V(0),14,'#f2c12e');
  if(!on||!ed){g.restore();return}
  if(plan?.l){draw(plan.l,'#0b1119',8*d);if(!plan.l.up)g.setLineDash([12*d,8*d]);draw(plan.l,ed.c,5*d);g.setLineDash([])}
  else if(ed.p.length>1){g.strokeStyle=ed.c;g.lineWidth=3*d;g.setLineDash([6*d,8*d]);g.beginPath();for(const p of ed.p)g.lineTo(U(p[0]),V(p[1]));g.stroke();g.setLineDash([])}
  ed.p.forEach((p,i)=>{const x=U(p[0]),y=V(p[1]);if(i===sel)disc(x,y,14*d,'#ffd23f');if(p[2]){disc(x,y,9.5*d,'#0b1119');disc(x,y,7.5*d,'#fff');disc(x,y,4.5*d,ed.c)}else{disc(x,y,6.5*d,'#0b1119');disc(x,y,4.5*d,ed.c)}});
  const B=[];ed.p.forEach((p,i)=>{if(!p[2])return;const x=U(p[0]),y=V(p[1])-19*d,w=p[3].length*3.6*d;if(i!==sel&&B.some(q=>Math.abs(q[0]-x)<q[2]+w&&Math.abs(q[1]-y)<15*d))return;B.push([x,y,w]);text(p[3],x,y,12.5,'#fff')});
  for(const b of plan?.bad||[]){const x=U(b.x),y=V(b.z);disc(x,y,10*d,'#0b1119');disc(x,y,8*d,'#e0243a');text('!',x,y,12,'#fff')}
  g.restore()
 }
 /* ---- the flight to Pittsburgh, and the walk around it (pitts.js draws it) ---- */
 const West=(()=>{
  let here=false,ride=null,was=null,line=null,far=0,music=0;const C=[],H=[],D=[0];
  function course(){
   if(C.length)return;const Q=Far.track,A=[];for(let i=1;i<Q.length;i++){const n=Math.ceil(hyp(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1])/10);for(let k=i>1?1:0;k<=n;k++)A.push([lerp(Q[i-1][0],Q[i][0],k/n),lerp(Q[i-1][1],Q[i][1],k/n)])}
   const B=A.map((_,i)=>{let x=0,z=0,c=0;const m=Math.min(18,i,A.length-1-i);for(let k=i-m;k<=i+m;k++){x+=A[k][0];z+=A[k][1];c++}return [x/c,z/c]});C.push(...B);
   const h=C.map((_,i)=>{let m=-1e9;for(let k=-10;k<=10;k++){const p=C[clamp(i+k,0,C.length-1)];m=Math.max(m,Far.h(p[0],p[1]))}return m+lerp(13,46,smooth(0,45,C.length-1-i))});
   for(let i=1;i<h.length;i++)h[i]=Math.max(h[i],h[i-1]-1.1);for(let i=h.length-2;i>=0;i--)h[i]=Math.max(h[i],h[i+1]-1.1);
   h.forEach((_,i)=>{let s=0,c=0;const m=Math.min(14,i,h.length-1-i);for(let k=i-m;k<=i+m;k++){s+=h[k];c++}H.push(s/c)});for(let i=1;i<C.length;i++)D.push(D[i-1]+hyp(C[i][0]-C[i-1][0],C[i][1]-C[i-1][1]))
  }
  const point=s=>{const f=clamp(s/D.at(-1)*(C.length-1),0,C.length-1.001),i=f|0,t=f-i;return [lerp(C[i][0],C[i+1][0],t),lerp(H[i],H[i+1],t),lerp(C[i][1],C[i+1][1],t)]};
  const y=(x,z,v)=>Far.ground(x,z,v);
  const under={
   move(dx,dz){if(ride||Far.ride)return true;const q={x:P.x+dx,z:P.z+dz,y:P.y+.5};collide(q,.32);Far.hold(q);P.x=q.x;P.z=q.z;P.y=y(q.x,q.z,P.y);return true},
   footing:(x,z,v)=>({x,y:y(x,z,v),z,level:0}),sample:(x,z,l)=>l?null:y(x,z,P.y+1),surface:(x,z)=>y(x,z,P.y+1),deckAt:()=>null,settle(){},indoors:()=>false,ground:(x,z,v)=>({h:y(x,z,v),level:0,deck:false})
  };
  /* The line itself, as it looks out there: light rails, rings, and the station on legs over the plaza. */
  function light(c){
   const g=new GB(),n=C.length,N=i=>{const a=C[Math.max(0,i-1)],b=C[Math.min(n-1,i+1)],d=hyp(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/d,(b[0]-a[0])/d]},q=(i,o,v)=>{const m=N(i);return [C[i][0]+m[0]*o,H[i]+v,C[i][1]+m[1]*o]};
   for(let i=0;i<n-1;i++)for(const o of[-.72,.72])g.quad(q(i,o-.07,-.9),q(i,o+.07,-.9),q(i+1,o+.07,-.9),q(i+1,o-.07,-.9),c,2.4);
   for(let i=6;i<n-8;i+=8){const R=7,p=k=>{const a=k/24*TAU;return V3(...q(i,Math.cos(a)*R,1+Math.sin(a)*R))};for(let k=0;k<24;k++)g.rod(p(k),p(k+1),.17,c,{glow:2})}
   const e=C.at(-1),h=H.at(-1);g.box(e[0]+8,h-1.6,e[1]-4,60,.8,5,'#d8dcdb');g.box(e[0]+8,h-1.6,e[1]+4,60,.8,5,'#d8dcdb');g.box(e[0]+8,h+3.4,e[1]+4,46,.2,5,c);g.box(e[0]+8,h+3.4,e[1]-4,46,.2,5,c);for(const a of[-16,8,32]){g.bx(e[0]+a,Far.P0-1,e[1],1.6,h-Far.P0-1,1.6,'#b9bdb9');g.box(e[0]+a,h-2.4,e[1],1.4,.9,13,'#b9bdb9');for(const s of[-5.8,5.8])g.bx(e[0]+a,h-1.2,e[1]+s,.2,4.6,.2,'#8d969a')}
   const [u,v]=[Far.st[0]-6,Far.st[1]+15];g.bx(u,Far.P0,v,2.6,h-Far.P0+2.6,2.6,'#a9c4cc');g.bx(u,Far.P0+.05,v+1.3,1.5,2.4,.14,'#c3cbd0');g.box(u,h-1.6,v-5,2.2,.5,10,'#d8dcdb');g.box(u,h+1.6,v-5,2.2,.2,10,c);g.box(u,Far.P0+2.9,v+1.45,2.6,.5,.2,c);return g.mesh(MAT.vc)
  }
  function car(l){const G=new T.Group(),k=l.sv.art;for(let i=0;i<3;i++){const v=RailCars.make(k,i!==1);if(i===2)v.grp.rotation.y=Math.PI;v.near(true);const c=new T.Group();c.add(v.grp);c.rotation.order='YXZ';G.add(c)}return G}
  function go(l){
   if(here||UI.fading||!l)return;if(Miss.busy?.()||K.fight||Police.n){UI.toast('Not right now','Finish what you are doing first.',2.4);return}
   UI.fade(()=>begin(l),'<small>Next stop, the far end of the state</small>Pittsburgh',.8)
  }
  function begin(l,out=true){
   course();line=l;here=true;Depths.guest={frame,drop};Depths.seal(under,()=>{Hero.heal();plaza()});was={far:W.cam.far,sky:null};
   for(const b of['rail-board','plus-board'])Hud.board(b,null);Far.see(Far.st[0]);W.scene.add(Far.grp);Far.grp.visible=true;Far.grp.updateMatrixWorld(true);lit=light(l.r.c);W.scene.add(lit);train=car(l);W.scene.add(train);W.cam.far=9000;W.cam.updateProjectionMatrix();
   clearInterval(music);if(Snd.ctx){Snd.style='menu';Snd.combat=false;Snd.next=Snd.ctx.currentTime+.1;music=setInterval(()=>{if(!document.hidden&&!Hud.paused&&Snd.ctx)Snd.seq()},40)}
   out?fly(1):plaza()
  }
  let lit=null,train=null;
  function fly(dir){ride={dir,s:dir>0?190:D.at(-1)-20,v:dir>0?70:0,told:''};P.yaw=dir>0?Math.PI/2+.5:-Math.PI/2+.5;P.pitch=-.12;pose(0)}
  function pose(dt){
   const r=ride,end=r.dir>0?D.at(-1)-12:190,left=Math.abs(end-r.s),max=Math.min(118,Math.sqrt(2*9*left)+2);r.v=Math.min(max,r.v+14*dt);r.s+=r.dir*r.v*dt;
   const b=r.dir>0?0:Math.PI;train.children.forEach((c,i)=>{const s=r.s-(i-1)*24.6*r.dir,p=point(s),a=point(s+4),z=point(s-4),e=r.dir;c.position.set(...p);c.rotation.set(Math.atan2(a[1]-z[1],hyp(a[0]-z[0],a[2]-z[2]))*e,Math.atan2(-(a[0]-z[0])*e,-(a[2]-z[2])*e),0)});
   const c=train.children[1],w=.62,u=-1.6,co=Math.cos(c.rotation.y),si=Math.sin(c.rotation.y);P.x=c.position.x+w*co+u*si;P.z=c.position.z-w*si+u*co;P.y=c.position.y+u*-Math.sin(c.rotation.x);P.vy=P.kx=P.kz=0;
   const n=Far.name(P.x,P.z);if(r.dir>0&&n!==r.told){r.told=n;UI.toast(n,'',2.2);if(Far.TOLD[n])setTimeout(()=>{if(ride)UI.say('Conductor',Far.TOLD[n])},900)}
   if(left<3&&!r.done){r.done=1;if(r.dir>0)UI.fade(()=>{plaza();UI.toast('Pittsburgh','The fries go in the sandwich.',4)},'<small>End of the line</small>Pittsburgh',.5);else UI.fade(home,`<small>Back in Philadelphia</small>${esc(line.st.at(-1).name)}`,.5)}
  }
  function plaza(){ride=null;Far.ride=0;const x=Far.st[0]-6,z=Far.st[1]+20;Object.assign(P,{x,z,y:Far.ground(x,z),yaw:Math.PI/2,pitch:0,vy:0,kx:0,kz:0});Far.ok=[x,z]}
  function drop(){
   if(!here)return;here=false;ride=null;clearInterval(music);music=0;if(Combat.on)Combat.end(true);for(const m of[lit,train])if(m)disposeTree(m);lit=train=null;
   const g=Far.grp;if(g){W.group.add(g);Far.drop()}Far.ride=0;Far.on=0;W.cam.far=was.far;W.cam.updateProjectionMatrix();Depths.guest=null;Depths.unseal()
  }
  async function home(){const id=line.r.id,k=line.st.length-1;drop();if(!await go0(id,k))await ground(0,120)}
  const go0=(id,k)=>PlusCity.go(id,k);
  function frame(dt,f,r,fast){
   if(Game.dv){Game.dv=null;Game.dash=0}Quests.wear();Hero.begin();if(ride){if(dt>0&&!Hud.paused)pose(Math.min(dt,.05))}else if(!UI.fading)Hero.walk(dt,f,r,fast);Hero.end();
   Guns.update(dt,!ride);Ride.update(dt);if(!here)return;if(!K.open()&&dt>0)K.world(()=>Far.update(dt));if(!here)return;Far.grp.visible=true;
   K.update(dt);Hero.camera(dt);if(ride){W.cam.position.set(P.x,P.y+1.5,P.z);Me.G.visible=false}Guns.show(dt);updateWorld(dt);W.scene.fog.density=.00042;updateShadow(W.cam.position);renderFrame();
   if((drawn-=dt)<=0){drawn=.12;sketch()}
  }
  let drawn=0;
  /* The round map, out there: rivers, bridges and streets. */
  function sketch(){
   const c=$('mini-city');if(!c)return;const g=c.getContext('2d'),z=ride?.16:.9;g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#4a5f3c';g.fillRect(0,0,c.width,c.height);g.translate(180,180);g.scale(z,z);g.translate(-P.x,-P.z);Far.mini(g);g.restore();
   g.save();g.translate(180,180);g.rotate(-P.yaw);g.fillStyle='#ffce68';g.strokeStyle='#0a2635';g.lineWidth=5;g.beginPath();g.moveTo(0,-22);g.lineTo(15,16);g.lineTo(0,10);g.lineTo(-15,16);g.closePath();g.stroke();g.fill();g.restore()
  }
  function acts(put){
   if(!here||UI.fading)return;if(ride){return}const a=[];
   if(Far.ride)return;Far.acts((x,z,r,t,f)=>{if(!t.startsWith('Night bus'))put(x,Far.ground(x,z,P.y),z,r,t,()=>K.world(f))},a,P);
   put(Far.st[0]-6,Far.P0,Far.st[1]+17,2.6,'Fly home to Philadelphia',()=>UI.fade(()=>fly(-1),'<small>Yinz come back soon</small>Flying bullet',.5))
  }
  return {go,begin,drop,acts,plaza,get here(){return here},get ride(){return ride},skip(){if(ride)ride.s=ride.dir>0?D.at(-1)-60:240}}
 })();
 /* ---- the board hands it over ---- */
 let ht=0;
 function hello(dt){
  const s=X();if(!over0()||s.seen||Dev.on)return;if(!K.onStreet?.()||K.open()||K.fight||Combat.on||Depths.on||Miss.busy?.()){ht=0;return}if((ht+=dt)<4)return;
  s.seen=1;Ride.earn(GRANT,'',true,1);Ride.store();
  K.card(`<h2>They want you to run it</h2><p class="lead">The board saw what you did to Gridlock. They’re handing you the network, a room full of maps, and $${GRANT.toLocaleString('en-US')} to start.</p><p><b>SEPTA+</b> is open. Build bus lines and trolleys, then subways, then skytrains over the rooftops, then trains that don’t need a track at all. Those can leave town.</p><p class="dim">It’s the SEPTA+ button on the city map. Press G any time.</p>`,[['Open the control room',()=>setTimeout(open,80)],['Later']])
 }
 /* ---- dev mode: a line of each kind, for free, and never saved ---- */
 const TRY={
  bus:[[-700,-500],[700,-500],[900,500]],tram:[[-1700,300],[-300,300],[1100,300]],rail:[[-5600,-3600],[-3000,-3300],[-300,-3300],[2600,-4300]],
  metro:[[-1900,1100],[-700,1350],[500,1500],[1700,1500]],sky:[[-2300,2000],[-900,2350],[500,2350],[1900,2100]],bullet:[[2600,-900],[-4200,-900],[-9300,-1500]]
 };
 async function sample(t){
  await L.load();const s=X();s.free=1;const id='S'+(91+Object.keys(TRY).indexOf(t)),r={id,t,c:PCOL[Object.keys(TRY).indexOf(t)],p:[],far:t==='bullet'?1:0,paid:0,free:1,n:id+' '+PT[t].n,q:0};
  for(const [x,z] of TRY[t]){const q=L.KIND[t].street?L.snap(x,z):[x,z];if(q)r.p.push([+q[0].toFixed(1),+q[1].toFixed(1),1,name(q[0],q[1],r.p.map(p=>p[3]))])}
  const i=s.r.findIndex(q=>q.id===id);if(i>=0)s.r[i]=r;else s.r.push(r);failed.delete(id);for(let k=0;k<12&&!(lines.get(id)?.key===key(r));k++)sync();return lines.has(id)
 }
 function init(){
  root=new T.Group();root.name='SEPTA+';W.scene.add(root);ready=true;X();K.uses.push(prompts,West.acts);
  dialog=document.querySelector('#phl-atlas');el=document.createElement('div');el.id='plus-panel';dialog.querySelector('section').append(el);
  tab=document.createElement('button');tab.type='button';tab.id='plus-tab';tab.textContent='SEPTA+';tab.setAttribute('aria-pressed','false');tab.onclick=()=>{Snd.play('ui');show(!on)};dialog.querySelector('#layers').prepend(tab);
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(b){if(!b.disabled)press(b);return}const v=e.target.closest('[data-b]');if(v){const q=plan.bad[+v.dataset.b];CityMap.look(q.x,q.z,.5)}});
  el.addEventListener('change',e=>{if(e.target.type==='checkbox'){X().free=e.target.checked?1:0;Snd.play('sel');count();Ride.store();panel()}});
  CityMap.over=over;CityMap.tap=tap;
  dialog.addEventListener('keydown',e=>{if(!on||!ed||e.target.tagName==='INPUT')return;const k=e.code;if((k==='KeyZ'||k==='Backspace')&&!e.altKey){undo();e.stopPropagation();e.preventDefault()}else if(k==='Delete'&&sel>=0){push();ed.p.splice(sel,1);sel=-1;calc();panel();ask();e.stopPropagation()}},true);
  dialog.addEventListener('close',()=>{if(on)show(false)});
  new MutationObserver(()=>{tab.hidden=!can();if(!can()&&on)show(false)}).observe(dialog,{attributes:true,attributeFilter:['open']});tab.hidden=!can();
  Far.ed=()=>18; // the first game's ground grid isn't loaded here
  Far.home=()=>UI.fade(async()=>{West.drop();await ground(0,120)},'<small>Six hours, two arguments</small>The night bus home',1);
  DevUI.add('you',function(){
   const go1=f=>()=>{this.close();f()};
   return this.h('SEPTA+',`${lines.size} lines, ${Kn(total)} riders a day`)+this.seg([this.b('Open the control room',go1(open)),this.b('Free build',()=>{X().free=X().free?0:1;this.draw?.()},X().free),this.b('The board’s offer',go1(()=>{X().seen=0;S().done=true;const d=Dev.on;Dev.on=0;ht=9;try{hello(0)}finally{Dev.on=d}}))])
    +this.seg(Object.keys(TRY).map(t=>this.b('Try a '+PT[t].n.toLowerCase().replace('heritage ',''),go1(async()=>{if(await sample(t))UI.fade(()=>go('S'+(91+Object.keys(TRY).indexOf(t)),t==='bullet'?0:1),PT[t].n,.3)}))))
    +this.seg([this.b('Fly to Pittsburgh',go1(async()=>{if(await sample('bullet'))West.go(lines.get('S96'))})),this.b('Pittsburgh, at once',go1(async()=>{if(await sample('bullet'))UI.fade(()=>West.begin(lines.get('S96'),false),'Pittsburgh',.3)})),this.b('Skip the flight',()=>West.skip())])
  })
 }
 return {init,update,room,sync,go,open,sample,lines,West,check,calc:r=>L.make(r,[]),cost,riders,tap,start,build,get plan(){return plan},get ed(){return ed},get total(){return total}}
})();
