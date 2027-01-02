/* The bars, restaurants, arcade and apartments (js/bar-rooms.js), with "python3 play.py PORT" running:
     node raw/rig/bar-rooms.cjs PORT rooms|doors|tasks [ale,ralphs,dal,velvet,pulse,manayunk] [PICTURE FOLDER]
   rooms: walks every room from its door in 10 cm steps on both floors, and says which E can't be reached.
   doors: goes to each door in the city, in with a press of E, out again, with pictures of the front.
   tasks: does each task with E, and checks the pay, that it pays once, the keepsakes and a reload.
   The places are independent, so they can run at once. */
const [,,port=8172,what='rooms',which='ale,ralphs,dal,velvet,pulse,manayunk',shots]=process.argv;
const CAM={ale:[[0,1.7,-.9,0,-.05],[-1.8,1.7,-11.4,2.7,-.08],[4.2,1.7,-1.1,.5,-.05],[1.2,5.6,-10.9,2.9,-.1],[-3,5.6,-10.8,-2.5,-.1]],
 ralphs:[[0,1.7,-.8,0,-.06],[.6,1.7,-17.2,2.95,-.08],[1.6,1.7,-18.9,.5,-.1],[1.9,5.4,-10.9,2.75,-.12],[-.3,1.7,-9.4,-.1,-.05]],
 dal:[[.9,1.7,-.8,.2,-.08],[1.2,1.7,-9.6,2.6,-.1],[-.3,1.7,-6.6,1.1,-.12]],
 velvet:[[0,1.75,-1,0,-.02],[5,1.75,-8,.5,0],[0,2.5,-14.6,3.14,-.08],[-3,1.7,-9,1.1,-.05]],
 pulse:[[0,1.7,-.9,0,-.03],[1.5,1.6,-9.8,.25,-.02],[-3.4,1.7,-9,3.6,-.08]],
 manayunk:[[0,1.7,-.9,0,-.06],[-1.2,1.7,-9.6,.2,-.1],[1.5,5.25,-9.9,.8,-.1],[1.5,5.25,-5.4,.75,-.12],[1.6,5.25,-4.4,2.4,-.1]]};
