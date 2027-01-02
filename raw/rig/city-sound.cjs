/* What the city sounds like, with "python3 play.py PORT" running:
     node raw/rig/city-sound.cjs [PORT] [FOLDER or -] [noon,night,rain,woods,river,el,ride,subway,menu]
   The parts don't depend on each other, so they can run at once.
   Stands in different places, lets the city run at its own pace and measures what comes out. With a folder it also
   writes a recording of each place (webm). Loudness is in dB of what this file alone sends to the game's sound. */
const rig=require('./page.cjs'),fs=require('fs'),[,,port=8172,to='-',what='noon,night,rain,woods,river,el,ride,subway,menu']=process.argv,out=to==='-'?'':to,has=w=>what.split(',').includes(w);
rig(port,'',async({p,step})=>{
 await p.evaluate(()=>{
  Hero.god=1;Traffic.amount=1;StreetParking.amount=0;W.dayRate=0;
  window.meter=async(ms,rec)=>{
   const G=CitySound.graph,a=G.c.createAnalyser(),buf=new Float32Array(a.fftSize=8192);G.top.connect(a);let e=0,n=0,peak=0,r=null,parts=[];
   if(rec){const d=G.c.createMediaStreamDestination();Snd.master.connect(d);r=new MediaRecorder(d.stream,{audioBitsPerSecond:128000});r.ondataavailable=v=>parts.push(v.data);r.start()}
   const t0=Date.now();while(Date.now()-t0<ms){tick(1);await rest(33);a.getFloatTimeDomainData(buf);for(const v of buf){e+=v*v;n++;peak=Math.max(peak,Math.abs(v))}}
   let file=null;if(r){await new Promise(f=>{r.onstop=f;r.stop()});const u=new Uint8Array(await new Blob(parts).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));file=btoa(s)}
   G.top.disconnect(a);return{db:+(10*Math.log10(e/n+1e-12)).toFixed(1),peak:+peak.toFixed(2),file}};
  window.brief=()=>{const q=CitySound.scene,l=CitySound.levels(q);return{hood:q.hood,open:q.open,sunk:q.sunk,night:+q.night.toFixed(2),cars:q.cars.length,load:+q.load.toFixed(2),fast:+q.fast.toFixed(2),people:+q.people.toFixed(2),riders:+q.riders.toFixed(2),rails:q.rails.slice(0,2).map(r=>[r.id,+r.d.toFixed(0),+r.v.toFixed(1)]),bus:q.bus&&+q.bus.d.toFixed(0),green:+q.g.green.toFixed(2),wood:+q.g.wood.toFixed(2),water:q.g.water?.r,fountain:q.g.fountain?.r,l:Object.fromEntries(Object.entries(l).filter(([,v])=>v>.004).map(([k,v])=>[k,+v.toFixed(3)]))}}
 });
 await p.mouse.click(300,200);await p.keyboard.press('ShiftLeft');
 await step('starts',async()=>{for(let i=0;i<60&&!CitySound.graph;i++){tick(1);await rest(50)}await rest(800);return{bad:!CitySound.graph||Snd.ctx.state!=='running'||!CitySound.graph.beds.traffic.rec||!CitySound.graph.beds.crowd.rec,state:Snd.ctx?.state,err:String(CitySound.error),on:[LaunchIntro.on,MainMenu.on,MiniHost.on,Depths.on,Snd.quiet,document.hidden,!!document.getElementById('report')]}});
 const place=async(name,go,ok,sec=6)=>{const r=await step(name,async([go,ok,sec,rec])=>{await eval('(async()=>{'+go+'})()');await calm(40);for(let i=0;i<60;i++){tick(1);await rest(30)}const m=await meter(sec*1000,rec),b=brief(),t=new Set(CitySound.played);return{bad:CitySound.error||m.peak>1.2||!eval(ok),err:CitySound.error&&String(CitySound.error.stack),db:m.db,peak:m.peak,...b,played:[...t].join(' '),file:undefined,_:(window.clip=m.file)&&0}},[go,ok,sec,!!out]);
  if(out){const f=await p.evaluate(()=>window.clip);if(f)fs.writeFileSync(out+'/'+name.replace(/\W+/g,'-')+'.webm',Buffer.from(f,'base64'))}return r};
 if(has('noon'))await place('City Hall at noon',"W.day=.5;const s=Rebuild.starts.find(s=>/city hall/i.test(s[0])&&!/Line/.test(s[0]));await Rebuild.start(Rebuild.starts.indexOf(s))",'m.db>-34&&m.db<-20&&b.l.traffic>.15',6);
 if(has('night'))await place('City Hall at 3 AM','W.day=3/24;Traffic.clear();Crowd.clear();await calm(120)','m.db>-60&&b.night>.5',8);
 if(has('rain'))await place('Rain','W.day=.5;W.weather="rain"','b.l.rain>.1',6);
 if(has('rain'))await place('In a car in the rain',"Driver.enter(Driver.place('altima18')||Driver.call('altima18'))",'b.open<.5&&b.l.roof>0',5);
 if(has('woods'))await place('Wissahickon in the morning',"Driver.leave();W.weather='clear';W.day=.33;const s=Rebuild.starts.find(s=>/forbidden/i.test(s[0]));await Rebuild.start(Rebuild.starts.indexOf(s))",'b.green>.3&&m.db<-30',8);
 if(has('woods'))await place('Wissahickon at night','W.day=.95;await calm(60)','b.l.crickets>.05',8);
 if(has('river'))await place('Penn’s Landing',"W.day=.5;const s=Rebuild.starts.find(s=>/landing/i.test(s[0]));await Rebuild.start(Rebuild.starts.indexOf(s))",'b.water',8);
 if(has('el'))await place('On the El at 46th St',"const s=Rebuild.starts.find(s=>/46th/.test(s[0]));await Rebuild.start(Rebuild.starts.indexOf(s));await calm(20);window.cost=0;for(let i=0;i<900&&!(CitySound.scene.rails[0]?.d<110&&CitySound.scene.rails[0].v>4);i++){tick(1);if(i%3===0)await rest(30)}",'!b.sunk&&b.open===1&&[...t].includes("clack")',12);
 if(has('ride'))await place('Riding the El',"await Rebuild.start(Rebuild.starts.findIndex(s=>/46th/.test(s[0])));const p=Metro.states()[0];await Rebuild.aboard(p,()=>Metro.aboard(p.k));for(let i=0;i<1200&&!(CitySound.scene.rails[0]?.v>12);i++){tick(1);if(i%3===0)await rest(30)}",'b.open<1&&CitySound.scene.rails[0]?.mine&&m.db>-36',6);
 if(has('ride'))await step('silent in a closed room, whose own music plays',async()=>{const g=Depths.guest;Depths.guest={};let n=0;const f=Snd.tone;Snd.tone=function(...a){n++;return f.apply(this,a)};Snd.style='menu';Snd.next=Snd.ctx.currentTime;await rest(900);for(let i=0;i<10;i++){Snd.seq();await rest(40)}const G=CitySound.graph.top.gain.value;Snd.tone=f;Depths.guest=g;return{bad:G>.01||!n,G,n}});
 if(has('subway'))await place('City Hall subway station',"const s=Rebuild.starts.find(s=>/Broad St Line/.test(s[0]));await Rebuild.start(Rebuild.starts.indexOf(s))",'b.sunk&&b.open<.1&&b.l.station',8);
 if(has('menu')){
 await step('cost of one look',()=>{let m=0;const t=performance.now();for(let i=0;i<200;i++)CitySound.tick(.0001);m=(performance.now()-t)/200;return{bad:m>2,ms:+m.toFixed(3)}});
 await step('silent in the menu',async()=>{Hud.open();await rest(300);const a=Snd.ctx.state;document.getElementById('pause').close();await rest(300);return{bad:a!=='suspended'||Snd.ctx.state!=='running',a}});
 await step('slider',async()=>{const e=Hud.settings(),s=e.querySelector('[data-city]'),was=Hud.city;s.value=0;s.oninput({target:s});await rest(1800);const m=await meter(500);s.value=was;s.oninput({target:s});return{bad:m.db>-70||Hud.city!==was,...m}})}
});
