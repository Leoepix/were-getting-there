/* XP, levels, the five gun skills and the skill map, with "python3 play.py PORT"
   running:
     node raw/rig/skills.cjs [PORT] [rules|perks|map|dev]
   rules: XP, levels, buying and refunding, saving. perks: every gun perk
   against the practice targets. map: the screen with real keys and clicks.
   dev: the buttons in dev mode, undone or kept on leaving. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [,,port=8172,part]=process.argv;
const open=async(b,stop,size={width:320,height:200},c)=>{
 const p=await (c||b).newPage({viewport:size});p.errors=[];p.on('pageerror',e=>p.errors.push(e.stack));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
 await p.goto(`http://127.0.0.1:${port}/?noparks&start=clarion`);await p.waitForFunction(()=>Game.mode==='street'&&document.querySelector('#report'),null,{timeout:100000});
 if(stop)await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const P=Game.P;let ms=1e6;Math.random=()=>.5; // no spread
GunPerks.clock(ms);
  window.step=(n=1,dt=1/30,f=0,run=0)=>{for(let i=0;i<n;i++){GunPerks.clock(ms+=dt*1000);Hero.begin();Hero.walk(dt,f,0,run);Hero.end();Guns.update(dt,true);Hero.camera(dt);Guns.show(dt)}};
  window.face=(m,h=1.25,n=12)=>{for(let i=0;i<n;i++){const c=W.cam.position,x=m.x-c.x,z=m.z-c.z;P.yaw=Math.atan2(-x,-z);P.pitch=Math.atan2(m.y+h-c.y,Math.hypot(x,z));step()}};
  window.click=()=>{Guns.press('fire');step();Guns.press('fire',false)};
  window.log=[];for(const k of['shot','hit','down'])Guns.on(k,e=>log.push({k,...e}));
  /* Fresh perks and somebody `far` metres down the street, first person. */
  window.scene=(w,perks,far=8,hp=1e5)=>{
   Skills.clear("",1);for(const s of Skills.S)if(s.on)Skills.set(s.id,100);while(Skills.points()<60)Skills.gift(10);
   for(const a of perks)if(!Skills.buy(...a))throw Error('could not buy '+a);
   Game.save.chase=false;Guns.equip('hands');step(2);Guns.equip(w);Game.cd=0;Arms.rl=0;Game.save.mag[w]=GUN[w].mag;
   Guns.clear();Guns.targets();const [q,armed,runner]=Guns.marks;if(!runner)throw Error('no room');
   for(const m of[armed,runner]){m.x+=100;m.run=null;m.m.position.x=m.x}
   place(q,far);q.hp=q.max=hp;q.i=0;log.length=0;face(q);step(8);return q};
  window.place=(q,far,side=0)=>{const a=window.street??=P.yaw;q.x=P.x-Math.sin(a)*far+Math.cos(a)*side;q.z=P.z-Math.cos(a)*far-Math.sin(a)*side;q.y=Rebuild.footing(q.x,q.z,P.y+1,4)?.y??P.y;q.m.position.set(q.x,q.y,q.z)};
  window.hits=()=>log.filter(e=>e.k==='hit').map(e=>e.damage);
 });
 return p
};
const near=(a,b,m,by=.02)=>assert.ok(Math.abs(a-b)<=Math.abs(b)*by+1e-6,`${m}: ${a} instead of ${b}`);

