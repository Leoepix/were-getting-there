/* bag.js: the inventory (Tab), the quest list (L), the saved game, and the
   counter of a food cart or clothes rack (E in front of one, quests.js).

   One dialog, #inventory. What it shows is built from Game.save each time, so a
   new kind of thing only needs a row in bag(). Food is kept in Game.save.bag by
   name with how many; what it costs and heals comes from the first game's menus. */
'use strict';
const Bag=(()=>{
 const TABS=[['bag','Bag'],['quests','Quests'],['save','Saved game']],BUFF=100;
 /* room(): how many of one food fit. free(name): what the med spa’s pass pays for (spa-city.js). */
 const API={room:()=>9,free:()=>false},cost=n=>API.free(n)?0:Hustle.price(FOOD_[n].price);
 const FOOD_={};let dialog,main,tab='bag',at=null,sure=false,filter='all';
 const S=()=>Game.save,hp=()=>Hero.stat('health');
 function init(section){
  for(const f of[...HUBS.flatMap(h=>h.food||[]),...STORES.flatMap(s=>s.menu||[])])FOOD_[f[0]]??={n:f[0],price:f[1],heal:f[2],fast:f[3]==='speed'};
  dialog=document.createElement('dialog');dialog.id='inventory';dialog.setAttribute('aria-label','Inventory');
  dialog.innerHTML='<header><h2></h2><nav role="tablist"></nav><span class="money"></span><button class="shut" type="button">Close<kbd>Esc</kbd></button></header><div class="body"></div>';document.body.append(dialog);main=dialog.querySelector('.body');
  dialog.querySelector('.shut').onclick=()=>dialog.close();
  dialog.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.tab)};
  main.onclick=e=>{const b=e.target.closest('button[data-do]');if(b&&!b.disabled)act(b.dataset.do,b.dataset.k,b)};
  dialog.addEventListener('close',()=>{if(!dialog.open){at=null;sure=false}});
  dialog.addEventListener('keydown',e=>{
   if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&e.code==='KeyL'){e.preventDefault();if(tab==='quests'&&!at)dialog.close();else{at=null;go('quests')}}
   if((e.code==='ArrowLeft'||e.code==='ArrowRight')&&e.target.closest('nav')){e.preventDefault();const i=TABS.findIndex(t=>t[0]===tab)+(e.code==='ArrowRight'?1:2);go(TABS[i%3][0]);dialog.querySelector('nav [aria-selected=true]').focus()}
   e.stopPropagation()
  });
  addEventListener('keydown',e=>{
   const k=e.code==='Tab'?'bag':e.code==='KeyL'?'quests':'';if(!k||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel')||DevUI.on)return;
   e.preventDefault();e.stopImmediatePropagation();open(k)
  },true);
  DevUI.add('you',function(){return this.h('Cash',$n(Ride.cash))+this.seg([100,1000].map(n=>this.b('+'+$n(n),()=>Ride.earn(n,'',true,1))))});
  for(const [l,k] of[['Inventory · Tab','bag'],['Quests · L','quests'],['Saved game','save']]){const b=document.createElement('button');b.textContent=l;b.onclick=()=>{b.blur();open(k)};section.append(b)}
 }
 function open(k='bag',stand=null){
  if(dialog.open||Hero.down||document.querySelector('dialog[open]'))return;
  // Let go of every key and the trigger first.
  dispatchEvent(new Event('blur'));at=stand;tab=k;dialog.showModal();draw();Snd.play('ui');(dialog.querySelector('nav [aria-selected=true]')||main.querySelector('button:not(:disabled)')||dialog.querySelector('.shut')).focus({preventScroll:true})
 }
 function go(k){tab=k;sure=false;Snd.play('ui');draw();main.scrollTop=0}
 const button=(t,what,k,off)=>`<button type="button" data-do="${what}" data-k="${esc(k??'')}" ${off?'disabled':''}>${t}</button>`;
 const row=(icon,name,note,end,cls='')=>`<li class="${cls}"><span class="icon">${icon||''}</span><div><b>${esc(name)}</b><small>${esc(note)}</small></div>${end||''}</li>`;
 const block=(t,rows,none)=>`<section><h3>${t}</h3>${rows.length?`<ul>${rows.join('')}</ul>`:`<p class="none">${none}</p>`}</section>`;
 const good=f=>[f.heal&&'+'+f.heal+' health',f.fast&&'faster feet for '+BUFF*(Skills.has('to',2,1)?2:1)+' seconds'].filter(Boolean).join(', ');
 function draw(){
  dialog.querySelector('h2').textContent=at?at.n:'';dialog.classList.toggle('stand',!!at);dialog.querySelector('.money').textContent=at&&Bank.debit()?Bank.paymentLabel():$n(Ride.cash);
  dialog.querySelector('nav').innerHTML=at?'':TABS.map(([k,n])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${k===tab}">${n}</button>`).join('');
  // The button that was pressed is drawn again: keep the keyboard on it.
  const f=main.contains(document.activeElement)?{...document.activeElement.dataset}:null;
  main.innerHTML=at?stand_():tab==='bag'?bag():tab==='quests'?quests():saved();
  if(f)([...main.querySelectorAll('button')].find(b=>b.dataset.do===f.do&&b.dataset.k===f.k&&!b.disabled)||dialog.querySelector('nav button[aria-selected=true]')||dialog.querySelector('.shut')).focus({preventScroll:true})
 }
 function bag(){
  const s=S(),food=Object.keys(s.bag).filter(k=>FOOD_[k]),full=s.hp>=hp()-.5,arms=Game.arms(),held=Guns.gun||'hands';
  return `<p class="status">Health ${Math.ceil(s.hp)} of ${Math.round(hp())}${Game.buff.speed>0?' · Faster feet for '+Math.ceil(Game.buff.speed)+' seconds':''}</p>`
   +block('Food',food.map(k=>{const f=FOOD_[k];return row('',k+(s.bag[k]>1?' ×'+s.bag[k]:''),good(f),button(f.med?'Use':'Eat','eat',k,full&&!f.fast))}),'Nothing to eat. Food carts are on the map, and L lists them.')
   +block('Wearing',Object.keys(Quests.WEAR).filter(k=>s.items[k]).map(k=>row('',ITEMS[k][0],ITEMS[k][2])).concat(Finds.me.keep.map(k=>row('',Finds.GIFTS[k][0],Finds.from(k)+'. '+Finds.told(Finds.GIFTS[k][1]),button(Finds.me.worn===k?'Take off':'Wear','keep_',k),Finds.me.worn===k?'on':''))),'Nothing special. South Street Thrift sells shoes and a jacket that help.')
   +block('Weapons',arms.map(w=>row(Loadout.icon(w),Loadout.name(w),w==='hands'?'':Loadout.ammo(w),button(w===held?'In hand':'Take','arm',w,w===held),w===held?'on':'')),'')
 }
 function quests(){
  const s=S(),P=Game.P,L=Quests.open().map(q=>({q,d:Math.hypot((q.spot||q).x-P.x,(q.spot||q).z-P.z),done:Quests.done(q)})).filter(o=>filter==='all'||(filter==='food'?o.q.food:o.q.kind===filter)).sort((a,b)=>(b.q.id===s.track)-(a.q.id===s.track)||a.done-b.done||a.d-b.d);
  const far=d=>d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km';
  const say=o=>o.q.game?Stamps.note(o.q):o.q.over?o.q.hint():o.done?'Done':o.q.kind==='friend'?o.q.hint?.()||'Say hello':o.q.food?'Food':o.q.hint?.()||'Clothes that help';
  return `<p class="status">${Object.keys(s.stamps).length} of ${HUBS.length} stamps. Follow a place and a beam shows the way.</p><div class="pick">${[['all','All'],['food','Food'],['friend','Friends'],['shop','Shops'],['job','Jobs'],['race','Races'],['game','Games'],['challenge','Challenges'],['fish','Fishing'],['boss','Bosses'],['plaque','Plaques']].map(([k,n])=>`<button type="button" data-do="filter" data-k="${k}" aria-pressed="${filter===k}">${n}</button>`).join('')}</div>${filter==='job'?'<p class="status">Every food stand also gives out deliveries, as many as you like.</p>':filter==='challenge'?`<p class="status">${CityChallenges.sum()} of ${CityChallenges.MOST} stars. Ten games with twenty levels each, a gold G on the map.</p>`:''}<ul>`
   +L.map(o=>row(`<i class="dot ${o.q.kind}"></i>`,o.q.n,[o.q.area,far(o.d),say(o)].filter(Boolean).join(' · '),(Dev.on?button('Go','go',o.q.id):'')+button(o.q.id===s.track?'Following':'Follow','track',o.q.id),(o.q.id===s.track?'on ':'')+(o.done?'done':''))).join('')+'</ul>'
 }
 function saved(){
  const s=S(),m=Math.floor(s.stats.time/60),w=Ride.when;
  return `<p class="status">${Dev.on?'Dev mode is on, so nothing is saved until you leave it.':w?'Last saved at '+new Date(w).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'. It saves by itself while you play.':'It saves by itself while you play.'}</p>`
   +`<dl><dt>Level</dt><dd>${Skills.me()}</dd><dt>Cash</dt><dd>${$n(Ride.cash)}</dd><dt>Stamps</dt><dd>${Object.keys(s.stamps).length} of ${HUBS.length}</dd><dt>Played</dt><dd>${m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'}</dd></dl>`
   +`<div class="pick">${button('Save now','store','',Dev.on)}${button(sure?'Yes, erase it all':'Start over','fresh')}${sure?button('Keep my game','keep'):''}</div>${sure?'<p class="warn">This erases your cash, bag, stamps, skills and levels. It can’t be undone.</p>':''}`
 }
 function stand_(){
  const s=S(),c=Math.floor(Bank.available()),note=`<p class="status">${esc(at.say||'')}</p>`;
  return note+(at.game?`<ul>${row('',MGS[at.game].title,Stamps.stars(at.id)+(at.kind==='food'?'The game here. It pays, and three stars fill the stamp':'The game here. Win it for the stamp'),button('Play','play',at.id))}</ul>`:'')+(at.food?`<ul>${at.food.map(([n])=>{const f=FOOD_[n],have=s.bag[n]||0;return row('',n+(have?' ×'+have:''),good(f)+(at.kind==='food'&&n===at.sig&&!s.stamps[at.id]?'. Eat this one here for the stamp':''),
    button((f.med?'Use · ':'Eat · ')+(cost(n)?$n(cost(n)):'free'),'buyeat',n,c<cost(n))+button('Bag it','buy',n,c<cost(n)||have>=API.room()))}).join('')}</ul>`:'')
   +(at.food&&at.kind!=='store'?`<h3>Deliveries</h3><ul>${CityJobs.board().map(o=>row('',o.n,o.d,button(o.b,'deliver',o.k,o.off))).join('')}</ul>`:'')
   +(at.sell?`<ul>${at.sell.map(k=>row('',ITEMS[k][0],ITEMS[k][2],button(s.items[k]?'Yours':'Buy · '+$n(Hustle.price(ITEMS[k][1])),'wear',k,s.items[k]||c<Hustle.price(ITEMS[k][1])))).join('')}</ul>`:'')
   +(at.deals?`<ul>${at.deals.map((d,i)=>row('',d.n,d.t,button(d.has?.()?'On':d.p?'Buy · '+$n(d.p):d.go||d.b||'Do it','deal',String(i),d.has?.()||c<d.p))).join('')}</ul>`:'')
   +(at.guns?`<h3>Guns</h3><ul>${at.guns.map(w=>row(Loadout.icon(w),Loadout.name(w),ITEMS[w][2],button(s.items[w]?'Yours':'Buy · '+$n(StoreKinds.price(w)),'gun',w,s.items[w]||c<StoreKinds.price(w)))).join('')}</ul>`:'')
 }
 function eat(f){const k=Skills.has('to',2,1);Hero.heal(Math.min(hp(),S().hp+f.heal*(k?1.3:1)*(1+Finds.worth('heal')/100)));if(f.fast)Game.buff.speed=BUFF*(k?2:1);Grit.ate(f);Snd.play('eat');Quests.wear()}
 const DO={
  eat(k){const b=S().bag;if(!b[k])return;if(!--b[k])delete b[k];eat(FOOD_[k]);Cornhub.ate(k);Sick.meal();Ride.store()},
  buyeat(k){if(!Ride.pay(cost(k),k))return;const q=at;eat(FOOD_[k]);Hustle.fed();Cornhub.ate(k);Sick.meal();if(q.kind==='food'&&k===q.sig&&!S().stamps[q.id])dialog.close();Quests.ate(q,k);Ride.store()},
  buy(k){const b=S().bag;if((b[k]||0)>=API.room()||!Ride.pay(cost(k),k))return;b[k]=(b[k]||0)+1;Hustle.fed();Ride.store()},
  wear(k){if(S().items[k]||!Ride.pay(Hustle.price(ITEMS[k][1]),ITEMS[k][0]))return;S().items[k]=1;Quests.wear();UI.toast(ITEMS[k][0],ITEMS[k][2],3);Ride.store()},
  deal(k){const d=at.deals[k];if(!d||!Ride.pay(d.p,d.n))return;d.f();Snd.play('win');Ride.store()},
  gun(k){if(S().items[k]||!Ride.pay(StoreKinds.price(k),Loadout.name(k)))return;Guns.give(k);UI.toast(Loadout.name(k),'Yours. It’s in the bag and on the weapon wheel.',3);Ride.store()},
  play(k){const q=Quests.by[k];dialog.close();Stamps.play(q)},
  deliver(k){const q=at;dialog.close();CityJobs.deliver(q,k)},
  arm(k){Guns.equip(k)},
  keep_(k){Finds.wear(k)},
  filter(k){filter=k},
  track(k){Quests.track(k)},
  go(k){dialog.close();DevUI.busy()||Quests.go(k)},
  store(){if(Ride.store())UI.toast('Saved','',1.5)},
  fresh(){if(sure)Ride.fresh();else sure=true},
  keep(){sure=false}
 };
 function act(what,k){DO[what](k);if(dialog.open)draw()}
 return Object.defineProperty(Object.assign(API,{init,open,stand:q=>open('bag',q),FOOD:FOOD_}),'on',{get:()=>!!dialog?.open})
})();