require('./page.cjs')(port,shots,async({p,step})=>{
 if(what==='rooms')for(const id of which.split(',')){
  await step(id,async id=>{
   await Indoors.begin(id);
   tick(2);const P=Game.P,S=.3,at=[P.x,P.y,P.z,P.yaw],key=(x,y,z)=>Math.round(x/S)+','+Math.round(z/S)+','+Math.round(y*1.1),seen=new Map([[key(...at),at]]),q=[at];
   while(q.length&&seen.size<16000){const [a,b,c]=q.pop();for(const [dx,dz] of[[S,0],[-S,0],[0,S],[0,-S]]){P.x=a;P.y=b;P.z=c;for(let i=0;i<3;i++)Rebuild.move(dx/3,dz/3);if(Math.hypot(P.x-a,P.z-c)<.12)continue;const k=key(P.x,P.y,P.z);if(!seen.has(k)){const v=[P.x,P.y,P.z];seen.set(k,v);q.push(v)}}}
   const L=[...seen.values()],miss=Inn.th.filter(t=>!L.some(([x,y,z])=>Math.abs(y-IY-t.y)<1.2&&Math.hypot(x-t.x,z-t.z)<t.r-.15)).map(t=>(typeof t.t==='function'?t.t():t.t)+'@'+(t.x-IX).toFixed(1)+','+t.z.toFixed(1)),
    out=L.filter(([x,y,z])=>z>1||Math.abs(x-IX)>9||z<-28).length;let tri=0,calls=0;Inn.G.traverse(m=>{if(m.isMesh){calls++;tri+=(m.geometry.index?.count||0)/3}});
   [P.x,P.y,P.z]=at;return {cells:seen.size,up:L.filter(c=>c[1]-IY>3).length,uses:Inn.th.length,miss,out,tri,calls,bad:miss.length||out?1:0}},id);
  if(shots)for(const [i,c] of CAM[id].entries()){await p.evaluate(c=>{if(typeof Me!=='undefined'&&Me.G)Me.G.visible=false;window.cam0??=Hero.camera;Hero.camera=()=>{W.cam.position.set(IX+c[0],IY+c[1],c[2]);W.cam.rotation.set(c[4],c[3],0,'YXZ');W.cam.fov=75;W.cam.updateProjectionMatrix();W.cam.updateMatrixWorld()};document.body.classList.add('bare');tick(2);window.renderFrame=draws;tick(1);window.renderFrame=()=>{}},c);await p.screenshot({path:`${shots}/${id}-${i}.png`})}
  await p.evaluate(()=>{if(window.cam0)Hero.camera=cam0;if(SideRoom.on)SideRoom.drop();tick(1)})
 }
 if(what==='doors')for(const id of which.split(',')){await step('door '+id,async id=>{const k='in-'+id,q=Quests.by[k],t=Date.now();let ok=false;while(!q.g&&Date.now()-t<50000){if(!ok&&!Rebuild.loading)ok=await Quests.go(k);if(Hud.paused)document.getElementById('pause').close();tick(4);await rest(15)}if(!q.g)return{bad:1,ok,spot:q.spot};
  const s=q.spot,P=Game.P;window.look=(r,a,h=0)=>{const x=s.x+Math.sin(s.a+a)*r,z=s.z+Math.cos(s.a+a)*r,o=Rebuild.land(x,s.y+1,z);if(o){P.x=o.x;P.z=o.z;P.y=o.y;Rebuild.level=o.level}P.yaw=Math.atan2(P.x-s.x,P.z-s.z);P.pitch=h;return[P.x-s.x,P.y-s.y,P.z-s.z].map(v=>+v.toFixed(1))};
  for(let i=0;i<30;i++){tick(2);await rest(15)}const sp=look(1.4,0);tick(8);return{act:document.querySelector('#act').textContent,near:Quests.near?.id,sp,street:Rebuild.nearestStreet(s.x,s.z)[0],road:Walkways.road(s.x,s.z)}},id);
  if(shots)for(const [n,r,a,h] of[['out-a',7,.35,.12],['out-b',4,-.5,.1]]){await p.evaluate(([r,a,h])=>{look(r,a,h);if(typeof Me!=='undefined'&&Me.G)Me.G.visible=false;tick(6);window.renderFrame=draws;tick(2);window.renderFrame=()=>{}},[r,a,h]);await p.screenshot({path:`${shots}/${id}-${n}.png`})}
  await p.evaluate(()=>{look(1.4,0);tick(8)});await p.keyboard.press('e');
  await step('in/out '+id,async id=>{const t=Date.now();while(!SideRoom.on&&Date.now()-t<15000){tick(3);await rest(30)}if(!SideRoom.on)return{bad:1};for(let i=0;i<20;i++){tick(3);await rest(20)}const inn=Inn.k;Indoors.leave(0);while(SideRoom.on&&Date.now()-t<25000){tick(3);await rest(30)}for(let i=0;i<20;i++){tick(3);await rest(20)}const s=Quests.by['in-'+id].spot,P=Game.P,d=Math.hypot(P.x-s.x,P.z-s.z);return{inn,d:+d.toFixed(1),y:+(P.y-s.y).toFixed(2),on:SideRoom.on,bad:inn!==id||d>6||SideRoom.on?1:0}},id)}
 if(what==='tasks'){
 await p.evaluate(()=>{
  // Stand at something in the room and press E on it.
  window.use=async w=>{const t=Inn.th.find(t=>!t.off?.()&&(typeof t.t==='function'?t.t():t.t).startsWith(w));if(!t)return 'no '+w;const P=Game.P;Object.assign(P,{x:t.x,z:t.z,y:IY+(t.y||0)});tick(8);if(!document.body.innerText.includes(w))return 'no prompt '+w;E();await rest(20);tick(2);return 1};
  window.game=async n=>{const m=document.querySelector('#mgo');if(!m)return 'no game';m.click();tick(100);if(!Mini.cur)return 'not started';Mini.S.score=n;Mini.finish();await rest(20);document.querySelector('#mok').click();await rest(20);tick(4);return 1}});
 const T={
  ale:async()=>{const c=Ride.cash,o=[await use('Talk'),await game(5)];return[...o,Ride.cash-c,SideGames.stars('alequiz')]},
  ralphs:async()=>{Ride.earn(200,'',true);const c=Ride.cash,o=[];for(const w of['Roasted','Sausage','Cannoli']){o.push(await use('Sit down'),click(w));tick(2)}await rest(1700);tick(4);return[...o,Ride.cash-c]},
  dal:async()=>{Ride.earn(100,'',true);let c=Ride.cash;const o=[await use('Next!'),click('Could I see')];o.push(Ride.cash-c,await use('Next!'),click('Whiz wit'),Ride.cash-c);c=Ride.cash;o.push(await use('Next!'),click('Whiz wit'),Ride.cash-c);await use('Work the window');o.push(await game(99));return o},
  velvet:async()=>{const c=Ride.cash,o=[];for(let i=0;i<3;i++){const n=Inn.task.replace(/<[^>]+>/g,'').split(' ').pop();o.push(await use('Set lights to '+n))}return[...o,Ride.cash-c]},
  pulse:async()=>{const c=Ride.cash,o=[];for(const n of['Last','Over','After'])o.push(await use('Play '+n),await game(100));return[...o,Ride.cash-c,SideGames.cleared()]},
  manayunk:async()=>{const c=Ride.cash;return[await use('Pick up'),await use('Leave the parcel'),Ride.cash-c]}
 };
 for(const id of which.split(',')){
  await p.evaluate(async id=>{await Indoors.begin(id);tick(3)},id);
  await step('task '+id,T[id]);
 }
  await step('kept',()=>{SideRoom.drop();tick(300);Ride.store();const r=JSON.parse(localStorage[CityScale.save+'-ride']).save;return{done:Object.entries(r.s85.inn).filter(([,q])=>q.sig).map(q=>q[0]),keep:r.finds.keep,side:r.side,said:said.filter(t=>/\$|token|keepsake/i.test(t))}})
 }
});
