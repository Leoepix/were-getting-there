/* star-missions.js: the four musician missions on the 1:1 map. The people, words, games,
   prizes and the raid's rooms are the first game's (crew.js, headliners.js). Here is
   what needs real streets: where everybody stands, the rides, the chase and the drives.

   Dream Run        Meek Mill, 33rd Street: lead the pack, chase the flatbed up Broad, play the hill
   Two Rooms        Lil Uzi Vert and Kur, Ridge Avenue: four sounds, a beat, a drive, a show
   Wheels Up        Juice WRLD, the airport: two bags, a talk beside the jet, the walk back
   The Storage Job  Ally Lotti, South Jersey: three jobs, a raid in Harrowgate, the drive home

   All four are fictional cameos and every card says so.
   Saved in Game.save.ms {meek, uzi, juice, lotti: how far, 9 is done; snd, beat, bits, paid}
   and Game.save.under, the color under your cars. See docs/side-stories.md. */
'use strict';
const StarMissions=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,at=q=>CityScale.project(q[0],q[1]),dist=(x,z)=>Math.hypot(x-P.x,z-P.z),XP={meek:400,uzi:400,juice:350,lotti:450};
 const whole=(v,a,b)=>Number.isFinite(v)?Math.round(clamp(v,a,b)):0;
 Object.assign(Ride.FIELDS,{
  ms:v=>{const o={};for(const k of['meek','uzi','juice','lotti'])o[k]=whole(v?.[k],0,9);o.snd=Array.isArray(v?.snd)?[...new Set(v.snd)].filter(i=>Number.isInteger(i)&&i>=0&&i<4):[];if(Array.isArray(v?.beat)&&v.beat.length===4)o.beat=v.beat.map(n=>whole(n,0,65535));o.bits=whole(v?.bits,0,7);o.paid=v?.paid?1:0;return o},
  under:v=>/^#[0-9a-f]{6}$/i.test(v)?v:null});
 const st=(id,v)=>{if(v!==undefined){S().ms[id]=v;Ride.store()}return S().ms[id]||0};Stars.st=st;Stars.place=()=>{};
 const quiet=(who,w)=>UI.toast(who,w,5);
 /* ---- what stands still for a story: {x, z, ry, mesh(), cols} drawn while you are near ---- */
 const props=new Map();
 function prop(k,o){unprop(k);props.set(k,{far:260,...o,g:null,c:[]})}
 function unprop(k){const o=props.get(k);if(o){away(o);props.delete(k)}}
 function away(o){if(o.g)disposeTree(o.g);o.g=null;for(const c of o.c)rmCol(c);o.c=[]}
 function stream(){for(const o of props.values()){const d=dist(o.x,o.z);if(o.g){if(d>o.far*1.2)away(o);continue}if(d>o.far)continue;const y=o.y??K.ground(o.x,o.z);if(y===null)continue;
  o.g=o.mesh();o.g.position.set(o.x,y,o.z);o.g.rotation.y=o.ry||0;o.g.name='Story';W.scene.add(o.g);for(const [u,v,w,d2,h=4] of o.cols||[]){const p=L2W(o,u,v),c=addCol(p.x,p.z,w,d2,o.ry||0,'place');c.y0=y-1;c.y1=y+h;o.c.push(c)}}}
 /* ---- streets ---- */
 const lines=new Map(),named=re=>{let l=lines.get(re.source);if(!l)lines.set(re.source,l=Geography.graph.street.filter(e=>re.test(e[1])).map(e=>e[6]));return l};
 /* The point of the named street nearest to x, z, and which way the street runs there. */
 function onto(re,x,z){let b=null,l=1e9;for(const p of named(re))for(let i=1;i<p.length;i++){const [ax,az]=p[i-1],dx=p[i][0]-ax,dz=p[i][1]-az,u=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)),X=ax+dx*u,Z=az+dz*u,d=Math.hypot(X-x,Z-z);if(d<l){l=d;b={x:X,z:Z,a:Math.atan2(dx,dz)}}}return b}
 /* A line to drive along it from one point to another. */
 function route(re,A,B){
  const L=Math.hypot(B[0]-A[0],B[1]-A[1]),p=[];for(let i=0,n=Math.ceil(L/25);i<=n;i++){const q=onto(re,lerp(A[0],B[0],i/n),lerp(A[1],B[1],i/n)),o=p.at(-1);if(q&&(!o||Math.hypot(q.x-o.x,q.z-o.z)>8))p.push(q)}
  const R=p.concat(p.slice(0,-1).reverse()),c=[0];for(let i=1;i<R.length;i++)c.push(c[i-1]+Math.hypot(R[i].x-R[i-1].x,R[i].z-R[i-1].z));
  return{c,len:c.at(-1),p:R,
   at(s,off=0){s=clamp(s,0,this.len-.01);let i=1;while(c[i]<s)i++;const A=R[i-1],B=R[i],t=(s-c[i-1])/(c[i]-c[i-1]||1),a=Math.atan2(B.x-A.x,B.z-A.z);return{x:lerp(A.x,B.x,t)-Math.cos(a)*off,z:lerp(A.z,B.z,t)+Math.sin(a)*off,a}},
   near(x,z,s0){let b=s0,l=1e9;for(let i=1;i<R.length;i++){if(c[i]<s0-250||c[i-1]>s0+400)continue;const A=R[i-1],dx=R[i].x-A.x,dz=R[i].z-A.z,u=clamp(((x-A.x)*dx+(z-A.z)*dz)/(dx*dx+dz*dz||1)),d=Math.hypot(A.x+dx*u-x,A.z+dz*u-z);if(d<l){l=d;b=c[i-1]+u*(c[i]-c[i-1])}}return b}}
 }
 /* ---- a ride on loan ---- */
 let loan=null,keep=null;
 function lend(mot,col,x,z,yaw){
  back();if(Driver.on)Driver.leave()||Driver.leave(false);keep=[Driver.last];const v=Driver.spawn(mot,{x,z,yaw,col})||Driver.call(mot,col);if(!v){UI.toast('No room for it here','Try again in a moment.',3);return null}
  v.test=1;loan=v;Driver.enter(v);return v
 }
 function back(){const v=loan;if(!v)return;loan=null;if(Driver.cars.includes(v)){if(Driver.on===v)Driver.leave()||Driver.leave(false);Driver.remove(v)}if(keep)Driver.last=keep[0]}
 const kerb=(x,z)=>{const n=Rebuild.nearestStreet(x,z),h=n[3]||0,s=(x-n[1])*Math.cos(h)-(z-n[2])*Math.sin(h)>0?1:-1;return{x:n[1]+Math.cos(h)*1.9*s,z:n[2]-Math.sin(h)*1.9*s,yaw:s>0?h:h+Math.PI}};
 /* ---- one job at a time, and the beam ---- */
 const may=()=>{if(Miss.busy()||UI.fading)return false;if(K.fight||Events.fight||Events.mission||Combat.on||Story.frozen()){UI.toast('One thing at a time','Finish what is going on here first.',2.6);return false}if(!K.onStreet())return false;if(Police.n){UI.toast('Not with company','Lose the police first.',2.4);return false}return true};
 const begin=(M,off)=>Miss.start({...M,off:()=>{Quests.errand=null;off?.()}});
 function follow(m,n){Quests.errand={id:'errand',kind:'star',n,get x(){return m.x},get z(){return m.z},get y(){return m.y??undefined}}}
 function go(o){Miss.go({r:4,...o});const m=Marks.a.find(m=>m.tag==='miss');if(!m)return null;if(o.on)m.snap='ground';follow(m,o.n||o.txt);return m}
 const done=(id,cash,why)=>{const first=st(id)<9;st(id,9);if(S().track===id)S().track=null;if(first){Ride.earn(cash,why,true);Skills.award(XP[id]);Game.awardPrint?.()}Ride.store();return first};
 const got=(title,html,note,ok)=>K.card(`<h2>${title}</h2>${html}${note}`,[[ok]],true);

 /* ================ Dream Run ================ */
 const HILL=at([39.9958,-75.1882]),BROAD=/^N BROAD ST$/;
 const pack=[];let trail=[];
 const packOff=()=>{for(const r of pack)disposeTree(r.m);pack.length=0;trail=[]};
 function packOn(n){packOff();for(let i=0;i<n;i++){const m=rider(300+i*17,['#c8202a','#1677b8','#ffd23f','#5cffb0'][i%4],i?undefined:{skin:'#6f4630',shirt:'#f2f0ea'});m.name='The pack';W.scene.add(m);pack.push({m,x:P.x,z:P.z+3+i*3,y:P.y,a:0})}}
 function packMove(dt){
  if(!pack.length)return;const o=trail[0];if(!o||Math.hypot(o.x-P.x,o.z-P.z)>1.4){trail.unshift({x:P.x,z:P.z});if(trail.length>60)trail.pop()}
  const h=Driver.on?.h||0,t=U.time.value;pack.forEach((r,i)=>{
   const T=trail[Math.min(trail.length-1,5+i*3)];if(!T)return;const s=(i%2?1:-1)*1.1,x=T.x+Math.cos(h)*s,z=T.z-Math.sin(h)*s,d=Math.hypot(x-r.x,z-r.z);
   if(d>70){r.x=x;r.z=z}else if(d>.3){const v=Math.min(48,d*3.2);r.a+=angDiff(r.a,Math.atan2(x-r.x,z-r.z))*Math.min(1,dt*6);r.x+=(x-r.x)/d*Math.min(d,v*dt);r.z+=(z-r.z)/d*Math.min(d,v*dt);r.w=Math.max(0,Math.sin(t*.8+i*2.1)-.7)*1.6}
   const y=K.ground(r.x,r.z,r.y);r.m.visible=y!==null;if(y!==null)r.y=d>70?y:damp(r.y,y,14,dt);r.m.position.set(r.x,r.y+.05+(r.w||0)*.3,r.z);r.m.rotation.set(r.w||0,r.a+Math.PI,0,'YXZ')})
 }
 let amount=null;const calm=k=>{if(amount===null&&k){amount=Traffic.amount;Traffic.amount=amount*.35}else if(!k&&amount!==null){Traffic.amount=amount;amount=null}};
 const meek={
  talk(){
   const s=st('meek');
   if(s>=9)return Talk.run('meek',pick(['There he go! …Or she! There THEY go! You know what I mean. The rider!','Every kid on this block got a bike now. You did that. We did that.','You ever need the pack, get on two wheels. They’ll hear you.']),null,[['Run the show again',()=>meek.play()],['Ride safe',null]]);
   if(s===1)return Talk.run('meek',['We got the bikes back. Now they waiting on us up the hill, and I am NOT walking into my own show.','Same as before. You ride point. Don’t let the clock beat us.'],null,[['Let’s ride',()=>meek.rush()],['Give me a second',null]]);
   K.card(`<h2>Dream Run</h2><p class="lead">with Meek Mill · Strawberry Mansion</p><p>Tonight there’s a free show up the hill, and every kid on the block was getting a bike. Then the Tow Crew drove off with all of them.</p><p><b>Ride, chase, play.</b> Pays $1,200 and the bike you ride.</p>${CAMEO}`,[['Talk to him',()=>Talk.run('meek',['You the one been running all over the city? Good. I need somebody who knows the city.','So look. Free show tonight, right here in the neighborhood. And we got a bike for every kid that comes. Forty names on the list. Forty.','Tow Crew rolled up and took the truck. Said it was “parked wrong.” It was parked at a CHURCH.','I got one bike left and the pack’s ready. You ride point. You with me?'],null,[['Point. Got it.',()=>meek.ride()],['I need to get ready',null]])],['Not now']],true)
  },
  base(o){
   return begin({color:'#ffd23f',...o,upd:dt=>{if(Driver.on!==loan||!loan){Miss.fail('You got off the bike.');return false}if(loan.hp<40)loan.hp=40;return o.upd?.(dt)},fail:w=>{meek.stop();quiet('Dream Run: not this time',(w||'')+' Meek’s back on 33rd Street when you’re ready.')}},()=>{calm(0);o.off?.()})
  },
  stop(){packOff();back()},
  bike(){const q=Quests.by.meek.spot||{x:P.x,z:P.z},k=kerb(dist(q.x,q.z)<60?q.x:P.x,dist(q.x,q.z)<60?q.z:P.z);return lend('bandit','#e8b830',k.x,k.z,k.yaw)},
  ride(){
   if(!may()||!meek.bike())return;for(const m of[...Mates.a])Mates.drop(m.id);packOn(4);
   const pts=[[39.9925,-75.1860,/N 33RD ST/],[39.9962,-75.1790,/W LEHIGH AVE/],[39.9950,-75.1700,/W LEHIGH AVE/],[39.9935,-75.1620,/W LEHIGH AVE/],[39.9925,-75.1545,BROAD]].map(l=>onto(l[2],...at(l)));let i=0;
   meek.base({n:'Dream Run: roll out',t:200,late:'The truck’s long gone.'});
   const next=()=>{const v=pts[i];go({txt:`Lead the pack to Broad & Lehigh (${i+1} of ${pts.length})`,n:'Broad & Lehigh, '+(i+1)+' of '+pts.length,x:v.x,z:v.z,r:16,on:1,quiet:i>0,fn:()=>{Snd.play('coin');if(++i<pts.length)next();else meek.chase()}})};
   next();UI.say('Meek Mill','Stay on the gas! They behind you, they not gonna drop you!')
  },
  /* Up North Broad to Olney and back down. Stay close and the bikes come off one by one. */
  chase(){
   const was=Miss.on;Miss.on=null;Marks.clear('miss');was?.off?.();
   const R=route(BROAD,at([39.9925,-75.1545]),at([40.0290,-75.1465])),m=flatbed(),junk=[];let s=R.near(P.x,P.z,60)+70,v=14,a=R.at(s).a,y=P.y,got_=0,pull=0,next=5,me=s-70,X=0,Z=0;m.name='The flatbed';W.scene.add(m);calm(1);
   const put=dt=>{const q=R.at(s,3.2);a+=angDiff(a,q.a)*(dt?Math.min(1,dt*4):1);const h=K.ground(q.x,q.z,y);X=q.x;Z=q.z;if(h!==null)y=dt?damp(y,h,10,dt):h;m.visible=h!==null;m.position.set(X,y+.05,Z);m.rotation.y=a+Math.PI};put(0);meek.truck=()=>({x:X,z:Z,s,got:got_});
   meek.base({n:'Dream Run: the flatbed',t:210,late:'They made it to the yard.',txt:'Ride right behind the truck to pull a bike off',off:()=>{meek.truck=null;disposeTree(m);for(const h of junk)disposeTree(h.m)},upd:dt=>{
    if(!(dt>0))return;const M=Miss.on,d=dist(X,Z);me=R.near(P.x,P.z,me);const lead=s-me;
    if(s>R.len-20){s=20;a=R.at(s).a;me=20}v=damp(v,clamp(20+(lead<32?3:0)-Math.max(0,lead-45)*.2,8.5,24),1.2,dt);s+=v*dt;put(dt);
    if(d<15){pull+=dt/3.2;if(pull>=1){pull=0;m.userData.b[got_++].visible=false;Snd.play('win');UI.toast(`Bike ${got_} of 4`,pick(['The pack grabbed it!','It’s rolling! They got it!','Clean pull!']),1.8);if(got_>=4){st('meek',1);meek.won();return false}}}
    else pull=Math.max(0,pull-dt*.12);
    M.bar=pull;M.txt=d<15?`Pulling… bike ${got_+1} of 4`:`Get closer (${d.toFixed(0)} m away) · ${got_} of 4`;
    if((next-=dt)<0&&d<70){next=rnd(2.4,4.2)-got_*.3;const g=new GB();if(Math.random()<.6){g.bx(0,0,0,.7,.08,.7,'#e85a12');g.cone(0,.06,0,.3,.95,'#ff6a14');g.cyl(0,.4,0,.2,.14,'#fdfaf2')}else{g.bx(0,0,0,1,.9,1,'#a8845a');g.box(0,.92,0,.2,.02,1,'#d8c090')}const q=g.mesh();q.name='Off the truck';W.scene.add(q);junk.push({m:q,x:X-Math.sin(a)*4,z:Z-Math.cos(a)*4,vx:rnd(-2.5,2.5),y:y+1,vy:3,t:9})}
    for(const h of[...junk]){h.t-=dt;h.vy-=Phys.g*dt;h.y+=h.vy*dt;const f=K.ground(h.x,h.z,h.y)??h.y;if(h.y<f){h.y=f;h.vy=0;h.vx*=.9}h.x+=Math.cos(a)*h.vx*dt;h.z-=Math.sin(a)*h.vx*dt;h.m.position.set(h.x,h.y,h.z);if(loan&&dist(h.x,h.z)<1.2&&Math.abs(h.y-P.y)<1.5){loan.rd.vx*=.4;loan.rd.vz*=.4;Game.shake(.4);Snd.play('hit');h.t=-1}if(h.t<0){disposeTree(h.m);junk.splice(junk.indexOf(h),1)}}
   }});
   Miss.on.T=210;follow({get x(){return X},get z(){return Z},get y(){return y}},'The flatbed');UI.say('Meek Mill','That’s them! Red truck! Get up on it and we’ll pull ’em off the back!')
  },
  won(){Miss.end();UI.say('Meek Mill','That’s all of ’em! That’s ALL of ’em! …What time is it? We gotta GO.');meek.rush()},
  rush(){
   if(!loan){if(!may()||!meek.bike())return}if(!pack.length)packOn(4);const k=dist(...HILL);
   meek.base({n:'Dream Run: doors at eight',late:'Doors closed.'});go({txt:'Get the pack to the stage on the hill',n:'The stage on the hill',x:HILL[0],z:HILL[1],r:12,time:Math.round(k/13+50),fn:()=>{Miss.end();packOff();back();Talk.run('meek',['Look at this. LOOK at this. They all still here.','I do the words. You do the lights, the drums, the crowd, all of it. You keep it moving, I’ll keep it honest.'],()=>meek.play())}})
  },
  play(){
   if(MiniHost.on)return;Mini.run('dream','The stage on the hill',n=>{
    if(!n){if(n===0)quiet('They want one more','Talk to Meek on 33rd Street to run it back.');return}
    if(st('meek')>=9)return;S().items.pack=1;const g=Motor.give('bandit','#e8b830');S().mycar=g.id;done('meek',1200,'Dream Run');Snd.play('crowd');
    got('Dream Run','<p class="perk"><b>+$1,200</b> · <b>the gold Bandit</b> is yours (C brings it) · <b>The pack:</b> ride any motorbike and they’ll ride with you.</p><p>Forty names on the list. Forty bikes. The last kid rode home doing a wheelie, badly, with everybody cheering.</p>',CAMEO,'Ride on')
   })
  }
 };

 /* ================ Two Rooms ================ */
 const PIER=at([39.9528,-75.1390]);let duo=null;
 const rooms={
  talk(){
   const s=st('uzi');
   if(s>=9){const id=pick(['kur','uzi']);return Talk.run(id,id==='kur'?pick(['Still got that beat in my head. That’s how you know.','People think the hook’s the hard part. It’s the space around it.','Wrote two pages last night. Kept one line. Good night.']):pick(['That show was PURPLE. You get it? It sounded purple. You get it.','I put the trolley gong on EVERYTHING now. I put it on my ringtone.','Your car’s glowing. Good. More things should.']),null,[['Play the show again',()=>rooms.play()],['Later',null]])}
   if(s===1)return Talk.run('kur',['You got all four. Come in, come in. Watch the cable. Watch the other cable.'],()=>ROOMS.lab());
   if(s===2)return Talk.run('uzi',['The beat’s DONE and the power’s OUT. Somebody dug up the whole street!','There’s a stage under the bridge with its own generator. My car’s right there. You’re driving. I drive too fast and Kur keeps his eyes closed.'],null,[['Keys',()=>rooms.drive()],['One minute',null]]);
   K.card(`<h2>Two Rooms</h2><p class="lead">with Lil Uzi Vert and Kur · Francisville</p><p>One studio, two rooms, two completely different ideas about the same song. They need somebody to go get the sound of the city, and then somebody to referee.</p><p><b>Record, build a beat, drive, perform.</b> Pays $1,500 and something for your car.</p>${CAMEO}`,[['Go in',()=>Talk.run('kur',['I’m Kur. That’s Uzi. We’ve been on one song for nine hours.','I want it to sound like walking home. Just the block, no extra. Leave some room for a person to talk.'],()=>Talk.run('uzi',['And I want it to sound like the block got ABDUCTED. By something FRIENDLY.','We’re both right! That’s the problem!'],()=>Talk.run('kur',['We don’t want drum packs. We want the city. The El, a trolley, that echo off the big stone wall in Fairmount, rain on something tin.','Take the recorder. Stand still when it’s listening. It hears EVERYTHING.'],null,[['I’m listening',()=>rooms.hunt()],['Later',null]])))],['Not now']],true)
  },
  hunt(){
   if(!may())return;const ms=S().ms;let rec=0,last=null,marks=[];
   const left=()=>SMP.map((q,i)=>i).filter(i=>!ms.snd.includes(i));
   const set=()=>{
    Marks.clear('miss');const L=left();if(!L.length){Miss.end();st('uzi',1);Snd.play('win');UI.toast('All four','Take them back to the studio in Francisville.',4);S().track='uzi';return}
    marks=L.map(i=>{const [x,z]=at(ROOMS.SP[i]);return Object.assign(Marks.add(x,z,{tag:'miss',color:'#b48aff',r:0}),{i})});const n=marks.reduce((a,b)=>dist(a.x,a.z)<dist(b.x,b.z)?a:b);follow(n,SMP[n.i][0])
   };
   begin({n:'Two Rooms: four sounds',color:'#b48aff',txt:'Go to a beam, get out, and stand still',fail:()=>quiet('Tape stopped','What you recorded is safe. Talk to Kur or Uzi to keep going.'),upd:dt=>{
    if(!(dt>0))return;const M=Miss.on,v=last?Math.hypot(P.x-last[0],P.z-last[1])/dt:0,m=marks.find(m=>dist(m.x,m.z)<5);last=[P.x,P.z];
    if(!m||Driver.on||K.fight){rec=0;M.bar=null;M.txt=m&&Driver.on?'Get out. The engine’s on the tape.':`Go to a beam, get out, and stand still (${4-left().length} of 4)`;return}
    if(v>.5){if(rec>.15){Snd.play('bad');UI.toast('It heard your shoes','Stand still.',1.4)}rec=0}else{const b=rec;rec+=dt/4.5;if(Math.floor(rec*6)!==Math.floor(b*6))playSmp(m.i)}
    M.bar=rec;M.txt='● '+SMP[m.i][0];if(rec>=1){rec=0;ms.snd.push(m.i);Ride.store();Snd.play('good');UI.toast('Got it: '+SMP[m.i][0],pick(['Clean take.','You can hear a guy yell “yo” at the end. Keep it.','That’s the one.']),2.6);set();if(!Miss.on)return false}
   }});set()
  },
  /* Two people in the car who want opposite things. */
  drive(){
   if(!may())return;const q=Quests.by.uzi.spot,k=kerb(q.x,q.z),v=lend('comet','#8a3af0',k.x,k.z,k.yaw);if(!v)return;const d=onto(/COLUMBUS BL|DELAWARE AVE/,...PIER)||{x:PIER[0],z:PIER[1]};duo.forEach(m=>m.visible=false);rooms.out=1;
   let fast=.7,soft=.8,say=3,hp=v.hp;const end=()=>{rooms.out=0;duo?.forEach(m=>m.visible=true)};
   begin({n:'Two Rooms: door to door',late:'The generator ran dry.',color:'#b48aff',fail:w=>{back();quiet('Two Rooms: not this time',(w||'')+' They’re back at the studio.')},upd:dt=>{
    if(Driver.on!==v){Miss.fail('You left them in the car.');return false}if(!(dt>0))return;const s=Math.abs(v.v);fast=clamp(fast+(s>17?.06:s>9?-.015:-.04)*dt,0,1);
    if(v.hp<hp-.5){soft-=.14+(hp-v.hp)*.008;UI.say('Kur',pick(['Easy. EASY.','I had a rhyme for “alive” and now I need it.','That was a mailbox. That was somebody’s MAILBOX.']))}hp=v.hp=Math.max(v.hp,50);
    soft=clamp(soft+(Math.abs(v.rd.ay||0)>6.5&&s>13?-.08:.022)*dt,0,1);const bar=n=>'▮'.repeat(Math.ceil(n*8)).padEnd(8,'▯');Miss.on.txt=`Uzi wants speed ${bar(fast)} · Kur wants smooth ${bar(soft)}`;
    if((say-=dt)<0){say=rnd(9,14);if(fast<.4)UI.say('Lil Uzi Vert',pick(['We got passed by a SCOOTER.','Is it in park? Are we in PARK?']));else if(soft<.45)UI.say('Kur',pick(['I’m writing my will in this notebook.','Smooth is fast. Look it up.']));else UI.say(...pick([['Lil Uzi Vert','This is it! This is the exact right amount of flying!'],['Kur','See, now I can write.'],['Lil Uzi Vert','Run it past the river! I like when the lights go sideways!']]))}
    if(fast<=0){Miss.fail('Uzi got out and walked. Faster, they said.');return false}if(soft<=0){Miss.fail('Kur took the bus. Calmly.');return false}
   }},end);
   go({txt:'',n:'The stage under the bridge',x:d.x,z:d.z,r:13,on:1,time:Math.round(dist(d.x,d.z)/10+50),fn:()=>{Miss.end();back();Talk.run('uzi',['It’s got its own generator! And the bridge is RIGHT THERE! It’s like the bridge came to the show!'],()=>Talk.run('kur',['Your sounds. Your beat. So you’re up there with us. Don’t rush it.'],()=>rooms.play()))}})
  },
  play(){
   if(MiniHost.on)return;Mini.run('tworooms','Under the Ben Franklin Bridge',n=>{
    if(!n){if(n===0)quiet('So close','Talk to them at the studio to run it back.');return}if(st('uzi')>=9)return;
    S().items.under=1;S().under='#b44aff';done('uzi',1500,'Two Rooms');Snd.play('crowd');
    got('Two Rooms','<p class="perk"><b>+$1,500</b> · <b>Underglow:</b> every car you own glows now. Change the color at any body shop.</p><p>Kur got his space, Uzi got their bounce, and somewhere in the middle of it you can hear the El stop at Front and Girard.</p>',CAMEO,'One more look at the bridge')
   })
  }
 };
 ROOMS.talk=()=>rooms.talk(); // the beat machine ends in a conversation
 /* The light under the cars you own. */
 const GLOW=['#b44aff','#5cd8ff','#5cffb0','#ffd23f','#ff5a3a','#ff7ad8'];let glow=null;
 function under(){
  const v=Driver.on,on=S().items.under&&v&&v.gid&&!v.K.pedal;if(!on){if(glow)glow.visible=false;return}
  if(!glow){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,4,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.45,'#fffb');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,64,64);
   glow=new T3.Mesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map:new T3.CanvasTexture(c),transparent:true,depthWrite:false,blending:T3.AdditiveBlending}));glow.name='Underglow';W.scene.add(glow)}
  const c=S().under||GLOW[0];if(glow.userData.c!==c){glow.userData.c=c;glow.material.color.set(c).multiplyScalar(1.6)}
  const z=CarCrash.size(v.K);glow.visible=true;glow.position.set(v.x,v.h0+v.lift+.11,v.z);glow.rotation.set(-Math.PI/2+(v.rd.pitch||0),v.h,0,'YXZ');glow.scale.set(z.w*4.4,z.L*2.9,1)
 }
 const recolor=()=>{const s=S(),i=GLOW.indexOf(s.under);s.under=GLOW[(i+1)%GLOW.length];Ride.store();return s.under};

 /* ================ Wheels Up ================ */
 const JET={x:-6720,z:8679,ry:.35},BAGS=[[-6813,8556],[-6744,8619]];let jet=0,mate=null,fly=null;
 const jetAt=L2W(JET,4,4.6);
 const wheels={
  /* The jet waits until he walks away from it. */
  place(){if(st('juice')<9)prop('jet',{...JET,far:420,mesh:()=>JUICE.jetMesh(),cols:[[0,0,1.2,7.4],[1.7,-3.6,.6,1.5],[-1.7,-3.6,.6,1.5]]});else unprop('jet')},
  talk(){
   if(st('juice')>=9){if(Math.random()<.5)return Talk.run('marcus',['He’s eating. He’s sleeping. He called his mom without me asking.','You did that. I don’t care what he says, YOU did that.']);return Talk.run('juice',pick([['Still here. Four days. …That’s a lot of days, actually. I counted.','I wrote something about it. It’s not sad. It’s weird, I didn’t know I could do that.'],['Marcus drives me to the meetings. He cries more than I do.','You ever need somebody to sit with you at four in the morning, you know who to call now.']]))}
   K.card(`<h2>Wheels Up</h2><p class="lead">with Juice WRLD · Philadelphia International</p><p>The jet leaves in five minutes. He’s got percs on him and more in the bags, and his road manager is scared of what happens in the air.</p><p><b>Find the bags. Get to the plane. Talk to him.</b> Pays $999.</p>${CAMEO}${HELP10}`,[['Talk to Marcus',()=>Talk.run('marcus',['You. You look like you know how to talk to people. I’ve tried. He just hugs me and says he’s fine.','There’s two bottles in the luggage. The crew left bags all over the place out here. And he’s got one on him.','Get the two in the bags first, so he’s got nothing to fall back on. Then get him off that plane. Please. He’s twenty-one.'],null,[['I’ve got him',()=>wheels.start()],['Give me a minute',null]])],['Not now']],true)
  },
  start(){
   if(!may())return;jet=1;let i=0;const bag=c=>{const g=new GB();g.box(0,0,0,.85,.45,.45,c);g.add('torusT',0,.28,0,.2,.16,.6,'#17181c');g.box(0,0,.235,.3,.08,.01,'#f4f4f0');return g.mesh()};
   begin({n:'Wheels Up',color:'#b48aff',late:'The jet’s gone, and he’s on it.',fail:w=>UI.toast('Wheels Up: not this time',(w||'')+' Marcus is still at Departures. Go back. Try again.',6)},()=>{jet=0;if(mate)disposeTree(mate.m);mate=null;Cast.rm('juice')});
   Cast.put('juice',jetAt.x,jetAt.z,JET.ry+Math.PI/2);
   const next=()=>{const [x,z]=BAGS[i];go({n:'A crew bag',txt:`Find the bags (${i+1} of 2)`,x,z,r:2.4,on:1,mesh:bag(i?'#3a2f52':'#22252c'),quiet:1,...(i?{}:{time:300}),fn:()=>{Snd.play('good');UI.toast(i?'The second bottle':'One bottle','Into the airport’s drug drop box. Gone.',2.6);if(++i<2)next();else go({n:'The jet',txt:'Get to the jet and talk to him',x:jetAt.x,z:jetAt.z,r:3.4,on:1,fn:()=>{if(Driver.on)Driver.leave();wheels.round(0,0)}})}})};
   next();UI.say('Marcus','Go, go. I’ll stall the pilot. I’ll tell him I lost a shoe.')
  },
  round(i,bad){
   const Q=JUICE.R[i],M=Miss.on;if(!M)return;if(!Q)return wheels.yes();
   Talk.run('juice',[Q[0]],null,shuffle(Q.slice(1)).map(([t,ok,r])=>[t,()=>{if(Miss.on!==M)return;Snd.play(ok?'good':'bad');const b=bad+(ok?0:1);Talk.run('juice',b>1?[r,'I gotta go. Tell Marcus I love him.']:[r],()=>{if(Miss.on!==M)return;if(b>1)Miss.fail('He got on the plane. Listening works better than telling.');else wheels.round(i+1,b)})}]))
  },
  yes(){
   Talk.run('juice',['Here. Take it. Take it before I start being smart about it.','He puts the bottle in your hand and holds on to it for a second. Then he lets go.','Walk with me? I don’t want to look back at the plane.'],()=>{
    if(!Miss.on)return;const j=Cast.get('juice'),x=j?.x??P.x+1,z=j?.z??P.z;Cast.rm('juice');const m=castMesh('juice');m.name='Juice';W.scene.add(m);mate={m,x,z,y:K.ground(x,z)??P.y,a:0,v:0,t:5,i:0};jet=2;const q=Quests.by.juice.spot;
    go({n:'Marcus',txt:'Walk him back to Marcus. Don’t leave him behind',x:q.x,z:q.z,on:1,r:3.6,time:0,fn:()=>wheels.done()});Miss.on.t=null;Miss.on.upd=wheels.walk
   })
  },
  walk(dt){
   const f=mate;if(!f||!(dt>0))return;if(Driver.on){f.m.visible=false;Object.assign(f,{x:P.x,z:P.z,y:P.y});return}
   f.m.visible=true;const dx=P.x-f.x,dz=P.z-f.z,d=Math.hypot(dx,dz);if(d>45){Miss.fail('You left him on his own out there.');return false}
   let v=0;if(d>2){const s=Math.min(d-1.8,(d>6?6.5:3.4)*dt),q={x:f.x+dx/d*s,z:f.z+dz/d*s,y:f.y+.6};collide(q,.3);v=Math.hypot(q.x-f.x,q.z-f.z)/dt;f.x=q.x;f.z=q.z}
   // Stuck behind something: he comes round it.
   f.stuck=d>7&&v<1?(f.stuck||0)+dt:0;if(f.stuck>2){const b=K.trail.at(-1);if(b){f.x=b.x;f.z=b.z;f.y=b.y}f.stuck=0}
   f.v=damp(f.v,v,8,dt);f.y=damp(f.y,K.ground(f.x,f.z,f.y)??f.y,14,dt);f.a+=angDiff(f.a,Math.atan2(dx,dz))*Math.min(1,dt*7);f.m.position.set(f.x,f.y,f.z);f.m.rotation.y=f.a;f.m.userData.walk(clamp(f.v/3.2,0,1.5));
   if((f.t-=dt)<0&&!K.open()){f.t=11;UI.say('Juice WRLD',JUICE.WALK[f.i++%JUICE.WALK.length])}
  },
  done(){
   Miss.end();S().items.nine=1;const p=props.get('jet');if(p?.g){const m=p.g;p.g=null;m.userData.stairs.visible=false;fly={m,t:0}}done('juice',999,'Marcus insisted');wheels.place();redraw('juice');Snd.play('win');
   got('The jet left without him','<p class="lead">He watched it go. Then he asked if anybody knew a good cheesesteak at this hour.</p><p>You did. You stayed till it got light.</p><p><b>+$999. 999 pendant.</b> Turn something bad into something good: once every few minutes, when your Health runs out, you get back up.</p>',CAMEO+HELP10,'Go get that cheesesteak')
  },
  off(dt){const f=fly;if(!f)return;f.t+=dt;const v=Math.min(70,f.t*f.t*1.4),p=f.m.position;p.x+=Math.sin(JET.ry)*v*dt;p.z+=Math.cos(JET.ry)*v*dt;if(f.t>4.5){p.y+=(f.t-4.5)*5*dt;f.m.rotation.set(-Math.min(.24,(f.t-4.5)*.09),JET.ry,0,'YXZ')}if(f.t>18){disposeTree(f.m);fly=null}}
 };
 let pendant=0;{const r=Hero.rescue;Hero.rescue=()=>{const t=S().stats.time||0;if(S().items.nine&&!(pendant>t&&pendant-t<400)){pendant=t+300;Snd.play('win');UI.toast('Not today','The pendant’s warm. You get back up.',3);return true}return r?.()||false}}

 /* ================ The Storage Job ================ */
 const WALL={x:5484.22,z:-4608.63,a:.5971},VAN=at([39.9215,-75.1530]),BOX_=at([39.9870,-75.1010]),pink='#ff7ab8';let taken=0,wave=0,wt=0;
 const curb=()=>{const p=L2W({...WALL,ry:WALL.a},-5,6);return kerb(p.x,p.z)};
 const bits=()=>S().ms.bits;
 const job={
  talk(){
   const s=st('lotti');if(s>=9)return Talk.run('lotti',pick([['Everything’s back on a shelf where it belongs. I labeled it. I own a label maker now.'],['Every time the Tow Crew drives past they do NOT wave. It’s beautiful.']]));if(s)return job.board();
   K.card(`<h2>The Storage Job</h2><p class="lead">with Ally Lotti · South Jersey</p><p>Somebody cleaned out her storage unit: tour clothes, notebooks, hard drives full of music. It’s sitting in a Tow Crew warehouse in Philadelphia.</p><p><b>Set up the raid. Get the boxes. Drive them home.</b> Pays $1,800 and the van.</p>${CAMEO10}`,[['Hear her out',()=>Talk.run('lotti',['So I had a storage unit. HAD. I go last week, the lock’s cut and it’s empty. Swept, even. Who SWEEPS?','Turns out the Tow Crew “repossesses” storage units now. They’ve got it all in a warehouse in Harrowgate with a very boring sign.','I called it in. I got a case number and a pamphlet. So we’re gonna go get it.','But smart. I want pictures of the place, a van nobody looks at twice, and the alarm off. Then you go in.'],null,[['Let’s set it up',()=>{st('lotti',1);job.board()}],['Let me think',null]])],['Not now']],true)
  },
  board(){
   const s=st('lotti'),b=bits(),L=LOTTI.JOBS.map(([k,n])=>[(b&k?'✓ ':'')+n,()=>k===2?job.van():k===4?job.alarm():job.point('Case the warehouse'),!!(b&k)]);if(s>=2)L.push([s>=3?'The drive home':'The raid',()=>job.point('The warehouse')]);
   K.card(`<h2>The Storage Job</h2><p class="lead">${s>=3?'The boxes are in the van. Bring them home.':s===2?'Everything’s set. The raid starts at the warehouse door.':'Three things before anybody goes in, in any order.'}</p><ul>${LOTTI.JOBS.map(([k,n,d])=>`<li><b>${n}</b>${b&k?' ✓':''}<br>${k===1?'Photograph the warehouse in Harrowgate (Y for the phone, then Camera).':d}</li>`).join('')}</ul>`,[...L,['Close']],true)
  },
  point(n){S().track='storage';Ride.store();UI.toast(n,'It’s on your map.',2.6)},
  prep(b,t,s){
   if(bits()&b)return;S().ms.bits|=b;Snd.play('win');UI.toast(t,s,4.5);
   if((bits()&7)===7&&st('lotti')<2){st('lotti',2);S().track='storage';setTimeout(()=>UI.say('Ally Lotti','That’s all three. Go to the warehouse door whenever you’re ready. I’ll be here with the garage open.'),4800)}Ride.store()
  },
  door(){
   const s=st('lotti');if(s===2)return job.raid();if(s===3)return job.drive();
   UI.say('You',s>=9?'They changed the lock. And the sign. It’s even more boring now.':bits()&1?'Two doors, one light, no plan yet. Ally has the list.':'T.C. Dry Storage. Nothing here looks dry. Ally wants a picture of it from the street.')
  },
  van(){
   if(!may())return;const k=kerb(...VAN);let v=null,out=0;
   begin({n:'The Storage Job: a van',color:pink,fail:w=>{back();quiet('No van yet',(w||'')+' Ask Ally for another go.')},upd:dt=>{if(!v)return;out=Driver.on===v?0:out+dt;if(out>25||!Driver.cars.includes(v)){Miss.fail('You left the van.');return false}}});
   prop('van',{x:k.x,z:k.z,ry:k.yaw,mesh:()=>motorMesh('hauler','#f2f1ec'),far:200,cols:[[0,0,1,2.4,2]]});
   go({n:'The van',txt:'Pick up the white van in South Philly',x:k.x,z:k.z,r:5,on:1,fn:()=>{
    unprop('van');v=lend('hauler','#f2f1ec',k.x,k.z,k.yaw);if(!v){Miss.fail();return}const c=curb();
    go({n:'The warehouse',txt:'Leave it by the warehouse, before they miss it',x:c.x,z:c.z,r:9,on:1,time:Math.round(dist(c.x,c.z)/16+60),fn:()=>{if(Driver.on!==v){Miss.fail('That’s not the van.');return}Miss.end();back();job.prep(2,'The van’s in place','Keys on the front tire, like everybody does.')}})
   }});const e=Miss.on.off;Miss.on.off=()=>{unprop('van');e()}
  },
  alarm(){
   if(!may())return;begin({n:'The Storage Job: the alarm',color:pink});
   go({n:'The junction box',txt:'Find the junction box',x:BOX_[0],z:BOX_[1],r:5,fn:()=>{Miss.end();if(Driver.on)Driver.leave();UI.say('Tow Crew','Phone company? The phone company wears a VEST.');Game.streetFight(['crewb','crewp','crewb'],{max:3,onWin:()=>{Snd.play('zap');job.prep(4,'The alarm’s dead','So is the traffic light on the corner. Sorry, corner.')}})}})
  },
  raid(){
   taken=wave=0;wt=1.6;
   SideRoom.enter({id:'lotti10',n:'T.C. Dry Storage',sub:'Harrowgate',aim:'grab the <b>boxes</b>.',key:'storage',sky:1.25,start:[0,-4.2,0],
    build:B=>LOTTI.inside(B,t=>{if(Combat.on){UI.toast('Busy right now','Deal with the Tow Crew first.',1.6);return false}taken++;Snd.play('coin');UI.toast(t,`${taken} of 4 boxes`,1.8);if(taken===4)UI.toast('That’s all of it','Out the front. The van’s at the curb.',3.4);return true},()=>{
     if(taken<4){SideRoom.leave(()=>quiet('The raid’s off','You left without the boxes. The door’s still there.'));return}if(Combat.on){UI.toast('They’re in the way','',1.4);return}st('lotti',3);SideRoom.leave(()=>job.drive())}),
    tick:job.tick,fall:()=>SideRoom.leave(()=>{S().hp=Hero.stat('health')*.6;UI.health(S().hp,Hero.stat('health'));quiet('The raid’s off','You ran out of Health. The door’s still there.')},'The floor comes up')})
  },
  tick(dt){
   UI.goal(`<b>The raid</b>: ${Combat.on?`Tow Crew in the way · ${taken} of 4 boxes`:taken<4?`Grab the boxes · ${taken} of 4`:'Out the front!'}`);
   if(Combat.on||wave>taken||wave>2||(wt-=dt)>0)return;const L=LOTTI.WAVES[wave++];wt=1.4;Snd.play('alarm');if(wave===1)UI.say('Tow Crew','We’re CLOSED! We’re— who told you about this place?');
   Combat.start(W.scene,{x0:IX-9.2,x1:IX+9.2,z0:-23.4,z1:-.8,gy:IY,street:1,spawn:()=>{for(let i=0;i<40;i++){const x=IX+rnd(-8.6,8.6),z=rnd(-22.6,-2);if(!Inn.solid(x,z,.6)&&dist(x,z)>5)return V3(x,IY,z)}return V3(IX,IY,-21)}},L,{max:4,fix:1})
  },
  drive(){
   if(!may())return;const c=curb(),q=Quests.by.lotti,o=q.spot||q,v=lend('hauler','#f2f1ec',c.x,c.z,c.yaw);if(!v)return;let out=0,t=0;
   begin({n:'The drive home',color:pink,late:'They got to the bridge before you did.',fail:w=>{back();quiet('The drive home: not this time',(w||'')+' Start again from the warehouse.')},upd:dt=>{
    if((t+=dt)>2.5&&t-dt<=2.5&&Police.on)Police.crime(2,'The Tow Crew called the cops. On YOU',true);out=Driver.on===v?0:out+dt;
    if(out>25||!Driver.cars.includes(v)){Miss.fail('You left the van, with everything in it.');return false}if(v.hp<=0){Miss.fail('The van’s done.');return false}}});
   go({n:'Ally’s garage',txt:'Drive the boxes to South Jersey',x:o.x,z:o.z,r:14,time:Math.round(dist(o.x,o.z)/13+120),fn:()=>{if(Driver.on!==v){Miss.fail('Where’s the van?');return}job.done()}});UI.say('Ally Lotti','You got it? You GOT it? Okay. Bridge. Any bridge. Go!')
  },
  done(){
   Police.clear();Miss.end();back();if(!S().ms.paid){S().ms.paid=1;Motor.give('hauler','#f2f1ec')}done('lotti',1800,'Your half');Snd.play('win');
   got('Everything’s home','<p class="lead">She goes through every box in the driveway. It’s all there. Even the label maker.</p><p>“I was gonna say I owe you, but I’m the kind of person who pays. Take the van too. It’s got a smell, but it’s yours.”</p><p class="perk"><b>+$1,800</b> and <b>the white Hauler</b>.</p>',CAMEO10,'Drive safe')
  }
 };
 /* ---- the two fronts, each on a real wall ---- */
 function studio(){
  const G=new T3.Group(),g=new GB(),w=13,f=.16;g.bx(0,-.5,f/2-.1,w,5.6,f+.3,'#3a3440');g.box(0,5.2,f/2,w+.3,.3,f+.5,'#22202a');for(const s of[-1,1]){g.bx(s*3.6,0,f+.12,1.3,2.5,.1,s<0?'#2b3a33':'#7a3ad0');g.box(s*3.6,2.8,f+.2,1.5,.14,.14,s<0?'#e8e4da':'#5cffb0',{glow:2});g.box(s*1.2,1.7,f+.12,1.6,1.5,.06,'#14161c')}
  G.add(g.mesh());neon(G,'TWO ROOMS SOUND',0,4,f+.24,8,1.1,'#b48aff',{glow:1.4});Gfx.adopt(G);duo=['kur','uzi'].map((k,i)=>{const m=castMesh(k);m.position.set(i?2.3:-2.3,0,1.7);m.visible=!rooms.out;G.add(m);return m});return G
 }
 function depot(){
  const G=new T3.Group(),g=new GB(),w=18;g.bx(0,-.5,.05,w-.4,6.9,.3,'#8a5a48');g.bx(0,6.4,.1,w,.4,.6,'#4f4a44');for(let i=-4;i<=4;i++)g.bx(i*2.1,-.4,.24,.3,6.8,.12,'#74493a');
  for(const x of[-5.4,5.4]){g.box(x,1.75,.26,3.6,3.5,.08,'#6d757b');for(let i=0;i<6;i++)g.box(x,.35+i*.56,.32,3.5,.05,.03,'#4f565b')}g.box(0,1.3,.28,1.4,2.6,.08,'#2f3a40');g.box(.5,1.25,.34,.08,.16,.05,'#d8b24a');g.box(0,3.1,.5,.5,.16,.4,'#ffcf70',{glow:2});
  G.add(g.mesh());const t=panel(signTex('T.C. DRY STORAGE',{bg:'#33383e',ink:'#d8dce0',center:true,w:512,h:96}),5,.9,.4);t.position.set(0,4.9,.34);G.add(t);Gfx.adopt(G);return G
 }
 /* A place on a real wall: w wide, highest ground along it. */
 const wall=(x,z,a,w)=>({find(){let y=-1e9;for(const u of[-w/2,0,w/2]){const p=L2W({x,z,ry:a},u,1.2);if(!K.loaded(p.x,p.z))return null;const h=Rebuild.surface(p.x,p.z);if(Number.isFinite(h))y=Math.max(y,h)}return y>-1e8?{x,y,z,a}:null}});
 const person=id=>q=>{const m=castMesh(id);q.m=m;return{m:[m]}};
 const mark=()=>{const m=Marks.a.find(m=>m.tag==='miss');return m&&{x:m.x,z:m.z,y:m.y??undefined,n:Miss.on?.n}};
 const redraw=id=>{const q=Quests.by[id];if(q?.g){disposeTree(q.g);for(const c of[q.col,...q.cols||[]])if(c)rmCol(c);q.g=q.m=q.bob=q.col=q.cols=null}};
 function init(){
  Quests.KIND.star=['Musician mission','#c58bff'];const star=(id,o)=>Quests.add({id,kind:'star',plain:0,over:()=>st(id)>=9,...o});
  const [mx,mz]=at([39.9895,-75.1868]);star('meek',{n:'Dream Run',area:'Strawberry Mansion',say:'Meek Mill',act:'Talk to Meek Mill',x:mx,z:mz,run:()=>meek.talk(),hint:()=>['Ride, chase, play','The bikes are back. Ride to the show'][st('meek')]||'Done',away:()=>!!loan&&/^Dream Run/.test(Miss.on?.n||''),build:person('meek')});
  star('uzi',{n:'Two Rooms',area:'Francisville',say:'Lil Uzi Vert and Kur',act:'Talk to Kur and Uzi',x:-167.87,z:-2095.95,run:()=>{if(!rooms.out)rooms.talk()},hint:()=>['Record four sounds','Build the beat','Drive them to the show'][st('uzi')]||'Done',...wall(-167.87,-2095.95,-.9022,13),
   build:()=>({m:[studio()],cols:[[0,.1,6.5,.2],[-2.3,1.7,.25,.25],[2.3,1.7,.25,.25]].map(([u,v,w,d])=>{const p=L2W({x:-167.87,z:-2095.95,ry:-.9022},u,v);return{x:p.x,z:p.z,w,d,a:-.9022,y:0}})})});
  star('juice',{n:'Wheels Up',area:'Philadelphia International',say:'Juice WRLD',act:'Talk to Marcus',x:-6777,z:8424,run:()=>{if(!jet)wheels.talk()},hint:()=>st('juice')>=9?'Done':'Talk him off the plane',
   build:q=>{const m=castMesh('marcus'),G=[m];if(st('juice')>=9){const j=castMesh('juice');j.position.x=1.3;G.push(j)}return{m:G}}});
  const [lx,lz]=at([39.9105,-75.0350]);star('lotti',{n:'The Storage Job',area:'South Jersey',say:'Ally Lotti',act:'Talk to Ally Lotti',x:lx,z:lz,run:()=>job.talk(),hint:()=>{const s=st('lotti');return s>=9?'Done':s>=3?'Drive the boxes home':s===2?'The raid is ready':s?`${[1,2,4].filter(b=>bits()&b).length} of 3 jobs done`:'Set up a raid'},build:person('lotti')});
  const w=Quests.add({id:'storage',kind:'star',n:'T.C. Dry Storage',area:'Harrowgate',say:'The Tow Crew’s warehouse',x:WALL.x,z:WALL.z,plain:1,over:()=>st('lotti')>=3,run:()=>job.door(),hint:()=>['Ally Lotti knows about it','Case it with the camera','Start the raid','Drive the boxes home'][st('lotti')]||'Done',...wall(WALL.x,WALL.z,WALL.a,18),
   build:()=>({m:[depot()],cols:[{x:WALL.x+Math.sin(WALL.a)*.1,z:WALL.z+Math.cos(WALL.a)*.1,w:9,d:.25,a:WALL.a,y:0}]})});
  Object.defineProperty(w,'act',{get:()=>st('lotti')===2?'Start the raid':st('lotti')===3?'Load up and drive home':'Look at the warehouse'});
  Snapshot.more.push({n:'The warehouse',far:70,at:()=>st('lotti')===1&&!(bits()&1)&&w.spot?[w.spot.x,w.spot.y+3,w.spot.z]:null,shot(){job.prep(1,'The warehouse, on camera','Two loading doors, one way in, and a light that’s always on.');return'Two loading doors, one way in'}});
  wheels.place();
  DevUI.add('you',function(){
   const at_=(id,f)=>async()=>{this.close();drop();await Quests.go(id);f?.()},row=(n,id,...b)=>this.seg([this.b(n,at_(id)),...b,this.b('Forget it',()=>{drop();st(id,0);if(id==='uzi')S().ms.snd=[];if(id==='lotti')S().ms.bits=0;if(id==='juice'){delete S().items.nine;wheels.place()}redraw(id)})]);
   return this.h('Musician missions',`${Object.keys(XP).filter(k=>st(k)>=9).length} of 4 finished`)+row('Dream Run','meek',this.b('Ride',at_('meek',()=>meek.ride())),this.b('Chase',async()=>{this.close();drop();const b=onto(BROAD,...at([39.9925,-75.1545]));await Rebuild.go({n:'Broad',x:b.x,z:b.z,street:1});if(lend('bandit','#e8b830',b.x,b.z,Math.PI+b.a)){packOn(4);meek.chase()}}),this.b('Show',()=>{this.close();meek.play()}))
    +row('Two Rooms','uzi',this.b('Sounds',at_('uzi',()=>rooms.hunt())),this.b('Beat',()=>{this.close();st('uzi',1);ROOMS.lab()}),this.b('Drive',at_('uzi',()=>{st('uzi',2);rooms.drive()})),this.b('Show',()=>{this.close();rooms.play()}))
    +row('Wheels Up','juice',this.b('Start',at_('juice',()=>{st('juice',0);wheels.place();wheels.start()})))
    +row('The Storage Job','lotti',this.b('Warehouse',at_('storage')),this.b('Raid',at_('storage',()=>{st('lotti',2);S().ms.bits=7;job.raid()})),this.b('Drive home',at_('storage',()=>{st('lotti',3);job.drive()})))
  })
 }
 /* Everything of a mission away at once. */
 function drop(){SideRoom.drop();if(Miss.on&&Quests.errand?.kind==='star')Miss.end();packOff();back();unprop('van')}
 function update(dt){
  if(!(dt>0))return;stream();packMove(dt);under();wheels.off(dt);
  const v=Driver.on,bike=v&&v.K.ride&&!v.K.pedal&&!Miss.on&&S().items.pack;if(bike&&!pack.length)packOn(2);else if(!bike&&pack.length&&!Miss.on)packOff();
  if(Rebuild.flight)for(const r of pack)r.m.visible=false
 }
 const busy=()=>!!loan||jet>0;
 return{init,update,drop,busy,st,meek,rooms,wheels,job,prop,unprop,lend,back,kerb,may,begin,go,onto,route,wall,redraw,recolor,GLOW,get loan(){return loan},get pack(){return pack},get mate(){return mate},get taken(){return taken},JET,BAGS}
})();
