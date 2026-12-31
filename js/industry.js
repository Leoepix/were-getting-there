/* Ports, pier decks, tanks, ships and heavy plant. Where everything stands comes
   from map/industry.json, read out of the city's 2022 laser survey by
   raw/industry/: container stacks at their real height, parked imports, cranes,
   tanks, pier decks. This file holds the models and streams them in 128 m cells.
   ?noindustry turns it off. */
'use strict';
const Industry=(()=>{
 const T=T3,S=FINISH,CELL=128,FAR={work:740,box:640,car:400},GONE=70,SOLID=90;
 const on=typeof location==='undefined'||!new URLSearchParams(location.search).has('noindustry');
 const cells=new Map(),stats={cells:0,built:0,worst:0,boxes:0,cars:0};let data=null,gone=new Set(),decks=[],root,geo,job=null;
 const key=(x,z)=>Math.floor(x/CELL)+'_'+Math.floor(z/CELL);
 const cell=(i,j)=>{const k=i+'_'+j;let c=cells.get(k);if(!c)cells.set(k,c={i,j,x:(i+.5)*CELL,z:(j+.5)*CELL,items:[],boxes:[],cars:[],decks:[],cols:[]});return c};
 const at=(x,z)=>cell(Math.floor(x/CELL),Math.floor(z/CELL));
 const rnd=(a,b=0)=>hash2(Math.round(a*7.3)&65535,Math.round(b*5.1)+31&65535);
 async function init(){
  if(!on)return;
  data=await fetch('map/industry.json').then(r=>r.json());gone=new Set(data.omit);
  for(const [k,list] of Object.entries({tank:data.tanks,chimney:data.chimneys,tower:data.towers,mast:data.masts,column:data.columns,rack:data.racks,crane:data.cranes}))for(const v of list)at(v[0],v[1]).items.push([k,v]);
  for(const v of data.ships)at((v[0]+v[2])/2,(v[1]+v[3])/2).items.push(['ship',v]);
  for(const v of data.subs)at(v[1][0],v[1][1]).items.push(['sub',v]);
  for(const v of data.goliath||[])at(v[0],v[1]).items.push(['goliath',v]);
  for(const v of data.stacks)at(v[0],v[1]).boxes.push(v);
  for(const v of data.cars)at(v[0],v[1]).cars.push(v);
  data.decks.forEach(d=>decks.push(new Deck(d)));clearTrees();
  // Where a lower deck touches a higher one it ramps up to it, as a gangway does.
  // A floating dock follows the dock it hangs off, else it gets one gangway.
  const meets=new Map();for(const d of decks)for(const [k,list] of d.edge)for(const o of new Set(cells.get(k).decks))if(o!==d&&(o.Y>d.Y+.05||o.Y>d.Y-.05&&decks.indexOf(o)<decks.indexOf(d)))for(const [a,b,n] of list){const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(o.has(x+n[0]*1.2,z+n[1]*1.2))(meets.get(d)||meets.set(d,[]).get(d)).push([x,z,o.Y,null,o.kind==='float'])}
  for(const [d,v] of meets){let m=v;if(d.kind==='float'){m=v.filter(p=>p[4]);if(!m.length){const q=v[v.length>>1];m=v.filter(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<4)}}d.shore.push(...m)}
 }
 /* js/city-trees.js reads the same survey, where a lamp mast or a stack can pass
    for a tree. Its trees also stand on the ground, which is under a pier deck. */
 function clearTrees(){
  if(typeof CityTrees==='undefined')return;const list=CityTrees.list,R={tank:v=>v[2]+1,crane:()=>12,mast:()=>3,column:v=>v[3]+2,rack:()=>8,chimney:()=>3,tower:()=>7};
  CityTrees.list=(i,j)=>{
   const L=list(i,j),near=[];if(!L.length)return L;
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const c=cells.get((i+a)+'_'+(j+b));if(!c)continue;for(const [k,v] of c.items)if(R[k])near.push([v[0],v[1],R[k](v)]);for(const v of c.boxes)near.push([v[0],v[1],7]);for(const v of c.cars)near.push([v[0],v[1],3])}
   return L.filter(([,x,z])=>!deckAt(x,z)&&!near.some(q=>(q[0]-x)**2+(q[1]-z)**2<q[2]*q[2]))
  }
 }
 const omit=fid=>gone.has(fid);

 /* ---------- pier decks ---------- */
 /* A filled terminal stands on the ground itself, so the ground gets the deck's
    colour and the deck is only built where the ground falls away under it. */
 function paint(t,g){
  if(!data)return;const c=cells.get(t.i+'_'+t.j);
  for(const d of c?.decks||[])if(d.kind!=='float'){g.fillStyle='#'+C(TOP[d.kind][0]).getHexString();g.beginPath();for(const r of [d.ring,...d.holes]){r.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()}g.fill('evenodd')}
 }
 const pairs=v=>{const o=[];for(let i=0;i<v.length;i+=2)o.push([v[i],v[i+1]]);return o};
 const area2=r=>r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+p[0]*q[1]-q[0]*p[1]},0);
 const inside=(r,x,z)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
 const land=(x,z)=>Survey.at(x,z)?Rebuild.surface(x,z):null;
 class Deck{
  constructor([Y,kind,name,ring,holes,shore]){
   Object.assign(this,{Y,kind,name,ring:pairs(ring),holes:holes.map(pairs),shore:pairs(shore)});
   if(area2(this.ring)<0)this.ring.reverse();for(const h of this.holes)if(area2(h)>0)h.reverse();
   const X=this.ring.map(p=>p[0]),Z=this.ring.map(p=>p[1]);this.x0=Math.min(...X);this.x1=Math.max(...X);this.z0=Math.min(...Z);this.z1=Math.max(...Z);
   let best=0;this.ring.forEach((p,i)=>{const q=this.ring[(i+1)%this.ring.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>best){best=l;this.u=[(q[0]-p[0])/l,(q[1]-p[1])/l]}});
   for(let i=Math.floor(this.x0/CELL);i<=Math.floor(this.x1/CELL);i++)for(let j=Math.floor(this.z0/CELL);j<=Math.floor(this.z1/CELL);j++)cell(i,j).decks.push(this);
   // the outline in pieces of at most 4 m, for the side of the deck
   this.edge=new Map();for(const r of [this.ring,...this.holes]){let run=0;r.forEach((a,i)=>{const b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/4));if(l<.05)return;
    for(let k=0;k<n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],c=key((p[0]+q[0])/2,(p[1]+q[1])/2);if(!this.edge.has(c))this.edge.set(c,[]);this.edge.get(c).push([p,q,[(b[1]-a[1])/l,-(b[0]-a[0])/l],run++])}})}
  }
  has(x,z){return x>=this.x0&&x<=this.x1&&z>=this.z0&&z<=this.z1&&inside(this.ring,x,z)&&!this.holes.some(h=>inside(h,x,z))}
  /* Reads the bank once its page is in. Points at the waterline count only
     where there is nothing higher nearby to walk over from. */
  survey(){
   if(!this.near){this.near=new Map();for(const p of this.shore)for(let i=p[0]-14>>4;i<=p[0]+14>>4;i++)for(let j=p[1]-14>>4;j<=p[1]+14>>4;j++){const k=i+'_'+j;if(!this.near.has(k))this.near.set(k,[]);this.near.get(k).push(p)}}
   if(this.known)return;let all=true;for(const p of this.shore)if((p[2]??=land(p[0],p[1]))==null)all=false;
   // the bank under another deck is out of reach: meet that deck instead
   for(const p of this.shore)if(p[2]!=null)for(const o of cells.get(key(p[0],p[1]))?.decks||[])if(o!==this&&o.kind!=='float'&&o.Y>p[2]&&[[0,0],[2,0],[-2,0],[0,2],[0,-2]].some(([a,b])=>o.has(p[0]+a,p[1]+b)))p[2]=Math.max(o.Y,this.Y);
   for(const p of this.shore)p[3]=p[2]==null||p[2]<.5&&this.Y>1.4||p[2]<1&&this.shore.some(q=>q[2]>=1&&Math.hypot(q[0]-p[0],q[1]-p[1])<30)?null:p[2];this.known=all
  }
  /* level, except where it comes down (or up) to meet the bank over 14 m */
  at(x,z){
   // The bank's height near here, each shore point weighing less with distance.
   let d=196,w=0,h=0;for(const p of this.near.get((x>>4)+'_'+(z>>4))||[]){if(p[3]==null)continue;const e=(p[0]-x)**2+(p[1]-z)**2;if(e<196){if(e<d)d=e;const q=((196-e)/196)**2/(e+.4)**1.5;w+=q;h+=q*p[3]}}
   let y=this.Y;if(w){const f=Math.sqrt(d)/14;y=lerp(h/w,y,f*f*(3-2*f))}
   const g=land(x,z);return g!=null&&g>y-.05&&g<y+.8?g+.05:y
  }
 }
 const deckAt=(x,z)=>{const c=cells.get(key(x,z));if(c)for(const d of c.decks)if(d.has(x,z))return d;return null};
 function floor(x,z){
  if(!data)return null;const d=deckAt(x,z);if(!d)return null;if(!d.near)d.survey();
  const h=d.at(x,z),g=land(x,z);return g!=null&&g>=h?null:h
 }
 const ground=(x,z)=>floor(x,z)??Rebuild.surface(x,z);
 /* cut an outline down to one square of the grid */
 function clip(ring,x0,z0,x1,z1){
  let p=ring;for(const [k,v,s] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){
   const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=(a[k]-v)*s,db=(b[k]-v)*s;if(da>=0)o.push(a);if(da>=0!==db>=0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
   p=o;if(p.length<3)return null}
  return p
 }
 /* an outline that dips in and out of the square cannot be cut into triangles cleanly */
 const whole=P=>{let a=0;const v=P.map(p=>new T.Vector2(...p));for(const [i,j,k] of T.ShapeUtils.triangulateShape(v,[]))a+=Math.abs((P[j][0]-P[i][0])*(P[k][1]-P[i][1])-(P[k][0]-P[i][0])*(P[j][1]-P[i][1]));return Math.abs(a-Math.abs(area2(P)))<.3};
 const TOP={port:[0x87857e,0],timber:[0x8a8073,S.siding],park:[0x94836c,S.siding],wild:[0x6d7350,0],float:[0xa69c8a,S.siding]};
 function* deckMesh(g,c,cols){
  for(const D of c.decks){
   const [col,kind]=TOP[D.kind],X0=c.i*CELL,Z0=c.j*CELL,U=D.u,wet=new Set(Survey.at(c.x,c.z)?.banks?.[0]);g.world();
   const uv=p=>[p[0]*U[0]+p[1]*U[1],p[0]*U[0]+p[1]*U[1]];                     // planks lie across the pier
   for(let j=0;j<32;j++){
    const z=Z0+j*4;if(z+4<D.z0||z>D.z1)continue;
    for(let i=0;i<32;i++){
     const x=X0+i*4;if(x+4<D.x0||x>D.x1)continue;
     const q=[[x+4,z],[x+4,z+4],[x,z+4],[x,z]],m=q.filter(p=>D.has(...p)).length;
     let P=q;if(m<4||D.kind==='float'){P=clip(D.ring,x,z,x+4,z+4);if(!P)continue}
     if(P!==q&&D.holes.some(h=>clip(h,x,z,x+4,z+4))||P!==q&&!whole(P)){
      for(let e=0;e<16;e++){const a=x+e%4,b=z+(e>>2);p=clip(D.ring,a,b,a+1,b+1);if(!p||D.holes.some(h=>inside(h,a+.5,b+.5)))continue;for(const f of T.ShapeUtils.triangulateShape(p.map(p=>new T.Vector2(...p)),[]))g.poly(f.map(n=>[p[n][0],D.at(...p[n]),p[n][1]]),[0,1,0],col,kind,f.map(n=>uv(p[n])))}continue}
     const H=P.map(p=>D.at(...p));if(!wet.has(j*32+i)&&P.every((p,n)=>{const e=land(...p);return e!=null&&e>H[n]-(D.kind==='port'?.35:.2)&&H[n]!==e+.05}))continue;
     const t=new T.Color(col).multiplyScalar(D.kind==='port'?.98+.03*rnd(x,z):D.kind==='wild'?.94+.1*rnd(x,z):.97+.05*rnd(x,z)),flat=(a,b)=>g.poly([a,...b].map(n=>[P[n][0],H[n],P[n][1]]),[0,1,0],t,kind,[a,...b].map(n=>uv(P[n])));
     if(P===q||P.length<4)flat(0,P.map((_,n)=>n).slice(1));
     else for(const f of T.ShapeUtils.triangulateShape(P.map(p=>new T.Vector2(...p)),[]))flat(f[0],f.slice(1))
    }
    if(j%4===3)yield
   }
   for(const [a,b,n,k] of D.edge.get(c.i+'_'+c.j)||[]){
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ya=D.at(...a),yb=D.at(...b),out=land((a[0]+b[0])/2+n[0]*1.3,(a[1]+b[1])/2+n[1]*1.3);
    if(L<.05||out!=null&&out>Math.min(ya,yb)-.5)continue;
    g.frame(a[0],a[1],(b[0]-a[0])/L,(b[1]-a[1])/L,n[0],n[1]);
    const side=(top,low,d,c,kind=0)=>g.poly([[0,Math.min(ya,yb)-low,d],[L,Math.min(ya,yb)-low,d],[L,yb-top,d],[0,ya-top,d]],[0,0,1],c,kind),y=Math.min(ya,yb);
    const on=c.decks.some(o=>o!==D&&[.1,.5,.9].some(t=>o.has(lerp(a[0],b[0],t)+n[0]*1.2,lerp(a[1],b[1],t)+n[1]*1.2))); // another deck carries on here: no rail across the way
    if(on&&D.kind!=='float'){side(0,.75,0,0x6d6255);continue}
    if(D.kind==='float'){side(0,y+.2,0,0x6b7276);continue}
    if(D.kind==='port'){side(0,y+1,0,0x7d786d,S.metal);g.box(0,L,y,y+.28,-.34,0,k%6<3?0xd9b233:0x8f8a7e,0,'u');if(k%6===2)bollard(g,L/2,-.95,y)}
    else{
     side(0,.75,0,D.kind==='park'?0x7f6a4e:0x5f564b,S.siding);side(.75,y+1,-1.4,0x211f1c);
     g.turn(0,.02,[[.2,-1],[.19,y-.1]],6,0x4a4036);if(D.kind!=='park')g.box(0,L,y+.02,y+.3,-.4,-.08,D.kind==='wild'?0x5c5140:0x6d6255,0,'')
    }
    if(D.kind==='park'){g.box(0,L,y+1,y+1.08,-.3,-.18,0x5a6266,0,'');for(const h of [.2,.4,.6,.8])g.bar([0,y+h,-.24],[L,y+h,-.24],.012,0x8f989c);g.box(0,.07,y,y+1.05,-.28,-.2,0x5a6266,0,'u');cols.push([(a[0]+b[0])/2-n[0]*.24,(a[1]+b[1])/2-n[1]*.24,L/2,.08,Math.atan2(b[1]-a[1],b[0]-a[0]),y-1,y+1.1]);
     if(k%7===3)bench(g,L/2,-1.1,y);if(k%9===5){g.turn(L/2,-.7,[[.09,y],[.05,y+4.2]],6,0x39423f);g.turn(L/2,-.7,[[.06,y+4.2],[.24,y+4.35],[.2,y+4.7],[0,y+4.85]],8,0xf6ecd0)}}
    else if(D.kind==='timber'&&k%8===4)bollard(g,L/2,-.8,y)
   }
   yield
  }
 }
 function bollard(g,u,d,y){g.turn(u,d,[[.3,y],[.2,y+.08],[.17,y+.42],[.28,y+.5],[.24,y+.62],[0,y+.66]],8,0x2d3032)}
 function bench(g,u,d,y){for(let i=0;i<3;i++)g.box(u-.9,u+.9,y+.42,y+.47,d-.2+i*.14,d-.09+i*.14,0x8a5f3b,0,'');for(const s of [-.8,.8])g.box(u+s-.04,u+s+.04,y,y+.42,d-.18,d+.18,0x2d3032,0,'u')}

 /* ---------- tanks, stacks and plant ---------- */
 const PAINT=[0xe4e1d6,0xd9d8d0,0xeceae2,0xcfd3cf,0xd8cfb8];
 function tank(g,[x,z,r,h,kind,top],cols){
  const y=ground(x,z),v=rnd(x,z),n=r>16?32:r>6?22:14,c=r>40?0x77806c:PAINT[v*5|0],Y=y+h;g.world();
  g.turn(x,z,[[r,y-.8],[r,Y]],n,c,S.plain);
  for(let k=2.4;k<h-1&&r>5;k+=2.4)g.turn(x,z,[[r+.03,y+k],[r+.03,y+k+.05]],n,0xb5b2a8);
  if(kind===1){const d=Math.max(.6,top-h),p=[];for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push([r*Math.cos(a),Y+d*Math.sin(a)])}p[5][0]=0;g.turn(x,z,p,n,c)}
  else if(kind===2){const q=y+Math.max(1,top);g.turn(x,z,[[r-.25,Y],[r-.25,q]].reverse(),n,0x8d8b84);g.turn(x,z,[[r-.3,q],[0,q+.05]],n,0xa9a79e);rim(g,x,z,r,Y,n)}
  else{g.turn(x,z,[[r+.12,Y],[r+.12,Y+.12],[0,Y+Math.min(2.2,r*.13)]],n,0xc9c7bd);if(r>5){rim(g,x,z,r,Y,n);g.turn(x,z,[[.5,Y],[.5,Y+Math.min(2.6,r*.13+.7)],[0,Y+Math.min(2.7,r*.13+.8)]],8,0x9b9a93)}}
  if(r>7&&h>5){ // the stair that winds up the side
   const steps=Math.round(h/.62),a0=v*TAU;for(let i=0;i<steps;i++){const a=a0+i*.95/(r+.6),s=Math.sin(a),e=Math.cos(a);g.frame(x+e*r,z+s*r,-s,e,e,s);g.box(-.5,.5,y+i*.62+.5,y+i*.62+.58,0,.85,0x8b9094,0,'b');if(i%2)g.box(.4,.46,y+i*.62+.5,y+i*.62+1.6,.8,.86,0xd9b233,0,'')}
  }else if(h>4){const a=v*TAU,s=Math.sin(a),e=Math.cos(a);g.frame(x+e*r,z+s*r,-s,e,e,s);for(const u of [-.24,.24])g.box(u-.03,u+.03,y,Y+.9,.1,.16,0x8b9094,0,'');for(let k=.4;k<h;k+=.45)g.box(-.24,.24,y+k,y+k+.04,.1,.14,0x8b9094,0,'')}
  round(cols,x,z,r,y-2,y+h)
 }
 function rim(g,x,z,r,Y,n){for(const h of [.55,1.05])g.turn(x,z,[[r+.05,Y+h],[r+.05,Y+h+.06]],n,0xb9bcb8);for(let i=0;i<n;i++){const a=i/n*TAU,p=x+Math.cos(a)*(r+.05),q=z+Math.sin(a)*(r+.05);g.bar([p,Y,q],[p,Y+1.1,q],.03,0xb9bcb8)}}
 const round=(cols,x,z,r,y0,y1)=>{if(r<1.2)return cols.push([x,z,r,r,0,y0,y1]);for(let i=0;i<4;i++)cols.push([x,z,r*.924,r*.383,i*Math.PI/4,y0,y1])};
 function chimney(g,[x,z,h],cols){
  const y=ground(x,z)-1;g.world();const r=h>30?2.3:h>14?1:.45,steel=h<30,c=steel?0x9a9d9c:0xa3705a;
  g.turn(x,z,[[r*1.25,y],[r*1.12,y+h*.4],[r*.88,y+h]],steel?10:16,c,steel?0:S.brick);g.turn(x,z,[[r*1.02,y+h-.9],[r*1.02,y+h],[r*.7,y+h]],steel?10:16,0x54504b);g.turn(x,z,[[r*.7,y+h-.02],[0,y+h-.02]],10,0x16181a);
  if(h>30)for(const k of [.55,.8])g.turn(x,z,[[r*1.35,y+h*k],[r*1.35,y+h*k+.12]],16,0x4c5154);round(cols,x,z,r*1.2,y,y+h)
 }
 function tower(g,[x,z,h],cols){
  const y=ground(x,z)-.3,c=PAINT[rnd(x,z)*4|0],ball=rnd(z,x)<.4,H=y+h;g.world();
  if(ball){g.turn(x,z,[[2.6,y],[1.5,y+3],[1.4,H-10],[2.6,H-8]],14,c);const p=[];for(let i=0;i<=9;i++){const a=-1.25+i/9*(1.25+Math.PI/2);p.push([Math.max(0,6.2*Math.cos(a)),H-4.6+4.6*Math.sin(a)])}g.turn(x,z,p,20,c);round(cols,x,z,2,y,H)}
  else{const n=6,R=5.2,k=H-8.5;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,P=(t,r,q)=>[x+Math.cos(t)*r,q,z+Math.sin(t)*r];g.bar(P(a,R+1.2,y),P(a,R-.3,k+1),.22,0x79828a);
    for(const f of [.33,.66]){const s=y+(k-y)*f,r=R+1.2-1.3*f;g.bar(P(a,r,s),P(b,r,s),.08,0x79828a)}for(let q=0;q<3;q++){const s=y+(k-y)*q/3,t=y+(k-y)*(q+1)/3,r=R+1.2-1.3*q/3,w=R+1.2-1.3*(q+1)/3;g.bar(P(a,r,s),P(b,w,t),.045,0x8f979d)}const w=P(a,R+1.2,0);cols.push([w[0],w[2],.3,.3,0,y,k])}
   g.turn(x,z,[[.5,y],[.5,k]],8,0x79828a);g.turn(x,z,[[0,k-1.6],[R*.6,k-.9],[R,k+.6],[R,H-2.2]],20,c);g.turn(x,z,[[R+.25,H-2.2],[0,H]],20,0x8b9094);g.turn(x,z,[[R+.9,k+.5],[R+.9,k+.62]],20,0x79828a)}
 }
 const LAMP=0xfff3d0;
 function mast(g,[x,z,h],cols){
  const y=ground(x,z);h=Math.min(h,34);g.world();g.turn(x,z,[[.55,y-.3],[.55,y+.7]],8,0xb4b0a4);g.turn(x,z,[[.3,y+.7],[.13,y+h]],6,0x969b9d);
  g.turn(x,z,[[1.15,y+h-.5],[1.15,y+h-.35]],8,0x7d8385);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;g.frame(x+Math.cos(a)*1.15,z+Math.sin(a)*1.15,-Math.sin(a),Math.cos(a),Math.cos(a),Math.sin(a));g.box(-.32,.32,y+h-.75,y+h-.3,0,.3,0x5b6063,0,'');g.box(-.26,.26,y+h-.78,y+h-.75,.02,.28,LAMP,0,'t')}
  cols.push([x,z,.5,.5,0,y-1,y+3])
 }
 function column(g,[x,z,h,r],cols){
  const y=ground(x,z);g.world();const c=rnd(x,z)<.6?0xc9cbc7:0xaab1b3;
  g.turn(x,z,[[r*1.15,y-.4],[r*1.15,y+2.5],[r,y+3],[r,y+h-r*.7],[r*.6,y+h-r*.2],[0,y+h]],14,c);
  for(let k=7;k<h-3;k+=6.5){g.turn(x,z,[[r+1.1,y+k],[r+1.1,y+k+.1],[r,y+k+.1]],12,0x6c7478);g.turn(x,z,[[r+1.1,y+k+1],[r+1.1,y+k+1.07]],12,0xd9b233)}
  const a=rnd(z,x)*TAU,p=x+Math.cos(a)*(r+.5),q=z+Math.sin(a)*(r+.5);g.bar([p,y,q],[p,y+h-2,q],.2,0x8b9396);g.bar([p,y+h-2,q],[x,y+h-1,z],.2,0x8b9396);round(cols,x,z,r*1.1,y-1,y+h)
 }
 const frame=(g,x,z,a)=>g.frame(x,z,Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a));
 function rack(g,[x,z,A,h],cols){
  const y=ground(x,z),a=A*Math.PI/180,Q=new RNG(Math.abs(x*3+z*7|0));frame(g,x,z,a);const H=y+h;
  for(const u of [-7,0,7]){for(const d of [-1.8,1.8])g.box(u-.15,u+.15,y-.5,H,d-.15,d+.15,0x7d868a,0,'u');for(const q of [H-1.9,H-.3])g.box(u-.12,u+.12,q,q+.22,-1.9,1.9,0x7d868a,0,'')}
  for(const q of [H-1.6,H])for(let i=0;i<5;i++){const r=[.09,.14,.2,.12,.26][Q.f()*5|0],d=-1.45+i*.72;g.bar([-7.6,q+r,d],[7.6,q+r,d],r,Q.pick([0xc3c8c8,0xe0ddd0,0xb0772f,0x8fa0a6,0xd6d3c4]))}
  if(Q.chance(.3)){g.turn(Q.r(-4,4),0,[[1.1,y-.2],[1.1,y+2.8],[.7,y+3.3],[0,y+3.5]],12,0xd4d3ca)}
  const c=Math.cos(a),s=Math.sin(a);for(const u of [-7,0,7])for(const d of [-1.8,1.8])cols.push([x+u*c-d*s,z+u*s+d*c,.18,.18,a,y-1,H])
 }
 function sub(g,[a,ring,items],cols){
  const R=pairs(ring);
  R.forEach((p,i)=>{const q=R[(i+1)%R.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(l/3));if(l<.5)return;g.frame(p[0],p[1],(q[0]-p[0])/l,(q[1]-p[1])/l,-(q[1]-p[1])/l,(q[0]-p[0])/l);
   let last=ground(...p);for(let k=0;k<n;k++){const u=l*k/n,v=l*(k+1)/n,e=ground(...g.at(v,0));g.box(u-.03,u+.03,last-.2,last+2.3,-.03,.03,0x8d9599,0,'u');for(const h of [.08,.75,1.45,2.15])g.bar([u,last+h,0],[v,e+h,0],.014,0x9da5a8);for(let m=0;m<3;m++){const s=u+(v-u)*m/3,t=u+(v-u)*(m+1)/3,y=lerp(last,e,(m+.5)/3);g.bar([s,y+.08,0],[t,y+2.15,0],.008,0x9da5a8);g.bar([t,y+.08,0],[s,y+2.15,0],.008,0x9da5a8)}last=e}
   cols.push([(p[0]+q[0])/2,(p[1]+q[1])/2,l/2,.08,Math.atan2(q[1]-p[1],q[0]-p[0]),last-3,last+2.3])});
  for(const [x,z,k] of items){
   const y=ground(x,z);frame(g,x,z,a);g.box(-2.6,2.6,y-.6,y+.2,-2.2,2.2,0xa9a69b,0,'u');
   if(k===0){ // transformer: tank, fins, bushings, conservator
    g.box(-1.7,1.7,y+.35,y+3.1,-1,1,0x8c969a,0,'u');for(const s of [-1,1])for(let i=0;i<8;i++)g.box(-1.5+i*.4,-1.4+i*.4,y+.6,y+2.8,s>0?1:-1.7,s>0?1.7:-1,0x7d878b,0,'');
    for(let i=0;i<3;i++){const u=-1.1+i*1.1;g.turn(u,0,[[.17,y+3.1],[.12,y+3.4],[.18,y+3.5],[.11,y+3.8],[.16,y+3.9],[.09,y+4.6],[0,y+4.7]],8,0x7b4a36)}g.bar([-1.4,y+3.7,-1.2],[1.4,y+3.7,-1.2],.34,0x8c969a);cols.push([x,z,1.9,1.8,a,y-1,y+3.2])
   }else if(k===1){ // portal of steel with insulators and bus bars
    for(const u of [-2.4,2.4]){g.box(u-.14,u+.14,y,y+7.6,-.14,.14,0x9ba3a6,0,'u');g.bar([u,y+7.6,0],[u*1.02,y+5.6,1.5],.05,0x9ba3a6);cols.push([x+u*Math.cos(a),z+u*Math.sin(a),.2,.2,a,y-1,y+7])}g.box(-2.7,2.7,y+7.4,y+7.7,-.16,.16,0x9ba3a6,0,'');
    for(const u of [-1.5,0,1.5]){for(let i=0;i<4;i++)g.turn(u,0,[[.06,y+6.4+i*.24],[.15,y+6.46+i*.24],[.06,y+6.58+i*.24]],6,0x7b4a36);g.bar([u,y+6.4,-5.5],[u,y+6.4,5.5],.05,0xc7cccd)}
   }else{for(const u of [-1.6,0,1.6]){g.box(u-.3,u+.3,y+.2,y+1.9,-.3,.3,0x9ba3a6,0,'u');for(let i=0;i<4;i++)g.turn(u,0,[[.1,y+1.9+i*.3],[.2,y+1.98+i*.3],[.1,y+2.15+i*.3]],7,0x7b4a36);g.bar([u,y+3.2,-5.5],[u,y+3.2,5.5],.05,0xc7cccd)}cols.push([x,z,2,.5,a,y-1,y+3])}
  }
 }

 /* ---------- cranes ---------- */
 const truss=(g,a,b,w,h,c,step=4)=>{ // four chords and the lacing between, a to b along u and y
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/step)),P=(t,s,k)=>[lerp(a[0],b[0],t)-(b[1]-a[1])/L*k*h,lerp(a[1],b[1],t)+(b[0]-a[0])/L*k*h,a[2]+s*w/2];
  for(const s of [-1,1])for(const k of [0,1])g.bar(P(0,s,k),P(1,s,k),.13,c);
  for(let i=0;i<n;i++)for(const s of [-1,1]){g.bar(P(i/n,s,i%2),P((i+1)/n,s,(i+1)%2),.06,c)}
  for(let i=0;i<=n;i+=2)for(const k of [0,1])g.bar(P(i/n,-1,k),P(i/n,1,k),.06,c)
 };
 /* ship to shore gantry; u points at the river */
 function sts(g,x,z,a,k,up,cols,gauge){
  const y=ground(x,z),c=k>.8?0x2f63a4:0xd88a2a,w=0xe9e7df,q=v=>v*k,G=gauge||15*k,W=9*k,gy=y+q(37),pb=y+q(13),top=y+q(60);frame(g,x,z,a);
  for(const u of [-G,G])for(const d of [-W,W]){const s=.72*Math.sqrt(k);g.box(u-s,u+s,y+1.2,gy,d-s,d+s,c,0,'u');g.box(u-1,u+1,y+.35,y+1.3,d-q(4.6),d+q(4.6),0x55595c,0,'');for(let i=-3;i<=3;i+=2)g.turn(u,d+q(i*1.25),[[.42,y],[.42,y+.5]],8,0x2a2c2e);
   cols.push([x+u*Math.cos(a)-d*Math.sin(a),z+u*Math.sin(a)+d*Math.cos(a),1,q(4.6),a,y-1,gy])}
  for(const d of [-W,W]){g.box(-G,G,pb,pb+q(1.7),d-.6,d+.6,c,0,'');g.box(-G,G,gy-q(1.4),gy,d-.6,d+.6,c,0,'');g.bar([-G,pb+q(1.7),d],[G,gy-q(1.4),d],.32*k,c)}
  for(const u of [-G,G]){g.box(u-.6,u+.6,pb,pb+q(1.5),-W,W,c,0,'');g.box(u-.7,u+.7,gy-q(1.5),gy,-W,W,c,0,'')}
  // girder, boom, apex and stays
  for(const d of [-q(2.6),q(2.6)]){g.box(-q(33),G,gy,gy+q(1.8),d-.45,d+.45,w,0,'');
   if(up){const e=G+Math.cos(1.4)*q(47),h=gy+Math.sin(1.4)*q(47);g.poly([[G,gy,d+.45],[G+1.7*k,gy,d+.45],[e+1.7*k,h,d+.45],[e,h,d+.45]],[0,0,1],w);g.poly([[G,gy,d-.45],[G+1.7*k,gy,d-.45],[e+1.7*k,h,d-.45],[e,h,d-.45]],[0,0,-1],w);g.poly([[G+1.7*k,gy,d-.45],[G+1.7*k,gy,d+.45],[e+1.7*k,h,d+.45],[e+1.7*k,h,d-.45]],[1,-.1,0],w);g.poly([[G,gy,d-.45],[G,gy,d+.45],[e,h,d+.45],[e,h,d-.45]],[-1,.1,0],w)}
   else g.box(G,q(62),gy,gy+q(1.8),d-.45,d+.45,w,0,'')}
  if(!up)for(let u=G+q(5);u<q(62);u+=q(7))g.box(u-.2,u+.2,gy+q(.4),gy+q(1.2),-q(2.6),q(2.6),w,0,'');
  for(let u=-q(31);u<G;u+=q(7))g.box(u-.2,u+.2,gy+q(.4),gy+q(1.2),-q(2.6),q(2.6),w,0,'');
  for(const s of [-1,1]){g.bar([G,gy,s*W*.9],[G-q(3),top,s*q(1.6)],.42*k,c);g.bar([-G,gy,s*W*.9],[G-q(3),top,s*q(1.6)],.3*k,c);const d=s*q(2.2);g.bar([G-q(3),top,s*q(1.6)],[-q(31),gy+q(1.8),d],.14,c);if(!up)for(const u of [36,57])g.bar([G-q(3),top,s*q(1.6)],[q(u),gy+q(1.8),d],.14,c);else g.bar([G-q(3),top,s*q(1.6)],[G+q(4),gy+q(26),d],.14,c)}
  g.box(G-q(4),G-q(2),top-.4,top+.5,-q(2.4),q(2.4),c,0,'');
  g.box(-q(27),-q(12),gy+q(1.8),gy+q(7.4),-q(4),q(4),w,S.metal,'');g.box(-q(27),-q(12),gy+q(7.4),gy+q(7.7),-q(4.2),q(4.2),0x7e8588,0,'');
  const t=up?-q(2):q(30);g.box(t-q(3),t+q(3),gy-q(1),gy,-q(2.3),q(2.3),0x55595c,0,'');g.box(t-q(5.6),t-q(3.2),gy-q(3.4),gy-q(.6),-q(1.2),q(1.2),0xe0b22c,0,'');g.box(t-q(5.3),t-q(3.15),gy-q(2.7),gy-q(1.4),-q(1.22),q(1.22),0x2c3a42,S.glass,'tu');
  const sy=gy-q(up?9:17);for(const u of [-1.6,1.6])for(const d of [-2,2])g.bar([t+q(u),gy-q(1),q(d)],[t+u,sy+.4,d],.035,0x2a2c2e);g.box(t-6.1,t+6.1,sy-.1,sy+.35,-1.1,1.1,0xd9b233,0,'');
  // stairs up the landward leg
  for(let i=0,h=y+1;h<gy-3;i++,h+=3){const s=i%2?1:-1;g.bar([-G-1.1,h,W-1.4*s],[-G-1.1,h+3,W+1.4*s],.09,0xd9b233);g.box(-G-1.7,-G-.6,h+2.95,h+3.05,W+1.4*s-.5,W+1.4*s+.5,0x7e8588,0,'')}
 }
 /* shipyard crane: a portal, a tower and a long jib */
 function hammer(g,x,z,a,k,cols){
  const y=ground(x,z),c=0xe0a526,q=v=>v*k,h=y+q(38);frame(g,x,z,a);
  for(const u of [-4,4])for(const d of [-4,4]){g.box(u-.45,u+.45,y,y+8,d-.45,d+.45,c,0,'u');cols.push([x+u*Math.cos(a)-d*Math.sin(a),z+u*Math.sin(a)+d*Math.cos(a),.6,.6,a,y-1,y+8])}
  g.box(-4.6,4.6,y+7.4,y+8.6,-4.6,4.6,c,0,'');for(const s of [-1,1])for(const e of [-1,1]){g.bar([s*1.3,y+8.6,e*1.3],[s*1.3,h,e*1.3],.17,c)}
  for(let i=0,v=y+8.6;v<h-2.6;i++,v+=2.6)for(const s of [-1,1]){const p=i%2?1.3:-1.3;g.bar([p,v,s*1.3],[-p,v+2.6,s*1.3],.07,c);g.bar([s*1.3,v,p],[s*1.3,v+2.6,-p],.07,c)}
  g.box(-1.9,1.9,h,h+1,-1.9,1.9,0x55595c,0,'');truss(g,[-2,h+1,0],[q(42),h+1,0],1.7,1.7,c,3);truss(g,[-q(14),h+1,0],[-2,h+1,0],1.7,1.5,c,3);g.box(-q(14),-q(10.5),h-1.4,h+1.4,-1.5,1.5,0x8f8a7e,0,'');g.bar([0,h+1,0],[0,h+q(9),0],.3,c);
  for(const u of [q(16),q(34),-q(13)])g.bar([0,h+q(9),0],[u,h+2.6,0],.07,0x3a3d3f);g.box(1.6,3.6,h-1.6,h+.8,1.2,3,w0,0,'');g.box(2.4,3.65,h-1,h+.4,1.15,3.05,0x2c3a42,S.glass,'tu');
  const t=q(24);g.box(t-.9,t+.9,h+.3,h+1,-.8,.8,0x55595c,0,'');g.bar([t,h+.3,0],[t,h-q(16),0],.05,0x2a2c2e);g.box(t-.3,t+.3,h-q(16)-1,h-q(16),-.2,.2,0xd9b233,0,'')
 }
 const w0=0xe9e7df;
 /* the shipyard's great gantry: one girder across the dock */
 function goliath(g,[x,z,A,span,h],cols){
  const a=A,y=ground(x,z),c=0xd8d5ca,b=0xc4452f;frame(g,x,z,a);const H=y+h,s=span/2;
  for(const d of [-4.6,4.6]){g.box(-s-6,s+6,H-7,H,d-1.4,d+1.4,b,0,'');}
  for(let u=-s;u<=s;u+=span/10)g.box(u-.5,u+.5,H-5,H-3,-3.2,3.2,b,0,'');
  const leg=(u,wide)=>{for(const e of [-1,1]){g.poly([[u-wide,y+2,e*13-1.4],[u+wide,y+2,e*13-1.4],[u+wide*1.4,H-7,e*4.6-1.4],[u-wide*1.4,H-7,e*4.6-1.4]],[0,0,-1],c);g.poly([[u-wide,y+2,e*13+1.4],[u+wide,y+2,e*13+1.4],[u+wide*1.4,H-7,e*4.6+1.4],[u-wide*1.4,H-7,e*4.6+1.4]],[0,0,1],c);for(const q of [-1,1])g.poly([[u+q*wide,y+2,e*13-1.4],[u+q*wide,y+2,e*13+1.4],[u+q*wide*1.4,H-7,e*4.6+1.4],[u+q*wide*1.4,H-7,e*4.6-1.4]],[q,0,0],c);
    cols.push([x+u*Math.cos(a)-e*13*Math.sin(a),z+u*Math.sin(a)+e*13*Math.cos(a),wide+.6,4,a,y-1,y+20])}
   g.box(u-wide,u+wide,y+.5,y+2.6,-19,19,0x55595c,0,'');g.box(u-wide*.8,u+wide*.8,y+h*.36,y+h*.36+2,-10.4,10.4,c,0,'')};
  leg(-s,2);leg(s,1);for(const u of [-span*.12,span*.2]){g.box(u-5,u+5,H,H+4,-5.4,5.4,w0,S.metal,'');for(const d of [-1.5,1.5])g.bar([u,H-7,d],[u,H-22,d],.09,0x2a2c2e);g.box(u-1.2,u+1.2,H-24,H-22,-2,2,0xd9b233,0,'')}
 }

 /* ---------- ships ---------- */
 /* hull lofted through stations; u runs from the stern to the bow */
 function hull(g,L,B,top,bands,deck,sheer=1.8,fine=.24){
  const N=[0,.03,.1,.25,.5,1-fine*1.6,1-fine,1-fine*.62,1-fine*.3,1-fine*.1,1],half=(t,v)=>{const s=t<.1?lerp(.82,1,Math.sqrt(t/.1)):t>1-fine*1.6?Math.pow(Math.max(0,1-((t-1+fine*1.6)/(fine*1.6))**(1.7+v)),.8):1;return B/2*s*(t<.1?lerp(.72+.28*v,1,t/.1):1)};
  const y=t=>top+sheer*Math.max(0,(t-.72)/.28)**2,u=(t,v)=>t*L-L/2+(t>.9?(v-1)*L*.022*(t-.9)*10:0);
  for(let i=1;i<N.length;i++){const a=N[i-1],b=N[i];
   for(let k=0;k<bands.length;k++){const [f0,c]=bands[k],f1=bands[k+1]?.[0],Y=(f,t)=>f==null?y(t):Math.min(f,y(t)),v0=k/bands.length,v1=(k+1)/bands.length;
    for(const s of [-1,1]){const P=[[u(a,v0),Y(f0,a),s*half(a,v0)],[u(b,v0),Y(f0,b),s*half(b,v0)],[u(b,v1),Y(f1,b),s*half(b,v1)],[u(a,v1),Y(f1,a),s*half(a,v1)]];const dx=u(b,1)-u(a,1),dz=half(b,1)-half(a,1),l=Math.hypot(dx,dz);g.poly(P,[-dz/l,-.05,s*dx/l],c)}
    if(i===1)g.poly([[u(0,0),Y(f0,0),-half(0,v0)],[u(0,0),Y(f0,0),half(0,v0)],[u(0,0),Y(f1,0),half(0,v1)],[u(0,0),Y(f1,0),-half(0,v1)]],[-1,0,0],c)}
   g.poly([[u(a,1),y(a)-.02,-half(a,1)],[u(b,1),y(b)-.02,-half(b,1)],[u(b,1),y(b)-.02,half(b,1)],[u(a,1),y(a)-.02,half(a,1)]],[0,1,0],deck);
   for(const s of [-1,1])g.bar([u(a,1),y(a)+.95,s*(half(a,1)-.12)],[u(b,1),y(b)+.95,s*(half(b,1)-.12)],.05,w0)
  }
  return {half,y}
 }
 const house=(g,u0,u1,w,y,n,c=w0,h=2.7)=>{for(let i=0;i<n;i++){const k=i*.12,W=w/2-i*.35;g.box(u0+k,u1-k,y+i*h,y+(i+1)*h,-W,W,c,S.ribbon,'tu');g.box(u0+k-.5,u1-k+.5,y+(i+1)*h-.14,y+(i+1)*h,-W-.5,W+.5,0xd5d6d0,0,'')}return y+n*h};
 function ship(g,[bx,bz,sx,sz,B,kind]){
  const L=Math.hypot(bx-sx,bz-sz),a=Math.atan2(bz-sz,bx-sx),x=(bx+sx)/2,z=(bz+sz)/2,Q=new RNG(Math.abs(x*5+z*11|0));frame(g,x,z,a);
  if(kind==='reefer'){ // banana boats: white hull, hatches between their own cranes
   const top=9.2,D=hull(g,L,B,top,[[-1,0x8c2f28],[1.4,Q.pick([0xe9e8e2,0xe4e7e6,0x2b4f7d])]],0x8a4a3a,3.2,.2),s=-L/2;
   const t=house(g,s+7,s+23,B*.82,top,5);g.box(s+9,s+20,t,t+.9,-B/2-1.5,B/2+1.5,w0,0,'');g.box(s+10,s+13.5,t+.9,t+6.5,-2.6,2.6,0x274b7a,0,'');g.box(s+10,s+13.5,t+6.5,t+7.1,-2.6,2.6,0x1f2224,0,'');g.bar([s+17,t+.9,0],[s+17,t+10,0],.18,w0);g.bar([s+17,t+7,-2.4],[s+17,t+7,2.4],.08,w0);
   const n=4,u0=s+29,W=(L*.93-31)/n;for(let i=0;i<n;i++){const u=u0+i*W;g.box(u+3.4,u+W-1.2,top,top+1.9,-B*.3,B*.3,0x7f9286,0,'');for(let e=u+5;e<u+W-2;e+=2.6)g.box(e,e+.16,top+1.9,top+2,-B*.3,B*.3,0x62756a,0,'');
    g.turn(u+1.2,0,[[1.15,top],[1,top+9],[1.5,top+9.3],[1.5,top+12],[.8,top+13],[0,top+13]],12,0xe5dfcc);const S1=i%2?1:-1;for(const d of [-.7,.7])g.bar([u+1.5,top+10,d],[u+1.5+Math.cos(.5)*20,top+16,S1*13+d*.3],.22,0xe5dfcc);g.bar([u+1.2,top+13,0],[u+1.5+Math.cos(.5)*20,top+16,S1*13],.05,0x2a2c2e);
    if(i&&i<n-1)boxesOn(g,u+4,u+W-3,B*.27,top+2.05,Q)}
   g.bar([L/2-9,D.y(.96),0],[L/2-9,D.y(.96)+8,0],.16,w0)
  }else if(kind==='tanker'){
   const top=8.5;hull(g,L,B,top,[[-1,0x8c2f28],[2.2,0x23303c]],0x7a3b32,2.2,.17);const s=-L/2,t=house(g,s+14,s+27,B*.72,top,6);g.box(s+16,s+25,t,t+.8,-B/2,B/2,w0,0,'');g.box(s+5,s+11,top,top+13,-3,3,w0,0,'');g.box(s+5,s+11,top+13,top+16.5,-3,3,0x23303c,0,'');g.bar([s+20,t+.8,0],[s+20,t+9,0],.18,w0);
   for(let i=0;i<5;i++)g.bar([s+30,top+1.1+.02*i,-1.6+i*.8],[L/2-18,top+1.1,-1.6+i*.8],.17,[0xc5c8c4,0xb0772f][i%2]);g.box(s+30,L/2-18,top+2.1,top+2.2,-2.3,-1.4,0x8b9094,0,'');
   for(let u=s+38;u<L/2-24;u+=11)for(const d of [-B*.3,B*.3])g.turn(u,d,[[.9,top],[.9,top+.8],[0,top+.95]],10,0x8b9094);for(const d of [-1,1]){g.box(-2,2,top,top+1.6,d*B*.42-1,d*B*.42+1,0x9aa0a2,0,'');g.turn(4,d*4,[[.6,top],[.5,top+10],[0,top+10.2]],8,0xe5dfcc);g.bar([4,top+9.5,d*4],[4-10,top+13,d*8],.16,0xe5dfcc)}
  }else if(kind==='frigate'){ // mothballed in the reserve basin
   const c=0x838d92,k=0x767f84,top=5.6;hull(g,L,B,top,[[-1,0x35302e],[.7,c]],0x5d6569,3.2,.42);const s=-L/2;
   g.box(-L*.24,L*.14,top,top+4.6,-B*.44,B*.44,c,0,'');g.box(L*.14,L*.2,top,top+7.4,-B*.42,B*.42,c,0,'');g.box(L*.155,L*.202,top+5.4,top+6.6,-B*.425,B*.425,0x2c3a42,S.ribbon,'tu');g.box(-L*.3,-L*.16,top+4.6,top+8.4,-B*.42,B*.42,c,0,'');g.box(-L*.06,L*.01,top+4.6,top+10,-2.3,2.3,k,0,'');g.box(-L*.055,0,top+10,top+10.6,-2,2,0x24282a,0,'');
   for(const [u,h] of [[L*.1,22],[-L*.02,17]]){for(const [i,j] of [[-1,-1],[1,-1],[0,1]])g.bar([u+i*1.4,top+4.6,j*1.3],[u,top+h,0],.12,k);for(const v of [.55,.75])g.bar([u,top+h*v,-2.6],[u,top+h*v,2.6],.08,k);g.box(u-.5,u+.5,top+h*.82,top+h*.9,-2,2,k,0,'')}
   g.turn(L*.27,0,[[1.9,top+.4],[1.9,top+2.2],[1.2,top+3.4],[0,top+3.6]],10,k);g.turn(L*.165,0,[[1.2,top+7.4],[1.6,top+8.6],[1,top+10],[0,top+10.3]],12,0xd9d9d2);g.box(s+4,-L*.31,top+.01,top+.03,-.15,.15,w0,0,'');g.turn(s+L*.1,0,[[4,top+.02],[4,top+.05],[3.7,top+.05]],20,w0)
  }else{ // accommodation barge
   const top=3.4;g.box(-L/2,L/2,-1,top,-B/2,B/2,0x4f5a60,S.metal,'u');house(g,-L*.28,L*.34,B*.86,top,3,0xc9ccc6);house(g,-L*.16,L*.12,B*.5,top+8.1,1,0xc9ccc6);g.bar([L*.2,top+8,0],[L*.2,top+17,0],.15,k0)
  }
 }
 const k0=0x767f84;
 function boxesOn(g,u0,u1,w,y,Q){for(let u=u0;u+12.2<=u1;u+=12.5)for(let d=-w;d+2.44<=w;d+=2.5){const n=Q.f()*2.6|0;for(let k=0;k<n;k++)g.box(u,u+12.19,y+k*2.6,y+k*2.6+2.57,d,d+2.44,Q.pick(REEFER),S.metal,'u')}}

 /* ---------- containers and parked cars, drawn in bulk ---------- */
 const REEFER=[0xe8e8e2,0xe8e8e2,0xdfe3e2,0xc9ced0],BOX=[0x9a3a2c,0x7c3328,0x2b5b8f,0x1f4268,0xd9a326,0x2f7d5b,0xe06a2b,0x8f9698,0xe8e8e2,0xe8e8e2,0xdfe3e2,0xb53a34,0x2a8fa6,0x6d4a3a],CAR=[0xe9e9e6,0xe9e9e6,0x1d1f22,0x1d1f22,0x8d9296,0xb9bdc0,0x4b5054,0x7d1c20,0x2a4570,0x5a6a5c];
 function shapes(){
  const b=new Mason.Builder(0).world();b.box(-6.09,6.09,0,2.57,-1.2,1.2,0xffffff,S.metal,'lr');
  b.face(-6.09,6.09,2.42,2.57,1.215,0xd8d8d8);b.face(-6.09,6.09,0,.14,1.215,0xc4c4c4);b.poly([[-6.09,2.42,-1.215],[6.09,2.42,-1.215],[6.09,2.57,-1.215],[-6.09,2.57,-1.215]],[0,0,-1],0xd8d8d8);
  for(const s of [-1,1]){b.poly([[s*6.09,0,-1.2],[s*6.09,0,1.2],[s*6.09,2.57,1.2],[s*6.09,2.57,-1.2]],[s,0,0],0xe6e6e6);for(const d of [-.75,-.3,.3,.75])b.poly([[s*6.11,.1,d-.03],[s*6.11,.1,d+.03],[s*6.11,2.45,d+.03],[s*6.11,2.45,d-.03]],[s,0,0],0x9a9a9a)}
  const car=near=>{const g=new Mason.Builder(0).world(),L=2.3,W=.92,dark=0x22282d;
   if(!near){g.box(-L,L,.3,.92,-W,W,0xffffff,0,'u');g.box(-1.75,.95,.92,1.5,-.78,.78,dark,0,'ut');g.poly([[-1.6,1.51,-.74],[.7,1.51,-.74],[.7,1.51,.74],[-1.6,1.51,.74]],[0,1,0],0xffffff);return g.geometry()}
   const P=[[-L,.42],[-L,.86],[-1.95,1.0],[-1.55,1.48],[.35,1.52],[1.15,1.02],[2.05,.86],[L,.7],[L,.42]];
   for(const s of [-1,1]){g.poly([P[0],P[1],P[2],P[5],P[6],P[7],P[8]].map(p=>[...p,s*W]),[0,0,s],0xffffff);g.poly([P[2],P[3],P[4],P[5]].map(([u,y],i)=>[u,y,s*(i===1||i===2?.72:.9)]),[0,.2,s],dark);g.box(-.72,-.6,1,1.5,s>0?.76:-.86,s>0?.86:-.76,0xffffff,0,'');for(const u of [-1.42,1.42]){const n=10,c=[];for(let i=0;i<n;i++)c.push([u+.34*Math.cos(i/n*TAU),.34+.34*Math.sin(i/n*TAU),s*(W+.015)]);g.poly(c,[0,0,s],0x17191b);g.poly(c.map(([p,y])=>[u+(p-u)*.55,.34+(y-.34)*.55,s*(W+.03)]),[0,0,s],0xa9adaf)}}
   const cr=[[0,1,W,W,1],[1,2,W,.9,1],[2,3,.9,.72,0],[3,4,.72,.72,1],[4,5,.72,.9,0],[5,6,.9,W,1],[6,7,W,W,1],[7,8,W,W,1]];for(const [i,j,a,b2,c] of cr){const [u,y]=P[i],[v,w]=P[j];g.poly([[u,y,-a],[u,y,a],[v,w,b2],[v,w,-b2]],[y-w,v-u,0].map((e,k)=>k===1?Math.max(e,.001):e),c?0xffffff:dark)}
   for(const s of [-1,1]){g.poly([[L+.01,.6,s*.86],[L+.01,.6,s*.5],[L+.01,.75,s*.5],[L+.01,.75,s*.86]],[1,0,0],0xf2f0e2);g.poly([[-L-.01,.66,s*.86],[-L-.01,.66,s*.55],[-L-.01,.82,s*.55],[-L-.01,.82,s*.86]],[-1,0,0],0xa82a26)}
   return g.geometry()};
  geo={box:b.geometry(),car:car(0),near:car(1)}
 }
 const M=new T.Matrix4(),E=new T.Quaternion(),V=new T.Vector3(),SC=new T.Vector3(),UP=new T.Vector3(0,1,0),K=new T.Color();
 function* fill(c,list,shape,name){
  const n=shape==='box'?list.reduce((a,v)=>a+v[3],0):list.length,m=new T.InstancedMesh(geo[shape],Mason.material(),n);let k=0,s=0;m.name=name;
  for(const v of list){
   const [x,z,A,l,half]=v,y=v.y??=ground(x,z),a=A*Math.PI/180;E.setFromAxisAngle(UP,-a);
   if(shape==='box')for(let i=0;i<l;i++){M.compose(V.set(x,y+.05+i*2.6,z),E,SC.set(half?.497:1,1,1));m.setMatrixAt(k,M);const r=hash2(x*3+i*37&65535,z*3+9&65535);m.setColorAt(k++,K.setHex((r*97%1<.35?REEFER:BOX)[(r*1000|0)%(r*97%1<.35?4:14)]).multiplyScalar(.86+.2*hash2(i+3,x*7&65535)))}
   else{const flip=hash2(Math.round(x/22)&255,Math.round(z/11)&255)<.5;if(flip)E.setFromAxisAngle(UP,Math.PI-a);M.compose(V.set(x,y+.02,z),E,SC.set(1,1+.16*(hash2(Math.round(x/40)&255,Math.round(z/17)&255)-.3),1));m.setMatrixAt(k,M);const r=hash2(x*9&65535,z*9&65535);m.setColorAt(k++,K.setHex(CAR[r*CAR.length|0]))}
   if(!(++s%60))yield
  }
  m.castShadow=shape==='box';m.receiveShadow=true;m.computeBoundingSphere();return m
 }

 /* ---------- streaming ---------- */
 const KIND={tank,chimney,tower,mast,column,rack,sub,goliath,ship,crane:(g,[x,z,a,k,s,up,gauge],cols)=>k==='sts'?sts(g,x,z,a,s,up,cols,gauge):hammer(g,x,z,a,s,cols)};
 function* raise(c){
  const g=new Mason.Builder(0),cols=[];
  for(const d of c.decks)d.survey();if(c.decks.length)yield* deckMesh(g,c,cols);
  for(const [k,v] of c.items){KIND[k](g,v,cols);yield}
  c.solid=cols;
  if(g.p.length){c.work=yield* g.slowMesh('Industry');root.add(c.work)}
  if(c.decks.some(d=>d.kind==='wild'))grow(c)
 }
 /* the rail piers of Port Richmond have gone back to woods */
 function grow(c){
  const g=new Mason.Builder(2);c.trees=[];g.world();
  for(const D of c.decks)if(D.kind==='wild')for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   const x=c.i*CELL+(i+.15+.7*rnd(c.i*16+i,c.j*16+j))*8,z=c.j*CELL+(j+.15+.7*rnd(c.j*16+j,c.i*16+i+7))*8,r=rnd(x,z);
   if(r>.62||![[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]].every(([a,b])=>D.has(x+a,z+b)))continue;
   const y=ground(x,z),h=4+9*rnd(z,x);c.trees.push([r<.2?'maple':r<.45?'oak':'pear',x,y,z,h,r*40]);
   g.turn(x,z,[[.16,y-.3],[.12,y+h*.4]],4,0x5b4a38);g.turn(x,z,[[h*.12,y+h*.28],[h*.3,y+h*.55],[h*.2,y+h*.85],[0,y+h]],6,[0x66803f,0x5b7440,0x758a48][r*30%3|0])
  }
  if(g.p.length){c.far=g.mesh('Pier woods');root.add(c.far)}
 }
 function woods(c,near){
  if(!c.trees?.length||typeof Parks==='undefined'||!Parks.kinds||!Parks.woods)return;const k='p'+c.i+'_'+c.j;
  if(near&&!Parks.woods.has(k)){Parks.woods.set(k,{x:c.x,z:c.z,cols:[],trees:c.trees.map(([kind,x,y,z,h,a])=>{const t=Parks.plant(kind,x,y-.1,z,h/Parks.kinds[kind].h,a,1.05,.22);t.wild=true;return t})});Parks.touch();if(c.far)c.far.visible=false}
  else if(!near&&Parks.woods.has(k)){Parks.woods.delete(k);Parks.touch();if(c.far)c.far.visible=true}
 }
 function harden(c,yes){
  if(!yes){c.cols.forEach(rmCol);c.cols=[];c.hard=false;return}
  c.hard=true;const add=(x,z,w,d,a,y0,y1)=>{const o=addCol(x,z,w,d,-a,'tower');o.y0=y0;o.y1=y1;c.cols.push(o)};
  for(const v of c.solid||[])add(...v);
  for(const v of c.boxes)add(v[0],v[1],v[4]?3.05:6.1,1.22,v[2]*Math.PI/180,(v.y??=ground(v[0],v[1]))-1,v.y+v[3]*2.6);
  for(const v of c.cars)add(v[0],v[1],2.3,.92,v[2]*Math.PI/180,(v.y??=ground(v[0],v[1]))-1,v.y+1.4)
 }
 const away=(c,p)=>Math.hypot(Math.max(0,Math.abs(c.x-p.x)-64),Math.max(0,Math.abs(c.z-p.z)-64));
 const kill=(c,k)=>{if(c[k]){root.remove(c[k]);if(k==='work'||k==='far')c[k].geometry.dispose();else c[k].dispose();c[k]=null}};
 const parts=[['work','work',c=>c.items.length||c.decks.length,raise],['box','stack',c=>c.boxes.length,function*(c){c.stack=yield* fill(c,c.boxes,'box','Containers');root.add(c.stack)}],['car','lot',c=>c.cars.length,function*(c){c.lot=yield* fill(c,c.cars,'car','Parked imports');root.add(c.lot)}]];
 function update(p,all){
  if(!data||!W.city)return;if(!root){root=new T.Group();root.name='Industry';W.city.add(root);shapes()}
  const t0=performance.now(),a=Math.floor((p.x-FAR.work-GONE)/CELL),b=Math.floor((p.x+FAR.work+GONE)/CELL),e=Math.floor((p.z-FAR.work-GONE)/CELL),f=Math.floor((p.z+FAR.work+GONE)/CELL);
  let todo=null,best=1e9;live.clear();
  for(let i=a;i<=b;i++)for(let j=e;j<=f;j++){
   const c=cells.get(i+'_'+j);if(!c)continue;const d=away(c,p);if(d>FAR.work+GONE)continue;live.add(c);known.add(c);
   for(const [k,slot,has,make] of parts){
    if(!has(c))continue;const flag='has'+slot;
    if(d<FAR[k]){if(!c[flag]&&Survey.at(c.x,c.z)&&(!job||job.c!==c||job.flag!==flag)&&d<best){best=d;todo={c,flag,make}}}
    else if(d>FAR[k]+GONE&&c[flag]){c[flag]=false;if(slot==='work'){woods(c,false);kill(c,'far');harden(c,false);c.solid=c.trees=null}kill(c,slot)}
   }
   if(c.lot){const g=d<45?geo.near:geo.car;if(c.lot.geometry!==g)c.lot.geometry=g}
   const h=d<SOLID&&(!parts[0][2](c)||c.haswork);if(h!==!!c.hard)harden(c,h);
   if(c.trees)woods(c,d<(typeof Parks!=='undefined'&&Parks.MID||150)-20)
  }
  for(const c of known)if(!live.has(c)){if(job?.c===c)job=null;woods(c,false);harden(c,false);for(const [,s] of parts){kill(c,s);c['has'+s]=false}kill(c,'far');c.solid=c.trees=null;known.delete(c)}
  const run=()=>{do{const r=job.it.next();if(r.done){job.c[job.flag]=true;if(job.flag==='haswork'&&job.c.hard)harden(job.c,false);job=null;stats.built++;return}}while(all||performance.now()-t0<3)};
  if(job)run();if(!job&&todo&&(all||performance.now()-t0<2)){job={...todo,it:todo.make(todo.c)};run()}
  stats.cells=known.size;if(!all)stats.worst=Math.max(stats.worst,performance.now()-t0);return !!todo||!!job
 }
 const live=new Set(),known=new Set();
 return {init,omit,paint,update,floor,ground,deckAt,stats,cells,get decks(){return decks},get data(){return data},get root(){return root},settle(p){for(let i=0;i<900&&update(p,true);i++);}}
})();
