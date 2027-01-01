/* clinic-escorts.js: volunteer escorts at two made-up clinics on the 1:1 map. The words, people,
   pay and rules are the first game's (streetlife.js); the fronts stand on real walls. Three
   patients come up the block. Walk each to the door, and stand between them and whoever shouts.

   Not the walk-in clinics inside the pharmacies (sick-city.js). Both names are invented.
   In a clinic's own space u runs along its wall and v out to the street.
   Saved in Game.save.escort {best: {id: of three}, walked}. See docs/crime-work.md. */
'use strict';
const Escorts=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,XP={first:60,again:15},SEE=120,GONE=150,gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const SITES={
  callowhill:{n:'Callowhill Women’s Health',hood:'Callowhill',x:591.93,z:-1019.87,a:3.0918,c:'#c9b9a4'},
  spruce:{n:'Spruce Hill Family Clinic',hood:'Spruce Hill',x:-4295.97,z:-65.73,a:2.9863,c:'#a8705a'}
 };
 const SIGNS=['CHOOSE LIFE','PRAY WITH US','LET US HELP','LIFE IS SACRED','THERE IS HOPE','STOP ABORTION'],LINE=['We’re praying for you!','You don’t have to do this!','Please, just take a pamphlet!','Talk to us first!','There are other options!','Shame!'];
 Ride.FIELDS.escort=v=>({best:Object.fromEntries(Object.keys(SITES).filter(k=>v?.best?.[k]>=1).map(k=>[k,Math.min(3,Math.round(v.best[k]))])),walked:Number.isFinite(v?.walked)?clamp(Math.round(v.walked),0,1e6):0});
 const open=()=>W.day>.27&&W.day<.8,at=(C,u,v)=>L2W({x:C.x,z:C.z,ry:C.a},u,v),local=(C,A)=>{const dx=A.x-C.x,dz=A.z-C.z,c=Math.cos(C.a),s=Math.sin(C.a);return{u:dx*c-dz*s,v:dx*s+dz*c}};
 let job=null;
 /* ---- the front ---- */
 function front(C,o){
  const G=new T3.Group(),g=new GB(),z=.14;
  g.bx(0,-.7,.06,9.4,5.1,.16,C.c);g.bx(0,4.4,.14,9.7,.24,.32,'#5a564e');g.bx(0,-.7,.16,9.5,1.3,.08,'#6d6a62');g.bx(0,-.6,z+.06,2,3.3,.1,'#dfe6e8');g.box(0,1.4,z+.13,1.7,2.4,.03,'#5f8790',{glow:.25});g.box(0,1.4,z+.16,.06,2.4,.02,'#dfe6e8');
  for(const x of[-3.2,3.2]){g.box(x,1.75,z+.04,2.5,1.9,.08,'#e8e2d6');g.box(x,1.75,z+.09,2.3,1.7,.03,'#8fb0b4',{glow:.3})}
  g.box(0,2.95,z+.6,3,.14,1.2,'#2f7f86');for(const x of[-1.35,1.35])g.cyl(x,-.2,z+1.05,.05,3.1,'#c9ced4');
  // The line protesters stay behind, on the sidewalk as it slopes.
  for(const x of[-2.6,2.6])for(let i=0;i<5;i++){const v=1.5+i*.45,p=at(C,x,v),y=K.ground(p.x,p.z,o.y);if(y!==null)g.box(x,y-o.y+.005,v,.12,.012,.45,'#f0c02a')}
  G.add(g.mesh());const s=panel(signTex(C.n.toUpperCase(),{bg:'#2f7f86',ink:'#fff',center:true,w:1024,h:112}),7.2,.8,.7);s.position.set(0,3.75,z+.08);G.add(s);
  const t=panel(signTex('ESCORTS WELCOME YOU',{bg:'#f4f1ea',ink:'#b03a78',center:true,w:512,h:96}),1.9,.36,.5);t.position.set(3.2,.62,z+.12);G.add(t);Gfx.adopt(G);return G
 }
 /* ---- people ---- */
 function folk(o){const w=whois({plain:1,...o}),m=kitFriend({h:w.h||1,w,look:o.look,hand:o.hand});m.name='Clinic';m.userData.walk(0);W.scene.add(m);return m}
 function step(A,x,z,sp,dt,stop=.2){
  const dx=x-A.x,dz=z-A.z,d=Math.hypot(dx,dz);let v=0;
  if(d>stop){const q={x:A.x+dx/d*Math.min(sp*dt,d),z:A.z+dz/d*Math.min(sp*dt,d),y:A.y+.6};collide(q,.3);v=Math.hypot(q.x-A.x,q.z-A.z)/Math.max(dt,.001);A.x=q.x;A.z=q.z;A.a+=angDiff(A.a,Math.atan2(dx,dz))*Math.min(1,dt*8)}
  A.v=damp(A.v||0,v,8,dt);return d
 }
 function pose(A,dt,face){
  if(face)A.a+=angDiff(A.a,Math.atan2(face.x-A.x,face.z-A.z))*Math.min(1,dt*5);const y=K.ground(A.x,A.z,A.y);if(y!==null)A.y=dt?damp(A.y,y,14,dt):y;
  A.m.position.set(A.x,A.y+.03,A.z);A.m.rotation.y=A.a;A.m.userData.walk(clamp((A.v||0)/3.2,0,1.5))
 }
 const shout=(A,t,c)=>{if(gap(A,P)<26)Game.popW(V3(A.x,A.y+2.15,A.z),t,c)};
 function make(C){
  C.ppl=[];const y=Quests.by['clinic-'+C.id].spot.y,add=(kind,u,v,o)=>{const p=at(C,u,v),A={kind,x:p.x,z:p.z,hx:p.x,hz:p.z,y,a:C.a,v:0,m:folk(o),t:rnd(0,6)};pose(A,0);C.ppl.push(A);return A};
  [[-4.2,2.1],[-5.3,1.7],[-6.5,2.2],[4.1,2.1],[5.2,1.7],[6.6,2.2]].forEach(([u,v],i)=>{
   const A=add('protest',u,v,{seed:700+i*23+C.id.length,hand:g=>{if(i%3!==1)g.rod(V3(.27,.8,.1),V3(.27,2,.1),.018,'#a8845a')}});A.bold=i%2===0;
   if(i%3!==1){const s=panel(signTex(SIGNS[i],{bg:'#f6f3ea',ink:i%2?'#1f3a6b':'#8a1f2a',center:true,w:256,h:160}),.8,.5,.25,{double:true});s.position.set(.27,2.2,.1);A.m.add(s)}});
  const vest=g=>{g.box(0,1.2,.128,.3,.44,.012,'#e84a9a');g.box(0,1.2,-.13,.3,.44,.012,'#e84a9a');g.box(0,1.24,.137,.22,.06,.006,'#fff')};
  [[-1.75,1.5],[1.8,1.4]].forEach(([u,v],i)=>add('escort',u,v,{seed:820+i*17,body:i?'m':'f',look:vest}))
 }
 function drop(C){for(const A of C.ppl||[])disposeTree(A.m);C.ppl=null}
 /* ---- escorting ---- */
 function ask(C){
  if(Miss.busy())return;if(!open()){UI.toast(C.n,'Closed until the morning. The escorts are here from half past six.',3.4);return}
  const n=S().escort.walked;K.card(`<h2>${esc(C.n)}</h2><p class="lead">Volunteer escorts · ${esc(C.hood)}</p><p>Three patients are on their way. Meet each one down the block and walk them to the door.</p><p><b>Stay beside them.</b> When somebody comes up to shout, put yourself in between. If their nerve runs out, they go home.</p><p class="dim">Escorts don’t argue, don’t touch anybody, and don’t ask why a patient is here.${n?` You’ve walked ${n} people in.`:''}</p>`,[['Put on the vest',()=>start(C)],['Not now']],true)
 }
 function start(C){
  if(!StarMissions.may())return;if(Driver.on)Driver.leave();job={C,n:0,won:0,A:null};const J=job;
  StarMissions.begin({n:'Clinic escort',color:'#ff7ab8',txt:'',upd:dt=>{if(Police.n){Miss.fail('The police are on the block now. Nobody’s walking through that.');return false}if(Driver.on||gap(P,C)>95){Miss.fail('You left the block.');return false}return walk(J,dt)},fail:w=>UI.toast('Escort shift over',(w||'')+' Come back any time.',4)},()=>{if(J.A)disposeTree(J.A.m);job=null});next(J)
 }
 function next(J){
  const C=J.C,y=Quests.by['clinic-'+C.id].spot?.y??P.y;if(J.A){disposeTree(J.A.m);J.A=null}if(J.n>=3){finish(J);return}J.n++;J.in=0;const k=J.n%2?1:-1;let q=null;
  for(const e of[k,-k])for(let u=27;u>=11&&!q;u-=2)for(const v of[1.9,2.7]){const p=at(C,e*u,v),h=K.ground(p.x,p.z,y);if(h===null||Math.abs(h-y)>2||Walkways.road(p.x,p.z)||collide({x:p.x,y:h+.6,z:p.z},.45))continue;q={...p,y:h};break}
  if(!q){const p=at(C,k*9,2);q={...p,y}}
  const A=J.A={x:q.x,z:q.z,y:q.y,a:C.a,v:0,nerve:100,with:0,m:folk({seed:Math.random()*1e5|0,body:pick(['f','f','f','h'])})};pose(A,0);
  StarMissions.go({n:'Patient',txt:`Patient ${J.n} of 3: go meet them`,x:q.x,z:q.z,r:2.6,on:1,quiet:J.n>1,fn:()=>{if(job!==J)return;A.with=1;UI.say('Patient',pick(['Oh, thank God. I saw the signs and almost turned around.','Are you the escort? Okay. Okay. Let’s go.','Can we just… talk about anything else?']));const p=at(C,0,1.2);Quests.errand={id:'errand',kind:'star',n:'The clinic door',x:p.x,z:p.z}}})
 }
 function walk(J,dt){
  const A=J.A,M=Miss.on,C=J.C;if(!A||!M||!(dt>0))return;if(!A.with){pose(A,dt,P);return}const door=at(C,0,.75),dd=gap(A,door);
  if(J.in){step(A,door.x,door.z,1.9,dt,.3);pose(A,dt);J.in+=dt;if(J.in>1.6||dd<.5){J.won++;S().escort.walked++;Snd.play('good');UI.toast('They’re in',J.n<3?'Next one’s coming up the block.':'That’s everybody.',2.4);next(J);if(Miss.on!==M)return false}return}
  const L=gap(A,P);if(L>1.3&&L<16)step(A,P.x,P.z,A.nerve<35?1.7:2.5,dt,1.2);else A.v=damp(A.v,0,8,dt);pose(A,dt,L<1.4?door:null);let push=0;
  for(const q of C.ppl||[])if(q.kind==='protest'&&gap(q,A)<=3.4){const a=Math.atan2(q.x-A.x,q.z-A.z),b=Math.atan2(P.x-A.x,P.z-A.z);if(!(L<2.1&&Math.abs(angDiff(a,b))<1.05))push++}
  A.nerve=clamp(A.nerve+(push?-push*8:L<4?5:-2)*dt,0,100);M.bar=A.nerve/100;M.txt=push?'Get between them':L>6?'Stay close to them':`Patient ${J.n} of 3: to the door`;
  if(A.nerve<=0){UI.say('Patient','I can’t. Not today. I’m sorry.');UI.toast('They went home','It happens. Next one’s on the way.',3);next(J);return Miss.on===M?undefined:false}if(dd<2.6){J.in=.01;M.bar=null}
 }
 function finish(J){
  const n=J.won,C=J.C,E=S().escort,first=!E.best[C.id];Miss.end();
  if(n){E.best[C.id]=Math.max(E.best[C.id]||0,n);Snd.play('win');Ride.earn(n*20+(first?40:0),'Somebody left the escorts an envelope');Skills.award(first?XP.first:XP.again);Game.heal(20,true)}
  UI.toast(`${n} of 3 walked in`,n===3?'“You’re good at this. Tomorrow, same time?”':'Every one of them counts.',5);Ride.store()
 }
 /* ---- every frame ---- */
 function update(dt){
  for(const id in SITES){
   const C=SITES[id],q=Quests.by['clinic-'+id],d=gap(C,P),on=!Depths.on&&q.g&&(open()||job?.C===C);if(C.ppl&&(d>GONE||!on))drop(C);else if(!C.ppl&&on&&d<SEE)make(C);if(!C.ppl||!(dt>0))continue;
   const J=job?.C===C&&job.A?job:null,pt=J?.A;
   for(const A of C.ppl){
    A.t-=dt;let face=P;
    if(A.kind==='protest'){
     if(pt)face=pt;
     // The bold ones walk up to a patient. Nobody crosses the painted line at the door.
     if(pt&&A.bold&&gap(pt,C)<24&&!J.in){const L=gap(A,pt);if(L>1.5&&!(Math.abs(local(C,A).u)<3&&L<3))step(A,pt.x,pt.z,1.55,dt,1.4);else A.v=damp(A.v,0,8,dt)}
     else if(Math.hypot(A.x-A.hx,A.z-A.hz)>.4)step(A,A.hx,A.hz,1.5,dt);else A.v=damp(A.v,0,8,dt);
     if(A.t<0){A.t=rnd(6,16);if(pt&&!J.in||d<14&&Math.random()<.4)shout(A,pick(LINE),'#f0dcb0')}
    }
    pose(A,dt,A.v>.3?null:d<30?face:null)
   }
  }
 }
 function init(){
  S().escort=Ride.FIELDS.escort(S().escort);
  for(const id in SITES){
   const C=SITES[id];C.id=id;const best=()=>S().escort.best[id]||0;
   Quests.add({id:'clinic-'+id,kind:'job',n:C.n,area:C.hood,say:'',plain:1,act:'Volunteer as an escort',x:C.x,z:C.z,over:()=>best()>=3,hint:()=>`${best()?best()+' of 3 walked in · ':''}${open()?'Walk patients past the protesters':'Open from morning to evening'}`,run:()=>ask(C),
    find(){let y=-1e9;for(const u of[-4,0,4]){const p=at(C,u,1);if(!K.loaded(p.x,p.z))return null;const h=Rebuild.surface(p.x,p.z);if(Number.isFinite(h))y=Math.max(y,h)}return y>-1e8?{x:C.x,y,z:C.z,a:C.a}:null},
    build:q=>({m:[front(C,q.spot)],cols:[[0,.1,4.7,.15],[-1.35,1.19,.08,.08],[1.35,1.19,.08,.08]].map(([u,v,w,d])=>{const p=at(C,u,v);return{x:p.x,z:p.z,w,d,a:C.a,y:0}})})})
  }
  DevUI.add('you',function(){return this.h('Clinic escorts',`${S().escort.walked} walked in`)+this.seg([...Object.values(SITES).map(C=>this.b(esc(C.n),async()=>{if(Miss.on)Miss.fail('Stopped from dev mode.');this.close();if(!open())W.day=.45;if(await Quests.go('clinic-'+C.id))start(C)})),this.b('Forget them',()=>{S().escort={best:{},walked:0}})])})
 }
 return{init,update,start,open,at,local,SITES,get job(){return job}}
})();
SideStories.parts.push(Escorts);