async function rules(b){
 const c=await b.newContext(),p=await open(b,true,undefined,c),o=await p.evaluate(()=>{
  const o={},kill=(q,part='chest',d=8)=>{Skills.hit(q,'hg',q.hp);Skills.down(q,{skill:'hg',part,distance:d})},foe=(l=1,more={})=>({level:l,hp:50,max:50,...more});
  o.start=[Skills.me(),Skills.level('hg'),Skills.points(),Skills.picks()];
  // One plain kill at level 1 is 11 XP, a headshot 13.75, split by damage.
  let a=[];Skills.on('gain',e=>a.push([e.skill,e.xp]));const sum=k=>a.filter(e=>!k||e[0]===k).reduce((n,e)=>n+e[1],0),worth=f=>{a=[];f();return sum()};
  o.plain=worth(()=>kill(foe()));o.head=worth(()=>kill(foe(),'head'));
  a=[];{const q=foe();Skills.hit(q,'ri',20);Skills.hit(q,'sm',30);Skills.down(q,{skill:'sm',part:'chest',distance:9})}o.split=[sum('ri'),sum('sm')];
  o.high=worth(()=>kill(foe(4)));o.cap=worth(()=>kill(foe(9,{unaware:1}),'head'));o.bystander=worth(()=>kill(foe(0)));o.again=worth(()=>kill(foe(1,{worth:.5})));o.shut=worth(()=>Skills.gain('kn',50));
  o.police=worth(()=>{kill(foe(5,{cop:1}));kill(foe(5,{heavy:1}))});o.drill=worth(()=>kill(foe(1,{drill:true})));Skills.set('sm',20);o.done=worth(()=>{const q=foe(1,{drill:true});Skills.hit(q,'sm',50);Skills.down(q,{skill:'sm',part:'head',distance:8})});Skills.set('sm',10);
  // Practice from 10 to where it stops, in kills.
  o.practice=0;const had=Game.save.levels.xp;while(Skills.level('ri')<Skills.DRILL){const q=foe(1,{drill:true});Skills.hit(q,'ri',50);Skills.down(q,{skill:'ri',part:'chest',distance:8});o.practice++}Skills.set('ri',10);Game.save.levels.xp=had;
  // 800 plain kills against enemies of about level 30 finish a skill.
  let n=0,x=0;for(let i=10;i<100;i++)x+=Skills.cost(i);o.kills=x/40;
  // Skills feed the level: 11 to 17 is 98 XP, 18 makes 116 and level 2.
  o.level=[];for(let i=Skills.level('hg');i<18;i++){Skills.gain('hg',Skills.cost(Skills.level('hg'))*(1-Skills.part('hg')));o.level.push([Skills.level('hg'),Skills.me()])}
  o.points=[Skills.points(),Skills.picks()];o.xp=Game.save.levels.xp;
  // Locks.
  o.locks=[Skills.lock('hg',0,2),Skills.lock('hg',1,1),Skills.lock('hg',3,1),Skills.lock('kn',0,1),Skills.lock('t',0,2),Skills.lock('t',0,0)];
  o.buy=[Skills.buy('hg',0,1),Skills.buy('ri',0,1),Skills.points(),Skills.buy('sm',0,1)];
  Skills.set('hg',45);Skills.gift(4);o.chain=[Skills.buy('hg',1,2),Skills.buy('hg',1,1),Skills.buy('hg',1,2),Skills.has('hg',1,2)];
  o.refund=[Skills.refund('hg',0,1),Skills.has('hg',1,1),Skills.points()];
  o.pick=[Skills.pick('stamina'),Skills.pick('health'),Hero.stat('health'),Skills.pick('pockets')];
  Hero.hurt(5);o.fight=[Skills.fighting(),Skills.buy('hg',0,1),Skills.refund('hg',0,1)];
  Skills.set('sh',100);o.retire=[Skills.power('sh'),Skills.retire('hg'),Skills.lock('sh',0,1)];
  // Somebody else puts an older save back, as dev mode does.
  const old=JSON.parse(JSON.stringify(Game.save.skills));Skills.set('hg',80);Game.save.skills={...old,lv:{...old.lv,hg:'x'}};Skills.update();o.undone=[Skills.level('hg'),Skills.level('sh')];Skills.set('hg',45);Skills.gain('hg',5);
  Skills.store();return o});
 assert.deepEqual(p.errors,[]);console.log('rules',JSON.stringify(o));
 assert.deepEqual(o.start,[1,10,0,0]);near(o.plain,11,'plain');near(o.head,13.75,'head');near(o.split[0],4.4,'split');near(o.split[1],6.6,'split');near(o.high,14*1.3,'above you');near(o.cap,19*2.5,'most');assert.equal(o.bystander,0);near(o.again,5.5,'again');assert.equal(o.shut,0);assert.equal(o.police,0);near(o.drill,11/4,'practice');assert.equal(o.done,0);assert.ok(o.practice>150&&o.practice<250,'practice to 20');
 near(o.kills,800,'kills to 100',.01);assert.deepEqual(o.level.at(-1),[18,2]);assert.equal(o.xp,116);assert.deepEqual(o.points,[1,1]);
 assert.deepEqual(o.locks,['Needs 30','Needs 20','Needs 100','Not open yet','Needs SMGs 50','Not open yet']);assert.deepEqual(o.buy,[true,false,0,false]);assert.deepEqual(o.chain,[false,true,true,true]);assert.deepEqual(o.refund,[true,false,5]);
 assert.deepEqual(o.pick,[false,true,105,false]);assert.deepEqual(o.fight,[true,true,false]);near(o.retire[0],1.45,'power at 100');assert.equal(o.retire[1],false);assert.deepEqual(o.undone,[10,100]);
 await p.close();const r=await open(b,true,undefined,c),s=await r.evaluate(()=>[Skills.level('hg'),Skills.level('sh'),Skills.has('hg',0,1),Hero.stat('health'),Game.save.hp,Skills.me(),Math.round(Skills.part('hg')*Skills.cost(45))]);
 assert.deepEqual(s,[45,100,true,105,100,2,5],'saved');console.log('saved',s.join());await c.close()
}

