/* The 200 city challenges, with "python3 play.py PORT" running:
     node raw/rig/city-challenges.cjs [PORT] games|places|ui [PART/PARTS] [PICTURE FOLDER]
   games:  a simple player that only uses the keys and the mouse plays 100 of
           them, every other level of each game, for the full time and has to
           reach three stars.
   places: goes to each of the same 100, checks that it stands on a sidewalk, starts it with
           a press of E, wins it and checks stars, cash, and that the player is
           back where they stood.
   ui:     the maps, the quest list, leaving, losing, a reload.
   ALL=1 in front does all 200. Run the parts side by side: places 1/4, places 2/4 ... */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),[,,port=8172,what='games',part='1/1',shots='']=process.argv,[nth,of]=part.split('/').map(Number);
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),errors=[];let at='boot',bad=0;
 try{
  const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();p.on('pageerror',e=>errors.push(at+': '+e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errors.push(at+': '+m.text().slice(0,300)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{const own=String(f).includes('GunPerks.clock');if(own)window.frame=f;return window.held&&own?0:raf(f)}});
  const E=(f,a)=>p.evaluate(f,a),ready=async()=>{await p.goto(`http://127.0.0.1:${port}/?nosound`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
   await E(()=>{window.held=true;window.draws=renderFrame;window.renderFrame=()=>{};let add=0;const real=performance.now.bind(performance);performance.now=()=>real()+add;window.tick=n=>{for(let i=0;i<n;i++){add+=33;frame(performance.now())}};window.rest=ms=>new Promise(f=>setTimeout(f,ms));Hero.god=1;Traffic.amount=0;Events.S().rate=0;Trouble.on=false;Police.on=false;
    window.pic=()=>{window.renderFrame=draws;tick(2);window.renderFrame=()=>{}}})};
  await ready();
  const ids=await E(()=>CityGames.defs.map(d=>d.id));assert.equal(ids.length,200);assert.equal(await E(()=>Quests.list.filter(q=>q.kind==='challenge').length),200);
  // Every other level, 100 of the 200: levels 1, 3, 5 ... of every game. ALL=1 takes all of them.
  const mine=process.env.ONLY?process.env.ONLY.split(","):ids.filter((_,i)=>process.env.ALL||Math.floor(i/10)%2===0).filter((_,i)=>i%of===nth-1);
  if(what==='games'){
   const r=await E(()=>{
    // What each player does: k holds keys down, t taps one, aim and click use the mouse. Nothing else of the game is touched.
    const types=[0,0,1,1,2,2,3,3,0,1,2,3],names=['Newspaper','Cardboard','Jar','Glass bottle','Soda can','Tin can','Apple core','Leaf','Magazine','Glass cup','Aluminum foil','Banana peel'];
    const way=(S,G,free)=>{ // shortest way over a grid: the first step
     const from=[S],seen=new Map([[S,null]]);while(from.length){const c=from.shift();if(c===G){let q=c;while(seen.get(q)!==S&&seen.get(q)!==null)q=seen.get(q);return q}for(const n of free(c))if(!seen.has(n)){seen.set(n,c);from.push(n)}}return null};
    const every=s=>o=>{if(o.S.t-(o.last??-1)<s)return false;o.last=o.S.t;return true},slow=every(.9),brisk=every(1.3);
    window.BOT={
     checkout(o){if(brisk(o))o.t(String(o.S.answer+1))},
     memory(o){const S=o.S;if(S.show>S.seq.length*.52+.1&&every(.3)(o))o.t(String(S.seq[S.at]+1))},
     timing(o){const S=o.S;if(S.value!==undefined&&Math.abs(S.value-S.target)<.045&&every(.35)(o))o.t(' ')},
     catch(o){ // the first good one it can still get to, around the bad ones
      const S=o.S,v=230+S.level*6,l=S.ob.filter(a=>!a.done).map(a=>({x:a.x,b:a.b,t:(570-a.y)/v})).sort((a,b)=>a.t-b.t),g=l.find(a=>!a.b&&Math.max(0,Math.abs(a.x-S.x)-50)/590<=a.t&&!l.some(b=>b.b&&Math.abs(b.t-a.t)<.12&&Math.abs(b.x-a.x)<75));
      let to=g?g.x+Math.max(-45,Math.min(45,S.x-g.x)):S.x;const d=l.find(a=>a.b&&a.t<.3&&Math.abs(a.x-to)<85);if(d)to=d.x+(to>d.x?95:-95);if(to-S.x>12)o.k('d');else if(to-S.x<-12)o.k('a')},
     sort(o){if(slow(o))o.t(String(types[o.S.item]+1))},
     grid(o){const S=o.S;if(!every(.3)(o))return;const n=way(S.p,S.dest,c=>[c%8<7&&c+1,c%8>0&&c-1,c<32&&c+8,c>7&&c-8].filter(v=>v!==false&&!S.board[v]));if(n===null)return;o.t({1:'d','-1':'a',8:'s','-8':'w'}[n-S.p])},
     slalom(o){const S=o.S,d=S.gx-S.x,left=(9-S.gz)/Math.max(1,S.speed),need=Math.max(0,Math.abs(d)-1.5)/(4+S.speed*.3);if(d>.5)o.k('d');else if(d<-.5)o.k('a');if(need<left*.8)o.k('w');else if(need>left)o.k('s')},
     collect(o){const S=o.S,G=S.gift.position,c=v=>Math.round(v),key=(x,z)=>(x+21)*100+z+21,free=(x,z)=>Math.abs(x)<=20&&Math.abs(z)<=20&&!S.blocks.some(b=>Math.abs(b.x-x)<2.3&&Math.abs(b.z-z)<2.3);
      const s=key(c(S.x),c(S.z)),g=key(c(G.x),c(G.z)),n=way(s,g,k=>{const x=Math.floor(k/100)-21,z=k%100-21;return[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[x+a,z+b]).filter(([a,b])=>free(a,b)||key(a,b)===g).map(q=>key(...q))});
      const tx=n===null||n===s?G.x:Math.floor(n/100)-21,tz=n===null||n===s?G.z:n%100-21,dx=tx-S.x,dz=tz-S.z;if(dx>.25)o.k('d');else if(dx<-.25)o.k('a');if(dz>.25)o.k('s');else if(dz<-.25)o.k('w')},
     target(o){if(!every(.55)(o))return;const on=o.S.targets.map(t=>{const v=t.m.position.clone().project(W.cam);return[(v.x+1)*640,(1-v.y)*360,t.i]}),g=on.filter(t=>t[2]<5&&on.every(u=>u[2]<5||Math.hypot(u[0]-t[0],u[1]-t[1])>45))[0];if(g)o.click(g[0],g[1])},
     parking(o){ // finds a way of arcs and straights into the bay, then drives it
      const S=o.S,b=S.bay.position,turn=.24,P=o.p?.n===S.score?o.p:null,near=m=>(x,z)=>Math.abs(x)>19.5||Math.abs(z)>19.5||S.ob.some(o=>Math.abs(o.position.x-x)<2.8+m&&Math.abs(o.position.z-z)<3.7+m),hit=near(near(.2)(S.x,S.z)?0:.2); // no margin when it already scrapes past something
      const plan=()=>{const bins=[[{x:S.x,z:S.z,y:S.yaw,c:0,from:null}]],seen=new Set();let n=0;
       while(n++<60000){const B=bins.find(a=>a?.length);if(!B)break;const q=B.pop();
        if(Math.hypot(b.x-q.x,b.z-q.z)<.7&&Math.abs(Math.sin(q.y))<.2){const l=[];for(let e=q;e.from;e=e.from)l.unshift([e.dir,e.st]);return l}
        const key=[Math.round(q.x/.6),Math.round(q.z/.6),Math.round(Math.sin(q.y)*5),Math.round(Math.cos(q.y)*5)].join();if(seen.has(key))continue;seen.add(key);
        for(const dir of[1,-1])for(const st of[0,1,-1]){let {x,z,y}=q,ok=true;for(let i=0;i<20&&ok;i++){y+=st*dir*turn*.05;x-=Math.sin(y)*dir*.05;z-=Math.cos(y)*dir*.05;ok=!hit(x,z)}if(!ok)continue;const c=q.c+1+(q.dir&&q.dir!==dir?4:0)+(dir<0?.3:0);(bins[Math.round(2*(c+1.3*Math.hypot(b.x-x,b.z-z)+Math.abs(Math.sin(y))*2))]??=[]).push({x,z,y,c,from:q,dir,st})}}
       return[]};
      if(P&&Math.abs(S.v)>.35)P.on=S.t;
      if(!P||S.t-Math.max(P.on??P.t,P.done??0)>1.3){if(Math.abs(S.v)>.3){o.k(S.v>0?'s':'w');return}o.p={n:S.score,t:S.t,l:plan(),at:0,x:S.x,z:S.z};return}
      P.at+=Math.hypot(S.x-P.x,S.z-P.z);P.x=S.x;P.z=S.z;const i=Math.floor(P.at+1e-6),[dir,st]=P.l[i]||[];
      if(!dir){P.done??=S.t;if(Math.abs(S.v)>.3)o.k(S.v>0?'s':'w');return}
      let left=-(P.at%1);for(let k=i;P.l[k]&&P.l[k][0]===dir;k++)left++;const v=Math.max(.9,Math.min(6.5,Math.sqrt(left*11)))*dir;if(S.v<v-.25)o.k('w');else if(S.v>v+.25)o.k('s');if(st)o.k(st>0?'a':'d')}
    };
    window.playOut=(id,seed)=>{const d=CityChallenges.by[id];let end;Mini.run(id,'x',st=>{end=st});document.querySelector('#mgo').click();const I=Inp.mini,o={};let n=0;
     while(Mini.cur&&n++<4000){if(Mini.count<=0&&!Mini.S.over){o.S=Mini.S;Inp.k.clear();Object.assign(o,{k:k=>Inp.k.add(k),t:k=>Inp.t.add(k),click:(x,y)=>{I.x=x;I.y=y;I.hit=true}});BOT[d.f.key](o)}const s=Mini.S;Mini.update(1/30);window.lastScore=s.score;I.hit=false;Inp.flush()}
     const got=window.lastScore;document.querySelector('#card #mok')?.click();return{id,t:d.D.title,level:d.level+1,key:d.f.key,score:got,star:d.D.star,end}};0});
   const sum={};for(const id of mine){at=id;const o=await E(id=>playOut(id),id);(sum[o.key]??=[]).push(o.score);if(!(o.end>=3)){bad++;console.log('NOT THREE STARS',JSON.stringify(o))}}
   for(const k in sum)console.log(k,'scores',sum[k].join(' '));console.log(mine.length-bad,'of',mine.length,'played to three stars')
  }
  if(what==='places')for(const id of mine){
   at=id;const n=errors.length;let o={};
   try{
    o=await E(async id=>{const q=Quests.by[id],t=Date.now();let ok=false;while(!q.g&&Date.now()-t<40000){if(!ok&&!Rebuild.loading)ok=await Quests.go(id);if(Hud.paused)document.getElementById('pause').close();tick(4);await rest(15)}if(!q.g)return{seen:false};
     const s=q.spot;window.back=(r,t)=>{const P=Game.P,x=s.x+Math.sin(s.a+t)*r,z=s.z+Math.cos(s.a+t)*r,o=Rebuild.land(x,s.y+1,z);if(o){P.x=o.x;P.z=o.z;P.y=o.y;Rebuild.level=o.level}P.yaw=Math.atan2(P.x-s.x,P.z-s.z);P.pitch=0};back(1.9,0);for(let i=0;i<10;i++){tick(2);await rest(10)}
     return{seen:true,near:Quests.near?.id,n:q.n,area:q.area,off:Math.round(Math.hypot(s.x-q.x,s.z-q.z)),road:Walkways.road(s.x,s.z)}},id);
    assert.ok(o.seen&&o.near===id&&!o.road&&o.off<12,'not where it should be '+JSON.stringify(o));
    if(shots){await E(()=>{back(5.2,.3);tick(6);pic()});await p.screenshot({path:`${shots}/${id}.png`});await E(()=>{back(1.9,0);tick(8)})}
    await E(()=>{const P=Game.P;window.here=[P.x,P.y,P.z]});// A story call can come up in the same moment and take the key, as it may for a player.
    for(let k=0;k<3&&!await E(()=>!!document.querySelector('#card #mgo'));k++){await p.keyboard.press('e');await E(async()=>{await rest(60);tick(4)})}await p.waitForSelector('#card #mgo',{timeout:4000});await p.click('#mgo');
    const r=await E(async()=>{tick(100);if(Game.mode!=='mini'||UI.open)return{mode:'didn’t start'};const c=Ride.cash;Mini.S.score=1e6;Mini.finish();document.querySelector('#card #mok').click();await rest(20);tick(3);const P=Game.P;return{paid:Ride.cash-c,on:MiniHost.on,mode:Game.mode,back:Math.hypot(P.x-here[0],P.y-here[1],P.z-here[2])<.05,cam:W.cam.parent===W.scene,set:!!W.miniScene}});
    r.stars=await E(id=>CityChallenges.stars(id),id);assert.ok(r.stars===3&&r.paid>0&&!r.on&&r.mode==='street'&&r.back&&r.cam&&!r.set,JSON.stringify(r));
    assert.equal(errors.length,n,errors.slice(n).join('\n'));console.log('ok ',id,o.n,'·',o.area)
   }catch(e){bad++;console.log('BAD',id,String(e.message).slice(0,700));await E(()=>{UI.card(null);if(MiniHost.on)MiniHost.leave()}).catch(()=>{})}
  }
  if(what==='ui'){
   const snap=async n=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`})};
   at='lose and leave';const q=await E(async()=>{const id='citygame001';await Quests.go(id);for(let i=0;i<300&&!Quests.by[id].g;i++){tick(2);await rest(15)}const c=Ride.cash;CityChallenges.play(id);document.querySelector('#mno').click();const a=[CityChallenges.stars(id),MiniHost.on];CityChallenges.play(id);document.querySelector('#mgo').click();tick(120);Mini.S.score=0;Mini.finish();const t=document.querySelector('#card').innerText;document.querySelector('#mok').click();await rest(20);return[...a,CityChallenges.stars(id),MiniHost.on,Ride.cash-c,/to earn a star/.test(t)]});assert.deepEqual(q,[0,false,0,false,0,true]);
   at='stars';const s=await E(()=>{const C=CityChallenges;Quests.track('citygame001');C.win('citygame001',1);const a=C.stars('citygame001');C.win('citygame001',3);C.win('citygame001',2);C.win('citygame002',2);Ride.store();return[a,C.stars('citygame001'),Quests.done(Quests.by.citygame001),Game.save.track,C.sum()]});assert.deepEqual(s,[1,3,true,null,5]);
   at='list';await E(()=>{Bag.open('quests');document.querySelector('#inventory [data-k=challenge]').click()});assert.equal(await p.locator('#inventory li').count(),200);assert.match(await p.locator('#inventory').innerText(),/5 of 600 stars/);await snap('list');await E(()=>{document.querySelector('#inventory').close()});
   at='map';await p.keyboard.press('g');await p.waitForTimeout(2500);await snap('map');assert.equal(await E(()=>Quests.pins().filter(q=>q.mark==='G').length),200);await E(()=>{for(let i=0;i<4;i++)document.querySelector('#map-zoom button').click()});await p.waitForTimeout(600);await snap('map-near');await p.keyboard.press('g');
   at='reload';await E(()=>Ride.store());await ready();assert.deepEqual(await E(()=>[CityChallenges.stars('citygame001'),CityChallenges.stars('citygame002'),CityChallenges.sum()]),[3,2,5]);
   at='bad save';await E(()=>{const k=CityScale.save+'-ride',r=JSON.parse(localStorage[k]);r.save.challenges={citygame001:99,citygame003:-1,nonsense:3,citygame004:'x'};window.addEventListener('pagehide',()=>{localStorage[k]=JSON.stringify(r)})});await ready();assert.deepEqual(await E(()=>Game.save.challenges),{citygame001:3});console.log('ok  ui')
  }
 }catch(e){bad++;console.log('BAD',at,e.message)}finally{await b.close()}
 for(const e of new Set(errors))console.log('ERROR',e);process.exit(bad||errors.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
