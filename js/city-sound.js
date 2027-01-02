/* city-sound.js: what the 1:1 city sounds like when nothing else is going on.

   It listens to what is really around the player: the cars, buses, trains and
   people that are there right now, the kind of ground, the hour and the weather.
   Nothing here knows about places by name except how built-up a neighborhood is.

   beds     loops that never stop, only get louder and quieter: traffic, highway,
            voices, wind, leaves, water, rain, crickets, hum, the air of a station
   voices   loops that follow one thing each: four cars, two trains, one bus
   events   single sounds now and then: birds, horns, sirens, a dog, a jet (EVENTS)

   All of it goes through two buses. `out` is the street: a car, a train or a wall
   round you makes it quieter and duller. `near` is what is in there with you.
   Three loops and one pass are recordings (audio/ambience), the rest is made here.

   It replaces the first game's atmosphere.js on this map. See docs/city-sound.md. */
'use strict';
const CitySound=(()=>{
 const P=Game.P,RATE=24000,TICK=90,hyp=Math.hypot,rand=(a,b)=>a+Math.random()*(b-a),soft=(d,r)=>1/(1+(d/r)**2);
 const has=n=>n!=='undefined';
 /* How much of a city you hear round the corner, by the kind of neighborhood (HOODS). */
 const URBAN={cc:1,old:.85,fish:.8,campus:.85,south:.75,north:.75,ind:.55,west:.65,yunk:.5,twin:.4,ne:.4,stone:.3,line:.25,sub:.2};
 const AIRPORT=CityScale.project(39.8730,-75.2437);
 let G=null,S=null,ground=null,wasHour=null,tried=false,last=0,gust=0,clock=0,wasOn=false;

 /* ---------- made sounds: each is a short piece of samples, worked out once ---------- */
 const made={};
 function bake(c,sec,f){const b=c.createBuffer(1,Math.ceil(sec*RATE),RATE),d=b.getChannelData(0);f(d,d.length);return b}
 /* One whistle after another: [start, length, from Hz, to Hz, loudness, wobble Hz, wobble depth, second harmonic] */
 const song=(c,sec,notes)=>bake(c,sec,d=>{for(const [at,len,f0,f1,v,wr=0,wd=0,h2=.15] of notes){
  let ph=0;const n=Math.floor(len*RATE),o=Math.floor(at*RATE);
  for(let i=0;i<n&&o+i<d.length;i++){const u=i/n,t=i/RATE,f=f0*(f1/f0)**u+wd*Math.sin(t*wr*TAU);ph+=f/RATE*TAU;d[o+i]+=(Math.sin(ph)+h2*Math.sin(ph*2))*v*Math.sin(Math.PI*u)**.6}}});
 const noise=()=>Math.random()*2-1;
 const MAKE={
  /* loops */
  pink:c=>loop(c,bake(c,9,(d,n)=>{let a=0,b=0,e=0;for(let i=0;i<n;i++){const w=noise();a=.99*a+.06*w;b=.93*b+.13*w;e=.6*e+.25*w;d[i]=(a+b+e)*.5}})),
  deep:c=>loop(c,bake(c,7,(d,n)=>{let a=0,b=0;for(let i=0;i<n;i++){a=.994*a+.035*noise();b+=(a-b)*.08;d[i]=b*2.6}})),
  /* A diesel: uneven firing and a little clatter. */
  diesel:c=>loop(c,bake(c,3,(d,n)=>{let ph=0,k=1,w=0;for(let i=0;i<n;i++){ph+=33/RATE;if(ph>1){ph-=1;k=rand(.75,1.1)}w+=(noise()-w)*.2;d[i]=(Math.exp(-ph*5)*Math.sin(ph*TAU*2.5)*.8+Math.exp(-ph*16)*w*1.1)*k*.6}})),
  /* Steel on steel in a curve. */
  squeal:c=>loop(c,bake(c,4,(d,n)=>{let p=0,q=0,a=0,m=0;for(let i=0;i<n;i++){const t=i/RATE;if(i%400===0)m=noise();a+=(m-a)*.0015;p+=(2350+90*a)/RATE*TAU;q+=(3720+160*a)/RATE*TAU;d[i]=(Math.sin(p)*.3+Math.sin(q)*.16)*(.45+.55*Math.sin(t*3.1+4*a)**2)+noise()*.03}})),
  /* Field crickets by the pulse, and katydids saying their name. */
  crickets:c=>loop(c,bake(c,8,(d,n)=>{const C=Array.from({length:7},()=>({f:rand(4100,5000),r:rand(1.1,2.3),o:rand(0,6),v:rand(.03,.11)}));
   for(let i=0;i<n;i++){const t=i/RATE;let a=0;for(const q of C){const u=(t*q.r+q.o)%1;if(u<.42)a+=Math.sin(t*q.f*TAU)*Math.max(0,Math.sin(u/.14*Math.PI))**2*q.v}d[i]=a}})),
  katydids:c=>loop(c,bake(c,7,(d,n)=>{const C=Array.from({length:4},()=>({r:rand(.75,.95),o:rand(0,3),v:rand(.06,.13)}));let w=0;
   for(let i=0;i<n;i++){const t=i/RATE;w=w*.35+noise()*.65;let a=0;for(const q of C){const u=(t*q.r+q.o)%1,k=Math.floor(u/.17);if(k<3&&u%.17<.12)a+=Math.sin((u%.17)/.12*Math.PI)*Math.abs(Math.sin(t*62*Math.PI))*q.v}d[i]=a*w*Math.sin(t*5200*TAU)}})),
  hum:c=>loop(c,bake(c,4,(d,n)=>{let w=0;for(let i=0;i<n;i++){const t=i/RATE;w+=(noise()-w)*.03;d[i]=Math.sin(t*120*TAU)*.16+Math.sin(t*60*TAU)*.14+Math.sin(t*240*TAU)*.04+w*.9}})),
  /* birds of the city: their real pitch and rhythm, whistled by a sine */
  robin:c=>song(c,3.2,Array.from({length:5},(_,i)=>{const t=i*.58;return [[t,.13,2100+rand(-200,300),2900,.3],[t+.15,.12,2800,2000+rand(0,300),.3],[t+.29,.14,2200,3100+rand(-300,200),.26]]}).flat()),
  cardinal:c=>song(c,3,[...Array.from({length:3},(_,i)=>[i*.42,.34,3900,2000,.3]),...Array.from({length:7},(_,i)=>[1.35+i*.19,.14,1900,2900,.27])]),
  sparrow:c=>song(c,1.9,Array.from({length:5},(_,i)=>[i*.36+rand(0,.08),.075,3400+rand(-300,300),4600,.24,90,350,.3])),
  coo:c=>song(c,2.4,[[0,.38,330,400,.3,27,12,.3],[.42,.8,420,345,.34,27,16,.3],[1.3,.3,350,390,.24,27,12,.3],[1.65,.6,400,330,.3,27,16,.3]]),
  gull:c=>song(c,2.6,[[0,.5,900,1500,.2,0,0,.7],[.55,.3,1550,1050,.26,0,0,.7],[.9,.28,1560,1040,.26,0,0,.7],[1.25,.28,1540,1000,.24,0,0,.7],[1.6,.3,1500,950,.18,0,0,.7]]),
  crow:c=>bake(c,1.9,d=>{for(const at of[0,.55,1.1]){let p=0;const o=at*RATE|0,n=.3*RATE|0;for(let i=0;i<n;i++){const u=i/n;p+=(560-130*u+noise()*120)/RATE*TAU;let a=0;for(let k=1;k<6;k++)a+=Math.sin(p*k)/(k**.5);d[o+i]+=a*.11*Math.sin(Math.PI*u)**.5}}}),
  /* machines and animals, all heard from a distance */
  siren:c=>bake(c,14,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/RATE,yelp=t>6.5&&t<10,u=yelp?t*3.1%1:t*.21%1,f=620+760*(u<.45?u/.45:1-(u-.45)/.55);p+=f/RATE*TAU;d[i]=(Math.sin(p)+.35*Math.sin(p*2)+.2*Math.sin(p*3))*.22*Math.min(1,t/3,(14-t)/4)}}),
  horn:c=>bake(c,1.1,(d,n)=>{const long=.75;for(let i=0;i<n;i++){const t=i/RATE,g=t<.13||t>.24&&t<.24+long?1:0;let a=0;for(const f of[392,494])for(let k=1;k<7;k++)a+=Math.sin(t*f*k*TAU)/k;d[i]=(d[i-1]||0)*.3+a*g*.07}}),
  /* The three-note chord of an electric train's horn: two long, one short, one long. */
  trainhorn:c=>bake(c,8,(d,n)=>{for(const [a,b] of[[0,1.7],[2.2,3.9],[4.4,4.9],[5.3,7.7]])for(let i=a*RATE|0;i<b*RATE;i++){const t=i/RATE,g=Math.min(1,(t-a)/.08,(b-t)/.25);let s=0;for(const f of[311,370,470])for(let k=1;k<6;k++)s+=Math.sin(t*f*k*TAU)/k**1.2;d[i]=s*g*.07}}),
  bark:c=>bake(c,2.2,d=>{for(const at of[0,.32,.95,1.25]){let p=0;const o=at*RATE|0,n=.15*RATE|0;for(let i=0;i<n;i++){const u=i/n;p+=(330+260*Math.sin(Math.PI*u)+noise()*60)/RATE*TAU;d[o+i]+=(Math.sin(p)+.7*Math.sin(p*2)+.5*Math.sin(p*3)+noise()*.5)*.22*Math.sin(Math.PI*u)**.7}}}),
  beeper:c=>bake(c,6,(d,n)=>{for(let i=0;i<n;i++){const t=i/RATE;if(t%1<.5)d[i]=(Math.sin(t*1250*TAU)+.3*Math.sin(t*3750*TAU))*.17*Math.min(1,(t%1)*200,(.5-t%1)*200)}}),
  bell:c=>bake(c,5,(d,n)=>{for(let i=0;i<n;i++){const t=i/RATE;let a=0;for(const [k,v,z] of[[.5,.4,.5],[1,.5,.8],[1.19,.35,1],[1.5,.2,1.3],[2,.4,1.7],[2.74,.18,2.6],[3.76,.1,3.5]])a+=Math.sin(t*329*k*TAU)*v*Math.exp(-t*z);d[i]=a*.24*Math.min(1,t*400)}}),
  jet:c=>bake(c,26,(d,n)=>{let a=0,b=0;for(let i=0;i<n;i++){const u=i/n,w=noise(),k=Math.sin(Math.PI*u)**2;a+=(w-a)*(.03+.05*k);b+=(a-b)*.25;d[i]=b*2.4*k*(.8+.2*Math.sin(i/RATE*2.1))}}),
  /* Somebody opening up a dirt bike blocks away. */
  dirtbike:c=>bake(c,9,(d,n)=>{let p=0,w=0;for(let i=0;i<n;i++){const t=i/RATE,g=t*.62%1,f=(70+g*85+18*Math.sin(t*.9))*Math.min(1,.7+t*.1);p+=f/RATE;const u=p%1;w+=(noise()-w)*.3;d[i]=(Math.exp(-u*4)*Math.sin(u*TAU*1.5)+w*.3)*.38*Math.sin(Math.PI*t/9)**1.3}}),
  hiss:c=>bake(c,.9,(d,n)=>{let a=0;for(let i=0;i<n;i++){const w=noise();a+=(w-a)*.5;d[i]=(w-a)*.5*Math.exp(-i/n*4.5)*Math.min(1,i/200)}}),
  clack:c=>bake(c,.3,(d,n)=>{let a=0;for(const o of[0,.11]){for(let i=o*RATE|0;i<n;i++){const t=i/RATE-o;a+=(noise()-a)*.25;d[i]+=(a*1.2+Math.sin(t*185*TAU)*.5)*Math.exp(-t*38)*.7}}}),
  drip:c=>song(c,.25,[[0,.05,900,1700,.3],[.06,.1,1300,1500,.1]])
 };
 /* Lay the last part over the first so that a loop has no seam, and make all of them equally loud (.1 rms),
    so that the numbers in levels() compare. */
 function loop(c,b){
  const n=Math.min(b.length>>2,Math.round(b.sampleRate*.7)),m=b.length-n,o=c.createBuffer(b.numberOfChannels,m,b.sampleRate);
  for(let k=0;k<b.numberOfChannels;k++){const s=b.getChannelData(k),d=o.getChannelData(k);d.set(s.subarray(0,m));for(let i=0;i<n;i++){const u=i/n;d[i]=s[i]*Math.sqrt(u)+s[m+i]*Math.sqrt(1-u)}}
  let e=0;const d0=o.getChannelData(0);for(const v of d0)e+=v*v;e=.1/Math.sqrt(e/m+1e-9);for(let k=0;k<b.numberOfChannels;k++){const d=o.getChannelData(k);for(let i=0;i<m;i++)d[i]*=e}
  return o
 }
 const sound=n=>made[n]??=MAKE[n](G.c);
 /* ---------- the graph ---------- */
 function build(c){
  const gain=(to,v=0)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g},filter=(to,type,f,q=.7)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
  for(const k in made)delete made[k];
  G={c,beds:{},cars:[],rails:[],gain,filter};
  G.top=gain(Snd.sfx);G.near=gain(G.top,1);G.wall=filter(G.top,'lowpass',16000,.4);G.out=gain(G.wall,1);
  // Streets and stations answer back.
  const room=c.createConvolver(),R=c.sampleRate,b=c.createBuffer(2,Math.ceil(2.2*R),R);for(let k=0;k<2;k++){const d=b.getChannelData(k);let a=0;for(let i=0;i<d.length;i++){a+=(noise()-a)*.3;d[i]=a*Math.exp(-i/R*3.1)}}
  room.buffer=b;room.connect(G.top);G.echo=gain(room,1);
  const play=(buf,to)=>{const s=c.createBufferSource();s.buffer=buf;s.loop=true;s.connect(to);s.start(0,Math.random()*buf.duration*.9);return s};
  const bed=(k,n,type,f,q,to=G.out)=>{const g=gain(to),l=filter(g,type,f,q);G.beds[k]={g,l,src:play(sound(n),l)}};
  bed('traffic','pink','lowpass',900,.5);bed('highway','pink','bandpass',620,.45);bed('crowd','deep','lowpass',10,.5);
  bed('wind','deep','lowpass',420,.8);bed('leaves','pink','highpass',2600,.4);bed('water','pink','bandpass',520,.6);bed('fountain','pink','highpass',1100,.4);
  bed('rain','pink','highpass',1900,.4);bed('roof','pink','bandpass',900,.6,G.near);bed('crickets','crickets','highpass',2000,.5);bed('katydids','katydids','highpass',2000,.5);
  bed('hum','hum','lowpass',500,.5);bed('station','hum','lowpass',420,.5,G.near);bed('riders','deep','lowpass',10,.5,G.near);
  const voice=(...L)=>{const p=c.createStereoPanner(),v={p,o:null,g:0,L:L.map(([n,type,f,q])=>{const g=gain(p),l=filter(g,type,f,q);return {g,l,src:play(sound(n),l)}})};p.connect(G.out);return v};
  for(let i=0;i<4;i++)G.cars.push(voice(['pink','bandpass',600,.6]));
  for(let i=0;i<2;i++)G.rails.push(voice(['pink','bandpass',420,.6],['deep','lowpass',170,.7],['squeal','highpass',1500,.5]));
  G.bus=voice(['diesel','lowpass',700,.6]);
  // The recordings take the place of the made ones once they are here.
  const load=async(file,...to)=>{try{
   const r=await fetch('audio/ambience/'+file+'.mp3');if(!r.ok)throw Error(r.status);const b=await c.decodeAudioData(await r.arrayBuffer());if(G?.c!==c)return;
   if(!to.length){made.pass=b;return}const l=loop(c,b);
   for(const [k,f] of to){const q=G.beds[k];try{q.src.stop();q.src.disconnect()}catch{}q.l.frequency.value=f;q.src=play(l,q.l);q.rec=true}
  }catch(e){console.warn('City sound unavailable',file,e)}};
  load('traffic-bed',['traffic',2600]);load('sidewalk-walla',['crowd',4200],['riders',3000])
 }
 const set=(p,v,k=.25)=>p.setTargetAtTime(v,G.c.currentTime,k);

 /* ---------- what is around ---------- */
 /* Who hears it: the player, or the free camera. */
 const ear=()=>{const f=Rebuild.flight;return f?{x:f.x,y:f.y,z:f.z,yaw:f.yaw}:{x:P.x,y:P.y+1.6,z:P.z,yaw:P.yaw}};
 const pan=(e,x,z)=>{const a=x-e.x,b=z-e.z;return clamp((a*Math.cos(e.yaw)-b*Math.sin(e.yaw))/Math.max(6,hyp(a,b)),-.85,.85)};
 const GREEN=new Set(['wood','lawn','garden','rough','marsh','turf','green']);
 /* Grass, trees and water within earshot, looked up once you have moved. */
 function look(e){
  if(ground&&hyp(e.x-ground.x,e.z-ground.z)<12)return ground;
  const g={x:e.x,z:e.z,green:0,wood:0,water:null};let n=0;
  for(const r of[6,18,36,60])for(let i=0;i<12;i++){const a=i/12*TAU,x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r,k=GroundCover.at(x,z);if(r<60){n++;if(GREEN.has(k))g.green++;if(k==='wood')g.wood++}if(k==='water'&&(!g.water||r<g.water.r))g.water={x,z,r}}
  g.green/=n;g.wood/=n;g.fountain=null;
  if(has(typeof CityParks))for(const D of CityParks.pages.values())for(const t of D?.values?.()||[])for(const f of t.fountains||[]){let x=0,z=0;const L=f[0].slice(1);for(const q of L){x+=q[0]/L.length;z+=q[1]/L.length}const d=hyp(x-e.x,z-e.z);if(d<75&&(!g.fountain||d<g.fountain.r))g.fountain={x,z,r:d}}
  return ground=g
 }
 const seen=new Map();
 /* Every train near, with its closest car. A train far below the street is not in it. */
 function trains(e,dt){
  const L=[],add=(id,p,mine,el)=>{
   const c=p.cars;if(!c?.length)return;const o=seen.get(id),q=c[0],v=o&&dt>0?Math.min(38,hyp(q.x-o.x,q.z-o.z)/dt):0,w=o?o.v+(v-o.v)*.5:0;seen.set(id,{x:q.x,z:q.z,v:w,t:clock});
   let d=1e9,b=q;for(const k of c){const m=hyp(k.x-e.x,(k.y-e.y)*1.2,k.z-e.z);if(m<d){d=m;b=k}}
   let bend=0;for(let i=1;i<c.length;i++){const a=Math.abs(Math.atan2(Math.sin(c[i].yaw-c[i-1].yaw),Math.cos(c[i].yaw-c[i-1].yaw)));bend=Math.max(bend,a/Math.max(8,hyp(c[i].x-c[i-1].x,c[i].z-c[i-1].z)))}
   if(d<260)L.push({id,x:b.x,y:b.y,z:b.z,d:Math.max(0,d-2),v:w,mine,el,bend,light:p.q?.mode==='T'?.55:1})
  };
  for(const p of Trains.now)add(p.q.id+':'+p.k,p,Trains.ride&&Trains.ride.q===p.q&&Trains.ride.k===p.k);
  for(const p of Metro.trains)add('El:'+p.k,p,Metro.ride?.k===p.k,true);
  for(const [k,o] of seen)if(clock-o.t>3)seen.delete(k);
  return L.sort((a,b)=>(b.mine?1:0)-(a.mine?1:0)||a.d-b.d)
 }
 /* Everything the mix depends on, as plain numbers. */
 function scene(dt){
  const e=ear(),land=Rebuild.surface(e.x,e.z)??e.y-1.6,fly=!!Rebuild.flight,foot=fly?e.y-1.6:P.y;
  const sunk=foot<land-.9&&(has(typeof Riders)?Riders.sunk:true),ride=Hero.riding()&&!fly,car=!fly&&Driver.on||null,bike=car&&Stunts.two(car);
  const inside=!fly&&!!(Home.in||has(typeof Stores)&&Stores.inside);
  const hood=hoodAt(e.x,e.z)?.k||'sub',urban=URBAN[hood]??.3,g=look(e),night=clamp(U.night?.value??0),hour=W.day*24%24;
  const q={e,sunk,ride,car,bike,inside,hood,urban,g,night,hour,high:Math.max(0,e.y-1.6-land),wet:W.weather==='rain',snow:W.weather==='snow'};
  // the street outside: how much gets in, and how dull
  [q.open,q.dull]=sunk?[ride?0:.02,300]:inside?[.13,650]:ride?[.2,900]:car&&!bike?[.34,1500]:[1,16000];
  q.cars=[];q.load=0;q.fast=0;
  if(has(typeof Traffic))for(const c of Traffic.a){const d=hyp(c.x-e.x,c.y-e.y,c.z-e.z),v=Math.abs(c.v||0);if(d>340)continue;
   q.load+=(v+4)/16*soft(d,55);if(v>17)q.fast+=soft(d,110);if(d<70&&v>1.5)q.cars.push({o:c,x:c.x,z:c.z,d,v})}
  q.cars.sort((a,b)=>a.d-b.d);
  q.people=0;if(has(typeof Crowd))for(const p of Crowd.a)if(p.up){const d=hyp(p.x-e.x,p.z-e.z);if(d<60)q.people+=soft(d,11)*(p.mode==='stand'||p.mode==='sit'?1.4:.7)}
  q.riders=0;if(has(typeof Riders))for(const p of Riders.a)if(p.up!==false){const d=hyp(p.x-e.x,p.z-e.z);if(d<50&&Math.abs((p.y??foot)-foot)<4)q.riders+=soft(d,10)}
  q.rails=trains(e,dt);
  q.bus=null;for(const b of Buses.live){const d=hyp(b.p.x-e.x,b.p.y-e.y,b.p.z-e.z);if(d<80&&(!q.bus||d<q.bus.d))q.bus={o:b,x:b.p.x,z:b.p.z,d,v:Math.abs(b.v||0),mine:!!(Buses.ride&&d<9)}}
  return q
 }
 /* How loud each bed should be: a plain function of the scene, for the test too. */
 function levels(q,wind=.5){
  const quiet=q.night,din=q.urban*(.55+.45*(1-quiet)),up=1/(1+q.high/90),land=q.g;
  const day=1-quiet,dry=!q.wet&&!q.snow;
  return {
   traffic:clamp(.04+.13*din+.085*Math.sqrt(q.load),0,.5)*up*(1-.35*land.green),
   highway:clamp(.35*Math.sqrt(q.fast),0,.7)*up,
   crowd:clamp(.1*Math.sqrt(q.people),0,.32)*(q.high<12?1:0),
   wind:.03+.08*wind+clamp(q.high/160)*.4+(land.water?.04:0)+(q.wet||q.snow?.05:0),
   leaves:(land.green*.1+land.wood*.25)*(.3+wind),
   water:land.water?.45*soft(land.water.r,26)*(.55+.45*Math.sin(clock*1.3)*Math.sin(clock*.47)):0,
   fountain:land.fountain?.6*soft(land.fountain.r,14):0,
   rain:q.wet?.7:0,roof:q.wet&&(q.car&&!q.bike||q.ride&&!q.sunk||q.inside)?.3:0,
   crickets:dry?quiet*clamp(.12+land.green*1.1-q.urban*.1)*.24:0,
   katydids:dry?quiet*clamp(land.wood*1.6+land.green*.3)*.2:0,
   hum:q.urban>.7?.07+.07*quiet:0,
   station:q.sunk?.22:0,riders:clamp(.12*Math.sqrt(q.riders),0,.32)*(q.sunk||q.ride||Hero.inside()?1:.6)
  }
 }
 /* ---------- single sounds ---------- */
 let count=0;const played=[];
 /* name, loudness, side; far: dull and with an echo */
 function once(n,v,side=0,{rate=1,far=0,to=G.out,at=0,drift=0}={}){
  const b=made[n]||MAKE[n]&&sound(n);if(!b||count>14)return;const c=G.c,t=c.currentTime+at,s=c.createBufferSource(),g=G.gain(to,v),p=c.createStereoPanner(),l=G.filter(p,'lowpass',far?rand(900,2300):12000,.4);
  p.disconnect();p.connect(g);let e=null;if(far){e=G.gain(G.echo,far*.5*(to===G.out?S?.open??1:1));g.connect(e)}
  p.pan.setValueAtTime(side,t);if(drift)p.pan.linearRampToValueAtTime(clamp(side+drift,-.9,.9),t+b.duration/rate);
  s.buffer=b;s.playbackRate.value=rate;s.connect(l);s.start(t);count++;s.onended=()=>{count--;for(const q of[s,l,p,g,e])q?.disconnect()};
  played.push(n);if(played.length>60)played.shift()
 }
 const side=()=>rand(-.85,.85),hours=(q,a,b)=>q.hour>=a&&q.hour<b?1:0;
 const calm=q=>!q.wet&&!q.snow&&q.high<60?1-q.night:0;
 /* every: seconds between two on average where w is 1. w: how likely here and now. */
 const EVENTS={
  robin:{every:16,w:q=>calm(q)*clamp(q.g.green*1.5+.12)*(hours(q,5,9)?2:.8),go:()=>once('robin',rand(.05,.16),side(),{rate:rand(.95,1.07)})},
  cardinal:{every:26,w:q=>calm(q)*clamp(q.g.green*1.5+.05),go:()=>once('cardinal',rand(.05,.13),side(),{rate:rand(.95,1.05)})},
  sparrow:{every:9,w:q=>calm(q)*(.35+.4*q.urban),go:()=>once('sparrow',rand(.04,.12),side(),{rate:rand(.93,1.1)})},
  coo:{every:24,w:q=>calm(q)*(q.urban>.5?1:.1)*(q.g.wood>.3?0:1),go:()=>once('coo',rand(.1,.22),side(),{rate:rand(.94,1.05)})},
  crow:{every:60,w:q=>calm(q)*clamp(q.g.green+.15),go:()=>once('crow',rand(.06,.13),side(),{far:.4,rate:rand(.94,1.04)})},
  gull:{every:15,w:q=>q.g.water&&q.g.wood<.3?calm(q):0,go:()=>once('gull',rand(.08,.18),side(),{far:.3,rate:rand(.92,1.08)})},
  horn:{every:22,w:q=>q.urban*(.25+.75*Crowd.share()/8)*clamp(q.load+.3),go:()=>once('horn',rand(.05,.15),side(),{far:1,rate:rand(.82,1.15)})},
  siren:{every:115,w:q=>Police.n?0:q.urban*(.8+.4*q.night),go:()=>{const s=side();once('siren',rand(.07,.16),s,{far:1,drift:-s*1.6,rate:rand(.95,1.03)})}},
  bark:{every:55,w:q=>/south|north|west|twin|ne|stone|line|sub|yunk|fish/.test(q.hood)?.9-.3*q.night:.1,go:()=>once('bark',rand(.08,.18),side(),{far:.8,rate:rand(.75,1.25)})},
  beeper:{every:110,w:q=>hours(q,7,17)*q.urban,go:()=>once('beeper',rand(.03,.07),side(),{far:.8,rate:rand(.9,1.1)})},
  dirtbike:{every:210,w:q=>/north|west|south|fish|ne/.test(q.hood)&&!q.wet&&!q.snow?hours(q,13,23):0,go:()=>{const s=side();once('dirtbike',rand(.1,.2),s,{far:1,drift:-s*1.8})}},
  jet:{every:120,w:q=>hours(q,6,23.5)*clamp(1.15-hyp(q.e.x-AIRPORT[0],q.e.z-AIRPORT[1])/14000,.06,1),go:()=>{const s=side();once('jet',rand(.25,.5),s,{far:.3,drift:-s*1.7,rate:rand(.9,1.1)})}},
  // A crossing somewhere down the line: only where a Regional Rail train is near.
  trainhorn:{every:70,w:q=>Trains.now.some(p=>p.q.mode==='R')&&!q.sunk?1:0,go:()=>once('trainhorn',rand(.05,.1),side(),{far:1})},
  drip:{every:5,in:1,w:q=>q.sunk&&!q.ride?1:0,go:()=>once('drip',rand(.03,.09),side(),{to:G.near,far:1,rate:rand(.8,1.3)})},
  // The next train, heard through the tunnel before it is seen.
  pass:{every:38,in:1,w:q=>q.sunk&&!q.ride&&made.pass&&!q.rails.some(r=>r.d<150)?1:0,go:()=>once('pass',rand(.07,.14),side(),{to:G.near,far:1.2,rate:.8})}
 };
 function events(q,dt){
  for(const k in EVENTS){const o=EVENTS[k];if(!o.in&&(q.sunk||q.open<.12))continue;const w=o.w(q);if(w>0&&Math.random()<dt*w/o.every)o.go()}
  // A church strikes the hour four times a day.
  const h=Math.floor(q.hour);if(wasHour!==null&&h===(wasHour+1)%24&&[9,12,15,18].includes(h)&&q.urban>.28&&!q.sunk){const s=side(),v=rand(.06,.12);for(let i=0;i<((h+11)%12)+1;i++)once('bell',v,s,{far:.7,at:i*2.3})}wasHour=h
 }
 /* ---------- following things ---------- */
 /* Voices keep the one they follow; a free one takes the nearest without a voice. */
 function follow(V,L,tune){
  for(const v of V){v.now=L.find(c=>c.o===v.o||c.id!==undefined&&c.id===v.o);if(!v.now&&v.o!==null){v.o=null;v.free=clock+.35;for(const l of v.L)set(l.g.gain,0,.1)}}
  for(const c of L.slice(0,V.length))if(!V.some(v=>v.now===c)){let v=V.find(v=>!v.now&&clock>(v.free||0));
   if(!v){const w=V.filter(v=>v.now&&!L.slice(0,V.length).includes(v.now))[0];if(w){w.o=null;w.now=null;w.free=clock+.35;for(const l of w.L)set(l.g.gain,0,.1)}continue}
   v.now=c;v.o=c.id??c.o;v.p.pan.cancelScheduledValues(G.c.currentTime);v.p.pan.value=pan(S.e,c.x,c.z)}
  for(const v of V)if(v.now){tune(v,v.now);set(v.p.pan,v.now.mine?0:pan(S.e,v.now.x,v.now.z),.08)}
 }
 function mix(q,dt){
  const l=levels(q,gust);set(G.out.gain,q.open,.2);set(G.wall.frequency,q.dull,.2);set(G.echo.gain,q.sunk?1:.55,.3);
  for(const k in l)set(G.beds[k].g.gain,!G.beds[k].rec&&(k==='crowd'||k==='riders')?0:l[k]*(G.beds[k].rec?1.15:1),k==='water'?.3:.6);
  set(G.beds.wind.l.frequency,260+380*gust,.8);set(G.beds.leaves.l.frequency,2200+1500*gust,.8);
  follow(G.cars,q.cars,(v,c)=>{const n=v.L[0];set(n.g.gain,clamp(.05+c.v/22)*1.2*soft(c.d,9)*(q.wet?1.4:1),.09);set(n.l.frequency,(q.wet?900:420)+c.v*38,.12)});
  // On board, the train's own noise comes from under the floor, not from the street.
  follow(G.rails,q.rails,(v,r)=>{
   const inn=r.mine,to=inn||q.sunk?G.near:G.out;if(v.to!==to){v.to=to;v.p.disconnect();v.p.connect(to);if(q.sunk&&!inn)v.p.connect(G.echo)}
   const s=clamp(r.v/20),k=(inn?.45:soft(r.d,r.el?30:22)*(r.el?1.25:1)*(q.sunk?1.2:.9))*r.light,[a,b,c]=v.L;
   set(a.g.gain,k*s**1.2*(inn?1:1.7),.12);set(a.l.frequency,inn?260+r.v*12:360+r.v*26,.15);set(b.g.gain,k*(.1+s)*1.5*(r.v>.3?1:.25),.15);
   set(c.g.gain,r.v>3&&r.bend>1/190?k*clamp((r.bend-1/190)*190)*(inn?.25:.5):0,.3);
   // Jointed rail, 39 feet to a length. Most of SEPTA's fast track is welded, so only slow trains and the El knock.
   if(r.v>2.5&&r.d<75&&(r.el||r.v<14)){v.gone=(v.gone||0)+r.v*dt;if(v.gone>11.9){v.gone%=11.9;once('clack',k*.5,pan(q.e,r.x,r.z),{to,rate:rand(.9,1.1)})}}
  });
  const b=q.bus,B=G.bus,n=B.L[0];
  if(b){const to=b.mine?G.near:G.out;if(B.to!==to){B.to=to;B.p.disconnect();B.p.connect(to)}
   set(n.g.gain,(b.mine?.35:1.5*soft(b.d,10))*(.6+clamp(b.v/12)*.5),.15);set(n.l.frequency,420+b.v*45,.2);set(n.src.playbackRate,.85+clamp(b.v/13)*.75,.35);set(B.p.pan,b.mine?0:pan(q.e,b.x,b.z),.1);
   // The brakes let go of their air as it comes to rest.
   if(B.o===b.o&&B.v>.5&&b.v<=.3&&b.d<45)once('hiss',b.mine?.1:.34*soft(b.d,14),b.mine?0:pan(q.e,b.x,b.z),{to,rate:rand(.9,1.1)});B.o=b.o;B.v=b.v>.5?b.v:b.v<=.3?0:B.v}
  else{set(n.g.gain,0,.2);B.o=null}
 }
 /* ---------- when it may be heard ---------- */
 const off=()=>!$('report')||document.hidden||LaunchIntro.on||MainMenu.on||MiniHost.on||Depths.on||Snd.quiet;
 /* Words first, then music, then this. */
 const duck=()=>(has(typeof Voice)&&Voice.busy||window.speechSynthesis?.speaking?.5:1)*(Portable.playing?.3:CarRadio.playing||Tunes.on?.5:1);
 function tick(dt){
  const c=Snd.ctx;if(!c||c.state!=='running')return;
  if(G?.c!==c){if(tried===c||off())return;tried=c;try{build(c)}catch(e){G=null;console.error('City sound unavailable',e);return}}
  const no=off();if(no){if(wasOn){set(G.top.gain,0,.12);wasOn=false}return}
  clock+=dt;gust=clamp(.5+.3*Math.sin(clock*.31)+.2*Math.sin(clock*.113+2)+.12*Math.sin(clock*.83));
  S=scene(dt);mix(S,dt);events(S,dt);set(G.top.gain,1.5*Hud.city*duck(),.3);wasOn=true
 }
 // The menus and the minigames stop the game's own clock, so this looks for itself.
 setInterval(()=>{const n=performance.now(),dt=Math.min(.4,(n-last)/1000);last=n;try{tick(dt)}catch(e){if(!CitySound.error){CitySound.error=e;console.error(e)}}},TICK);
 return {levels,EVENTS,MAKE,once,tick,played,get graph(){return G},get scene(){return S},error:null}
})();
