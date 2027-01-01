/* Fine Lil Jawn's bakery, the weight bench with dunks, and the climbing wall. node raw/rig/late-places.cjs PORT 'PICTURE FOLDER or empty' jawn|gym|climb */
const rig=require('./page.cjs');const [,,port,shots,only]=process.argv;
rig(port,shots,async({p,step,pic})=>{
 if(only==='jawn'){
 await step('shop',async()=>{await Jawn.visit();for(let i=0;i<40&&!Jawn.her;i++){tick(4);await rest(30)}const U=Jawn.room;return{bad:!Jawn.her,inside:!!Stores.inside,k:U?.k,n:U?.name,use:U?.uses.map(u=>u.say(U)),L:U?.L,R:U?.R,D:U?.D,her:Jawn.her&&[Jawn.her.x,Jawn.her.v,Jawn.her.ox]}});
 await p.evaluate(()=>{const U=Jawn.room,[x,z]=U.at(0,-7);Object.assign(Game.P,{x,z,yaw:Math.atan2(U.n[0],U.n[1])});tick(3)});await pic('jawn1');
 await step('in',async()=>{const U=Jawn.room,[x,z]=U.at(Jawn.her.x,Jawn.her.v-2);Object.assign(Game.P,{x,z,y:U.F,yaw:Math.atan2(U.n[0],U.n[1])});Jawn.her.t=99;tick(20);return[!!Stores.inside,Stores.near?.u.say(U)]});await pic('jawn2');
 await step('talk',async()=>{Game.save.hp=40;Stores.near.u.act(Jawn.room);tick(2);const c=card();await hear();tick(3);const hp=Game.save.hp;Jawn.warm=50;Stores.near.u.act(Jawn.room);await rest(20);const c2=card();const cl=click('Let me see');await rest(150);return{cl,on:Bag.on,inv:document.getElementById('inventory')?.innerText.slice(0,300),bad:hp<59,c,hp,c2,bag:card(400),met:Game.save.jawn}});await pic('jawn3');
 await step('oven',async()=>{top_()?.close?.();Bag.on&&document.getElementById('inventory').close();const U=Jawn.room,[x,z]=U.at(0,.7);Object.assign(Game.P,{x,z});Jawn.her.t=0;Jawn.warm=0;const o=[];for(let i=0;i<60;i++){tick(10);o.push(Jawn.her.at)}return{bad:!(Jawn.warm>0)&&!o.includes(1),o:o.join(''),w:Jawn.warm}});
 }
 if(only==='gym'){
 await step('bench',async()=>{const ok=await visit('bench');return{bad:!ok,q:[Quests.by.bench.spot,Quests.by.temple.spot]}});await pic('bench');
 await step('lift',async()=>{E();await rest(30);const c=card();click('Play')||click('Start')||click('Let');for(let i=0;i<20&&!Mini.cur;i++){tick(2);await rest(20)}for(let i=0;i<260;i++)tick(1);Mini.S.score=9;return{c,cur:!!Mini.cur,mode:Game.mode}});await pic('lift');
 await step('result',async()=>{Mini.S.left=.01;for(let i=0;i<60;i++)tick(1);await rest(30);const c=card(400);for(const w of['Done','Nice','Keep','Back','Leave','OK'])if(click(w))break;await rest(30);tick(4);return{c,gym:Game.save.gym,on:MiniHost.on}});
 await step('hoops',async()=>{Gym.rec().xp=Gym.total(10);const q=Quests.by.temple;Mini.run('hoops','x',()=>{});await rest(20);click('Play')||click('Start')||click('Let');for(let i=0;i<300;i++)tick(1);return card()});
 await step('dunk',async()=>{const o=[];Inp.t.add(' ');for(let i=0;i<400&&!o.length;i++){tick(1);const D=Mini.S.dk;if(D&&D.p==='air'&&D.t/.85>Gym.POINT-.03){Inp.t.add(' ');tick(2);o.push(D.g,D.broke,Mini.S.score)}}tick(8);return{bad:!Mini.S.broke,o,g:Game.save.gym}});await pic('dunk');
 }
 if(only==='climb'){
 await step('wall',async()=>{const ok=await visit('climb');return{bad:!ok,s:Quests.by.climb.spot}});await pic('climb0');
 await p.evaluate(()=>{const s=Quests.by.climb.spot,a=s.a;Object.assign(Game.P,{x:s.x+Math.sin(a)*14,z:s.z+Math.cos(a)*14,yaw:a,pitch:.2});tick(4)});await pic('climb1');
 await step('play',async()=>{const q=Quests.by.climb;await Quests.go('climb');tick(4);E();await rest(30);const c=card();click('Play')||click('Start')||click('Let');const k0=Mini.S?.h;for(let i=0;i<300;i++)tick(1);for(let k=0;k<5;k++){Inp.t.add('w');for(let i=0;i<30;i++)tick(1)}return{c,score:Mini.S.score,grip:Mini.S.grip}});await pic('climb2');
 }
});