async function perks(b){
 const p=await open(b,true),o=await p.evaluate(()=>{
  const o={},A=[['hg',0,1]],R=[['ri',0,1]],M=[['sm',0,1]],V=[['he',0,1]],G=[['sh',0,1]],P=Game.P,S=Game.save,line=(k,b,n)=>[...Array(n)].map((_,i)=>[k,b,i+1]),one=()=>{log.length=0;click();return hits().reduce((a,b)=>a+b,0)};
  const base=(k,w,far,hp)=>{const q=scene(w,[[k,0,1]],far,hp);return q};
  // Handguns
  let q=scene('pistol',[]);o.level=one();q=base('hg','pistol');o.rank=one();step(10);face(q,1.67);o.head=one();
  q=scene('pistol',[...A,...line('hg',1,1)]);face(q,1.67);o.deadEye=one();
  q=scene('pistol',[...A,...line('hg',1,3)]);S.mag.pistol=1;o.lastRound=one();
  q=scene('pistol',[...A,...line('hg',1,2)]);q.armed=true;const g=new T3.Group();q.gun=g;Guns.marks[0].m.add(g);face(q,1.2);{const i=[-1,1].map(s=>{const a=q.a;return{x:q.x+Math.cos(a)*.27*s,y:q.y,z:q.z-Math.sin(a)*.27*s}});face(i[0],1.2);one()}o.arm=[log[1]?.part||log[0]?.part,q.gun===null];
  q.run={x:q.x,z:q.z,c:1,s:0,lo:0,hi:0,u:0,k:1};q.gun=null;step(12);{const s=.095,a=q.a;face({x:q.x+Math.cos(a)*s,y:q.y,z:q.z-Math.sin(a)*s},.6);one()}o.leg=[log.find(e=>e.k==='hit')?.part,q.flat,q.up];step(110);o.legUp=[q.up,q.flat];
  q=scene('barrett',[...A,...line('hg',2,1)]);one();Guns.equip('pistol');const m=S.mag.pistol;click();o.quickDraw=m-S.mag.pistol;
  q=scene('pistol',[...A,...line('hg',2,2)]);o.reload=[GUN.pistol.rl,GUN.ak47.rl];S.mag.pistol=3;Arms.reload('pistol');step(10,1/30,1,1);o.runLoad=Math.hypot(P.kx,P.kz);Arms.rl=0;P.kx=P.kz=0;
  q=scene('revolver',[...A,...line('hg',2,3)]);Guns.press('fire');let n=0;while(S.mag.revolver&&n<90){step();n++}Guns.press('fire',false);o.fan=n/30;
  q=scene('pistol',[...A,...line('hg',1,3),['hg',3,1]],8,20);S.mag.pistol=5;face(q,1.67);one();o.bully=[q.hp<=0,S.mag.pistol,GunPerks.state.double];
  // Rifles
  q=base('ri','ak47',15);o.rifle=one();const r=[];for(const far of[15,40,75]){q=scene('barrett',[...R,...line('ri',1,2)],far);face(q,1.2);r.push(one())}o.longBlock=r;
  q=scene('ak47',[...R,...line('ri',1,3)]);const z=Guns.marks[1];place(z,11);z.hp=z.max=1e5;face(q);one();o.through=new Set(log.filter(e=>e.k==='hit').map(e=>e.target.i)).size;
  scene('ak47',R);const kick=GUN.ak47.kick;scene('ak47',[...R,...line('ri',2,1)]);o.kick=GUN.ak47.kick/kick;
  q=scene('sar',[...R,...line('ri',2,2)],10);face({x:q.x+.7,y:q.y,z:q.z},1.3);one();o.duck=[log.some(e=>e.k==='hit'),q.duck>0];
  q=scene('ak47',[...R,...line('ri',2,3)],15);step(70);o.overwatch=one();
  q=scene('barrett',[...R,...line('ri',2,3),['ri',3,1]],50,20);face(q);one();o.seat=[q.hp<=0,GunPerks.state.double];
  q=scene('ak47',[...R,...line('ri',1,1)]);Guns.press('aim');step(10);dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'}));step(20);o.breath=[GunPerks.state.time];step(60);o.breath.push(GunPerks.state.holding);dispatchEvent(new KeyboardEvent('keyup',{code:'ShiftLeft'}));Guns.press('aim',false);step(30);o.breath.push(GunPerks.state.time);
  // SMGs
  q=scene('mp5',[...M,...line('sm',1,3)],5);o.mag=[S.mag.mp5,GUN.smg.mag];face(q,.9);Guns.press('fire');step(60);Guns.press('fire',false);o.express=[GunPerks.state.streak,GUN.mp5.rate/Guns.BASE.mp5.rate,GUN.mp5.sp/Guns.BASE.mp5.sp];
  const jog=(w,...a)=>{scene(w,a);Guns.press('fire');step(20,1/30,1,1);const v=Math.hypot(P.kx,P.kz);Guns.press('fire',false);P.kx=P.kz=0;return v};const home=[P.x,P.y,P.z];o.run=[jog('mp5',...M)];Object.assign(P,{x:home[0],y:home[1],z:home[2]});o.run.push(jog('mp5',...M,['sm',2,1]));Object.assign(P,{x:home[0],y:home[1],z:home[2]});step(3);
  q=scene('mp5',[...M,...line('sm',2,2)]);S.mag.mp5=2;Hero.dodge(0,1);o.roll=S.mag.mp5;step(40);Object.assign(P,{x:home[0],y:home[1],z:home[2]});step(3);
  q=scene('mp5',[...M,...line('sm',2,3)],6);{const y=P.yaw;P.yaw+=1.25;P.pitch=0;step(4);o.bounce=0;for(let i=0;i<8;i++){step(4);one();o.bounce+=hits().length?1:0}P.yaw=y}
  q=scene('smg',[...M,...line('sm',1,3),['sm',3,1]],3);let c=0;Guns.press('fire');while(!GunPerks.state.rush&&c++<400){face(q,1.2,1);if(Arms.rl>0){step(3)}}const had=S.mag.smg;for(let i=0;i<20;i++)face(q,1.2,1);Guns.press('fire',false);o.rush=[GunPerks.state.rush,c/30,had-S.mag.smg];
  // Heavy
  q=scene('rocket',[...V,...line('he',1,3)]);o.tubes=S.mag.rocket;const far=[];for(const k of[0,1]){q=scene('rocket',k?[...V,...line('he',1,2)]:V,10);const t=Guns.marks[1];t.hp=t.max=1e6;place(t,10,9.5);log.length=0;Guns.blast({p:V3(q.x,q.y+.5,q.z),R:7.5,dmg:260,w:'rocket'});far.push(log.filter(e=>e.k==='hit').length);S.hp=100;Guns.blast({p:V3(P.x+3,P.y+.5,P.z),R:4,dmg:100,w:'rocket',child:1});far.push(100-S.hp);S.hp=100;step(60)}o.blast=far;Object.assign(P,{x:home[0],y:home[1],z:home[2]});step(20);
  q=scene('flamer',[...V,...line('he',2,3)],4);{const t=Guns.marks[1];place(t,4.9,1);t.hp=t.max=1e5;face(q);const d=Math.hypot(q.x-P.x,q.z-P.z);Guns.press('fire');step(15);Guns.press('fire',false);o.fire=[!!q.burn,0,Math.hypot(q.x-P.x,q.z-P.z)-d,GUN.flamer.r];step(75);o.fire[1]=log.some(e=>e.target===t&&e.part==='chest');o.fire.push(!!q.burn);step(100);o.fire.push(!!q.burn)}
  q=scene('flare',[...V,...line('he',2,2)],12);click();step(30);o.flare=[q.blind>0,q.seen>0];
  q=scene('rocket',[...V,...line('he',2,3),['he',3,1]],25);{const f=Boom.show;o.july=0;Boom.show=function(){o.july++;return f.apply(this,arguments)};click();step(120);Boom.show=f}
  // Shotguns
  q=base('sh','shotgun',3);o.near=one()/log.filter(e=>e.k==='hit').length;q=scene('shotgun',[...G,...line('sh',1,1)],3);o.pointBlank=one()/log.filter(e=>e.k==='hit').length;
  q=scene('shotgun',[...G,...line('sh',1,2)],4);one();o.stoop=[q.flat,log.filter(e=>e.k==='hit').length];step(100);o.stoop.push(q.up);
  q=scene('twin',[...G,...line('sh',1,3)],3);one();o.both=[S.mag.twin,log.filter(e=>e.k==='hit').length,q.flat];step(12);o.both.push(q.body?.P[0].y-q.y);
  q=scene('shotgun',[...G,...line('sh',2,1)]);S.mag.shotgun=0;Arms.reload('shotgun');step(29);o.shell=[S.mag.shotgun];log.length=0;click();o.shell.push(log.some(e=>e.k==='shot'),S.mag.shotgun);
  o.choke=[(scene('shotgun',[...G,...line('sh',2,2)]),GUN.shotgun.sp/Guns.BASE.shotgun.sp),GUN.shotgun.r/Guns.BASE.shotgun.r];
  q=scene('shotgun',[...G,...line('sh',2,3)],20);const shot=GUN.shotgun.n2;Skills.slug=true;one();o.slug=[shot,GUN.shotgun.n2,hits().length,hits()[0]];Skills.slug=false;o.slug.push(GUN.shotgun.n2,GUN.shotgun.d);
  q=scene('shotgun',[...G,...line('sh',2,3),['sh',3,1]],3,20);S.mag.shotgun=2;one();o.party=[q.hp<=0,S.mag.shotgun,Hero.bonus.hurt];step(140);o.party.push(Hero.bonus.hurt);
  // Transfer
  q=scene('mp5',[...M,...V,['t',0,2]]);S.mag.mp5=3;one();o.stand=!!q.burn;
  Skills.clear();return o});
 console.log('perks',JSON.stringify(o));assert.deepEqual(p.errors,[]);
 near(o.level,17*1.45,'level 100');near(o.rank,17*1.45*1.15,'rank 1');near(o.head,o.rank*1.8,'head');near(o.deadEye,o.head*1.25,'Dead Eye');near(o.lastRound,o.rank*3,'Last Round');
 assert.match(o.arm[0],/Arm/);assert.ok(o.arm[1],'arm shot disarms');assert.match(o.leg[0],/Leg/);assert.deepEqual(o.leg.slice(1),[true,false],'leg shot drops a runner');assert.deepEqual(o.legUp,[true,false]);assert.equal(o.quickDraw,1);near(o.reload[0],1.05*.65,'Speedloader');near(o.reload[1],1.9,'only handguns');assert.ok(o.runLoad>7);assert.ok(o.fan<1);assert.deepEqual(o.bully,[true,12,'hg']);
 near(o.rifle,31*1.45*1.15,'rifle');near(o.longBlock[1]/o.longBlock[0],1.2,'Long Block at 40 m',.03);near(o.longBlock[2]/o.longBlock[0],1.4,'Long Block at 75 m',.03);assert.equal(o.through,2);near(o.kick,.65,'Tame the Kick');assert.deepEqual(o.duck,[false,true]);near(o.overwatch,o.rifle*1.25,'Overwatch');assert.deepEqual(o.seat,[true,'ri']);assert.ok(o.breath[0]<.5&&!o.breath[1]&&o.breath[2]>.9);
 assert.deepEqual(o.mag,[42,45]);assert.ok(o.express[0]>15&&o.express[1]<.78&&o.express[2]<.4);assert.ok(o.run[0]<5.6&&o.run[1]>7);assert.equal(o.roll,17);assert.ok(o.bounce>=4,'Off the Wall');assert.equal(o.rush[0],true);assert.ok(o.rush[2]<=0);
 assert.equal(o.tubes,2);assert.ok(o.blast[2]>o.blast[0],'Wide Load');near(o.blast[3],o.blast[1]*.4,'Blast Shield',.05);assert.ok(o.fire[0]&&o.fire[1]&&o.fire[2]>.3&&o.fire[4]&&!o.fire[5]);near(o.fire[3],13.5,'Full Pressure');assert.deepEqual(o.flare,[true,true]);assert.ok(o.july===5,'Fourth of July');
 near(o.pointBlank/o.near,1.4,'Point Blank',.12);assert.deepEqual([o.stoop[0],o.stoop[2]],[true,true]);assert.ok(o.stoop[1]>=5);assert.equal(o.both[0],0);assert.ok(o.both[1]>10&&o.both[2]&&o.both[3]>1.1);assert.ok(o.shell[0]===0&&o.shell[1]&&o.shell[2]>=1);near(o.choke[0],.7,'Tight Choke');near(o.choke[1],1.3,'Tight Choke');assert.equal(o.slug[0],8);assert.equal(o.slug[1],undefined);assert.equal(o.slug[2],1);assert.deepEqual(o.slug.slice(4),[8,11]);assert.deepEqual(o.party,[true,3,.6,1]);assert.ok(o.stand,'Fireworks Stand');
 await p.close()
}

