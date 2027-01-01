/* home-city.js: homes to buy on the 1:1 map. The eighteen homes, their rooms, furniture,
   prices, perks and words are the first game's (homes.js, homes6.js), and so is Charlie's
   guest wing (crew.js). What is new is where they are: each one is a real building near its
   address that the floor plan fits into (SITES, found by raw/rig/lots.cjs).

   Inside, the room stands in the real building at its real height, and the city carries on
   outside the windows. The bits of the building that are in the way are taken out of its
   mesh while you are in there (carve) and put back when you leave (mend). Windows that
   would look at a neighbour's wall get curtains. Only the player feels the walls: within()
   swaps the ground and the solids for the length of their own step and camera.
   See docs/bank-homes-cars.md. */
'use strict';
const HomeCity=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save;
 /* x, z of the middle of the front wall, and where it faces */
 const SITES={ken:[3512.76,-4508.93,-0.1672],frank:[6686.62,-7340.51,0.9241],west:[-4501.89,507.62,2.3227],south:[219.39,2635.13,2.963],fish:[2481.67,-2104.98,1.5602],queen:[1226.37,1546.14,-0.2264],drexel:[-11203.3,253.95,1.9693],cherry:[13526.2,4962,3.1416],haver:[-12168.4,-2960.4,3.6708],coll:[7856.7,4090.2,0.7378],yunk:[-4696.49,-8607.69,0.676],ritt:[-803.37,588.53,1.4105],glad:[-10173.5,-9566.6,.4815],charlie:[-13786.65,-11455.2,2.4085],consh:[-12295.19,-13224.22,2.8978],airy:[-2018.97,-11508.47,1.9663],media:[-18976.1,3761.7,6.115],haddon:[11112.2,5986.5,0.3268],chest:[-3897.24,-13360.06,-.6356]};
 Quests.KIND.home=['Home','#ffd27a'];
 const many=(v,ok)=>[...new Set(Array.isArray(v)?v:[])].filter(ok),whole=v=>Number.isInteger(v)?v:undefined;
 Object.assign(Ride.FIELDS,{
  homes:v=>many(v,k=>HOMES[k]&&!HOMES[k].guest),rentD:whole,
  hday:v=>Object.fromEntries(Object.entries(v&&typeof v==='object'?v:{}).filter(([,n])=>Number.isInteger(n))),
  six:v=>{
   const o=JSON.parse(JSON.stringify(SAVE0_EXTRA.six)),fx=k=>THINGS.some(t=>t[0]===k);o.fx=many(v?.fx,fx);
   for(const k in HOMES){const d=v?.deco?.[k];if(!d)continue;const n=(x,L)=>L[x]?x:0;o.deco[k]={w:n(d.w,PAINT),f:n(d.f,FLOOR),s:n(d.s,FABRIC),off:many(d.off,fx)}}
   return o
  }});
 /* ---- where a home is ---- */
 const pt=(H,x,z)=>L2W({x:H.at[0],z:H.at[1],ry:H.at[2]},x,z),own=H=>Home.own(H.id);
 const locals=(H,x,z)=>{const a=x-H.at[0],b=z-H.at[1],c=Math.cos(H.at[2]),s=Math.sin(H.at[2]);return[a*c-b*s,a*s+b*c]};
 const holds=(r,x,z)=>{let h=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))h=!h}return h};
 function built(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of Survey.data.tiles[tkey(i+a,j+b)]?.b||[])if(q[1].reduce((h,r)=>h!==holds(r,x,z),false))return q;
  return null
 }
 /* The floor: as high above the ground as in the first game, and never under it. */
 function level(H){const p=pt(H,0,-1),b=built(p.x,p.z);let y=-1e9;for(const [x,z] of b?b[1][0]:[[H.at[0],H.at[1]]]){const h=Rebuild.surface(x,z);if(Number.isFinite(h))y=Math.max(y,h)}return y<-1e8?null:y+H.fy}
 /* ---- the room ---- */
 const doorAt=H=>H.dr!==undefined?H.dr:H.estate?0:H.porch?2.6:H.stoop?1.9:H.garage?3.8:H.w/2-1;
 function shell(H,G){
  const g=new GB(),{w,d,h}=H,hw=w/2,blind=[];
  const wall=(k,ax,a,b,at,out)=>{const L=(H.ops[k]||[]).map(q=>ax==='x'?q:[q[0]-d/2,q[1]-d/2,q[2],q[3]]);wallRun(g,{ax,a,b,at,y:0,h,out,co:H.brick,ci:H.in,ops:L,nomul:H.tower});
   for(const q of L){
    const c=(q[0]+q[1])/2,l=q[1]-q[0],y=(q[2]+q[3])/2,t=q[3]-q[2],o=ax==='x'?pt(H,c,at+out*.9):pt(H,at+out*.9,c),shut=!!built(o.x,o.z);
    if(shut){const n=Math.round(l/.16);for(let i=0;i<n;i++){const u=q[0]+(i+.5)*l/n,v=at+out*(i%2?.02:.05);g.box(ax==='x'?u:v,y,ax==='x'?v:u,ax==='x'?l/n+.01:.03,t,ax==='x'?.03:l/n+.01,shade('#d9cfb8',i%2?.94:1),{glow:.25})}continue}
    if(H.open?.[k]&&H.open[k][0]===q[0]&&k!=='left'&&k!=='right')continue;
    const m=new T3.Mesh(new T3.PlaneGeometry(l,t),glassPane);if(ax==='x')m.position.set(c,y,at);else{m.position.set(at,y,c);m.rotation.y=Math.PI/2}G.add(m)
   }};
  wall('front','x',-hw,hw,-.16,1);wall('back','x',-hw,hw,-d+.16,-1);wall('left','z',-d,0,-hw+.16,-1);wall('right','z',-d,0,hw-.16,1);
  g.box(0,-.1,-d/2,w-.1,.2,d-.1,H.floor);for(let i=0;i<Math.floor(d/.32);i++)g.box(0,.003,-(i+.5)*.32,w-.6,.006,.012,shade(H.floor,.82));g.box(0,h+.08,-d/2,w,.16,d,H.in,{glow:.16});
  const x=H.door,dw=H.estate?1.9:1;g.box(x,1.08,-.27,dw+.24,2.28,.06,'#efeae0');g.box(x,1.05,-.31,dw,2.1,.05,H.dc||'#5a4632');g.sph(x-dw/2+.12,1,-.36,.05,'#d8b04a');
  if(H.deck){g.box(-2,-.1,1.3,5.4,.16,2.6,'#8a6a48');for(let i=0;i<12;i++)g.box(-4.6+i*.47,.5,2.5,.04,1,.04,'#22252a');g.box(-2,1,2.5,5.4,.06,.08,'#22252a');for(const s of[-4.65,.65]){g.box(s,1,1.3,.08,.06,2.5,'#22252a');g.box(s,.5,2.5,.08,1,.08,'#22252a')}}
  G.add(g.mesh())
 }
 /* The walls and the furniture, as solids of their own grid. */
 function solids(H){
  const M=new Map(),L=[],add=(x,z,a,b,r=0,h=H.h)=>{const p=pt(H,x,z),o=addCol(p.x,p.z,a,b,H.at[2]+r,'place');rmCol(o);o.y0=H.Y-1;o.y1=H.Y+h;L.push(o);for(const k of o.k)(M.get(k)||M.set(k,[]).get(k)).push(o)},hw=H.w/2,d=H.d;
  const run=(k,z)=>{const o=H.open?.[k];if(!o)return add(0,z,hw,.2);add((-hw+o[0])/2,z,(o[0]+hw)/2,.2);add((o[1]+hw)/2,z,(hw-o[1])/2,.2)};
  run('front',-.16);run('back',-d+.16);add(-hw+.16,-d/2,.2,d/2);add(hw-.16,-d/2,.2,d/2);
  if(H.deck)for(const o of[[-2,2.6,2.8,.1],[-4.75,1.3,.1,1.4],[.75,1.3,.1,1.4]])add(...o);
  if(H.pool)for(const o of[[0,-d-10,12,.15],[-12,-d-5,.15,5],[12,-d-5,.15,5]])add(...o);
  for(const [x,z,a,b,r] of H.sol)add(x,z,a,b,r||0);return M
 }
 /* Every place with an E has to be one you can walk up to: a prompt behind the furniture moves to the nearest free floor. */
 function reachable(H,M){
  const st=.25,seen=new Set(['0,0']),L=[],Q=[[0,0]],free=(x,z)=>{const p=pt(H,x,z),q={x:p.x,z:p.z,y:H.Y+.5},g=COL.get;COL.get=k=>M.get(k);try{collide(q,.3)}finally{delete COL.get}return floorAt(p.x,p.z)!==null&&Math.hypot(q.x-p.x,q.z-p.z)<.03};
  while(Q.length&&L.length<9000){const [i,j]=Q.pop(),x=H.door+i*st,z=-1.3+j*st;L.push([x,z]);for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+b);if(seen.has(k))continue;seen.add(k);if(free(x+a*st,z+b*st))Q.push([i+a,j+b])}}
  const near=(q,r)=>{if(!q)return q;let b=null,l=1e9;for(const p of L){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<l){l=d;b=p}}return l<r?q:b};
  H.bed=near(H.bed,1.7);for(const k of['lock','stove','kit6','cab','pin','brd'])H[k]=near(H[k],.9);for(const k of['spk','view'])H[k]=near(H[k],1.2);for(const u of H.use||[])u[1]=near(u[1],.8)
 }
 /* ---- the building steps aside ---- */
 let cut=new Map(),look=0;const box=new T3.Box3(),inv=new T3.Matrix4(),v=V3();
 const zones=H=>[[-H.w/2-.05,H.w/2+.05,-H.d-.05,.45,H.Y+.03,H.Y+H.h+.1],H.deck&&[-4.8,.8,0,2.8,H.Y-.1,H.Y+3],H.pool&&[-12,12,-H.d-10,-H.d,H.Y-.1,H.Y+4]].filter(Boolean);
 /* Does this triangle reach into the box? Clip it on all six sides and see if anything is left. */
 function reaches(T,z){
  let p=T;for(let a=0;a<3;a++)for(const s of[0,1]){const b=z[a*2+s],out=[];for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length],f=s?b-q[a]:q[a]-b,g=s?b-r[a]:r[a]-b;if(f>=0)out.push(q);if(f>=0!==g>=0){const t=f/(f-g);out.push([0,1,2].map(k=>q[k]+(r[k]-q[k])*t))}}p=out;if(p.length<3)return false}return true
 }
 function carve(H){
  const Z=zones(H).map(z=>[z[0],z[1],z[4],z[5],z[2],z[3]]),c=Math.cos(H.at[2]),s=Math.sin(H.at[2]),R=Math.hypot(H.w/2,H.d)+12,mid=pt(H,0,-H.d/2);
  const globe=new T3.Sphere(V3(mid.x,H.Y+H.h/2,mid.z),R);
  W.city.traverseVisible(m=>{
   if(!m.isMesh||m.isInstancedMesh||m.userData.room||m.name==='Homes far'||cut.has(m.geometry)||!m.geometry.index)return;
   const g=m.geometry,p=g.attributes.position;if(!g.boundingBox)g.computeBoundingBox();box.copy(g.boundingBox).applyMatrix4(m.matrixWorld);if(!box.intersectsSphere(globe))return;
   const I=g.index,A=I.array,was=[],E=m.matrixWorld,to=i=>{v.fromBufferAttribute(p,i).applyMatrix4(E);const a=v.x-H.at[0],b=v.z-H.at[1];return[a*c-b*s,v.y,a*s+b*c]};
   for(let i=0;i<A.length;i+=3){
    if(A[i]===A[i+1]&&A[i]===A[i+2])continue;const q=to(A[i]);if(Math.abs(q[0])>80||Math.abs(q[2])>80)continue;const T=[q,to(A[i+1]),to(A[i+2])];
    for(const z of Z){let o=false;for(let k=0;k<3&&!o;k++)o=Math.max(T[0][k],T[1][k],T[2][k])<z[k*2]||Math.min(T[0][k],T[1][k],T[2][k])>z[k*2+1];if(!o&&reaches(T,z)){was.push(i,A[i+1],A[i+2]);A[i+1]=A[i+2]=A[i];break}}
   }
   cut.set(g,was);if(was.length)I.needsUpdate=true
  })
 }
 function mend(){for(const [g,l] of cut){const I=g.index;if(!I||!l.length)continue;for(let i=0;i<l.length;i+=3){I.array[l[i]+1]=l[i+1];I.array[l[i]+2]=l[i+2]}I.needsUpdate=true}cut=new Map()}
 /* ---- only the player is indoors ---- */
 let room=null,busy=false,kept=null;
 const floorAt=(x,z)=>{const H=Home.in,[a,b]=locals(H,x,z);return Math.abs(a)<H.w/2&&b<.05&&b>-H.d-.05||H.deck&&a>-4.75&&a<.75&&b>=0&&b<2.6||H.pool&&Math.abs(a)<12&&b<=-H.d&&b>-H.d-10?H.Y:null};
 const under={
  move(dx,dz){const q={x:P.x+dx,z:P.z+dz,y:P.y+.5};collide(q,.3);const y=floorAt(q.x,q.z);if(y===null)return false;P.x=q.x;P.z=q.z;P.y=y;return true},
  footing:(x,z)=>{const y=floorAt(x,z);return y===null?null:{x,y,z,level:0}},sample:(x,z,l)=>l?null:floorAt(x,z),surface:(x,z)=>floorAt(x,z)??NaN,
  deckAt:()=>null,settle(){},indoors:()=>false,ground:(x,z)=>{const y=floorAt(x,z);return y===null?null:{h:y,level:0,deck:false}}
 };
 function within(f){
  const was={};for(const k in under){was[k]=Rebuild[k];Rebuild[k]=under[k]}const M=room.cols;COL.get=k=>M.get(k);
  try{return f()}finally{delete COL.get;for(const k in under)Rebuild[k]=was[k]}
 }
 for(const k of['walk','camera']){const f=Hero[k];Hero[k]=(...a)=>room?within(()=>f(...a)):f(...a)}
 /* ---- in and out ---- */
 let ready=null;
 const kit=()=>ready??=(async()=>{for(const D of[MESHD,MESHD6,MESHD85])await unpackKit(D,k=>/^(fur|y|f|cap)_/.test(k)&&!KIT.m[k])})();
 const seen=()=>Police.n>0&&/seen|held/.test(Police.status?.state||'');
 const ok=()=>!(Miss.on||K.fight||Bosses.on||Events.fight);
 function raise(H){
  const D=six().deco[H.id]||{};H.in0??=H.in;H.fl0??=H.floor;H.in=PAINT[D.w||0][1]||H.in0;H.floor=FLOOR[D.f||0][1]||H.fl0;Home.fab=D.s?FABRIC[D.s][1]:null;H.pin=null;
  // The stars won around the neighborhoods come with a trophy and a pinball machine.
  const won=S().hood?.prizes||[];six().tro=won.includes(15)?1:0;six().pin=won.includes(28)?1:0;
  const G=H.G=new T3.Group(),I=Home.inside(H);Home.fab=null;G.name='Home';G.add(I);I.position.y=0;I.userData.L.removeFromParent();shell(H,G);
  G.position.set(H.at[0],H.Y,H.at[1]);G.rotation.y=H.at[2];G.traverse(m=>{m.userData.room=1;if(m.isMesh)m.castShadow=m.material!==glassPane});Gfx.adopt(G);W.scene.add(G);const cols=solids(H);reachable(H,cols);room={G,cols}
 }
 function strike(){const H=Home.in;if(!H||!room)return;H.guests=null;disposeTree(H.G);H.G=null;room=null}
 /* Stand inside. The city round it has to be loaded. */
 async function enter(H,at){
  await kit();const Y=level(H);if(Y===null){UI.toast('Not yet','The building is still loading.',2);return false}
  if(Driver.on)Driver.leave(false);H.Y=Y;Home.in=H;Home.tour=own(H)?0:1;kept={chase:S().chase,rain:W.noRain};S().chase=false;W.noRain=1;raise(H);carve(H);look=.5;
  const p=at||pt(H,H.door,-1.3);Object.assign(P,{x:p.x,y:Y,z:p.z,yaw:at?.yaw??H.at[2],pitch:0,vy:0,kx:0,kz:0});Rebuild.level=0;
  if(own(H)&&Police.n&&!seen()){Police.clear();UI.toast('Home. Nobody followed you.','Shades down.',3)}
  else UI.toast(H.n,Home.tour?'Look around. The bed isn’t yours yet.':pick(['Home.','Shoes off.','Smells like you. Mostly good.']),2.6);
  Ride.store();return true
 }
 function drop(){if(!Home.in)return;strike();mend();Home.in=null;S().chase=kept.chase;W.noRain=kept.rain;W.pl.forEach(l=>{l.intensity=0})}
 async function out(H){
  const q=Quests.by['home-'+H.id];for(const r of[1.4,2.2,3.2]){const p=pt(H,H.door,r),y=Rebuild.surface(p.x,p.z),o=Number.isFinite(y)&&Rebuild.land(p.x,y+1,p.z);if(o&&Math.hypot(o.x-p.x,o.z-p.z)<3&&!Rebuild.indoors(o.x,o.z,o.y)){Object.assign(P,{x:o.x,y:o.y,z:o.z,yaw:H.at[2]+Math.PI,pitch:0,vy:0,kx:0,kz:0});Rebuild.settle(o);return}}
  await Quests.go(q.id)
 }
 const old={card:Home.card,sleep:Home.sleep,decorate:Home.decorate,cabinet:Home.cabinet};
 for(const k in old)Home[k]=function(...a){if(PhoneCity.hold())old[k].apply(this,a)};
 Object.assign(Home,{
  W:pt,
  enter(H,q){
   if(busy||UI.fading)return;if(!ok()||Driver.on){UI.toast('Not right now',Driver.on?'Park first.':'Finish what you’re doing first.',2.4);return}
   if(seen()){Snd.play('bad');UI.toast('They can SEE you','Shake them first, then come home.',3);return}
   if(q)return enter(H);busy=true;UI.fade(async()=>{try{await enter(H)}finally{busy=false}},`<small>${esc(H.hood)}</small>${esc(H.n)}`,.25)
  },
  leave(){const H=this.in;if(!H||busy||UI.fading)return;busy=true;UI.fade(async()=>{try{drop();await out(H)}finally{busy=false}},'',.1)},
  fill(){},empty(){},
  redo(H){if(H!==this.in)return;strike();raise(H);Ride.store()},
  arcade(k){Mini.run(k,'The cabinet at home',()=>Ride.store())},
  async visit(H){const q=Quests.by['home-'+H.id];if(busy||UI.fading)return;busy=true;UI.fade(async()=>{try{drop();await Quests.go(q.id);await enter(H)}finally{busy=false}},'<small>Cab’s here</small>'+esc(H.n),.4)},
  cab(all){
   if(!PhoneCity.hold())return;const L=Object.values(HOMES).filter(h=>h!==this.in&&own(h)&&h.at),T=all?[...new Map(Stations.list.map(s=>[s.n,s])).values()].sort((a,b)=>a.n.localeCompare(b.n)):[];
   UI.card(`<h2>Where to?</h2><div class="list">${L.map(h=>`<button data-h="${h.id}"><span>${esc(h.n)}</span><em>${esc(h.hood)}</em></button>`).join('')}</div>${all?`<div class="tr"><span>Any station</span><select id="cb">${T.map((s,i)=>`<option value="${i}">${esc(s.n)}</option>`).join('')}</select><button id="cg">Go</button></div>`:''}<div class="row"><button id="mx">Stay in</button></div>`,1);
   $('mx').onclick=()=>UI.card(null);$('card').querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{UI.card(null);this.visit(HOMES[b.dataset.h])});
   if($('cg'))$('cg').onclick=()=>{const s=T[+$('cb').value];UI.card(null);busy=true;UI.fade(async()=>{try{drop();await Rebuild.go({n:s.n,x:s.c[0],z:s.c[1],street:1})}finally{busy=false}},'<small>Cab’s here</small>'+esc(s.n),.4)}
  }
 });
 /* ---- E in there ---- */
 const stuffed=(k,a,b)=>Home.once(k)||(UI.toast(a,b,2.2),false),over=()=>{S().hp=Hero.stat('health')+25;UI.health(S().hp,Hero.stat('health'))};
 function uses(put){
  const H=Home.in;if(!H||busy||UI.fading)return;const at=(q,r,t,f)=>{if(q){const p=pt(H,q[0],q[1]);put(p.x,H.Y,p.z,r,t,f)}};
  at([H.door,-.9],1.5,'Go out',()=>Home.leave());
  if(Home.tour){at(H.bed,2.2,`Buy this place (${$n(H.price)})`,()=>Home.card(H));return}
  at(H.bed,1.9,'Sleep',()=>Home.sleep(H));
  if(H.tier>=2)at(H.lock,1.1,'Open the locker',()=>{if(!stuffed('lock'+H.id,'Empty till tomorrow','You already cleaned it out.'))return;const s=S();for(const w of GUNS)if(s.items[w]){s.ammo[w]=GUN[w].cap;s.mag[w]=GUN[w].mag}UI.weapons();Snd.play('stamp');UI.toast('Stocked up','Every gun is loaded.',3.4)});
  if(H.tier>=3)at(H.stove,1.2,'Cook something',()=>{if(!stuffed('cook','You’re stuffed','Come back tomorrow.'))return;Hero.heal();Game.buff.power=180;Game.buff.speed=Math.max(Game.buff.speed||0,90);Snd.play('eat');UI.toast(pick(['Scrapple and eggs','Sunday gravy','Chicken cutlets','Pepper pot']),'Full Health, and you’re stronger for three minutes.',3.4)});
  if(H.tier>=5)at(H.spk,1.5,'Change the music',()=>{if(PhoneCity.hold())Portable.open()});
  if(H.tier>=6)at(H.view,1.5,'Take in the view',()=>{if(S().hp>Hero.stat('health')){UI.toast('Still pretty','',1.4);return}over();Snd.play('good');UI.toast('Worth every penny','+25 Health over the limit.',3)});
  if(H.pool)at(H.pool,3,'Jump in the pool',()=>{over();Game.buff.speed=Math.max(Game.buff.speed||0,120);Snd.play('splash');UI.fade(()=>{},'<small>Cannonball</small>Ahhh.',.5)});
  if(H.tier>=7||S().homes.some(h=>h!==H.id))at([H.door-1.5,-.9],1.2,H.tier>=7?'Call down for a cab':'Call a cab to your other home',()=>Home.cab(H.tier>=7));
  at(H.brd,1.2,'Look at the board',()=>Home.board());at(H.kit6,1.2,'Decorate',()=>Home.decorate(H));at(H.cab,1.1,'Play the cabinet',()=>Home.cabinet());if(six().pin)at(H.pin,1.1,'Play pinball',()=>Home.arcade('pinball'));
  for(const [k,q] of H.use||[])at(q,1,USE85[k][0],USE85[k][1]);
  if(H.tier>=3&&!H.guests)at([H.door,-2.6],.9,'Have people over ($40)',()=>Home.party(H))
 }
 /* ---- outside: a sign by the door ---- */
 function sign(H){
  const G=new T3.Group(),a=new GB(),b=new GB(),plate=(t,c,bg,w,h,y)=>{const m=panel(canvasTex(256,96,q=>{q.fillStyle=bg;q.fillRect(0,0,256,96);q.fillStyle=c;q.font=`800 ${t.length>5?50:64}px ${FONT}`;q.textAlign='center';q.textBaseline='middle';q.fillText(t,128,50)}),w,h,.35);m.position.set(0,y,.05);return m};
  const sale=new T3.Group(),mine=new T3.Group();a.bx(-.42,0,0,.07,1.75,.07,'#f1ece0');a.box(0,1.68,0,.9,.06,.06,'#f1ece0');a.box(0,1.34,0,.72,.5,.04,'#b81a2c');sale.add(a.mesh(),plate('FOR SALE','#ffffff','#b81a2c',.7,.28,1.38));
  b.bx(0,0,0,.08,1.05,.08,'#6b4a34');b.box(0,1.16,0,.3,.26,.46,H.dc||'#24406a');mine.add(b.mesh(),plate(String(H.no),'#ffd23f','#1b2026',.4,.15,.86));G.add(sale,mine);H.sign=()=>{const o=own(H);sale.visible=!o;mine.visible=o};H.sign();return G
 }
 function init(){
  for(const id in SITES){
   const H=HOMES[id];H.at=SITES[id];H.door=doorAt(H);const p=pt(H,H.door-.9,1);
   Quests.add({id:'home-'+id,kind:'home',n:H.n,area:H.hood,say:H.say,x:p.x,z:p.z,plain:1,over:()=>own(H),ok:true,
    get act(){return own(H)?'Go in: home':`For sale (${$n(H.price)})`},hint:()=>own(H)?'Yours':H.guest?'Not for sale':$n(H.price),
    away:()=>!!H.guest&&!own(H),
    run:()=>own(H)?Home.enter(H):Home.card(H),
    find(q){const y=Rebuild.tiles.has(tkey(Math.floor(q.x/128),Math.floor(q.z/128)))?Rebuild.surface(q.x,q.z):NaN;return Number.isFinite(y)&&level(H)!==null?{x:q.x,y,z:q.z,a:H.at[2]}:null},
    build:()=>({m:[sign(H)],col:[.2,.2]})})
  }
  DevUI.add('you',function(){return this.h('Homes',S().homes.length+' bought')+this.seg([...Object.keys(SITES).map(k=>this.b(esc(HOMES[k].n),()=>{this.close();drop();Quests.go('home-'+k)})),this.b('Every home is mine',()=>{S().homes=Object.keys(SITES).filter(k=>!HOMES[k].guest);this.draw?.()})])})
 }
 let tick=0;
 function update(dt){
  const H=Home.in;
  if(H&&!busy){
   const [a,b]=locals(H,P.x,P.z);
   // Carried off by the map, dev mode or a knockout.
   if(Hero.down||Math.abs(a)>H.w/2+14||b>6||b<-H.d-14||Math.abs(P.y-H.Y)>6){drop();return}
   const l=W.pl[0],p=pt(H,0,-H.d*(H.estate?.33:.45)),e=W.pl[1],q=pt(H,H.estate?8:0,-H.d*.8);l.color.set('#ffe2b8');l.position.set(p.x,H.Y+H.h-.6,p.z);l.intensity=9;l.distance=Math.max(H.w,H.d)*1.4;l.decay=1.2;e.color.set('#ffe2b8');e.position.set(q.x,H.Y+H.h-.6,q.z);e.intensity=5;e.distance=l.distance;e.decay=1.2;
   if((look-=dt)<0){look=.5;carve(H)}
   if(H.guests){H.gt-=dt;const t=performance.now()/1000;for(const m of H.guests){m.position.y=Math.abs(Math.sin(t*4.2+m.userData.p6))*.07;m.rotation.y+=Math.sin(t*2.1+m.userData.p6)*dt*.5}if(H.gt<0){H.guests.forEach(m=>disposeTree(m));H.guests=null;UI.toast('Everybody went home','You found a shoe.',2.4)}}
  }
  if((tick-=dt)>0||!(dt>0))return;tick=1;for(const id in SITES)HOMES[id].sign?.();if(!Dev.on&&S().homes.length>1)Home.rent()
 }
 return{init,update,uses,drop,SITES,level,enter,get in(){return Home.in},get cols(){return room?.cols}}
})();
