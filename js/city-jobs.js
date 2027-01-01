/* city-jobs.js: jobs, driving shifts, food deliveries and street races on the 1:1 map.

   Names, words and pay are the first game's (JOB85 in jobs85.js, SHIFTS in six.js,
   Courier in courier.js, RACES in cars.js), and so are the six job minigames. What
   needs streets, cars or people is written here for the real-size map. Every job and
   race is a place in quests.js, so it is in the quest list and on both maps; food
   deliveries start at the counter of any food stand (bag.js). One runs at a time, as
   a Miss (friend-kit.js), and Quests.errand is where its beam points.

   Saved in Game.save: work[id] {b best stars, n times, d day last worked}, races[id]
   {m medal 1 to 3, t best time}, courier {done, orders}. See docs/jobs.md. */
'use strict';
const CityJobs=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,dist=(x,z)=>Math.hypot(x-P.x,z-P.z),ll=q=>CityScale.project(q[0],q[1]);
 /* First guesses, meant to be changed: XP for doing it, for each new star or medal, and how long a "day" of work is in seconds played. */
 const XP={again:10,star:40,medal:60},DAY=700;
 const O={},mmss=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`,stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
 /* ---- what is saved ---- */
 const small=(v,a,b)=>Number.isFinite(v)?clamp(v,a,b):a,each=f=>v=>{const o={};if(v&&typeof v==='object'&&!Array.isArray(v))for(const k in v){const q=v[k]&&typeof v[k]==='object'&&f(v[k]);if(q)o[k]=q}return o};
 Object.assign(Ride.FIELDS,{
  work:each(q=>q.b>0&&{b:Math.round(small(q.b,1,3)),n:Math.round(small(q.n,1,1e6)),d:Math.round(small(q.d,-1,1e9))}),
  races:each(q=>q.m>0&&q.t>0&&{m:Math.round(small(q.m,1,3)),t:small(q.t,1,1e5)}),
  courier:v=>({done:Object.fromEntries(ROUTES.filter(r=>v?.done?.[r.id]).map(r=>[r.id,1])),orders:Math.round(small(v?.orders,0,1e9))})});
 const best=id=>S().work?.[id]?.b||0,medal=id=>S().races?.[id]?.m||0,today=()=>Math.floor((S().stats.time||0)/DAY);
 /* ---- streets ---- */
 /* How far it is to drive from a point to a place on a lane, in metres, or null when there is no short way: a river, a railroad, a one-way maze. */
 function road(x,z,e,s,most){
  Traffic.at(e.lanes[0],0,O);const gx=O.x,gz=O.z,seen=new Map(),B=[];let low=1e9,n=0;
  const put=(f,g)=>{if(g>=(seen.get(f.i)??1e9))return;seen.set(f.i,g);Traffic.at(f.lanes[0],f.L,O);const c=g+Math.hypot(O.x-gx,O.z-gz);if(c>most)return;const b=Math.floor(c/20);(B[b]??=[]).push([g,f]);if(b<low)low=b};
  for(const i of Traffic.near(x,z,45)){const f=Traffic.edge(i);if(f.f===1||f.f===2)continue;let l=1e9,at=0;for(let u=0;u<=f.L;u+=6){Traffic.at(f.lanes[0],u,O);const d=Math.hypot(O.x-x,O.z-z);if(d<l){l=d;at=u}}if(l<45){if(f===e)return Math.abs(s-at);put(f,f.L-at)}}
  for(;low<B.length&&n<6000;low++)while(B[low]?.length&&n++<6000){const b=low,[g,f]=B[b].pop();if(g>seen.get(f.i))continue;if(f.b===e.a)return g+s;Traffic.at(f.lanes[0],f.L,O);const ex=O.x,ez=O.z;for(const h of Traffic.onward(f)){Traffic.at(h.lanes[0],0,O);put(h,g+h.L+Math.hypot(O.x-ex,O.z-ez))}if(low<b)low=low}
  return null
 }
 /* A place to pull up between r0 and r1 metres from (x, z), away from those already used. {x,z} on the lane, {kx,kz} at its kerb, m metres of driving. */
 function stop(x,z,r0,r1,used=[]){
  const far=(a,b)=>used.every(u=>Math.hypot(u.x-a,u.z-b)>90);
  if(Traffic.ready){
   const L=shuffle(Traffic.near(x,z,r1));let tries=0;
   for(const i of L){
    const e=Traffic.edge(i);if(e.f||e.L<34)continue;const s=e.L*rnd(.3,.7);Traffic.at(e.lanes[0],s,O);
    // A height of its own means a bridge.
    if(O.y===O.y)continue;const o={x:O.x,z:O.z,a:O.a,kx:O.x-O.dz*4.5,kz:O.z+O.dx*4.5},d=Math.hypot(o.x-x,o.z-z);if(d<r0||d>r1||!far(o.x,o.z))continue;
    if(++tries>14)break;o.m=road(x,z,e,s,d*2.2+300);if(o.m!==null)return o
   }
  }
  // Traffic is off or knows no way: the nearest street to a few random points.
  for(let k=0;k<12;k++){const a=Math.random()*TAU,d=rnd(r0,r1),q=Rebuild.nearestStreet(x+Math.sin(a)*d,z+Math.cos(a)*d);if(!q||!q[0]||q[0]==='Philadelphia')continue;const c=Math.hypot(q[1]-x,q[2]-z);if(c<r0*.8||c>r1*1.2||!far(q[1],q[2]))continue;return{x:q[1],z:q[2],a:q[3]||0,kx:q[1]+Math.cos(q[3]||0)*4.5,kz:q[2]-Math.sin(q[3]||0)*4.5,m:c*1.4}}
  return null
 }
 const street=(x,z)=>String(Rebuild.nearestStreet(x,z)?.[0]||'the corner').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/\b(\d+)(St|Nd|Rd|Th)\b/g,(m,a,b)=>a+b.toLowerCase());
 const address=o=>{const n=street(o.x,o.z);return FriendQuests.number(n,o.x,o.z)+' '+n},hood=o=>hoodAt(o.x,o.z)?.n||street(o.x,o.z);
 /* ---- one at a time ---- */
 function free(){
  if(Miss.busy())return false;
  const why=Police.n?['Not with company','Lose the police first.']:K.fight||Events.fight||Events.mission?['One thing at a time','Finish what is going on here first.']:!K.onStreet()?['Not from here','Get back on the street first.']:null;
  if(why){UI.toast(why[0],why[1],2.6);return false}return !UI.fading
 }
 const begin=(M,off)=>{const m=Miss.start({...M,off:()=>{Quests.errand=null;off?.()}});return m};
 /* The next place to be. on: exactly there, in the road; otherwise the nearest sidewalk. */
 function go(o){
  Miss.go({r:4,...o});const m=Marks.a.find(m=>m.tag==='miss');if(!m)return;if(o.on)m.snap='ground';
  Quests.errand={id:'errand',kind:o.race?'race':'job',n:o.n||o.txt,get x(){return m.x},get z(){return m.z},get y(){return m.y??undefined}};return m
 }
 /* Stars, money and XP. Half again on the first go of the day. */
 function pay(id,n,st,money,say){
  const w=S().work[id]||{b:0,n:0,d:-1},first=w.d!==today(),sum=Math.round(money*(first?1.5:1)),xp=XP.again+Math.max(0,st-w.b)*XP.star;
  S().work[id]={b:Math.max(w.b,st),n:w.n+1,d:today()};Ride.earn(sum,n,true);const plan=Bank.payroll(sum);Skills.award(xp);Game.awardPrint();Snd.play('win');
  UI.toast(`${'★'.repeat(st)} ${n}: +${$n(sum)}`,`${say||pick(['Same time tomorrow?','Cash, folded once.','They asked for you by name.'])}${first?' First shift of the day pays half again.':''}${plan} +${xp} XP`,5);
  if([...Object.keys(JOB85),'cake'].every(best)&&!S().items.union){S().items.union=1;setTimeout(()=>{Snd.play('win');Ride.earn(800,'',true);UI.toast('A card in every local','You’ve worked all ten jobs. +$800, and everybody’s cousin knows your name.',6);Ride.store()},5200)}
  Ride.store()
 }

 /* ---- on foot: a job with somebody behind you ---- */
 const walkers=[];
 function company(id,mesh,o){const k='job_'+id;Mates.drop(k);Mates.add(k,mesh,o);walkers.push(k)}
 const home=()=>{for(const k of walkers.splice(0))Mates.drop(k)};
 function onFoot(J,o,off){
  let last=null;return begin({n:J.n,color:J.c,late:'You ran out of time.',fail:w=>UI.toast(J.n+': not this time',w||'',4),upd:dt=>{
   if(Driver.on||Hero.riding()){Miss.fail(o.veh);return false}
   if(!(dt>0))return;const v=last?Math.hypot(P.x-last[0],P.z-last[1])/dt:0,t=last?Math.abs(angDiff(last[2],P.yaw))/dt:0;last=[P.x,P.z,P.yaw];return o.upd?.(dt,v<30?v:0,t,v<30&&v>Hero.stat('walk')*1.25)
  }},()=>{home();off?.()})
 }
 const dog=i=>{const M=new Merge();M.add('q_dog'+i,0,0,0,1,1,1,0,propCol);const g=new T3.Group();g.add(M.mesh(MAT.vc));return g};
 const WALK={
  dogs(J){
   const R=[[39.9503,-75.1727],[39.9501,-75.1711],[39.9489,-75.1713],[39.9491,-75.1730]].map(ll),i0=R.reduce((b,p,i)=>dist(...p)<dist(...R[b])?i:b,0),L=[0,1,2,3,4].map(i=>R[(i0+i)%4]),N=['Biscuit','Gritz','Hoagie','Duchess'],bolt=[1+(Math.random()*2|0),3];
   let bad=0,ran=0;const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(24),3));const line=new T3.LineSegments(g,new T3.LineBasicMaterial({color:'#c8302a'}));line.frustumCulled=false;line.name='Leashes';W.scene.add(line);
   const M=onFoot(J,{veh:'Four dogs do not fit. You know that now.',upd(dt,v,t,fast){
    const a=g.attributes.position,y=Hero.floor+.95;N.forEach((n,i)=>{const m=Mates.a.find(f=>f.id==='job_dog'+i);a.setXYZ(i*2,P.x,y,P.z);a.setXYZ(i*2+1,m?m.m.position.x:P.x,m?m.m.position.y+.5:y,m?m.m.position.z:P.z)});a.needsUpdate=true;
    ran=fast?ran+dt:Math.max(0,ran-dt);if(ran>3.2){ran=0;bad++;Snd.play('bark');UI.toast('Too fast','Hoagie sat down. In protest. Everybody waited.',2.2)}
   }},()=>{Cast.rm('jobdog');disposeTree(line)});
   N.forEach((n,i)=>company('dog'+i,dog(i),{pet:1}));UI.say('Priya','Bags are in your left pocket. You’ll know when.');Snd.play('bark');
   const leg=i=>{
    if(i>=L.length){const t=M.t||0;Miss.end();const st=bad<=1&&t>25?3:bad<3?2:1;pay('dogs',J.n,st,J.pay[st-1]);return}
    go({txt:i?`Corner ${i+1} of 5`:'To the first corner',n:'Rittenhouse Square, corner '+(i+1),x:L[i][0],z:L[i][1],r:5,time:i?undefined:230,fn:()=>{
     if(!bolt.includes(i)){if(!i)UI.say('A man on a bench','Is that FOUR? God bless you.');return leg(i+1)}
     const k=(i+1)%4;let p=null;for(let n=0;n<40&&!p;n++){const a=Math.random()*TAU,d=rnd(13,20),x=P.x+Math.sin(a)*d,z=P.z+Math.cos(a)*d,y=K.ground(x,z,Hero.floor);if(y!==null&&Math.abs(y-Hero.floor)<2&&!/road|water/.test(GroundCover.at(x,z))&&!collide({x,y:y+.6,z},.6)&&!Rebuild.indoors(x,z,y))p={x,y,z}}
     if(!p)return leg(i+1);
     Mates.drop('job_dog'+k);Cast.put('jobdog',p.x,p.z,Math.random()*6,{y:p.y,bop:5,mesh:()=>dog(k)});bad+=.5;Snd.play('bark');UI.toast(N[k]+' saw a squirrel','The leash is out of your hand and so is the situation.',2.6);
     go({txt:`Get ${N[k]} back`,x:p.x,z:p.z,r:2.6,color:'#ffd23f',on:1,fn:()=>{Cast.rm('jobdog');company('dog'+k,dog(k),{pet:1});Snd.play('bark');UI.toast('Got '+N[k],pick(['No squirrel. No regrets.','The squirrel is on a branch, laughing.']),2);leg(i+1)}})
    }})
   };leg(0)
  },
  guide(J){
   let ok=0;const M=onFoot(J,{veh:'You drove away from your own tour. They took pictures of it.'});
   for(let i=0;i<5;i++)company('guest'+i,kitPerson({seed:900+i*37,plain:1,body:i%2?'f':'m',h:i===4?.68:undefined}),{off:1.6});UI.say('Visitor in a poncho','Hi! We’re the 10:30. Is this the one with the bell?');
   const A=Work.TOUR,leg=i=>{
    if(i>=A.length){Miss.end();const st=ok>=4?3:ok>=2?2:1;pay('guide',J.n,st,J.pay[st-1]);return}
    const [at,n,q,o,r]=A[i],[x,z]=ll(at);go({txt:`${i+1} of 4: ${n}`,n,x,z,r:6,time:i?undefined:400,fn:()=>{
     const L=shuffle(o.map((t,j)=>[t,j])),after=j=>{if(Miss.on!==M)return;if(j===0){ok++;Snd.play('good');UI.toast('That’s the one',r,3.4)}else{Snd.play('bad');UI.toast('“…Really?”','A ten-year-old in the back looked it up. The ten-year-old looked at you.',3.4)}leg(i+1)};
     K.card(`<h2>${esc(n)}</h2><p>Five faces look at you. ${esc(q)}</p>`,L.map(([t,j])=>[t,()=>after(j)]),true);K.box.classList.add('tour')
    }})
   };leg(0)
  },
  haul(J){
   const M0=new Merge();M0.add('q_handtruck',0,0,0,1,1,1,0,propCol);for(let i=0;i<3;i++)M0.add('q_crates',0,.1+i*.42,.12,.62,.6,.9,i%2*.1,propCol);const m=M0.mesh(MAT.vc);m.name='Hand truck';W.scene.add(m);
   let lost=0,steady=1,t0=0;const M=onFoot(J,{veh:'You put the tomatoes in a car. Sal saw.',upd(dt,v,t,fast){
    t0+=dt;const a=P.yaw;m.position.set(P.x-Math.sin(a)*.95,Hero.floor,P.z-Math.cos(a)*.95);m.rotation.set(0,a+Math.PI,Math.sin(t0*13)*(1-steady)*.16);
    const shake=(fast?.42:0)+(v>1.5&&t>2.6?.3:0);steady=clamp(steady+(shake?-shake:.12)*dt);M.bar=steady;
    if(steady<=0){steady=.7;lost++;Snd.play('hit');Snd.play('bad');UI.toast('There go the tomatoes',lost<3?'Walk. Walk, walk, walk.':'That’s the whole crate.',2.4);if(lost>=4){Miss.fail('Sal took the hand truck back, one-handed, looking at you.');return false}}
   }},()=>disposeTree(m));
   // Up and down 9th Street from the stand.
   const q=Quests.by.haul,n=q.line||=nineth(q),T=['the cheese shop','the butcher with the rabbits in the window','a restaurant’s back door','somebody’s grandmother, third floor, she’ll lower a basket','the bakery'];
   const leg=i=>{
    if(i>=5){const t=M.t||0;Miss.end();const st=lost===0&&t>30?3:lost<2?2:1;pay('haul',J.n,st,J.pay[st-1]);return}
    const d=[70,-60,150,-130,40][i],s=i%2?-7:7;go({txt:`${i+1} of 5: ${T[i]}`,n:T[i],x:n.x-Math.sin(n.a)*d+Math.cos(n.a)*s,z:n.z-Math.cos(n.a)*d-Math.sin(n.a)*s,r:3.4,time:i?undefined:330,fn:()=>{Snd.play('coin');if(i===3)UI.say('From a third-floor window','Is that SAL’S? Tell him I said they were better last week!');leg(i+1)}})
   };leg(0)
  }
 };
 const nineth=q=>{const n=Rebuild.nearestStreet(q.x,q.z);return{x:n[1],z:n[2],a:n[3]||0}};

 /* ---- driving shifts: their vehicle, stops, and people at the kerb ---- */
 let shift=null;
 function clear(s){for(const m of s.kids||[])disposeTree(m);s.kids=null;s.wait=null}
 function people(s,o,n,seeds,small){clear(s);s.wait={x:o.kx,z:o.kz,o,n,seeds,small,t:0}}
 function stand(s,dt){
  const w=s.wait;if(!w||dist(w.x,w.z)>170||!K.loaded(w.x,w.z))return;w.t+=dt;const done=Quests.settle(w);if(!done&&w.t<6)return;s.wait=null;
  let q=w.spot;if(!q||Math.hypot(q.x-w.o.x,q.z-w.o.z)>18){const y=K.ground(w.x,w.z);if(y===null)return;q={x:w.x,y,z:w.z,a:Math.atan2(w.o.x-w.x,w.o.z-w.z)}}
  s.kids=w.seeds.slice(0,w.n).map((d,i)=>{const m=kitPerson({seed:d,plain:1,h:w.small?.78:undefined,pose:i?'stand':'wave'}),u=(i-(w.n-1)/2)*.8;m.position.set(q.x+Math.cos(q.a)*u,q.y,q.z-Math.sin(q.a)*u);m.rotation.y=q.a;m.name='Waiting';W.scene.add(m);return m})
 }
 function drive(id){
  const D=SHIFTS[id];if(!free())return;
  UI.fade(()=>{
   if(Driver.on)Driver.leave();const was=Driver.last,v=Driver.call(D.mot,D.col);if(!v){UI.toast('The lot’s blocked in','Try again in a minute.',2.4);return}
   Driver.enter(v);Driver.last=was;const s=shift={id,D,v,i:0,pay:0,sm:1,used:[],away:0,hits:v.hits||0};
   s.M=begin({n:D.n,color:D.col,late:'Out of time.',upd:dt=>tick(s,dt),fail:w=>{const k=Math.round(s.pay);UI.toast(D.n+' over',(w||'')+(k?` You keep ${$n(k)}.`:''),4);if(k){Ride.earn(k,D.n,true);Bank.payroll(k)}}},()=>{clear(s);shift=null});
   SHIFT[id](s)
  },D.n,.3)
 }
 function tick(s,dt){
  const v=s.v,r=v.rd;stand(s,dt);
  if(!Driver.cars.includes(v)){Miss.fail('The vehicle is gone. They were very clear about the vehicle.');return false}
  if(v.hp<=0){Miss.fail('The engine gave out.');return false}
  if(Driver.on!==v){if((s.away+=dt)>15){Miss.fail('You left the vehicle. They were very clear about the vehicle.');return false}return}
  s.away=0;
  // How the ride feels in the back: knocks, then hard corners and braking.
  if((v.hits||0)>s.hits){s.sm-=.1*(v.hits-s.hits);s.hits=v.hits}
  s.sm=clamp(s.sm-(Math.max(0,Math.abs(r.ay)-4.5)+Math.max(0,Math.abs(r.ax)-6.5))*.012*dt);
  const h=s.hold;if(!h)return;
  if(dist(h.x,h.z)>13)s.ht=0;else if(Math.abs(v.v)<.8)s.ht+=dt;s.M.bar=s.ht/h.t;if(s.ht>=h.t){s.hold=null;s.M.bar=null;h.fn()}
 }
 /* Drive there, then stand still for t seconds. */
 const pull=(s,o,txt,n,t,fn,time)=>{s.ht=0;go({txt,n,x:o.x,z:o.z,r:9,on:1,time,fn:()=>{s.hold={x:o.x,z:o.z,t,fn};s.M.txt='Hold it right there'}})};
 function end(s,money,st,say){
  const {v,id,D}=s;Miss.end();pay(id,D.n,st,money,say);if(Driver.on===v)Driver.leave();if(Driver.on!==v)Driver.remove(v)
 }
 const any=(n,k=1e4)=>Array.from({length:n},()=>Math.random()*k|0);
 const SHIFT={
  taxi(s){
   const a=stop(P.x,P.z,150,480,s.used);if(!a)return end(s,s.pay,1,'Slow night.');s.used.push(a);people(s,a,1,any(1));
   const who=pick(['A nurse coming off a double','A guy with a cello','Two people mid-argument','A very calm grandmother','A man holding one shoe','Someone in a full dinosaur costume']);
   pull(s,a,`Fare ${s.i+1} of 4: ${who}`,'Pick up on '+street(a.x,a.z),1,()=>{
    clear(s);const b=stop(a.x,a.z,700,1700,s.used)||stop(a.x,a.z,300,1700,s.used);if(!b)return end(s,s.pay,1,'Nowhere left to go.');s.used.push(b);const T=Math.round(b.m/8.5+45),h=hood(b),to=street(b.x,b.z);s.sm=1;
    UI.say(who,pick([`${h}. And step on it, but like, gently.`,`${h}, please. I’ll tip in advice.`,`${h}. Don’t talk to me about the Birds. Okay, talk to me about the Birds.`]));
    pull(s,b,`${to}, ${h}. Quicker is better.`,to,.8,()=>{
     const left=Math.max(0,s.M.t||0),f=12+b.m/75,tip=f*(.6*left/T+.35*s.sm);s.pay+=f+tip;s.q=(s.q||0)+left/T;s.i++;Snd.play('coin');UI.toast(`Fare $${Math.round(f)}, tip $${Math.round(tip)}`,s.sm>.8?'“Smoothest ride of my life.”':'“I have seen God.”',3);
     if(s.i>=4){const k=s.q/4;end(s,s.pay,k>.42?3:k>.24?2:1,'Yolanda says you can come back.')}else SHIFT.taxi(s)
    },T)
   },Math.round(a.m/8+50))
  },
  cream(s){
   const a=stop(P.x,P.z,140,420,s.used)||stop(P.x,P.z,100,700,s.used);if(!a)return end(s,s.pay,1,'Ran out of streets.');s.used.push(a);const n=3+(Math.random()*3|0);people(s,a,n,any(n));
   pull(s,a,`Stop ${s.i+1} of 6. It’s melting.`,'Ice cream on '+street(a.x,a.z),2.6,()=>{
    s.pay+=n*7;s.i++;Snd.play('coin');UI.toast(`${n} cones: +$${n*7}`,pick(['“Do you have the one with the gumball eyes?”','“It’s forty-four degrees.” “I KNOW.”','“Two. No, three. Don’t tell my wife.”']),2.6);
    if(s.i>=6){const t=Math.max(0,s.M.t||0);end(s,s.pay+Math.min(70,t*.6),t>100?3:t>45?2:1,`${Math.round(t)} seconds of cold left.`)}else SHIFT.cream(s)
   },s.i?undefined:390)
  },
  bus(s){
   if(s.i<7){
    const a=stop(P.x,P.z,130,380,s.used)||stop(P.x,P.z,100,700,s.used);if(!a){s.i=7;return SHIFT.bus(s)}s.used.push(a);const n=2+s.i%3;people(s,a,n,any(n),1);
    pull(s,a,`Stop ${s.i+1} of 7 · ride ${Math.round(s.sm*100)}%`,'School bus stop on '+street(a.x,a.z),2,()=>{
     s.kids_=(s.kids_||0)+n;clear(s);s.i++;Snd.play('good');if(s.i===3)UI.say('Kid in the back','He’s eating a crayon. It’s fine. It’s his crayon.');if(s.i===5)UI.say('Another kid','Bus driver! Bus driver! What’s your favorite dinosaur!');SHIFT.bus(s)
    },s.i?undefined:560);return
   }
   const q=stop(P.x,P.z,300,900,s.used)||stop(P.x,P.z,100,1200);if(!q)return end(s,60+(s.kids_||0)*6,1,'School’s closed, apparently.');
   pull(s,q,'School. Before the bell.','School',1.4,()=>{const k=s.sm;end(s,60+(s.kids_||0)*6+k*90,k>.8?3:k>.5?2:1,k>.8?'The tuba arrived in one piece.':'The tuba is a trombone now.')})
  },
  cake(s){
   // The Navy Yard has one way out, so the first store is up in South Philly.
   const [x,z]=s.i?[P.x,P.z]:ll([39.9155,-75.1705]),a=s.i?stop(x,z,300,900,s.used):stop(x,z,0,450);if(!a)return end(s,s.pay,1,'Nobody else is open.');s.used.push(a);people(s,a,1,any(1));
   pull(s,a,`Store ${s.i+1} of 5, ${hood(a)}. Cakes: ${Math.round(s.sm*100)}%`,'Corner store on '+street(a.x,a.z),1.8,()=>{
    clear(s);const p=16+16*s.sm;s.pay+=p;s.i++;Snd.play('coin');UI.toast(`Signed for: +$${Math.round(p)}`,s.sm>.85?pick(['“Look at that. They’re all still cakes.”','“Put ’em by the register. They won’t last.”']):s.sm>.5?'“Some of these are flat.” “Those are the pancakes.”':'“This is a box of crumbs.”',2.8);
    if(s.i>=5){const k=s.sm,t=Math.max(0,s.M.t||0);end(s,s.pay+40*k+Math.min(60,t*.25),k>.8&&t>40?3:k>.5?2:1,`${Math.round(k*100)}% of the cakes made it.`)}else SHIFT.cake(s)
   },s.i?undefined:720)
  }
 };

 /* ---- deliveries, from the counter of any food stand ---- */
 const ROUTES=[
  {id:'local',n:'Neighborhood rookie',d:'One delivery close by, on foot or by bike.',stops:1,min:250,max:650,pay:25,pace:4.6},
  {id:'rush',n:'Cross-town rush',d:'One long delivery. You’ll want wheels.',stops:1,min:1800,max:3200,pay:70,pace:9},
  {id:'round',n:'Dinner rush',d:'Three customers in a row, a fresh clock for each.',stops:3,min:450,max:1200,pay:145,pace:7}];
 const open=i=>i===0||!!S().courier.done[ROUTES[i-1].id];
 const board=()=>[{k:'bag',n:'Nearby bag',d:'A short run. The quicker you are, the better the tip.',b:'Take it',off:!!Miss.on},...ROUTES.map((r,i)=>({k:r.id,n:'Courier: '+r.n,d:open(i)?r.d:`Opens after ${ROUTES[i-1].n}.`,b:(S().courier.done[r.id]?'✓ ':'')+$n(r.pay),off:!open(i)||!!Miss.on}))];
 function deliver(q,k){
  if(!q?.food||!free())return;const i=ROUTES.findIndex(r=>r.id===k),bag=k==='bag',r=bag?{n:'Food delivery',stops:1,min:300,max:750,pace:4.6}:ROUTES[i];if(!r||!bag&&!open(i))return;
  const from=q.spot||P,L=[];let at={x:from.x,z:from.z};for(let j=0;j<r.stops;j++){const o=stop(at.x,at.z,r.min,r.max,[from,...L]);if(!o){UI.toast('Nobody’s hungry right now','Try again in a minute, or from another stand.',3);return}o.name=address(o);L.push(o);at=o}
  const boost=()=>(S().items.partner?1.3:1)*(Driver.on?.K.haul?1.25:1),hot=()=>{S().stats.del=(S().stats.del||0)+1;S().courier.orders++};
  let late=false,left=0,T=0;const o0=L[0];
  const M=begin({n:bag?r.n:'Courier: '+r.n,color:'#ff9a2a',late:'It went cold.',fail:w=>UI.toast('Order cancelled',(w||'')+' Any food stand has another one.',4),
   upd:dt=>{if(!bag)return;const w=Math.ceil(left);left-=dt;if(left<6&&left>0&&Math.ceil(left)!==w)Snd.play('ui');if(left<0&&!late){late=true;UI.toast('You’re late','They still want it. The tip is gone.',2.6)}M.txt=o0.name+(late?' · late':' · '+mmss(Math.max(0,left)));M.bar=clamp(left/T)}});
  const time=o=>Math.ceil(Math.max(o.m,0)/r.pace+45);
  if(bag)left=T=time(o0);
  UI.toast(`${pick(q.food)[0]} for ${o0.name}`,`${hood(o0)}. ${mmss(time(o0))} on the clock. Press C for a car.`,4.5);
  const leg=j=>{
   const o=L[j];go({txt:r.stops>1?`Drop ${j+1} of ${r.stops}: ${o.name}`:o.name,n:o.name,x:o.kx,z:o.kz,r:3.4,time:bag?0:time(o),fn:()=>{
    hot();
    if(bag){
     Miss.end();const tip=late?0:Math.round(left/T*(6+o.m/200));const wage=Math.round((late?2:6+o.m/160+tip)*boost());Ride.earn(wage,late?'Late. They noticed.':pick(['“Still hot! Look at that.”','“You’re a lifesaver.”','“Keep the change, hon.”','“That was QUICK.”'])+(tip?` $${tip} tip`:''));Skills.award(XP.again/2);Game.awardPrint();Snd.play('good');Bank.payroll(wage);Ride.store();return
    }
    if(j+1<r.stops){Snd.play('coin');UI.toast('Delivered',pick(['“Still hot! Look at that.”','“Keep the change, hon.”']),2);return leg(j+1)}
    Miss.end();const c=S().courier,first=!c.done[r.id],sum=Math.round(r.pay*boost()),xp=XP.again+(first?XP.star:0);c.done[r.id]=1;Ride.earn(sum,'',true);const plan=Bank.payroll(sum);Skills.award(xp);Game.awardPrint();Snd.play('win');Ride.store();
    UI.toast(`${r.n}: +${$n(sum)}`,(first&&ROUTES[i+1]?`${ROUTES[i+1].n} is open now. `:'')+`+${xp} XP.${plan}`,4.5)
   }})
  };leg(0)
 }

 /* ---- races ---- */
 /* gates: on the road, in driving order, the first is the start line. a: which way it points there. len: metres by road. w: how close counts as through. All measured on the lanes of map/traffic.bin (raw/rig/races.cjs prints them). */
 const LANES={
kelly:{len:5559,w:18,v:1,a:-1.73,p:[[-1984,-1924],[-2482,-2672],[-3164,-3788],[-2465,-4620],[-2304,-5733],[-2782,-6279]]},
  col:{len:3948,w:26,v:0.85,a:-2.68,p:[[2001,3718],[1586,2793],[1793,1909],[1825,933],[2039,-210]]},
  broad:{len:10351,w:24,v:0.75,a:-0.17,p:[[1049,-6294],[806,-4846],[527,-3189],[248,-1521],[60,-402],[-180,1033],[-441,2594],[-663,3921]]},
  lanc:{len:6981,w:18,v:0.8,a:-2.00,p:[[-9804,-5515],[-10937,-6204],[-12068,-6946],[-13044,-7571],[-14094,-8246],[-15281,-9150]]},
  blvd:{len:10340,w:48,v:0.9,a:2.13,p:[[1257,-7298],[2845,-7964],[4772,-8440],[6964,-8860],[8996,-9792],[9822,-11315]]}
 };
 const track=R=>LANES[R.id],goals=R=>{const t=track(R),v=t.v||1;return{gold:Math.round(t.len/(21*v)+8),silver:Math.round(t.len/(16.5*v)+12),bronze:Math.round(t.len/(12*v)+20)}};
 let shy=null;
 function ask(R){
  const g=goals(R),b=S().races[R.id],row=(n,t,k)=>`<tr><td>${n}</td><td>${mmss(t)}</td><td>${$n(R.pay*k)}</td></tr>`;
  K.card(`<h2>${esc(R.n)}</h2><p>${(track(R).len/1000).toFixed(1)} km, ${track(R).p.length-1} gates. Hit every gate before the clock beats you. Traffic is real. So are mailboxes.</p><table class="medals">${row('Gold',g.gold,2)+row('Silver',g.silver,1.2)+row('Bronze',g.bronze,.6)}</table><p class="dim">${b?`Your best: ${mmss(b.t)} (${['','bronze','silver','gold'][b.m]}). `:''}A medal you already have pays 40%.${Driver.on?'':' You race the car you last drove.'}</p>`,[['Line up',()=>race(R)],['Not now',()=>{shy=R.id}]])
 }
 /* Your last car at the line, pointing down the road, or a few metres back when something stands there. */
 function lineUp(R){
  const t=track(R),[x,z]=t.p[0],a=t.a,yaw=a+Math.PI,M=MOTORS[Driver.last],id=M&&!M.pedal&&!M.animal?Driver.last:'commuter',L=CarCrash.size(MOTORS[id]).L;
  for(const d of[0,8,16,25,35]){const u=x-Math.sin(a)*d,w=z-Math.cos(a)*d,y=K.ground(u,w);if(y===null)continue;let hit=false;for(const k of[-L,0,L])if(collide({x:u+Math.sin(a)*k,y:y+.6,z:w+Math.cos(a)*k},1.1))hit=true;if(hit)continue;const v=Driver.spawn(id,{x:u,z:w,yaw,y});if(v)return v}
  return Driver.call(id)
 }
 function race(R){
  if(!free())return;const t0=track(R),g=goals(R),v=Driver.on||lineUp(R);if(!v){UI.toast('No room at the line','Try again in a moment.',3);return}if(!Driver.on)Driver.enter(v);
  const p=t0.p,c=[0];for(let j=1;j<p.length;j++)c.push(c[j-1]+Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]));
  let i=0,t=-3,b=0;const hold=[v.x,v.z];
  const M=begin({n:R.n,race:1,color:'#ff5ad0',txt:'Ready…',late:'The clock won.',fail:w=>UI.toast(R.n+': no medal',w||'',4),upd:dt=>{
   const o=t;t+=dt;if(Driver.on!==v){Miss.fail('You got out of the car. It’s a car race.');return false}if(v.hp<=0){Miss.fail('The car’s done.');return false}
   if(t<0){v.rd.vx=v.rd.vz=0;[v.x,v.z]=hold;if(Math.ceil(-t)!==Math.ceil(-o))Snd.play('ui');M.txt=Math.ceil(-t)+'…';return}
   if(o<0){Snd.play('horn');UI.toast('GO!','',1);i=1;next()}
   const q=p[i],d=dist(...q);b=c[i]-Math.min(d,c[i]-c[i-1]);const k=b/c.at(-1);
   M.t=g.bronze-t;M.bar=k;M.txt=`Gate ${i} of ${p.length-1} · ${t<g.gold*k+4?'gold':t<g.silver*k+5?'silver':'bronze'} pace`;
   if(d<t0.w){Snd.play('coin');if(++i>=p.length){done(R,t,g);return false}next()}
  }});
  const next=()=>{const m=go({txt:`Gate ${i} of ${p.length-1}`,n:i===p.length-1?'Finish line':'Gate '+i,x:p[i][0],z:p[i][1],r:0,on:1,quiet:1,race:1,time:0,color:i===p.length-1?'#ffd23f':'#ff5ad0'});if(m)m.r=0}
 }
 function done(R,t,g){
  const m=t<=g.gold?3:t<=g.silver?2:1,o=S().races[R.id],full=R.pay*[0,.6,1.2,2][m],sum=Math.round(o&&o.m>=m?full*.4:full),xp=XP.again+Math.max(0,m-(o?.m||0))*XP.medal;
  Miss.end();S().races[R.id]={m:Math.max(m,o?.m||0),t:Math.min(t,o?.t||1e5)};Snd.play('win');Ride.earn(sum,'',true);Skills.award(xp);Ride.store();
  UI.toast(`${['','Bronze','Silver','Gold'][m]}: ${mmss(t)}, +${$n(sum)}`,(m===3&&RACES.every(r=>medal(r.id)===3)?'Every race in the city. They’re gonna name a pothole after you.':R.n)+` +${xp} XP`,5)
 }

 /* ---- the places ---- */
 const PROPS={median:[['q_pretzel',.95]],pump:[['q_pump',1.15]],crane:[['q_crates',.95]],mural:[['q_bucket',.6],['q_bucket',.95],['q_bucket',1.3]],scrap:[['q_scrap0',.95],['q_scrap2',1.3]],busk:[],dogs:[['q_dog0',.6],['q_dog1',1],['q_dog3',1.4]],guide:[],haul:[['q_handtruck',.7],['q_crates',1.2]],cake:[['q_crates',.95]]};
 /* The sign: the name on two lines when it is long. Dark letters on pale paint. */
 const board_=J=>canvasTex(512,192,(g,w,h)=>{
  const c=J.c||J.col,t=J.n.toUpperCase(),v=parseInt(c.slice(1),16),pale=(v>>16)*.3+(v>>8&255)*.59+(v&255)*.11>165,W_=t.split(' ');let L=[t];
  if(t.length>12&&W_.length>1){let b=1e9;for(let i=1;i<W_.length;i++){const p=[W_.slice(0,i).join(' '),W_.slice(i).join(' ')],m=Math.max(p[0].length,p[1].length);if(m<b){b=m;L=p}}}
  g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle=pale?'#17191c':'#fff';g.textAlign='center';g.textBaseline='middle';fitText(g,L.reduce((a,b)=>b.length>a.length?b:a),w-40,L.length>1?74:96,800);L.forEach((l,i)=>g.fillText(l,w/2,h*(i+.5+(L.length>1?.15*(1-2*i):0))/L.length+3))
 });
 function build(id,J){return()=>{
  const g=new GB(),M=new Merge(),out=[];
  if(J.pts){ // a race: a banner between two poles
   for(const s of[-1,1])g.cyl(s*1.25,0,0,.05,2.9,'#22262b');for(let i=0;i<12;i++)for(let k=0;k<3;k++)g.box(-1.25+(i+.5)*2.5/12,2.1+k*.2+.1,0,2.5/12,.2,.03,(i+k)%2?'#f4f2ec':'#17191c');
   const s=panel(signTex(J.n.toUpperCase(),{bg:'#b3202a',ink:'#fff',center:true,w:512,h:96}),2.4,.42,.5,{double:true});s.position.set(0,1.85,.02);out.push(s,g.mesh(MAT.vc));return{m:out,col:[1.3,.12]}
  }
  const p=kitPerson({seed:J.seed,plain:1,body:J.body,hat:J.hat});p.position.set(0,0,-.1);out.push(p);
  g.cyl(-1.1,0,-.1,.04,2.3,'#3a3f45');const s=panel(board_(J),1.5,.56,.5,{double:true});s.position.set(-1.1,2.1,-.05);out.push(s);
  if(id==='busk'){g.box(.9,.06,.1,1.2,.12,.45,'#5a3420');g.box(.9,.13,.1,1.05,.03,.34,'#a02a4a');for(let i=0;i<5;i++)g.box(.55+i*.17,.16,.05+(i%2)*.1,.12,.01,.06,i%2?'#8ac08a':'#ffd23f')}
  for(const [k,x] of PROPS[id]||[])M.add(k,x,0,-.1,1,1,1,x,propCol);out.push(g.mesh(MAT.vc));const m=PROPS[id]?.length&&M.mesh(MAT.vc);if(m)out.push(m);return{m:out}
 }}
 function talk(id,J,run){
  K.card(`<h2>${esc(J.n)}</h2><p><b>${esc(J.who)}</b></p><p>${esc(J.line)}</p><p class="dim">${esc(J.say||J.d)}</p><p class="dim">${J.pay?`${$n(J.pay[0])} to ${$n(J.pay[2])}. `:''}${best(id)?`Best so far: ${stars(best(id))}. `:''}${S().work[id]?.d===today()?'':'The first shift of the day pays half again.'}</p>`,[['Start',()=>{if(free())run()}],['Not now',null]])
 }
 const start=id=>{const J=JOB85[id];if(J)return J.mg?Mini.run(J.mg,J.n,st=>{if(st)pay(id,J.n,st,J.pay[st-1])}):WALK[J.run](J);if(SHIFTS[id])return drive(id);const R=RACES.find(r=>r.id===id);if(R)race(R)};
 let line,near=null,told='',wait=0;
 function init(){
  for(const k of['work','races'])S()[k]??={};if(!S().courier?.done)S().courier={done:{},orders:0};
  const add=(id,J,kind,at)=>{const [x,z]=at,area=hoodAt(x,z)?.n||J.hood;return Quests.add({id,kind,n:J.n,area:J.hood||area,say:J.say||J.d,x,z,build:build(id,J)})};
  // The terminal's own address lands under the Walt Whitman Bridge; its gate is on Columbus Boulevard.
  for(const id in JOB85){const J=JOB85[id],q=add(id,J,'job',id==='crane'?[2178,4650]:ll(J.ll));Object.assign(q,{act:J.n,over:()=>best(id)>=3,hint:()=>(best(id)?stars(best(id))+' · ':'')+J.say,run:()=>talk(id,J,()=>start(id))})}
  for(const id in SHIFTS){const D=SHIFTS[id],q=add(id,D,'job',ll(D.ll));Object.assign(q,{area:D.where,act:D.n,over:()=>best(id)>=3,hint:()=>(best(id)?stars(best(id))+' · ':'')+D.d,run:()=>talk(id,D,()=>start(id))})}
  for(const R of RACES){const t=track(R);if(!t)continue;const q=add(R.id,R,'race',t.p[0]);Object.assign(q,{act:'Race: '+R.n,over:()=>medal(R.id)>=3,hint:()=>`${medal(R.id)?['','Bronze','Silver','Gold'][medal(R.id)]+' · ':''}${(t.len/1000).toFixed(1)} km. Come by car or on foot`,run:()=>ask(R)})}
  line=Hud.line();
  // In a car, E at the start line is the race. "Not now" gives E back until you leave.
  addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!near||K.open()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;look();if(!near)return;e.stopImmediatePropagation();e.preventDefault();ask(near)},true);
  if(typeof DevUI!=='undefined')DevUI.add('you',function(){
   const L=[...Object.keys(JOB85).map(k=>[k,JOB85[k].n]),...Object.keys(SHIFTS).map(k=>[k,SHIFTS[k].n]),...RACES.map(R=>[R.id,R.n])];
   return this.h('Jobs and races','goes there and starts')+this.seg(L.map(([id,n])=>this.b(n,async()=>{if(Miss.on)Miss.fail('Stopped from dev mode.');this.close();if(await Quests.go(id))start(id)})))+this.seg([this.b('Stop the job',()=>Miss.fail('Stopped from dev mode.')),this.b('Clear stars and medals',()=>{S().work={};S().races={};S().courier={done:{},orders:0};delete S().items.union})])})
 }
 function look(){
  near=null;const v=Driver.on;if(!v){shy=null;return}let l=22;for(const R of RACES){const t=track(R);if(!t)continue;const d=dist(...t.p[0]);if(d<l){l=d;near=R}}
  if(!near)shy=null;if(near&&(near.id===shy||Math.abs(v.v)>4||Miss.on||K.open()))near=null
 }
 function update(dt){if(!line||(wait-=dt)>0)return;wait=.2;look();const s=near?'E  ·  Race: '+near.n:'';if(s!==told){told=s;Hud.ask(line,s)}}
 return {init,update,board,sign:board_,deliver,start,stop,road,track,goals,LANES,ROUTES,best,medal,get shift(){return shift}}
})();
