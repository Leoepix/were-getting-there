/* The Vehicles tab of dev mode: every car, bike and truck, to drive with its
   real speeds (car-specs.js) or to park in front of you, in any of its paints,
   and the cars that are out in the city. Driving itself is driver.js. */
'use strict';
(()=>{
 if(Live.want)return; // the whole game is running (js/live.js), with its own dev mode
 const P=Game.P,GROUPS=[
  ['Real models',['corvette_c8','trackhawk','challenger20','charger20','bmw_m3_f80','altima18','slingshot']],
  ['Fast',['comet','gt','kelpius','rose','muscle','roadster','wiss']],
  ['Everyday',['commuter','pip','micro','wagon','taxi','minivan','stoga','ridge']],
  ['Work',['patrol','hauler','mail','boxtruck','icecream','schoolbus','trash']],
  ['Bikes and small ones',['bandit','yz450','crf450','raptor700','trx450','scoot','cart']]];
 // A vehicle added to MOTORS later shows up by itself, under More.
 const groups=()=>{const rest=Driver.kinds().map(k=>k[0]).filter(id=>!GROUPS.some(g=>g[1].includes(id)));return rest.length?[...GROUPS,['More',rest]]:GROUPS};
 const figures=id=>{const d=CarSpecs.DATA[id];return d?`${d[0]} mph, 0 to ${d[3]||60} in ${d[1]} s`:''};
 const paint={},paintOf=id=>paint[id]||MOTORS[id].cols[0],redraw=()=>{if(DevUI.on)DevUI.draw()};
 const away=v=>Math.hypot(v.x-(Rebuild.flight||P).x,v.z-(Rebuild.flight||P).z);

 /* ---- pictures: one a frame while the tab is open, each drawn once ---- */
 const pics=new Map();
 function picture(id,col){
  const key=id+col;if(pics.has(key))return pics.get(key);const was=motorMesh;let src='';
  // The patrol car has its own mesh, made of several parts.
  if(MOTORS[id].k==='patrol')motorMesh=()=>Object.assign(Patrol.mesh(),{dispose(){}});
  try{src=motorPic(id,col)}catch(e){console.warn('No picture of '+id,e)}finally{motorMesh=was}
  pics.set(key,src);return src
 }
 const step=DevUI.step;DevUI.step=function(){
  step.call(this);if(!this.on||this.key!=='cars'&&this.key!=='search')return;
  const box=$('dvb').getBoundingClientRect();
  for(const e of $('dvb').querySelectorAll('img[data-car]')){const r=e.getBoundingClientRect();if(!r.height||r.bottom<box.top-200||r.top>box.bottom+200)continue;const src=picture(e.dataset.car,e.dataset.col);e.removeAttribute('data-car');if(src)e.src=src;return}
 };

 /* ---- getting one ---- */
 /* In freecam: on the ground the camera looks at. */
 function aimed(id,col){
  const f=Rebuild.flight,c=Math.cos(f.pitch),K=MOTORS[id],yaw=f.yaw+Math.PI/2;
  for(let d=3;d<400;d+=.5){
   const x=f.x-Math.sin(f.yaw)*c*d,y=f.y+Math.sin(f.pitch)*d,z=f.z-Math.cos(f.yaw)*c*d;
   if(!Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128))))return null;
   const g=Rebuild.ground(x,z,y,0);if(!g||y>g.h+.3)continue;
   for(const a of [-1,-.5,0,.5,1])if(collide({x:x+Math.sin(yaw)*K.L*a,y:g.h+.5,z:z+Math.cos(yaw)*K.L*a},K.r||1))return null;
   return Driver.spawn(id,{x,z,yaw,y:g.h,level:g.level,col})
  }
  return null
 }
 const ready=()=>{
  if(DevUI.busy()||Hero.down)return false;
  if(!Hero.riding())return true;UI.toast('Not on the train','Get off first, then pick a car.',2.4);return false
 };
 async function park(id){
  if(!ready())return;const col=paintOf(id),f=Rebuild.flight;
  const v=f?aimed(id,col):Driver.on||Hero.inside()?Driver.call(id,col):Driver.place(id,col);
  if(v)UI.toast(MOTORS[id].n,`Parked ${Math.round(away(v))} m away.`+(f?'':' E gets in.'),2.2);
  else UI.toast('No room for it here',f?'Point the camera at an open stretch of street.':'Stand on a street, or go somewhere wider.',2.6);
  redraw()
 }
 async function drive(id){
  if(!ready())return;const col=paintOf(id);
  if(Rebuild.flight){await Dev.setFly(0);if(Rebuild.flight||Rebuild.loading)return}
  const v=Driver.on?Driver.swap(id,col):Hero.inside()?Driver.call(id,col):Driver.place(id,col);
  if(!v)UI.toast('No room for it here','Stand on a street, or go somewhere wider.',2.6);
  else{if(Driver.on!==v)Driver.enter(v);UI.toast(MOTORS[id].n,figures(id),2.6)}
  redraw()
 }
 function color(id,col){paint[id]=col;const v=Driver.on;if(v&&v.id===id&&v.col0!==col&&!DevUI.busy())Driver.swap(id,col)}

 /* ---- the ones already out there ---- */
 async function visit(v,inside){
  if(!ready())return;Dev.mark();
  if(inside&&Rebuild.flight){await Dev.setFly(0);if(Rebuild.flight)return}
  if(away(v)>25||!inside){const s=Math.sin(v.h),c=Math.cos(v.h),side=2.6;if(!await Dev.go({n:v.name,x:v.x+c*side,y:v.h0,z:v.z-s*side,a:v.h+Math.PI/2})){UI.toast('Nowhere to stand there',v.name,2.4);return}}
  if(inside&&Driver.cars.includes(v))Driver.enter(v);
  redraw()
 }
 // A jump to another place takes the car you are driving along.
 const jump=DevUI.jump;DevUI.jump=async function(p){
  const v=Driver.on,ok=await jump.call(this,p);
  if(v&&ok&&!Rebuild.flight&&!Hero.inside()&&!Driver.on){const w=Driver.place(v.id,v.col0);if(w){if(Driver.cars.includes(v))Driver.remove(v);Driver.enter(w)}}
  return ok
 };
 // Standing on the ground beside a car, or sitting in it at the car's height.
 const here=Dev.here;Dev.here=function(n){const h=here.call(this,n);if(Driver.on&&!Rebuild.flight)h.y=P.y;return h};
 // Cars stay where they are when dev mode ends; the endless boost is a cheat and doesn't.
 const toggle=Dev.toggle;Dev.toggle=function(){toggle.call(this);if(!this.on&&!this.data?.keep)Driver.endless=false};

 DevUI.TABS.splice(2,0,['cars','Vehicles']);
 DevUI.cars=function(){
  const on=Driver.on,swatch=(id,c,i)=>{this.F.push(()=>color(id,c));return `<button class="paint ${paintOf(id)===c?'on':''}" data-f="${this.F.length-1}" aria-label="Paint ${i+1}" aria-pressed="${paintOf(id)===c}" style="--c:${esc(c)}"></button>`};
  const row=id=>{const M=MOTORS[id],c=paintOf(id),src=pics.get(id+c);return `<div class="r m car ${on?.id===id?'got':''}" data-n="${esc(M.k+' '+(M.ride?'motorbike bike':'car'))}"><img alt="" ${src?`src="${src}"`:`data-car="${id}" data-col="${esc(c)}"`}><span>${esc(M.n)}<em>${esc(figures(id))}</em></span><div class="do">${M.cols.length>1?M.cols.map((c,i)=>swatch(id,c,i)).join(''):''}<i></i>${this.b('Park',()=>park(id))}${this.b('Drive',()=>drive(id),on?.id===id,'g')}</div></div>`};
  const out=Driver.cars.filter(v=>v!==on).sort((a,b)=>away(a)-away(b));
  return this.h('Your car',esc(on?on.name:'on foot'))+this.seg([on?this.b('Get out',()=>Driver.key('KeyE')):this.b('Call a car',()=>{if(ready()&&!Rebuild.flight)Driver.call()}),this.b('Endless boost',()=>{Driver.endless=!Driver.endless},Driver.endless)])
   +`<p>${Rebuild.flight?'You are flying: Park puts a car where the camera points, Drive lands you at the wheel.':'Drive puts you at the wheel, also from one car straight into another. E gets out and in, V changes the view, Shift is the boost.'}</p>`
   +(out.length?this.h('Out in the city',`${out.length} parked, the last eight stay`)+out.map(v=>`<div class="r m"><span>${esc(v.name)}<em>${Math.round(away(v))} m away</em></span>${this.b('Remove',()=>Driver.remove(v))}${this.b('Go',()=>visit(v))}${this.b('Drive',()=>visit(v,1),0,'g')}</div>`).join('')+this.seg([this.b('Remove them all',()=>{for(const v of [...Driver.cars])if(v!==Driver.on)Driver.remove(v)})]):'')
   +groups().map(([n,l])=>this.h(n)+l.filter(id=>MOTORS[id]).map(row).join('')).join('')
 };
})();
