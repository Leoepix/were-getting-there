/* motor-city.js: cars to buy and look after on the 1:1 map. The seven dealers, three
   body shops, their buildings, stock, prices and words are the first game's (cars.js,
   rides6.js). They stand on real parking lots near their addresses (LOTS, found by
   raw/rig/lots.cjs). Driving is driver.js.

   Your garage is Game.save.garage [{id, m, col, hp}], with two spots and more in every
   home that has parking. A car out on the street carries its id as v.gid, and its
   damage is written back. v.hot is a car that was somebody else's, v.test one on loan.
   C brings the car you last drove, the Garage app in the phone any of them.
   See docs/bank-homes-cars.md. */
'use strict';
const MotorCity=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,at=(q,x,z)=>L2W({x:q.x,z:q.z,ry:q.a},x,z),money=n=>$n(n);
 /* x, z of the middle of the front edge, and where the front faces */
 const LOTS={blvd:[5029.7,-8700.9,2.345],pike:[-8310.3,1374.3,1.787],snyder:[1068.6,3682.6,2.979],mainline:[-10569.6,-6020.4,2.627],atelier:[-897.4,4642.4,2.961],autorow:[12551.5,3149.1,-2.061],wcpike:[-16057.2,-3147.3,1.367],kenz:[3572.6,-4131.2,0.594],swp:[-5004.7,2012.4,0.739],norr:[-14734,-17600.3,2.704]};
 Object.assign(Quests.KIND,{dealer:['Car dealer','#4ad8ff'],body:['Body shop','#ff8a2a']});
 Object.assign(Ride.FIELDS,{
  garage:v=>{const ids=new Set();return(Array.isArray(v)?v:[]).filter(g=>g&&MOTORS[g.m]&&Number.isInteger(g.id)&&!ids.has(g.id)&&ids.add(g.id)&&/^#[0-9a-f]{6}$/i.test(g.col)).slice(0,60).map(g=>({id:g.id,m:g.m,col:g.col,hp:Number.isFinite(g.hp)?clamp(g.hp,0,100):100}))},
  mycar:v=>Number.isInteger(v)?v:null,scrapT:v=>Number.isFinite(v)?v:0});
 const owned=id=>S().garage.find(g=>g.id===id),out=g=>Driver.cars.find(v=>v.gid===g.id),full=()=>S().garage.length>=Motor.slots();
 /* ---- pictures: real models have parts of their own ---- */
 const picture=(id,col)=>{
  const was=motorMesh;motorMesh=(k,c)=>{const M=MOTORS[k];if(k===F80.id&&F80.drivingMesh)return Object.assign(F80.drivingMesh(c),{dispose(){}});return RealFleet.D[M.k]?Object.assign(RealFleet.driving(M.k,c),{dispose(){}}):was(k,c)};
  try{return motorPic(id,col)}catch(e){console.warn('No picture of '+id,e);return''}finally{motorMesh=was}
 };
 const tile=(id,col,note,i)=>`<button data-i="${i}"><img src="${picture(id,col)}" alt=""><b>${esc(MOTORS[id].n)}</b><span>${esc(note)}</span></button>`;
 const each=f=>$('card').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>f(+b.dataset.i,b)),shut=()=>UI.card(null),show=html=>{if(PhoneCity.hold())UI.card(html,1)};
 const shape=g=>g.hp<=0?'Needs a tow':g.hp<99?Math.round(g.hp)+'% shape':'Runs great';
 /* ---- having it here ---- */
 function bring(g){
  const old=out(g);if(old&&old===Driver.on)return old;
  const keep=Driver.last,v=Driver.call(g.m,g.col);if(!v){Driver.last=keep;return null}if(old)Driver.remove(old);
  if(g.hp<=0){const c=Math.min(Ride.cash,Motor.fix(g));S().cash-=c;g.hp=60;UI.toast(`Towed and patched up: −${money(c)}`,'The mechanic says a word your grandmother wouldn’t like.',4)}
  v.gid=g.id;v.hp=g.hp;S().mycar=g.id;return v
 }
 /* C. Your own car if that is what you drove last. */
 function call(){const g=owned(S().mycar);if(g)return bring(g);return Driver.call()}
 function garage(back){
  const L=S().garage;
  show(`<h2>Your garage</h2><p class="lead">${L.length} of ${Motor.slots()} spots full</p>${L.length?`<div class="cars">${L.map((g,i)=>tile(g.m,g.col,shape(g),i)).join('')}</div>`:'<p>No car of your own yet. The dealers are on the map, and L lists them under Shops.</p>'}<div class="row">${back?'<button id="mb">Apps</button>':''}<button id="mx">Close</button></div>`);
  $('mx').onclick=shut;if($('mb'))$('mb').onclick=back;
  each(i=>{shut();if(!K.onStreet()||Driver.on){UI.toast('Not from here',Driver.on?'Get out of this one first.':'Get back on the street first.',2.4);return}bring(L[i])})
 }
 function lose(g){const v=out(g);if(v){if(v===Driver.on)Driver.leave()||Driver.leave(false);Driver.remove(v)}S().garage=S().garage.filter(q=>q!==g);if(S().mycar===g.id)S().mycar=null;Ride.store()}
 /* ---- dealers ---- */
 let tr=null;
 function stock(D){
  show(`<h2>${esc(D.n)}</h2><p class="lead">${esc(D.who)}: ${esc(D.line)}</p><div class="cars">${D.stock.map((k,i)=>tile(k,MOTORS[k].cols[(i+D.id.length)%MOTORS[k].cols.length],money(MOTORS[k].price),i)).join('')}</div><div class="row"><button id="mx">Just looking</button></div>`);
  $('mx').onclick=shut;each(i=>deal(D,D.stock[i],(i+D.id.length)%MOTORS[D.stock[i]].cols.length))
 }
 function deal(D,k,ci=0){
  const M=MOTORS[k],s=S(),col=M.cols[ci],no=full(),T=tr&&s.garage.includes(tr)?tr:null,price=Math.max(0,M.price-(T?Motor.value(T):0)),ok=Ride.cash>=price&&(!no||T);
  show(`<div class="deal"><div><img src="${picture(k,col)}" alt="${esc(M.n)}"><div class="sw">${M.cols.map((c,i)=>`<button data-c="${i}" class="${i===ci?'on':''}" style="background:${c}" aria-label="colour ${i+1}"></button>`).join('')}</div>${Deal.bars(M)}</div><div><h2>${esc(M.n)}</h2><p class="lead">${money(M.price)}${T?` − ${money(Motor.value(T))} trade-in = <b>${money(price)}</b>`:''}</p><p>${esc(M.say)}</p><p class="dim">You have ${money(s.cash)}. Garage ${s.garage.length} of ${Motor.slots()}.${no&&!T?' No room: trade one in, or buy a home with parking.':Ride.cash<price?' Jobs and street races pay best.':''}</p>${s.garage.length?`<div class="tr"><span>Trade in</span><select id="dt"><option value="">nothing</option>${s.garage.map((g,i)=>`<option value="${i}" ${g===T?'selected':''}>${esc(MOTORS[g.m].n)}, worth ${money(Motor.value(g))}</option>`).join('')}</select></div>`:''}<div class="row"><button class="big ${ok?'':'no'}" id="db">Buy it</button><button id="dd">Test drive</button><button id="dl">All cars</button><button id="dx">Close</button></div></div></div>`);
  $('dx').onclick=()=>{tr=null;shut()};$('dl').onclick=()=>stock(D);
  $('card').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{Snd.play('ui');deal(D,k,+b.dataset.c)});
  if($('dt'))$('dt').onchange=e=>{tr=e.target.value===''?null:s.garage[+e.target.value];deal(D,k,ci)};
  $('dd').onclick=()=>{shut();test(D,k,col)};
  $('db').onclick=()=>{
   if(Ride.cash<price){Snd.play('bad');UI.toast(`${money(price)}. You have ${money(s.cash)}.`,'Deliveries, races, paid shifts and minigames all pay.',3.4);return}
   if(no&&!T){Snd.play('bad');UI.toast('No place to keep it','Trade one in, or buy a home with parking.',3.4);return}
   if(!Ride.pay(price))return;if(T)lose(T);tr=null;const g=Motor.give(k,col);s.mycar=g.id;shut();bring(g);Snd.play('win');UI.toast(`${M.n}: yours`,'It’s out on the street. C brings it anywhere, and so does Garage in your phone.',5);Ride.store()
  }
 }
 function test(D,k,col){
  if(Miss.busy())return;if(Police.n){UI.toast('Not with company','Lose the police first.',2.6);return}
  UI.fade(()=>{
   const keep=[Driver.last,S().mycar],v=Driver.call(k,col);if(!v)return;v.test=1;Driver.enter(v);
   let gone=false;const back=()=>{
    if(gone)return;gone=true;if(Miss.on?.test)Miss.end();
    UI.fade(async()=>{if(Driver.cars.includes(v)){if(Driver.on===v)Driver.leave(false);Driver.remove(v)}Driver.last=keep[0];S().mycar=keep[1];await Quests.go(D.id);UI.toast('So?',`“${pick(['You’re glowing. Don’t play it cool, you’re glowing.','I heard you from here. That’s a good sign.','It suits you. I say that to everybody. This time I mean it.'])}”`,3.6)},'Back to the lot',.2)
   };
   Miss.start({n:'Test drive: '+MOTORS[k].n,txt:'Go have fun. It drives itself back when the clock runs out.',t:75,test:1,upd:()=>{if(Driver.on!==v){setTimeout(back);return false}},fail:back})
  },`<small>${esc(D.n)}</small>Keys’re in it`,.2)
 }
 /* ---- body shops: drive in with anything, walk in to sell what you own ---- */
 function sell(D){
  const L=S().garage;if(!L.length){UI.toast('Bring me something to work on','Drive a car into the bay.',3);return}
  show(`<h2>${esc(D.n)}</h2><p class="lead">Sell something from your garage, or drive a car into the bay for paint and repairs.</p><div class="cars">${L.map((g,i)=>tile(g.m,g.col,'Sell for '+money(Motor.value(g)),i)).join('')}</div><div class="row"><button id="mx">Never mind</button></div>`);$('mx').onclick=shut;
  each((i,b)=>{if(!b.dataset.s){b.dataset.s=1;b.querySelector('span').textContent='Tap again to sell';return}const g=L[i],c=Motor.value(g);lose(g);shut();Ride.earn(c,'',true,1);UI.toast('Sold: +'+money(c),MOTORS[g.m].n,3);Ride.store()})
 }
 const seen=()=>Police.n>0&&Police.status?.state!=='coming'&&/seen|held/.test(Police.status?.state||'');
 function bay(D){
  let v=Driver.on;if(!v)return sell(D);const M=v.K,s=S(),g=owned(v.gid);if(v.test||Miss.on){UI.toast('Not this one','Finish what you’re doing first.',2.4);return}
  const r5=n=>Math.round(n/5)*5,p=M.price||4000,cost=Math.max(25,r5(p*.015)),pap=r5(p*.4),scrap=r5(25+p*.03),fix=Math.max(5,r5(p*.12*(1-v.hp/100))),wait=(s.scrapT||0)-s.stats.time;let ci=Math.max(0,M.cols.indexOf(v.col0));
  show(`<div class="deal"><div><img src="${picture(v.id,v.col0)}" alt=""><p class="dim">${v.hp>=99?'Not a scratch on it.':Math.round(v.hp)+'% shape.'}${v.hot?' Definitely not yours.':''}</p></div><div><h2>${esc(D.n)}</h2><p class="lead">You have ${money(s.cash)}</p><div class="list"><button id="b1"><span>Respray${Police.n?' and lose the police':''}</span><em>${money(cost)}</em></button><div class="sw">${M.cols.map((c,i)=>`<button data-c="${i}" class="${i===ci?'on':''}" style="background:${c}" aria-label="colour ${i+1}"></button>`).join('')}</div>${v.hp<99?`<button id="b2"><span>Fix everything</span><em>${money(fix)}</em></button>`:''}${v.hot?`<button id="b3"><span>New papers: make it really yours</span><em>${money(pap)}</em></button><button id="b4"><span>Sell it for parts${wait>0?` (come back in ${Math.ceil(wait/60)} min)`:''}</span><em>+${money(scrap)}</em></button>`:''}${s.items.under?`<button id="b5"><span>Underglow: next color</span><em style="color:${s.under}">●</em></button>`:''}</div><div class="row"><button id="mx">Back it out</button></div></div></div>`);
  $('mx').onclick=shut;$('card').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ci=+b.dataset.c;$('card').querySelectorAll('[data-c]').forEach(q=>q.classList.toggle('on',q===b));Snd.play('ui')});
  $('b1').onclick=()=>{
   if(seen()){Snd.play('bad');UI.toast('They can SEE you','Shake them first, then come back.',3);return}if(!Ride.pay(cost))return;
   const q={gid:v.gid,hot:v.hot,hp:v.hp};shut();v=Driver.swap(v.id,M.cols[ci]);if(!v)return;Object.assign(v,q);if(g)g.col=M.cols[ci];Snd.nz(1.1,5200,{v:.2,a:.1,to:3000});
   if(Police.n){Police.clear();UI.toast('Fresh paint','Nobody’s looking for a car this color.',3)}else UI.toast('Fresh paint','Twenty seconds. Science.',2.6);Ride.store()
  };
  if($('b5'))$('b5').onclick=()=>{Snd.play('ui');$('b5').lastElementChild.style.color=StarMissions.recolor()};
  if($('b2'))$('b2').onclick=()=>{if(!Ride.pay(fix))return;v.hp=100;if(g)g.hp=100;shut();Snd.play('good');UI.toast('Good as new','Better, honestly.',2.4);Ride.store()};
  if($('b3'))$('b3').onclick=()=>{if(full()){Snd.play('bad');UI.toast('No place to keep it','Buy a home with parking first.',3);return}if(!Ride.pay(pap))return;const q=Motor.give(v.id,v.col0,v.hp);v.hot=0;v.gid=s.mycar=q.id;shut();Snd.play('stamp');UI.toast(M.n+': yours now','The paperwork says you’ve had it since 2019. Congratulations.',4);Ride.store()};
  if($('b4'))$('b4').onclick=()=>{if(wait>0){Snd.play('bad');UI.toast('Too soon','He’s still got parts from the last one.',2.4);return}shut();Driver.leave()||Driver.leave(false);Driver.remove(v);s.scrapT=s.stats.time+240;Ride.earn(scrap,'Sold for parts',false,1);if(Police.n&&!seen())Police.clear();Ride.store()}
 }
 /* ---- where they stand ---- */
 const live=new Set();let line,told='',near=null,wait=0;
 function place(D,kind,make,extra){
  const site=LOTS[D.id];if(!site)return;const [x,z,a]=site;let B=null;
  const q=Quests.add({id:D.id,kind,n:D.n,area:hoodAt(x,z)?.n||'',say:D.line||'',x,z,plain:1,over:()=>false,D,
   find(q){
    const sz=kind==='dealer'?[31,15]:[13,11];let y=-1e9;
    for(let u=-1;u<=1;u++)for(let v=0;v<=2;v++){const p=at({x,z,a},u*sz[0]/2,-v*sz[1]/2);if(!K.loaded(p.x,p.z))return null;const h=Rebuild.surface(p.x,p.z);if(Number.isFinite(h))y=Math.max(y,h)}
    return y>-1e8?{x,y:y-.02,z,a}:null
   },
   build(q){
    const G=new T3.Group();B=make(G,D);const g=new GB();g.box(0,-.48,-B.d/2,B.w,1,B.d,'#4a4d52');G.add(g.mesh());Gfx.adopt(G);q.B=B;live.add(q);
    return{m:[G],cols:B.cols.map(([u,v,w,d,r=0])=>{const p=at(q.spot,u,v);return{x:p.x,z:p.z,w,d,a:q.spot.a+r,y:0}})}
   },...extra(D)});return q
 }
 function look(add){
  if(!K.onStreet()||Miss.on&&!Miss.on.test)return;
  for(const q of live)if(q.g&&q.kind==='dealer')for(const [x,z,k] of q.B.spots){const p=at(q.spot,x,z);add(p.x,q.spot.y,p.z,2.6,`Look at the ${MOTORS[k].n} (${money(MOTORS[k].price)})`,()=>deal(q.D,k))}
 }
 function inBay(){
  const v=Driver.on;if(!v||Math.abs(v.v)>3)return null;
  for(const q of live)if(q.g&&q.kind==='body'){const p=at(q.spot,-2.6,-1.5);if(Math.hypot(p.x-v.x,p.z-v.z)<6&&Math.abs(q.spot.y-v.h0)<2)return q}
  return null
 }
 function init(){
  for(const D of DEALERS)place(D,'dealer',buildDealer,D=>({act:'See what’s on the lot',hint:()=>D.t==='l'?'Fast and expensive':'Cars you can afford',run:()=>stock(D)}));
  for(const D of BODYSHOPS)place(D,'body',buildBody,D=>({act:'Sell a car',hint:()=>'Paint, repairs, and no questions',run:()=>sell(D)}));
  K.uses.push(look);line=Hud.line();Driver.summon=call;
  addEventListener('keydown',e=>{
   if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!near||!Driver.on||document.querySelector('dialog[open],#wheel')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
   e.stopImmediatePropagation();e.preventDefault();bay(near.D)
  },true);
  DevUI.add('you',function(){return this.h('Garage',`${S().garage.length} of ${Motor.slots()}`)+this.seg([...Quests.list.filter(q=>q.kind==='dealer'||q.kind==='body').map(q=>this.b(esc(q.n),()=>{this.close();Quests.go(q.id)})),this.b('Damage this car',()=>{if(Driver.on)Driver.on.hp=20})])})
 }
 function update(dt){
  if(!line)return;const v=Driver.on;
  if(v&&v!==update.v){if(!v.test&&!Miss.on)S().mycar=owned(v.gid)?v.gid:null}update.v=v;
  for(const c of Driver.cars)if(c.gid){const g=owned(c.gid);if(g)g.hp=c.hp}
  for(const q of live){if(!q.g){live.delete(q);continue}const t=q.B.tube;if(t)t.userData.s.forEach((m,i)=>{if(i)m.rotation.set(Math.sin(U.time.value*2.3+i)*.22,0,Math.sin(U.time.value*3.1+i*.8)*.24)})}
  if((wait-=dt)>0)return;wait=.15;near=inBay();const t=near?'E  ·  '+near.n+': paint, repairs, papers':'';if(t!==told){told=t;Hud.ask(line,t)}
 }
 return{init,update,get near(){return near?.id},pick:garage,bring,call,lose,stock,deal,bay,sell,test,picture,owned,LOTS}
})();
