/* express-city.js: trains that pass stations, on the 1:1 map. Which ones, when and past what comes from SEPTA's own weekday timetable (express-data.js).

   Every trip of a Regional Rail line draws its kind from the real trains within WINDOW minutes of the game's clock, so expresses turn up in the rush hours, in the
   direction and about as often as they really do. An express keeps the departure times of the local it replaces at every station it serves, because those are what
   keeps two trains off one track. Away from Center City it runs ahead at full speed and waits where it stops next; on the way in it leaves later and runs.
   The Broad Street Express (B2) has hours; outside them it doesn't run and the local does.

   js/trains.js asks trip(), bend(), time() and next(). See docs/driving-trains.md. */
'use strict';
const Express=(()=>{
 const P=Game.P,WINDOW=40,LEAST=2,memo=new Map(),made=new WeakMap();let force=0,told='',rode='',wait=0;
 const key=n=>n.toLowerCase().replace(/ (septa|amtrak)$/,'').replace(/^saint /,'st ').replace(/ (street|st)\b/g,' st').replace(/ (avenue|av)\b/g,' av').replace(/ (lane|ln)\b/g,' ln').replace(/ (station|transit center|transportation center)$/,'').replace(/[^a-z0-9]/g,'');
 const now=()=>W.day*1440%1440,clock=m=>{m=Math.round(m)%1440;return `${Math.floor(m/60)%12||12}:${String(m%60).padStart(2,'0')} ${m<720?'AM':'PM'}`};
 const names=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]||'',tidy=n=>Trains.name({name:n});
 const title=id=>typeof LN!=='undefined'&&LN[id]?.name||id+' Line';
 /* ---- what the timetable says about a line of this map ----
    A train here runs in on one line, through Center City and out on another: run 0 of PAO-LAN is PAO inbound, then LAN outbound. */
 const halves=(q,r)=>{const [a,b]=q.id.split('-');return r?[[b,'in'],[a,'out']]:[[a,'in'],[b,'out']]};
 const list=(q,r)=>q.stops.filter(s=>s.run===r);
 function kinds(q,r){ // for each half: every train's minute and the expresses as {m, pass: [stops]}
  let all=made.get(q);if(!all)made.set(q,all=[]);if(all[r])return all[r];
  const L=list(q,r),mid=L.findIndex(s=>/^Suburban/.test(s.name));
  return all[r]=halves(q,r).map(([id,d],h)=>{
   const D=EXPRESS.lines[id]?.[d];if(!D||mid<0)return null;const side=h?L.slice(mid+1):L.slice(0,mid);
   const pass=D.s.map(a=>{const n=a.map(key);return side.filter((s,i)=>n.includes(key(s.name))&&(h?i<side.length-1:i>0))}),x=D.x.map(([m,i])=>({m,pass:pass[i]})).filter(e=>e.pass.length>=LEAST);
   return x.length?{id,d,t:D.t,x}:null
  })
 }
 const has=q=>q.id==='B2'||q.mode==='R'&&q.two&&!q.fast&&[0,1].some(r=>kinds(q,r).some(Boolean));
 const open=(m=now())=>EXPRESS.b2.some(([a,b])=>m>=a&&m<b),opens=(m=now())=>(EXPRESS.b2.find(q=>q[0]>m)||EXPRESS.b2[0])[0];
 /* The same dice for everybody who asks about one trip. */
 const dice=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return((h^h>>>15)>>>0)/4294967296};
 function draw(D,u){
  if(!D)return null;if(force)return D.x.reduce((a,b)=>b.pass.length>a.pass.length?b:a);
  const m=now(),near=a=>{const e=Math.abs(a-m);return Math.min(e,1440-e)<=WINDOW},x=D.x.filter(e=>near(e.m)),n=D.t.filter(near).length;return x[Math.floor(u*n)]||null
 }
 /* What trip n of train k is on run r: null for a local, {skip: Set, legs} for an express, {rest: 1} for one that doesn't run now. */
 function trip(q,k,n,r){
  const id=q.id+':'+k+':'+n+':'+r;if(memo.has(id))return memo.get(id);let v=null;
  if(q.id==='B2')v=force||open()?null:{rest:1};
  else if(!r||q.two){const S=new Set();kinds(q,r).forEach((D,h)=>draw(D,dice(id+h))?.pass.forEach(s=>S.add(s)));if(S.size)v=legs(q,r,S)}
  if(memo.size>4000)for(const a of memo.keys()){memo.delete(a);if(memo.size<3000)break}
  memo.set(id,v);return v
 }
 /* The nonstop stretches: from a to b, how the train runs there, when it leaves a and comes to b in seconds of the round trip. */
 const runs=new Map();
 function legs(q,r,skip){
  const id=q.id+r+[...skip].map(s=>s.k).join();if(runs.has(id))return runs.get(id);
  const L=list(q,r),mid=L.findIndex(s=>/^Suburban/.test(s.name)),out=[];let a=null,gap=[];
  L.forEach((s,i)=>{
   if(skip.has(s)){gap.push(s);return}
   if(gap.length&&a){const p=RailPlan.leap(q,r,a.s,s.s),free=s.t-(a.t+a.dt);if(p.D<free-1){const go=i>mid?a.t+a.dt:s.t-p.D;out.push({a,b:s,p,go,to:go+p.D,pass:gap})}else gap.forEach(g=>skip.delete(g))}
   gap=[];a=s
  });
  const v=skip.size?{skip,legs:out}:null;runs.set(id,v);return v
 }
 /* Where an express really is at t seconds of its round trip; o is where the local would be. */
 function bend(x,o,t){
  for(const l of x.legs){
   if(t<l.a.t||t>=l.b.t+l.b.dt)continue;
   if(t<l.go||t>=l.to){const s=t<l.go?l.a:l.b,from=t<l.go?l.a.t:l.to,till=t<l.go?l.go:l.b.t+l.b.dt,u=t-from,left=till-t;Object.assign(o,{s:s.s,v:0,stop:s,left,since:u,open:Math.min(1,Math.max(0,(u-.8)/1.5))*Math.min(1,Math.max(0,(left-.8)/1.5))})}
   else{const u=t-l.go,T=l.p.T;let i=0,j=T.length-1;while(i<j){const m=(i+j+1)>>1;if(T[m]<=u)i=m;else j=m-1}const w=u-T[i];Object.assign(o,{s:l.p.S[i]+l.p.W[i]*w+l.p.A[i]*w*w/2,v:l.p.W[i]+l.p.A[i]*w,stop:null,open:0,left:undefined,since:-1})}
   break
  }
  o.xp=x;return o
 }
 /* When an express comes to a stop and leaves it, in seconds of the round trip. */
 function time(x,s){let a=s.t,b=s.t+s.dt;for(const l of x?.legs||[]){if(l.a===s)b=l.go;if(l.b===s)a=l.to}return [a,b]}
 const next=(x,s)=>{while(s&&x?.skip.has(s))s=s.next;return s};
 const ahead=o=>[...o.xp.skip].filter(s=>s.run===o.r&&s.s>o.s);
 /* ---- telling the player ---- */
 const label=(q,o)=>{const l=ahead(o);return l.length?'EXPRESS · ':''};
 function update(dt){
  if((wait-=dt)>0)return;wait=.5;const R=Trains.ride,st=Stations.on;
  const id=R?.o.xp&&ahead(R.o).length?R.q.id+R.k+R.o.r:'';
  if(id&&id!==rode)UI.toast('Express train','Does not stop at '+names(ahead(R.o).map(s=>tidy(s.name)))+'.',6);if(id||!R)rode=id;
  if(st&&!R)for(const p of Trains.now){
   if(!p.o.xp)continue;const s=ahead(p.o).find(s=>s.id===st.id);if(!s||s.s-p.o.s>1100)continue;const k=p.q.id+p.k+s.k;if(k===told)break;told=k;
   Snd.say?.('Express train. Please stand back from the platform edge.');UI.toast('Express, not stopping','The next '+(p.q.two&&/^Suburban/.test(p.to)?'inbound ':'')+'train runs through '+tidy(st.n)+'. A local follows it.',5);break
  }
  pillar(st)
 }
 /* ---- the timetable on the platform ---- */
 const at=(q,st)=>{const o=[];if(q.id==='B2')return q.stops.some(s=>s.id===st.id)?['B2']:o;for(const r of[0,1]){const L=list(q,r),mid=L.findIndex(s=>/^Suburban/.test(s.name));kinds(q,r).forEach((D,h)=>{if(D&&L.some((s,i)=>s.id===st.id&&(h?i>=mid:i<=mid)))o.push(D.id)})}return o};
 const lines=st=>[...new Set(Trains.plans.filter(has).flatMap(q=>at(q,st)))];
 function rows(id){
  const out=[];for(const q of Trains.plans)if(has(q)&&q.id!=='B2')for(const r of[0,1])kinds(q,r).forEach(D=>{if(D?.id!==id)return;const L=list(q,r);for(const e of D.x){const legs=[];let a=null;for(const s of L){if(e.pass.includes(s))continue;if(a&&L.indexOf(s)-L.indexOf(a)>1)legs.push([a,s]);a=s}out.push({out:D.d==='out',m:e.m,legs})}});
  return out.sort((a,b)=>a.m-b.m)
 }
 function card(id){
  const foot=`<p class="dim">From SEPTA’s winter 2026–27 timetable. It is ${clock(now())} now.</p>`;
  if(id==='B2')return FriendKit.card(`<h2>Broad Street Express</h2><p class="lead">Weekdays ${EXPRESS.b2.map(([a,b])=>clock(a)+' to '+clock(b)).join(' and ')}.</p><p>It skips most stations between Walnut-Locust and Fern Rock. At any other time take the local, which stops everywhere.</p>${foot}`,[['Got it']],true);
  FriendKit.card(`<h2>${esc(title(id))}: express trains</h2><p class="dim">Weekdays. Times are at Suburban Station. All other trains are locals.</p><div class="xp-list">${rows(id).map(r=>`<p><b>${clock(r.m)}</b> ${r.out?'outbound':'to Center City'}<br><span class="dim">Nonstop ${r.legs.map(([a,b])=>esc(tidy(a.name))+' to '+esc(tidy(b.name))).join('; ')}</span></p>`).join('')}</div>${foot}`,[['Got it']],true)
 }
 const read=st=>{const l=lines(st);if(l.length===1)card(l[0]);else FriendKit.card('<h2>Express trains</h2><p class="lead">Which line?</p>',[...l.map(id=>[title(id),()=>card(id)]),['Never mind']],true)};
 let post=null;
 function pillar(st){
  if((st||null)===(post?.st||null))return;if(post){StarMissions.unprop('xp');post=null}if(!st||st.extra||!st.P?.length||!lines(st).length)return;
  const a=Stations.spot(st.n,9,0,st.m),b=a.st===st?a:null;if(!b)return;post={st,x:b.x,y:b.y,z:b.z};
  StarMissions.prop('xp',{x:b.x,y:b.y,z:b.z,ry:b.yaw+Math.PI/2,far:80,cols:[],mesh(){
   const G=new T3.Group(),g=new GB();g.bx(0,0,0,.09,1.95,.5,'#2b3238');g.bx(0,0,0,.3,.05,.7,'#1b2024');G.add(g.mesh());
   const t=canvasTex(256,352,(g,w,h)=>{g.fillStyle='#f4f1e8';g.fillRect(0,0,w,h);g.fillStyle='#1f3f8f';g.fillRect(0,0,w,74);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';fitText(g,'EXPRESS TRAINS',w-24,40,800);g.fillText('EXPRESS TRAINS',w/2,38);g.fillStyle='#14161a';const l=lines(st),a=l.length>1?l.map(title):l[0]==='B2'?EXPRESS.b2.map(([a,b])=>clock(a)+' – '+clock(b)):rows(l[0]).slice(0,8).map(r=>clock(r.m)+(r.out?'  out':'  in'));a.slice(0,8).forEach((t,i)=>{fitText(g,t,w-30,26);g.fillText(t,w/2,104+i*31)})});
   for(const s of[-1,1]){const p=panel(t,.46,.64,.5);p.position.set(s*.05,1.5,0);p.rotation.y=s*Math.PI/2;G.add(p)}return G
  }})
 }
 /* ---- dev mode: get on one, whatever the time ---- */
 function ride(id,d){
  for(const q of Trains.plans)if(has(q)&&q.two)for(const r of[0,1]){
   const h=kinds(q,r).findIndex(D=>D?.id===id&&D.d===d);if(h<0)continue;force=1;memo.clear();
   const x=trip(q,0,0,r);force=0;if(!x)return false;const D=kinds(q,r)[h],pass=new Set(D.x.flatMap(e=>e.pass)),l=x.legs.find(l=>pass.has(l.pass[0]));if(!l)return false;
   // Every train of the line is one until the next draw; take the one closest to that stretch and turn the clock to it.
   const now_=((Trains.clock-q.phase)%q.cycle+q.cycle)%q.cycle,t=l.go-25;Trains.advance(((t-now_)%q.cycle+q.cycle)%q.cycle);const n=Math.floor((Trains.clock-q.phase)/q.cycle);memo.set(q.id+':0:'+n+':'+r,x);return Trains.aboard(q.id,0)
  }
  return false
 }
 function init(){
  FriendKit.uses.push(add=>{if(post&&Stations.on===post.st)add(post.x,post.y,post.z,1.9,'Read the express timetable',()=>read(post.st))});
  DevUI.add('you',function(){return this.h('Express trains',`It is ${clock(now())}`)+this.seg(Object.keys(EXPRESS.lines).flatMap(id=>['in','out'].filter(d=>EXPRESS.lines[id][d]&&Trains.plans.some(q=>has(q)&&q.two&&[0,1].some(r=>kinds(q,r).some(D=>D?.id===id&&D.d===d)))).map(d=>this.b(id+' '+d,()=>{this.close();ride(id,d)}))).concat(this.b('8 AM',()=>{W.day=8/24;memo.clear()})))})
 }
 return {trip,bend,time,next,has,label,rows,lines,card,ride,kinds,update,init,names,memo,clock}
})();
SideStories.parts.push(Express);