async function screen(b){
 const p=await open(b,false,{width:1280,height:720}),up=v=>p.waitForFunction(v=>document.querySelector('#skill-map').open===v,v);
 await p.evaluate(()=>{Skills.set('hg',40);Skills.gift(3)});
 // The first press takes the mouse; the map must let go of it.
 await p.keyboard.press('w');await p.waitForTimeout(400);await p.keyboard.press('k');await up(true);await p.waitForFunction(()=>!document.pointerLockElement);
 const buy=n=>p.locator('#skill-map .stop',{has:p.getByRole('heading',{name:n,exact:true})}).getByRole('button');
 await buy('Steady Hands').click();await buy('Dead Eye').click();assert.equal(await p.evaluate(()=>Skills.has('hg',1,1)&&Skills.points()),1);
 assert.equal(await buy('Last Round').isDisabled(),true);await buy('Dead Eye').click();assert.equal(await p.evaluate(()=>Skills.points()),2);
 await p.locator('#skill-map svg .st[data-i="3"][data-s="1-2"]').click();assert.match(await p.locator('#skill-map h3').innerText(),/Rifles 10/);assert.match(await p.locator('#skill-map .sel h4').innerText(),/Long Block/);
 await p.locator('#skill-map .names button').first().focus();await p.keyboard.press('ArrowDown');assert.match(await p.locator('#skill-map .soon').innerText(),/Opens with/);
 const x=await p.evaluate(()=>Game.P.x+Game.P.z);await p.keyboard.press('k');await up(false);assert.equal(await p.evaluate(()=>Game.P.x+Game.P.z),x,'no walking while it is open');
 await p.locator('#navigator button',{hasText:'Skills'}).click({force:true}).catch(()=>{});
 if(!await p.evaluate(()=>document.querySelector('#skill-map').open)){await p.keyboard.press('k')}await up(true);await p.keyboard.press('Escape');await up(false);
 // R still reports when the map is shut, and K stays out of the note.
 await p.keyboard.press('r');await p.waitForFunction(()=>document.querySelector('#report').open);await p.keyboard.type('kk');assert.equal(await p.evaluate(()=>document.querySelector('#skill-map').open),false);
 assert.deepEqual(p.errors,[]);console.log('map passed');await p.close()
}
async function dev(b){
 const p=await open(b,false,{width:1280,height:720}),btn=n=>p.locator('#devp').getByRole('button',{name:n,exact:true}),now=()=>p.evaluate(()=>[Skills.level('hg'),Skills.points(),JSON.parse(localStorage.getItem(CityScale.save+'-skills'))?.skills.lv.hg??10]);
 const cheat=async()=>{await p.keyboard.press('Backquote');await p.keyboard.press('t');await p.locator('#devp nav button').filter({hasText:'You'}).click();await btn('Gun skills to 70').click();await btn('+20 perk points').click();assert.deepEqual(await now(),[70,20,10])};
 await cheat();await btn('Undo changes').click();await btn('Skill map (K)').click();await p.waitForFunction(()=>document.querySelector('#skill-map').open);await p.keyboard.press('k');
 await p.keyboard.press('Backquote');await p.waitForFunction(()=>Skills.level('hg')===10);await p.waitForTimeout(900);assert.deepEqual(await now(),[10,0,10]);
 await cheat();await btn('Keep them').click();await p.keyboard.press('Backquote');await p.waitForFunction(()=>localStorage.getItem(CityScale.save+'-skills')?.includes('70'));assert.deepEqual(await now(),[70,20,70]);
 assert.deepEqual(p.errors,[]);console.log('dev passed');await p.close()
}
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),all={rules,perks,map:screen,dev};
 try{const r=await Promise.allSettled((part?[part]:Object.keys(all)).map(k=>all[k](b)));for(const q of r)if(q.reason){console.error(q.reason);process.exitCode=1}if(!process.exitCode)console.log('Skills passed')}
 finally{await b.close()}
})();
