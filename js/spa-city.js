/* spa-city.js: Fountain of Youth Med Spa on the 1:1 map. The building inside, the
   Injector and Shukun are the first game's (spa.js, meshesspa.js). Here is the front on
   a real wall on Fairmount Avenue, the way in and out (side-room.js), and what you get:
   Shukun outside for good, and the pass that makes every cheesesteak free (Bag.free).

   Saved in Game.save.spa {free, seen, wins, ko, best} and items.steakpass. See docs/side-stories.md. */
'use strict';
const SpaCity=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,WALL={x:-807.27,z:-1642.28,a:3.1219},XP=300;let chase=null,loading=false;
 Ride.FIELDS.spa=v=>{const o={};for(const k of['free','seen','wins','ko','best'])o[k]=Math.max(0,Math.min(99999,Math.round(+v?.[k]||0)));return o};
 const {build,out:facade}=INN.spa,on=()=>SideRoom.on?.id==='spa';
 function enter(again){
  if(loading||on())return;if(!SpaKit.m){loading=true;UI.toast('The door sticks','Push.',2);SpaKit.load().then(()=>{loading=false;if(K.onStreet()&&Math.hypot(P.x-WALL.x,P.z-WALL.z)<30)enter(again)}).catch(()=>{loading=false;UI.toast('It won’t open','Something didn’t load. Try the door again.',3)});return}
  SideRoom.enter({id:'spa',n:'Fountain of Youth Med Spa',sub:'Fairmount Avenue',aim:'look around.',key:'spa',sky:.075,hue:'#b8c4d8',hue2:'#4a3a40',hush:true,build:B=>{Spa.re=again?1:0;build(B)},start:[0,-1.8,0],
   in(){chase=S().chase;S().chase=false;Game.down=0;Spa.start()},
   out(){Spa.end();Game.down=0;if(chase!==null)S().chase=chase;chase=null},still:()=>!!Spa.hide,after:()=>Spa.torch(),
   // Anything else that empties your Health in there ends like the second needle.
   fall:()=>{if(Spa.v)Spa.dead();else out()}})
 }
 /* Out cold, and back on the sidewalk. */
 function out(){
  SideRoom.leave(()=>{const s=S(),lost=Math.floor(s.cash*.15);s.cash-=lost;s.hp=Hero.stat('health')*.65;UI.health(s.hp,Hero.stat('health'));Ride.store();
   K.card(`<h2>You got some injections</h2><p class="lead">You came to on the sidewalk with a numb face${lost?` and ${$n(lost)} less in your wallet`:''}.</p><p>${s.items.steakpass?'You still have the pass.':'The pass is still in the office.'} The Reta is back where it was, more or less. Two catches is all you get, so use the side doors: every treatment room has two ways out.</p>`,[['Get up']])},'Just a little pinch')
 }
 function freed(){place();redraw();if(S().track==='spa')S().track=null;Ride.earn(300,'Freed Shukun',true);Skills.award(XP);UI.toast('Shukun is free','He’s in the city for good now, outside the spa on Fairmount Avenue.',6);Ride.store()}
 /* ---- outside ---- */
 const redraw=()=>{const q=Quests.by.spa;if(q?.g){disposeTree(q.g);for(const c of[q.col,...q.cols||[]])if(c)rmCol(c);q.g=q.m=q.bob=q.col=q.cols=null}};
 function front(){const G=new T3.Group(),g=new GB();G.position.z=.45;g.bx(0,-.7,-.3,11,.8,.6,'#8a6a70');facade.call({w:11,d:.6},g,G);G.add(g.mesh());Gfx.adopt(G);return G}
 function place(){
  Cast.rm('shukun');if(!S().spa.free)return;const p=L2W({x:WALL.x,z:WALL.z,ry:WALL.a},3.9,2.1);
  Cast.put('shukun',p.x,p.z,WALL.a,{talk:()=>Spa.talk(),mesh:shukunMesh,upd(A,dt,d){A.m.rotation.y+=angDiff(A.m.rotation.y,d<8?Math.atan2(P.x-A.x,P.z-A.z):A.ry)*Math.min(1,dt*4);const q=A.m.userData.p;if(!q)return;A.hi=d<9?Math.min(3,(A.hi||0)+dt):0;spaPose(q,U.time.value,{base:.2,wave:A.hi>0&&A.hi<2.4?Math.sin(Math.min(1,A.hi/2.4)*Math.PI):0})}})
 }
 const hint=()=>{const s=S();return s.spa.free?s.items.steakpass?'Shukun is outside':'The pass is still in the office':s.spa.seen?'Shukun is still in there':'People go in for a facial and don’t come out'};
 const wall={find(){let y=-1e9;for(const u of[-5,0,5]){const p=L2W({x:WALL.x,z:WALL.z,ry:WALL.a},u,1.2);if(!K.loaded(p.x,p.z))return null;const h=Rebuild.surface(p.x,p.z);if(Number.isFinite(h))y=Math.max(y,h)}return y>-1e8?{...WALL,y}:null}};
 function init(){
  const q=Quests.add({id:'spa',kind:'side',n:'Fountain of Youth Med Spa',area:'Fairmount',say:'The sign says open. The windows say otherwise.',x:WALL.x,z:WALL.z,plain:1,over:()=>!!(S().spa.free&&S().items.steakpass),hint,run:()=>enter(0),...wall,build:()=>{const p=L2W({x:WALL.x,z:WALL.z,ry:WALL.a},0,.15);return{m:[front()],cols:[{x:p.x,z:p.z,w:5.5,d:.35,a:WALL.a,y:0}]}}});
  Object.defineProperty(q,'act',{get:()=>S().spa.free?'Go back into the spa':'Try the door'});place();
  Bag.free=n=>SteakPass.on()&&SteakPass.is(n);
  DevUI.add('you',function(){
   const go=f=>async()=>{this.close();SideRoom.drop();await Quests.go('spa');f?.()};
   return this.h('Med spa',hint())+this.seg([this.b('Go there',go()),this.b('Go in',go(()=>enter(S().spa.free))),this.b('Win in there',()=>{if(on()&&Spa.v){this.close();Spa.used=6;Spa.v.st='down';Spa.v.t=0}}),this.b('Free Shukun',()=>{S().spa.free=1;place()},!!S().spa.free),this.b('Cheesesteak pass',()=>{if(S().items.steakpass)delete S().items.steakpass;else S().items.steakpass=1},!!S().items.steakpass),this.b('Forget it',()=>{SideRoom.drop();S().spa=Ride.FIELDS.spa();delete S().items.steakpass;place()})])
  })
 }
 return{init,enter,out,freed,place,get on(){return on()}}
})();
SideStories.parts.push(SpaCity);
