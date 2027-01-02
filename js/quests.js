/* quests.js: where there is something to do, and the marker that leads you there.

   Places are the first game's: its thirty food and game spots (HUBS) and its
   friends (FRIENDS), at their real coordinates. Each stands on the sidewalk
   nearest to those: a food cart, a clothes rack or the friend. Food can be
   bought, the signature dish of a food spot stamps the passport, and each has a
   minigame (stamps.js). The friends' stories are friend-quests.js: they give each
   friend `run`, a function that E calls instead, `goal`, where the beam points
   meanwhile, `away`, whether they are out, and `hint`, a line for the list. Any
   place can have those.

   One place at a time is tracked: a beam over it, its name and distance in
   #goal, and a pin on both maps. Quests.add({...}) puts in another. */
'use strict';
const Quests=(()=>{
 const P=Game.P,SEE=150,GONE=190,NEAR=2.7,KIND={food:['Food','#ff9b3d'],fun:['Food and a game','#ffd23f'],friend:['Friend','#ff7ac0'],shop:['Shop','#5cd6ff'],job:['Job','#5cffb0'],race:['Race','#b98cff'],boss:['Boss','#ff5a3a'],game:['Neighborhood game','#c6f24e']};
 // Places the first game set by hand instead of by coordinates.
 const AT={dilworth:[39.9524,-75.1652],chinatown:[39.95372,-75.15626],eastern:[39.96736,-75.17280],fishing:[39.9660,-75.1287],charlie:[40.0541,-75.3247]};
 const list=[],by={};let near=null,errand=null,line=null,beam=null,text='',told='',ask,wait=0,turn=0,todo=null;
 const S=()=>Game.save,dist=q=>Math.hypot(q.x-P.x,q.z-P.z);
 /* ---- the places ---- */
 function add(o){const q={spot:null,g:null,...o};list.push(q);by[q.id]=q;return q}
 const built=q=>{const id=Math.floor(q.x/1024)+'_'+Math.floor(q.z/1024);return Geography.available.has(id)||Suburbs.has(id)};
 function init(){
  for(const h of HUBS){
   let at=AT[h.id]||SITES[h.id]?.ll||SITES[h.id]?.ex;
   // The boardwalk is a train ride past the map's end, so its stand is where that train leaves.
   const st=h.id==='shore'&&Stations.list.find(s=>s.n.startsWith('Lindenwold'));if(!at&&!st)continue;
   const [x,z]=st?st.c:CityScale.project(at[0],at[1]);
   add({id:h.id,kind:h.kind==='food'?'food':'fun',n:h.name,area:h.area,say:h.blurb,food:h.food,sig:h.sig,npc:h.npc,game:h.mini||FOODACT[h.id],x,z})
  }
  for(const id in FRIENDS){
   const F=FRIENDS[id],at=AT[id]||F.ll||HOMES[id]?.ll;if(!at)continue;const [x,z]=CityScale.project(at[0],at[1]);
   add({id,kind:'friend',n:F.name,area:hoodAt(x,z).n,say:F.tag,x,z})
  }
  const s=STORES.find(s=>s.id==='thrift'),[x,z]=CityScale.project(...s.ll);add({id:s.id,kind:'shop',n:s.name,area:'South Street',say:s.line,sell:s.sell.filter(k=>WEAR[k]),x,z});
  const m=STORES.find(s=>s.id==='mart'),[u,v]=CityScale.project(...m.ll);add({id:m.id,kind:'shop',n:m.name,area:'West Philly',say:m.line,food:m.menu,x:u,z:v});
  ask=document.createElement('div');ask.id='act';ask.append(document.createElement('span'));$('ride').append(ask);
  wear();
  // Ahead of the car doors: E belongs to whoever stands right here, unless a thief is within reach.
  addEventListener('keydown',e=>{
   if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!near||Trouble.hand()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel'))return;
   e.stopImmediatePropagation();e.preventDefault();use(near)
  },true)
 }
 /* ---- what clothes do ---- */
 const WEAR={shoes:()=>{Hero.bonus.walk=Hero.bonus.platform=(S().items.shoes?1.12:1)*(Game.buff.speed>0?1.25:1)},jacket:()=>{Hero.bonus.wear=(S().items.jacket?.85:1)*(S().items.vest?.75:1)},vest:()=>{}};
 function wear(){for(const k in WEAR)WEAR[k]()}
 /* ---- where exactly: the free sidewalk nearest to the real address ---- */
 function settle(q){
  // A place that knows its own spot (motor-city.js, home-city.js).
  if(q.find){const s=q.find(q);if(!s)return false;q.spot=s;return true}
  // Somewhere in the woods, not on the nearest sidewalk.
  if(q.wild){if(!Rebuild.tiles.has(tkey(Math.floor(q.x/128),Math.floor(q.z/128))))return false;const y=Rebuild.surface(q.x,q.z),o=Number.isFinite(y)&&Rebuild.land(q.x,y+1,q.z);if(!o){q.late=(q.late||0)+1;return false}q.spot={x:o.x,y:o.y,z:o.z,a:q.wild===1?0:q.wild};return true}
  if(!Rebuild.tiles.has(tkey(Math.floor(q.x/128),Math.floor(q.z/128))))return false;
  // Streets by how close they pass. The first look at one is dear, so it goes in slices, and no further than needed.
  const rows=q.rows??=Walkways.near(q.x,q.z,SEE).map(r=>{let l=1e9;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((q.x-a[0])*dx+(q.z-a[1])*dz)/(dx*dx+dz*dz||1));l=Math.min(l,Math.hypot(a[0]+dx*u-q.x,a[1]+dz*u-q.z))}return [l+(r.foot?20:0),r]}).filter(o=>o[0]<SEE).sort((a,b)=>a[0]-b[0]);
  let best=null,least=1e9;
  for(const [l,r] of rows){
   if(l-14>least)break;if(!Walkways.build(r,2))return false;
   for(const w of r.sides)for(let i=-6;i<=6;i++){
    const s=Walkways.where(w,q.x,q.z)+i*3;if(s<w.s0+1.5||s>w.s1-1.5)continue;
    const o=Walkways.spot(w,s,.92,{}),d=Math.hypot(o.x-q.x,o.z-q.z)+(o.w<2.4?25:0)+(r.foot?20:0);if(d>=least||collide({x:o.x,y:o.y+.6,z:o.z},.75)||q.wide&&[-1,1].some(u=>collide({x:o.x-o.nz*q.wide*u,y:o.y+.6,z:o.z+o.nx*q.wide*u},.6)||Rebuild.indoors(o.x-o.nz*q.wide*u,o.z+o.nx*q.wide*u,o.y))||Rebuild.indoors(o.x,o.z,o.y))continue;
    least=d;best={x:o.x,y:o.y,z:o.z,a:Math.atan2(-o.nx,-o.nz)}
   }
  }
  // No street with a sidewalk: any pavement around, like the one outside Lindenwold station.
  for(let r=6;r<=90&&!best;r+=4)for(let n=0;n<16&&!best;n++){
   const x=q.x+Math.sin(n*Math.PI/8)*r,z=q.z+Math.cos(n*Math.PI/8)*r;if(GroundCover.at(x,z)!=='walk')continue;
   const y=Rebuild.surface(x,z),g=Number.isFinite(y)&&Rebuild.ground(x,z,y,0);if(!g||Math.abs(g.h-y)>.3||collide({x,y:g.h+.6,z},1.2)||Rebuild.indoors(x,z,g.h))continue;
   best={x,y:g.h,z,a:Math.atan2(x-q.x,z-q.z)}
  }
  if(!best){const y=Rebuild.surface(q.x,q.z),o=Rebuild.land(q.x,y+1,q.z);if(!o){q.late=(q.late||0)+1;return false}best={x:o.x,y:o.y,z:o.z,a:0}}
  q.spot=best;q.rows=null;return true
 }
 function* stall(q){
  const g=new GB(),c=KIND[q.kind][1];
  if(q.food){
   g.bx(0,.32,0,1.5,.68,.72,'#d9dde0');g.bx(0,1,0,1.6,.05,.82,'#8d979f');g.box(0,.68,.37,1.5,.2,.02,c);for(const s of[-1,1]){g.add('cyl24',s*.5,.2,.38,.2,.07,.2,'#22262b',{rx:Math.PI/2});g.cyl(s*.7,1.02,-.32,.02,1.12,'#c4cacf')}
   for(let i=0;i<8;i++)g.box(-.84+i*.24,2.16,0,.24,.05,1.15,i%2?'#f7f5ee':c);
  }else{
   for(const s of[-1,1])g.cyl(s*.8,0,0,.025,1.6,'#8d979f');g.box(0,1.6,0,1.66,.04,.04,'#8d979f');['#b3202a','#24508a','#e8c23a','#1e6b46','#5b2a6d','#d9dde0','#e2570a'].forEach((k,i)=>g.box(-.6+i*.2,1.18,0,.1,.76,.46,k))
  }
  const m=g.mesh(MAT.vc);m.name='Stand';yield m;
  let i=0;for(const f of(q.food||[]).slice(0,3)){const d=foodMesh(foodKey(f[0]),1.15);d.position.set(-.48+i++*.48,1.05,.08);yield d}
 }
 function show(q){
  const o=q.spot,G=q.g=new T3.Group();G.name='Quest';G.position.set(o.x,o.y+.02,o.z);G.rotation.y=o.a;
  if(q.kind==='friend'){q.m=friendMesh(q.id);G.add(q.m)}
  else if(q.build){const b=q.build(q);G.add(...b.m);if(b.col){const [w,d]=b.col;q.col=addCol(o.x,o.z,w,d,o.a,'prop');q.col.y0=o.y-1;q.col.y1=o.y+1.05}q.cols=(b.cols||[]).map(e=>{const k=addCol(e.x,e.z,e.w,e.d,e.a,'prop');k.y0=o.y+e.y-1;k.y1=o.y+e.y+3;return k})}
  else{for(const m of stall(q))G.add(m);if(q.game)G.add(Stamps.sign(q));q.col=addCol(o.x,o.z,.8,.42,o.a,'prop');q.col.y0=o.y-1;q.col.y1=o.y+1.05}
  const g=new GB();g.add('cyl',0,.22,0,.07,.3,.07,KIND[q.kind][1],{glow:1.6});g.sph(0,0,0,.075,KIND[q.kind][1],{glow:1.6});q.bob=g.mesh(MAT.vc,false);G.add(q.bob);W.scene.add(G)
 }
 function hide(q){if(q.g)disposeTree(q.g);if(q.col)rmCol(q.col);for(const k of q.cols||[])rmCol(k);q.cols=null;q.g=q.m=q.bob=q.col=null}
 /* ---- what they do ---- */
 const done=q=>q.over?q.over():q.kind==='friend'?(S().q[q.id]||0)>=99:q.kind==='shop'?false:!!S().stamps[q.id];
 const label=q=>q.run?q.act||'Start':q.kind==='friend'?(line?.q===q?'Next':'Talk to '+q.n):q.food?q.act||'Buy food':'Look through the rack';
 function use(q){
  if(q.run)return q.run(q);if(q.kind!=='friend')return Bag.stand(q);
  if(!line||line.q!==q)line={q,l:words(q),i:0};
  if(line.i<line.l.length){UI.say(q.n,line.l[line.i++]);Snd.play('ui');return}
  hush();if(!S().met[q.id]){S().met[q.id]=1;if(S().track===q.id)S().track=null;UI.toast('You met '+q.n,'Their quest isn’t in this version of the city yet.',4);Ride.store()}
 }
 const hush=()=>{if(line){line=null;UI.say('','')}};
 /* The words their story opens with, taken from the quest itself. Nothing of it is started. */
 function words(q){
  if(S().met[q.id]&&FSAY[q.id])return [pick(FSAY[q.id])];
  let l=null;const run=Talk.run,keep=JSON.stringify(S());Talk.run=(who,t)=>{l??=Array.isArray(t)?t:[t]};
  try{QUEST[q.id](0)}catch(e){}finally{Talk.run=run;Object.assign(S(),JSON.parse(keep))}
  return l?.length?l:[pick(FSAY[q.id]||[q.say])]
 }
 /* A dish was bought here. The signature one of a food spot is what the stamp is for. */
 function ate(q,name){
  if(q.kind==='food'&&name===q.sig)Stamps.win(q,1)
 }
 /* ---- following one ---- */
 function track(id){
  if(id==='errand')return errand?errand.n:'';
  S().track=S().track===id?null:id;const q=by[S().track];Snd.play('sel');Ride.store();if(typeof CityMap!=='undefined')CityMap.ask();
  return q?'Following '+q.n:'Not following anything'
 }
 const at=q=>q.spot||q,aim=q=>q.goal?.()||at(q),color=q=>KIND[q.kind][1];
 const open=()=>list.filter(q=>q.ok??=built(q));
 function guide(q){
  const e=$('goal');let s='';
  if(q){const o=aim(q),d=dist(o),a=Math.round((Math.atan2(o.x-P.x,-(o.z-P.z))+P.yaw)*180/Math.PI/5)*5;s=(o.n||q.n)+'|'+(d<20?'':d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km');if(a!==turn){turn=a;e.style.setProperty('--turn',a+'deg')}}
  if(s!==text){text=s;e.replaceChildren();if(q){const i=document.createElement('i'),b=document.createElement('b'),m=document.createElement('span');b.textContent=Thumbs.words(s.split('|')[0]);m.textContent=s.split('|')[1]||'Right here';e.append(i,b,m)}}
  const far=q&&dist(aim(q));
  if(q&&!beam){const m=new T3.MeshBasicMaterial({transparent:true,opacity:.4,depthWrite:false,fog:false,toneMapped:false});m.userData.own=true;beam=new T3.Mesh(new T3.CylinderGeometry(1,1,1,8,1,true),m);beam.name='Quest beam';beam.frustumCulled=false;W.scene.add(beam)}
  if(beam){beam.visible=!!q&&far>6;if(beam.visible){
   // Beyond the drawn city it stands at the edge of it, in the right direction.
   const o=aim(q),k=Math.min(1,900/far),x=P.x+(o.x-P.x)*k,z=P.z+(o.z-P.z)*k,w=clamp(far*k/160,.12,2.2);beam.material.color.set(color(q));beam.position.set(x,(o.y??P.y)+90,z);beam.scale.set(w,180,w)}}
 }
 /* ---- every frame ---- */
 function update(dt,active){
  if(!ask)return;const t=U.time.value;
  if(Game.buff.speed>0)Game.buff.speed-=dt;wear();
  if((wait-=dt)<=0){
   wait=.2;todo=null;
   for(const q of open()){
    if(q.away?.()){if(q.g)hide(q);continue}
    const d=dist(at(q));if(d<SEE&&!q.g){if(q.spot)show(q);else if(!(q.late>40))todo??=q}else if(d>GONE&&q.g)hide(q)
   }
   near=null;if(active&&!Hero.inside()&&!Hero.down&&Rebuild.mode()==='on foot'){let l=NEAR;for(const q of list)if(q.g){const d=dist(q.spot);if(d<l&&Math.abs(q.spot.y-P.y)<2){l=d;near=q}}}
   if(line&&near!==line.q)hush();
   const s=near&&!Trouble.hand()&&!(typeof Events!=='undefined'&&Events.asking)?'E · '+label(near):'';if(s!==told){told=s;Hud.ask(ask,s);ask.classList.toggle('on',!!s)}
  }
  if(todo&&settle(todo)){show(todo);todo=null}
  for(const q of list)if(q.g){
   const d=dist(q.spot);q.bob.visible=!done(q)&&!q.plain&&(q.over?true:q.hint?!S().q[q.id]:!S().met[q.id]);q.bob.position.y=(q.kind==='friend'?2.15:2.45)+Math.sin(t*3)*.08;q.bob.rotation.y=t*2;
   if(q.m)q.g.rotation.y+=angDiff(q.g.rotation.y,d<7?Math.atan2(P.x-q.spot.x,P.z-q.spot.z):q.spot.a)*Math.min(1,dt*4)
  }
  guide(errand||by[S().track]||null)
 }
 /* ---- maps ---- */
 /* The round one: canvas of 2c pixels, k of them a metre, x z in its middle. The followed one stays on its edge. */
 function mini(g,x,z,k,c){
  const f=errand?errand.id:S().track;for(const q of errand?[...open(),errand]:open()){const o=q.id===f?aim(q):at(q);let u=(o.x-x)*k,v=(o.z-z)*k;const d=Math.hypot(u,v),me=q.id===f;if(d>c-16){if(!me)continue;u*=(c-16)/d;v*=(c-16)/d}pin(g,c+u,c+v,me?13:KIND[q.kind][2]?10:7,color(q),done(q)&&!me,KIND[q.kind][2])}
 }
 /* mark: a letter on a round pin instead of a plain diamond. */
 function pin(g,u,v,r,c,off,mark){if(mark){g.save();g.globalAlpha=off?.45:1;g.fillStyle=c;g.strokeStyle='#0a2635';g.lineWidth=r*.3;g.beginPath();g.arc(u,v,r,0,7);g.stroke();g.fill();g.fillStyle='#14161a';g.font='800 '+r*1.5+'px "Barlow UI",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(mark,u,v+r*.08);g.restore();return}g.save();g.globalAlpha=off?.45:1;g.translate(u,v);g.rotate(Math.PI/4);g.fillStyle=c;g.strokeStyle='#0a2635';g.lineWidth=r*.4;g.beginPath();g.rect(-r*.72,-r*.72,r*1.44,r*1.44);g.stroke();g.fill();g.restore()}
 /* For the city map: its spots, in the form it uses for stations. */
 const pins=()=>{const l=open().map(q=>({quest:q.id,name:q.n,lines:[KIND[q.kind][0]],x:(S().track===q.id?aim(q):at(q)).x,z:(S().track===q.id?aim(q):at(q)).z,color:color(q),mark:KIND[q.kind][2],done:done(q),me:!errand&&S().track===q.id}));if(errand)l.push({quest:'errand',name:errand.n,lines:['Your job'],x:errand.x,z:errand.z,color:color(errand),me:true});return l};
 async function go(id){const q=by[id];if(!q)return false;const o=q.spot;return Rebuild.go(o?{n:q.n,x:o.x+Math.sin(o.a)*1.8,z:o.z+Math.cos(o.a)*1.8,a:o.a}:{n:q.n,x:q.x,z:q.z,street:!q.exact})}
 return {init,add,settle,hide,list,by,KIND,WEAR,open,update,track,ate,mini,pins,pin,go,done,use,words,wear,get near(){return near},get errand(){return errand},set errand(v){errand=v}}
})();
