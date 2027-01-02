/* ride-along.js: whoever walks with you (Mates, friend-kit.js) gets into the car with you: your partner from
   Bad Jawn Locater in front, kids and friends in the back. They walk round the car, open a real door, sit down and
   close it, ride where you can see them from both views, and get out again when you do.

   Driver tells this file when a car is entered, left, swapped or taken away: RideAlong.enter(v) / leave(v, step) / gone(v).
   Mates.update asks RideAlong.move(f, dt) first; while it answers true the walker is ours.
   v.hold keeps the car where it is until they are in, four seconds at most, and never in a timed job or with police about.
   Babies in a stroller, pets and friends drawn from picture sheets can't sit; they are out of sight on the way, as before.
   f.ride = {v, seat, st, t}. st: walk, open, sit, shut, in, then out: wait, stand, close, round. See docs/cars.md. */
'use strict';
const RideAlong=(()=>{
 const P=Game.P,T=T3,ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},turn=(a,b,u)=>a+angDiff(a,b)*u,HOLD=4;
 const TIME={open:.42,sit:.95,shut:.3,wait:.4,stand:.85,close:.3},BIKES={moto:[.74,.3],quad:[.72,.36],scoot:[.74,.28]};
 const able=f=>!f.pet&&!!f.m.geometry?.attributes.aPh&&!!f.m.userData.walk;
 const size=v=>CarCrash.size(v.K),hall=f=>f.m.scale.y||1;
 /* Car space: x to its right, z to its tail. */
 const out=(v,x,z)=>{const c=Math.cos(v.h),n=Math.sin(v.h);return [v.x+c*x+n*z,v.z-n*x+c*z]};
 const into=(v,x,z)=>{const c=Math.cos(v.h),n=Math.sin(v.h),a=x-v.x,b=z-v.z;return [a*c-b*n,a*n+b*c]};
 /* ---- seats ---- */
 const TWO=/pickup|roadster|corvette|micro|boxtruck|icecream|mail|trash|slingshot|sport|hyper/;
 function seats(v){
  const K=v.K;if(K.pedal)return [];
  if(K.ride){const b=BIKES[K.k];return b?[{x:0,y:b[1],z:b[0],bike:1}]:[]}
  const S=size(v),front={x:.38,z:K.k==='corvette_c8'?.25:.33,row:0};
  return S.L<1.9||TWO.test(K.k)?[front]:[front,{x:.42,z:1.05,row:1},{x:-.42,z:1.05,row:1}]
 }
 /* How high the feet of somebody of this height are, so that they look out at the driver's height and stay under the roof. */
 function height(v,s,h){
  if(s.bike)return s.y;const shape=Coachwork.shapes.get(v.K.k),roof=v.K.open?9:Math.min(shape?.top?.(s.z+.1)||9,size(v).H)-.1;
  return Math.min(v.K.eye-1.07+.57*(1-h),roof-1.34*h)
 }
 /* ---- pose: MAT.walk's codes for somebody getting into a car (kit.js) ---- */
 function pose(f,code){const a=f.m.geometry.attributes.aPh;if(a.array[1]!==code){a.array[1]=code;a.needsUpdate=true;f.m.userData.run=false}}
 const seated=(f,u,fp)=>pose(f,-10-clamp(u,0,1)*(fp?1.4:1)),reach=(f,u)=>pose(f,-12-clamp(u,0,1));
 /* ---- doors: the part of the body between the shut lines, cut out and hung on a hinge ---- */
 const bodyOf=v=>v.m.isMesh?v.m:v.m.children.find(o=>o.isInstancedMesh);
 function span(v,row,side){
  const S=size(v),D=RealFleet.D[v.K.k]?.doors,tall=S.H>1.9,four=seats(v).length>1;let a=-.72,b=.5;
  if(D?.length>1){a=D[0];b=D[1]}if(row&&four){a=D?.length>2?D[1]:.5;b=D?.length>2?D[2]:Math.min(1.25,S.L*.55)}
  return {side,a,b,lo:tall?.42:.3,hi:S.H-.09,w:S.w}
 }
 /* Triangles of g that face sideways on this side, cut along the door's edges. Gives the rest of the body and the door. */
 function cut(g,doors){
  const names=Object.keys(g.attributes),A=names.map(k=>g.attributes[k]),wide=A.reduce((n,a)=>n+a.itemSize,0),at=names.indexOf('position'),off=A.slice(0,at).reduce((n,a)=>n+a.itemSize,0);
  const read=i=>{const o=[];for(const a of A)for(let k=0;k<a.itemSize;k++)o.push(a.array[i*a.itemSize+k]);return o},mix=(p,q,t)=>p.map((n,i)=>n+(q[i]-n)*t);
  const n0=A[at].count,more=[],rest=[],cutouts=doors.map(()=>({v:[],groups:[]})),groups=[],index=g.index,all=index?index.count:n0,pos=A[at];
  const split=(poly,axis,lim,above)=>{ // [kept, cut off]
   const yes=[],no=[],d=p=>(p[off+axis]-lim)*(above?1:-1);
   for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=d(p),w=d(q);(u>=0?yes:no).push(p);if(u>=0!==w>=0){const m=mix(p,q,u/(u-w));yes.push(m);no.push(m)}}
   return [yes.length>2?yes:null,no.length>2?no:null]
  };
  const fan=(poly,f)=>{for(let i=2;i<poly.length;i++)f(poly[0],poly[i-1],poly[i])},a=V3(),b=V3(),c=V3(),e=V3(),n=V3();
  for(const G of g.groups.length?g.groups:[{start:0,count:all,materialIndex:0}]){
   const from=rest.length,start=cutouts.map(q=>q.v.length);
   for(let i=G.start;i<Math.min(all,G.start+G.count);i+=3){
    const I=[0,1,2].map(k=>index?index.getX(i+k):i+k);a.fromBufferAttribute(pos,I[0]);b.fromBufferAttribute(pos,I[1]);c.fromBufferAttribute(pos,I[2]);
    n.subVectors(b,a).cross(e.subVectors(c,a)).normalize();const X=(a.x+b.x+c.x)/3;
    const k=doors.findIndex(d=>X*d.side>d.w*.45&&(Math.abs(n.x)>.38||X*d.side>d.w+.015)&&Math.min(a.z,b.z,c.z)<d.b&&Math.max(a.z,b.z,c.z)>d.a&&Math.max(a.y,b.y,c.y)>d.lo&&Math.min(a.y,b.y,c.y)<d.hi);
    if(k<0){rest.push(...I);continue}
    const d=doors[k];let poly=I.map(read);
    for(const [axis,lim,up] of[[2,d.a,1],[2,d.b,0],[1,d.lo,1],[1,d.hi,0]]){const [y,o]=split(poly,axis,lim,up);if(o)fan(o,(...t)=>{for(const p of t){rest.push(n0+more.length);more.push(p)}});poly=y;if(!poly)break}
    if(poly)fan(poly,(...t)=>cutouts[k].v.push(...t))
   }
   if(rest.length>from)groups.push([from,rest.length-from,G.materialIndex]);cutouts.forEach((q,k)=>{if(q.v.length>start[k])q.groups.push([start[k],q.v.length-start[k],G.materialIndex])})
  }
  const make=(list,keep,ix,gr,shift)=>{
   const o=new T.BufferGeometry();let at0=0;
   A.forEach((a,j)=>{const s=a.itemSize,old=keep?a.array.length:0,r=new a.array.constructor(old+list.length*s);if(keep)r.set(a.array);for(let i=0;i<list.length;i++)for(let k=0;k<s;k++)r[old+i*s+k]=list[i][at0+k]-(shift&&j===at?shift[k]:0);o.setAttribute(names[j],new T.BufferAttribute(r,s,a.normalized));at0+=s});
   if(ix)o.setIndex(ix);if(g.groups.length)for(const q of gr)o.addGroup(...q);o.userData.shared=false;return o
  };
  return {rest:make(more,true,rest,groups),doors:cutouts.map((q,k)=>{const d=doors[k];let edge=0;for(const p of q.v)edge=Math.max(edge,Math.min(d.w,p[off]*d.side));const hinge=[d.side*(edge-.04),0,d.a];return {hinge,g:make(q.v,false,null,q.groups,hinge)}})}
 }
 let trim=null;
 /* The doors that are open now. The body is whole again as soon as the last one is shut. */
 function hang(v){
  const B=bodyOf(v),L=v.doors;if(!B)return;const old=v.whole;if(old){B.geometry.dispose();B.geometry=old}
  for(const o of v.hung||[]){o.removeFromParent();o.traverse(m=>{if(m.isMesh)m.geometry.dispose()})}v.hung=[];for(const d of L.values())d.hang=null;
  if(!L.size){v.whole=null;return}
  v.whole=B.geometry;const D=[...L.values()],C_=cut(B.geometry,D.map(d=>d.s));B.geometry=C_.rest;trim??=new T.MeshStandardMaterial({color:'#26282c',roughness:.9});
  D.forEach((d,i)=>{
   const q=C_.doors[i],G=d.hang=new T.Group(),s=d.s;G.position.set(...q.hinge);if(!q.g.attributes.position.count){q.g.dispose();return}
   const m=B.isInstancedMesh?new T.InstancedMesh(q.g,B.material,1):new T.Mesh(q.g,B.material);if(m.isInstancedMesh){m.setMatrixAt(0,new T.Matrix4());if(B.instanceColor){const k=new T.Color();B.getColorAt(0,k);m.setColorAt(0,k)}}
   m.frustumCulled=false;m.castShadow=true;
   const top=Math.min(s.hi-.45,1.02),p=new T.Mesh(new T.BoxGeometry(.05,top-s.lo-.06,s.b-s.a-.1),trim);p.position.set(-s.side*.13,(top+s.lo)/2,(s.b-s.a)/2);G.add(m,p);G.rotation.y=d.s.side*d.at*1.15;v.m.add(G);v.hung.push(G);
   // What you see past the door: the far side's lining and the floor.
   const far=new T.Mesh(new T.BoxGeometry(.03,top-s.lo,s.b-s.a),trim),floor=new T.Mesh(new T.BoxGeometry(s.w*1.7,.03,s.b-s.a),trim);far.position.set(-s.side*(s.w-.14),(top+s.lo)/2,(s.a+s.b)/2);floor.position.set(0,s.lo+.02,(s.a+s.b)/2);v.m.add(far,floor);v.hung.push(far,floor)
  })
 }
 const doorKey=r=>r.seat.row+':'+r.side;
 function doors(v,dt){
  const L=v.doors??=new Map(),want=new Set();let change=false;
  for(const f of Mates.a){const r=f.ride;if(r?.v===v&&!r.seat.bike&&/^(open|sit|wait|stand)$/.test(r.st))want.add(doorKey(r))}
  for(const k of want)if(!L.has(k)){const [row,side]=k.split(':').map(Number);L.set(k,{s:span(v,row,side),at:0});change=true;Snd.play('open')}
  for(const [k,d] of L){const to=want.has(k)?1:0,was=d.at;d.at=clamp(d.at+(to?dt/.36:-dt/.26),0,1);if(!d.at&&!to){L.delete(k);change=true;if(was)thud()}}
  if(change)hang(v);for(const d of L.values())if(d.hang)d.hang.rotation.y=d.s.side*ease(d.at)*1.15
 }
 const thud=()=>Snd.nz?.(.12,420,{v:.22,a:.004,to:120});
 /* ---- the way round the car, in car space ---- */
 function way(v,a,b){
  const S=size(v),w=S.w+.42,l=S.L+.45,hits=(p,q)=>{let lo=0,hi=1;for(const [i,m] of[[0,S.w+.2],[1,S.L+.2]]){const d=q[i]-p[i];if(Math.abs(d)<1e-6){if(Math.abs(p[i])>m)return false;continue}let s=(-m-p[i])/d,t=(m-p[i])/d;if(s>t)[s,t]=[t,s];lo=Math.max(lo,s);hi=Math.min(hi,t)}return hi-lo>.01};
  if(!hits(a,b))return [b];let best=null;const len=p=>p.reduce((n,q,i)=>n+Math.hypot(q[0]-(p[i-1]||a)[0],q[1]-(p[i-1]||a)[1]),0);
  for(const z of[l,-l])for(const s of[1,-1]){for(const p of[[[s*w,z],b],[[s*w,z],[-s*w,z],b]]){let was=a,ok=true;for(const q of p){if(hits(was,q)){ok=false;break}was=q}if(ok&&(!best||len(p)<len(best)))best=p}}
  return best||[b]
 }
 const clear=(v,x,z)=>{const [X,Z]=out(v,x,z),g=FriendKit.ground(X,Z,v.h0);return g!==null&&Math.abs(g-v.h0)<.8&&!collide({x:X,z:Z,y:g+.7},.22)};
 const stand=(v,r)=>[r.seat.bike?-(size(v).w+.4):r.side*(size(v).w+.42),r.seat.z+(r.seat.bike?0:-.02)];
 /* ---- getting in ---- */
 const hurry=()=>!!Miss.on||Police.level>0||Combat.on;
 function claim(f,v){
  const taken=new Set(Mates.a.filter(o=>o!==f&&o.ride?.v===v&&!o.ride.out).map(o=>o.ride.n)),L=seats(v),n=L.findIndex((s,i)=>!taken.has(i));if(n<0)return null;
  const s=L[n],r={v,n,seat:s,side:s.x<0?-1:1,t:0,st:'walk'};if(!s.bike&&!clear(v,...stand(v,r))&&clear(v,...stand(v,{...r,side:-r.side})))r.side=-r.side;return r
 }
 /* With company the windows are see-through, so there is somebody at the wheel as well. */
 function glass(v){
  if(v.K.ride)return;VehicleRealism.outside(v,true);if(v.driver||!v.m.userData.realisticExterior&&!v.K.open)return;
  const m=v.driver=kitFriend({h:1,w:whois({...LOOKS[Game.save.look],seed:41,plain:1})}),f={m};m.position.set(-.38,height(v,{z:.33},1),.33);m.rotation.set(-.13,Math.PI,0,'YXZ');seated(f,1);v.m.add(m)
 }
 function sitNow(f,r){r.st='in';r.t=0;r.out=0;f.ride=r}
 function board(f,v,now){
  const r=claim(f,v);if(!r)return false;glass(v);if(now||hurry()){sitNow(f,r);return true}
  f.m.parent===W.scene||drop(f);f.ride=r;const [x,z]=into(v,f.x,f.z);r.path=way(v,[x,z],stand(v,r));let d=0,q=[x,z];for(const p of r.path){d+=Math.hypot(p[0]-q[0],p[1]-q[1]);q=p}r.v0=clamp(d/1.5,2.2,5.5);return true
 }
 /* Out of the car's own space and back on the street. */
 function drop(f){const m=f.m;if(m.parent!==W.scene){m.updateWorldMatrix(true,false);const p=m.getWorldPosition(V3()),q=new T.Vector3(0,0,1).transformDirection(m.matrixWorld);W.scene.add(m);m.position.copy(p);m.rotation.set(0,Math.atan2(q.x,q.z),0)}f.x=m.position.x;f.y=m.position.y;f.z=m.position.z}
 function free(f){drop(f);f.ride=null;f.sp=0;f.m.visible=true;f.m.userData.walk(0)}
 /* ---- Driver's side of it ---- */
 let lastOut=null,late=-9;
 function enter(v){
  const swap=U.time.value-late<.05;v.hold=0;if(v.driver)v.driver.visible=true;
  for(const f of Mates.a){if(!able(f))continue;if(f.ride)drop(f);f.ride=null;board(f,v,swap&&lastOut?.has(f));if(f.ride&&f.ride.st==='walk')v.hold=HOLD}
 }
 function leave(v,step){
  if(v.driver)v.driver.visible=false;v.hold=0;lastOut=new Set();late=U.time.value;
  for(const f of Mates.a){const r=f.ride;if(!r||r.v!==v)continue;if(r.st==='in'||r.st==='shut')lastOut.add(f);
   if(!step){free(f);f.fresh=1;continue}
   if(r.st==='walk'||r.st==='open'){free(f);continue}
   r.out=1;if(r.st==='sit'){r.st='stand';r.t=TIME.stand*(1-r.t/TIME.sit)}else{r.st=r.seat.bike?'stand':'wait';r.t=0;if(!r.seat.bike&&!clear(v,...stand(v,r))&&clear(v,...stand(v,{...r,side:-r.side})))r.side=-r.side}}
 }
 function gone(v){for(const f of Mates.a)if(f.ride?.v===v){free(f);f.fresh=1}if(v.doors?.size){v.doors.clear();hang(v)}}
 /* ---- where somebody is between the street (u 0) and their seat (u 1) ---- */
 function hold(f,r,u){
  const v=r.v,s=r.seat,m=f.m,h=hall(f),[a,b]=stand(v,r),fp=v===Driver.on&&!!v.c&&!Game.save.chase,home=fp?v.c:v.m;if(m.parent!==home)home.add(m);
  const [X,Z]=out(v,a,b),g=(FriendKit.ground(X,Z,v.h0)??v.h0)-v.m.position.y,y1=height(v,s,h),slide=ease((u-.12)/.62),down=ease((u-.24)/.66),x=lerp(a,s.x,slide),z=lerp(b,s.z,slide);
  // The knees take the body down first; then they slide in under the roof. Onto a bike it is a swing up and over.
  const y=lerp(g,y1,s.bike?slide:ease((u-.05)/.8))+(s.bike?Math.sin(slide*Math.PI)*.22:0);
  m.position.set(x,y,z);m.rotation.set(0,turn(r.side>0||s.bike?s.bike?Math.PI/2:-Math.PI/2:Math.PI/2,Math.PI,ease(u/.4)),0,'YXZ');
  // Ducking in, then leaning back in the seat.
  m.rotation.x=Math.sin(clamp((u-.15)/.7,0,1)*Math.PI)*(s.bike?.1:.5)-(s.bike?0:.13*ease((u-.7)/.3));seated(f,down,fp);
  if(fp){m.position.x+=.38;m.position.y-=v.K.eye;m.position.z+=-.1+.14*slide}m.visible=!(fp&&s.bike)
 }
 /* ---- every frame, for one walker. True: leave them to us ---- */
 function move(f,dt){
  const v=Driver.on;let r=f.ride;
  if(!r){
   if(!v||!able(f))return false;
   // Asked along while you sit in the car: they come to it the next time it stands still.
   f.m.visible=false;if(Math.abs(v.v)>.6||Rebuild.flight)return true;const S=size(v),[x,z]=out(v,S.w+2.6,S.L+1.4);f.x=x;f.z=z;f.y=FriendKit.ground(x,z,v.h0)??v.h0;if(!board(f,v))return false;if(f.ride.st==='walk')v.hold=HOLD;r=f.ride
  }
  const c=r.v,m=f.m;r.t+=dt;m.visible=true;
  const next=st=>{r.st=st;r.t=0};
  if(r.st==='walk'||r.st==='round'){
   if(r.st==='walk'&&(hurry()||Math.abs(c.v)>2.5||!(c.hold>0))){sitNow(f,r);return true}
   if(r.st==='round'){const b=into(c,P.x,P.z),a=into(c,f.x,f.z);r.path=way(c,a,b);if(r.path.length===1||r.t>5){f.ride=null;f.fresh=0;return false}r.v0=3.4}
   let go=r.v0*dt,[x,z]=into(c,f.x,f.z);const x0=f.x,z0=f.z;
   while(r.path.length){const q=r.path[0],d=Math.hypot(q[0]-x,q[1]-z);if(d>go){x+=(q[0]-x)/d*go;z+=(q[1]-z)/d*go;break}[x,z]=q;go-=d;r.path.shift()}
   [f.x,f.z]=out(c,x,z);f.y=damp(f.y,FriendKit.ground(f.x,f.z,c.h0)??c.h0,14,dt);f.sp=damp(f.sp||0,r.v0,9,dt);m.position.set(f.x,f.y,f.z);m.rotation.set(0,Math.hypot(f.x-x0,f.z-z0)>.001?turn(m.rotation.y,Math.atan2(f.x-x0,f.z-z0),Math.min(1,dt*12)):m.rotation.y,0);m.userData.walk(clamp(f.sp/3.2,0,1.5));
   if(!r.path.length&&r.st==='walk')next(r.seat.bike?'sit':'open');return true
  }
  if(r.st==='open'){const a=c.h+(r.side>0?-1:1)*Math.PI/2;m.rotation.y=turn(m.rotation.y,a,Math.min(1,dt*14));reach(f,Math.sin(Math.min(1,r.t/TIME.open)*Math.PI));f.sp=0;if(r.t>=TIME.open)next('sit');return true}
  if(r.st==='sit'){hold(f,r,r.t/TIME.sit);if(r.t>=TIME.sit)next('shut');return true}
  if(r.st==='stand'){const u=1-r.t/TIME.stand;hold(f,r,Math.max(0,u));if(u<=0){drop(f);m.userData.walk(0);next('close')}return true}
  if(r.st==='close'){if(r.t>=(r.seat.bike?0:TIME.close))next('round');return true}
  hold(f,r,1);if(r.st==='shut'&&r.t>=TIME.shut)next('in');if(r.st==='wait'&&r.t>=TIME.wait)next('stand');
  f.x=c.x;f.y=c.h0;f.z=c.z;return true
 }
 /* After all of them have moved. */
 function update(dt){
  const v=Driver.on;
  if(v&&v.hold>0){v.hold-=dt;if(!Mates.a.some(f=>f.ride?.v===v&&/^(walk|open|sit|shut)$/.test(f.ride.st)))v.hold=0}
  for(const c of Driver.cars)if(c.doors?.size||Mates.a.some(f=>f.ride?.v===c&&f.ride.st!=='in'))doors(c,dt)
 }
 return {enter,leave,gone,move,update,seats,cut,height}
})();
