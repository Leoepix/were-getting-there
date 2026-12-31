/* stamps.js: the thirty stamps, their minigames and what a stamp is worth.

   Every food and game spot (HUBS, on the street through quests.js) has the first
   game's minigame. Winning it stamps the passport with one to three stars. A
   food spot is also stamped, with one star, by eating its signature dish.

   The owner's rule: a stamp boosts the XP of a path the player chooses. So each
   new star is worth STAR XP for one skill, picked on a card right away or later
   (the menu then has a "Stamp boost" line). The stamp itself also pays FIRST XP
   toward the character level, which will open the bosses. To make a boost
   something else, for example a faster rate, change give(). */
'use strict';
const Stamps=(()=>{
 const FIRST=100,STAR=100;
 const S=()=>Game.save,count=()=>Object.keys(S().stamps).length,title=q=>MGS[q.game].title;
 const stars=id=>{const n=S().stamps[id];return n?'★'.repeat(n)+'☆'.repeat(3-n)+' · ':''};
 let button,section;
 /* ---- playing ---- */
 function play(q){
  if(!q?.game||MiniHost.on||UI.fading)return;
  const go=()=>{
   Mini.run(q.game,q.n,st=>{Ride.store();if(st)win(q,st)});
   // The cart stands right there.
   const no=$('mno');if(q.kind!=='food'&&no){const b=document.createElement('button');b.textContent='Buy food';b.onclick=()=>{no.click();Bag.stand(q)};no.before(b)}
  };
  // The boardwalk is a train ride past the end of the map.
  if(q.id==='shore')UI.fade(go,`<small>NJ Transit Atlantic City Line</small>${esc(q.n)}`,.5);else go()
 }
 function win(q,n){
  const had=S().stamps[q.id]||0;n=Math.min(3,n);if(n<=had)return;
  S().stamps[q.id]=n;S().boost=(S().boost||0)+(n-had)*STAR;if(!had)Skills.award(FIRST);if(S().track===q.id)S().track=null;Snd.play('stamp');Ride.store();
  choose(q,had)
 }
 /* ---- the boost ---- */
 const open=()=>Skills.S.filter(s=>s.on&&Skills.level(s.id)<Skills.TOP);
 /** The level a skill would reach with this much more XP. */
 function after(k,xp){let l=Skills.level(k),x=Skills.part(k)*Skills.cost(l)+xp;while(l<Skills.TOP&&x>=Skills.cost(l)-1e-9)x-=Skills.cost(l++);return l}
 function give(k){
  const xp=S().boost||0;if(!(xp>0)||!open().some(s=>s.id===k))return false;
  S().boost=0;Skills.gain(k,xp);Skills.store();Ride.store();label();return true
 }
 function choose(q,had=0){
  label();const xp=S().boost||0,n=q&&S().stamps[q.id],h=q&&HUBS.find(h=>h.id===q.id),l=open();if(!(xp>0))return;
  UI.card(`<div class="stamped">${q?`<div class="rub" style="--c:${LMETA[h.l].color}"><span>${esc(q.area)}</span><b>${esc(q.n)}</b><em>${'★'.repeat(n)}</em></div><h2>${had?'More stars':`Stamp ${count()} of ${HUBS.length}`}</h2>`:'<h2>Stamp boost</h2>'}
   <p class="lead">${l.length?`+${xp} XP for one skill. Which one?`:`+${xp} XP is waiting for a skill that can still grow.`}</p>
   <div class="paths">${l.map(s=>{const a=Skills.level(s.id),b=after(s.id,xp);return`<button data-k="${s.id}" style="--c:${s.color};--on:${s.ink}"><b>${s.name}</b><span>${a===b?'Level '+a:`Level ${a} to ${b}`}</span></button>`}).join('')}</div>
   <p class="dim">More skills join this list once they can be trained.</p><div class="row"><button id="mx">Choose later</button></div></div>`,1);
  $('mx').onclick=()=>UI.card(null);
  for(const b of $('card').querySelectorAll('[data-k]'))b.onclick=()=>{UI.card(null);give(b.dataset.k)}
 }
 /* A line in the menu while a boost waits for its path. */
 function label(){if(!button)return;const xp=S().boost||0;if(xp>0){button.textContent='Stamp boost · '+xp;if(!button.isConnected)section.append(button)}else button.remove()}
 /* ---- what others show ---- */
 const note=q=>{const n=S().stamps[q.id];return n>=3?'★★★':(n?stars(q.id):'')+(q.kind==='food'&&!n?'Stamp: eat “'+q.sig+'” or play '+title(q):'Play '+title(q))};
 /* The board on the cart that says there is a game. */
 function sign(q){
  const t=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#14161a';g.fillRect(0,0,w,h);g.strokeStyle='#ffd23f';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffd23f';g.font=`700 30px ${FONT}`;g.fillText('PLAY',w/2,34);g.fillStyle='#fff';fitText(g,title(q),w-50,56,700);g.fillText(title(q),w/2,82)});
  const p=panel(t,1.5,.375,.5);p.position.set(0,2.45,.5);p.name='Game sign';return p
 }
 function init(el){
  section=el;button=document.createElement('button');button.onclick=()=>choose();label();
  for(const q of Quests.list)if(q.game)if(q.kind==='food')q.act='Buy food or play '+title(q);else{q.run=play;q.act='Play '+title(q)}
  DevUI.add('you',function(){return this.h('Stamp minigames',count()+' of '+HUBS.length)+this.seg(Quests.list.filter(q=>q.game).map(q=>this.b(title(q),()=>{this.close();play(q)})))+this.seg([this.b('+300 stamp boost',()=>{S().boost=(S().boost||0)+300;this.close();choose()}),this.b('Clear stamps',()=>{S().stamps={};S().boost=0;label()})])})
 }
 return {init,play,win,give,choose,after,note,stars,sign,FIRST,STAR}
})();
