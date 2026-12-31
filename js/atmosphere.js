/* atmosphere.js — bounded procedural city soundscape and occasional original
   exploration score. Original generated ambience clips plus bounded procedural fallback; no per-actor audio graph. */
'use strict';
const Atmosphere=(()=>{
  const unit=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0)),
    lerp=(a,b,t)=>a+(b-a)*t, range=(a,b,r=Math.random)=>lerp(a,b,r());
  const DEFAULT=.8;
  SAVE0_EXTRA.ambienceVol=DEFAULT;
  SAVE0_EXTRA.exploreMusic='intermittent';
  if(!Number.isFinite(Game.save.ambienceVol))Game.save.ambienceVol=DEFAULT;
  if(!Game.save.exploreMusic)Game.save.exploreMusic='intermittent';
  Snd.ambienceVol=Game.save.ambienceVol;
  const modes=['intermittent','continuous','off'];
  const setting=()=>modes.includes(Game.save.exploreMusic)?Game.save.exploreMusic:'intermittent';

  // Original cues in the game's native synthesizer; each uses its own pattern,
  // pace and register, not recordings or melodies from other titles.
  const cues={
    riverDawn:{name:'Schuylkill Dawn',bpm:76,groove:'air',ch:[[55,62,66,69],[52,59,62,67],[48,55,59,64],[50,57,60,66]]},
    rowhomeSunday:{name:'Rowhome Sunday',bpm:91,groove:'pocket',ch:[[53,57,60,64],[55,58,62,65],[52,55,59,62],[57,60,64,67]]},
    marketLights:{name:'Market Street Lights',bpm:106,groove:'pulse',ch:[[48,55,58,63],[51,58,62,65],[56,63,67,70],[53,60,63,67]]},
    nightWindow:{name:'Night Window',bpm:84,groove:'late',ch:[[45,52,59,60],[48,55,62,64],[50,57,60,65],[53,60,64,67]]},
    railMiles:{name:'Between Stations',bpm:88,groove:'rail',ch:[[50,57,61,64],[47,54,59,62],[43,50,54,57],[45,52,55,59]]},
    rainGlass:{name:'Rain on Glass',bpm:70,groove:'glass',ch:[[46,53,57,60],[43,50,53,58],[48,55,58,63],[41,48,55,57]]},
    parkWalk:{name:'A Sunday in Fairmount',bpm:80,groove:'air',ch:[[48,55,60,64],[45,52,55,60],[41,48,53,57],[43,50,57,62]]}
  };
  Object.assign(Snd.songs,cues);
  const cityKeys=new Set(['cc','old','fish','ind','campus']), quietKeys=new Set(['sub','line','stone','twin','ne','west']);
  const urbanWeight={cc:1,old:.88,fish:.82,campus:.9,south:.72,north:.68,ind:.45,west:.55,yunk:.36,twin:.24,ne:.20,stone:.16,line:.09,sub:.07};
  const urban=s=>unit(s.urban??urbanWeight[s.hood]??.25);
  function pool(s){
    if(s.weather==='rain')return ['rainGlass','nightWindow','railMiles'];
    if(s.night>.57)return ['nightWindow','marketLights','rainGlass'];
    if(s.transit)return ['railMiles','riverDawn','nightWindow',...(['L','B','G','P','M'].includes(s.theme)?[s.theme]:['L'])];
    if(s.park)return ['parkWalk','riverDawn','rowhomeSunday','G'];
    if(cityKeys.has(s.hood))return ['marketLights','rowhomeSunday','railMiles','L','B'];
    return ['rowhomeSunday','parkWalk','riverDawn','M','hub'];
  }
  function director(random=Math.random){
    let phase='quiet',left=range(18,40,random),key=null,last=null,forced=false;
    function choose(scene){
      const list=pool(scene).filter(k=>k!==last),p=list.length?list:pool(scene);
      key=p[Math.min(p.length-1,Math.floor(random()*p.length))];last=key;phase='music';left=range(62,100,random);forced=false;
    }
    return {
      tick(dt,s,mode='intermittent',blocked=false){
        if(blocked||!Number.isFinite(dt)||dt<0)return;
        if(mode==='off'&&!forced){if(phase!=='quiet'){phase='quiet';left=range(18,40,random);key=null;}return;}
        if(mode==='continuous'&&phase==='quiet')choose(s);
        left-=dt;
        if(left>0)return;
        if(phase==='music'&&mode!=='continuous'){phase='quiet';key=null;left=range(135,235,random);forced=false;}
        else choose(s);
      },
      play(s,k){if(k){key=k;phase='music';left=85;forced=true;}else choose(s);},
      rest(seconds=150){phase='quiet';key=null;left=seconds;forced=false;},
      get state(){return {phase,left:Math.max(0,left),key,forced};}
    };
  }
  const score=director();
  function spatial(P,E,radius){
    const dx=E.x-P.x,dz=E.z-P.z,dy=(E.y??P.y)-(P.y??E.y),d=Math.hypot(dx,dz,dy||0);
    const h=P.yaw||0,near=unit(1-d/radius);
    return {gain:near*near,pan:Math.max(-.9,Math.min(.9,(dx*Math.cos(h)-dz*Math.sin(h))/Math.max(1,Math.hypot(dx,dz)))),d};
  }
  function levels(s){
    const open=s.outdoor?(1-unit(s.underground)):0,night=unit(s.night),u=urban(s),
      wet=s.weather==='rain'?1:0,snow=s.weather==='snow'?1:0,
      wind=unit(s.wind??.5),pressure=unit(s.density??0),people=unit(s.people??0);
    const exterior=s.cabin?.36:1, park=s.park?.24:1,
      dayTraffic=.55+.45*(1-night), dayCrowd=.22+.78*(1-night);
    return {
      wind:open*exterior*(.018+.025*wind+.025*wet+.025*snow)*(s.park?1.5:1),
      road:open*exterior*(.035+.54*u+.23*pressure)*dayTraffic*park,
      rain:open*exterior*wet*(s.cabin?.13:.10),
      drops:open*wet*(s.cabin?.045:.018),
      crowd:(open*(s.cabin?.23:1)*(.30*u*u+.62*people)*park+(s.station?.13:0))*dayCrowd,
      rail:(s.indoor?0:unit(s.rail??0))*(s.cabin?.36:1)*.30,
      room:s.indoor?.035:s.underground>.6?.024:0,
      bird:open*(s.cabin?.20:1)*(1-night)*(!wet&&!snow?1:0)*(s.park?1:quietKeys.has(s.hood)?.6:.28),
      night:open*(s.cabin?.18:1)*night*(1-wet)*(1-snow)*(s.park?.85:quietKeys.has(s.hood)?.46:.12)
    };
  }

  let graph=null, clock=0, sample=0, scene=null, birdIn=5, footIn=2, nightIn=8, roomIn=7, railIn=4, hornIn=5, currentKey=null, bgGain=-1;
  const zero={wind:0,road:0,rain:0,drops:0,crowd:0,rail:0,room:0,bird:0,night:0};
  function gain(c,parent,value=0){
    const g=c.createGain();g.gain.value=value;g.connect(parent);return g;
  }
  function param(p,v,t,k=.3){p.setTargetAtTime(v,t,k);}
  function disposeGraph(){
    if(!graph)return;
    for(const s of graph.sources){try{s.stop();s.disconnect();}catch(_){}}
    for(const n of graph.nodes){try{n.disconnect();}catch(_){}}
    graph=null;currentKey=null;bgGain=-1;
  }
  function build(c){
    if(graph?.c===c)return graph;
    disposeGraph();
    const g={c,sources:[],nodes:[],layers:{},cars:[],assets:{},urban:null};graph=g;
    const node=n=>(g.nodes.push(n),n);
    // Separate trim for ambience only; still routed through Sound/SFX master.
    g.master=node(gain(c,Snd.sfx,0));
    g.bg=node(gain(c,Snd.mus,0));
    // Original, seam-safe pink-ish noise with very slow variation. Reusing the
    // same short buffers per layer keeps memory and node counts bounded.
    const b=c.createBuffer(1,Math.ceil(c.sampleRate*9),c.sampleRate),d=b.getChannelData(0);
    let v=0,w=0;
    for(let i=0;i<d.length;i++){const r=Math.random()*2-1;v=.96*v+.04*r;w=.7*w+.3*r;d[i]=v*1.85+w*.42+r*.12;}
    // Ease both ends toward a common sample, avoiding a hard loop seam.
    const n=Math.min(Math.floor(c.sampleRate*.10),Math.floor(d.length/3));
    const midpoint=(d[0]+d[d.length-1])*.5;
    for(let i=0;i<n;i++){const u=i/n,j=d.length-1-i;d[i]=lerp(midpoint,d[i],u);d[j]=lerp(midpoint,d[j],u);}
    // A small nonverbal crowd texture: several irregular softly modulated
    // vowel-like sources, mixed at different rates, not intelligible dialogue.
    const rate=Math.min(22050,c.sampleRate),babble=c.createBuffer(1,rate*8,rate),data=babble.getChannelData(0);
    const voices=Array.from({length:6},(_,i)=>({freq:range(82,195),rate:range(.75,2.2),offset:range(0,6.28),phase:0}));
    for(let i=0;i<data.length;i++){
      const t=i/rate;let a=0;
      for(const v of voices){
        const syllable=Math.max(0,Math.sin(t*v.rate*6.283+v.offset))**1.6;
        const pitch=v.freq+13*Math.sin(t*.82+v.offset)+6*Math.sin(t*3.1+v.offset);
        v.phase+=6.283*pitch/rate;
        const vowel=.5+.5*Math.sin(t*.9+v.offset);
        a+=(Math.sin(v.phase)*.35+Math.sin(v.phase*3)*(.09+.17*vowel)+Math.sin(v.phase*5)*(.20-.1*vowel)+Math.sin(v.phase*7)*.08)*syllable;
      }
      const fade=Math.min(1,i/(rate*.08),(data.length-1-i)/(rate*.08));
      data[i]=a*.21*fade;
    }
    function loop(name,buf,type,hz,q,pan=0){
      const s=c.createBufferSource();s.buffer=buf;s.loop=true;
      const f=node(c.createBiquadFilter());f.type=type;f.frequency.value=hz;f.Q.value=q;
      const a=node(gain(c,g.master,0));
      let p=null;if(c.createStereoPanner){p=node(c.createStereoPanner());p.pan.value=pan;f.connect(p);p.connect(a);}else f.connect(a);
      s.connect(f);s.start(c.currentTime,range(0,Math.max(.001,buf.duration-.1)));g.sources.push(s);g.layers[name]={gain:a,filter:f,pan:p,source:s,recorded:false};return g.layers[name];
    }
    loop('wind',b,'lowpass',520,.65,-.18);
    loop('road',b,'lowpass',1300,.55,.13);
    loop('rain',Snd.noise,'highpass',2700,.55,.12);
    loop('drops',b,'bandpass',1150,.8,-.25);
    loop('crowd',babble,'lowpass',2600,.6,.1);
    loop('rail',b,'bandpass',560,.9,-.12);
    loop('room',b,'lowpass',280,.65);
    // Two reusable spatial traffic voices. Tire hiss tracks speed and distance,
    // with naturally moving stereo balance; no per-car oscillators or nodes.
    for(let i=0;i<2;i++)g.cars.push(loop('car'+i,b,'bandpass',380,.8));
    g.events=node(gain(c,g.master,1));
    // Recorded original loops replace fallback sources only after successful
    // decode. Audio still works offline, on an older server, or during loading.
    if(typeof fetch==='function'&&typeof c.decodeAudioData==='function'){
      const assets={road:'traffic-bed.mp3',crowd:'sidewalk-walla.mp3',rail:'rail-pass.mp3'};
      for(const [key,file] of Object.entries(assets)){
        fetch('audio/ambience/'+file).then(r=>{if(!r.ok)throw Error('ambient asset unavailable');return r.arrayBuffer();})
          .then(bytes=>c.decodeAudioData(bytes)).then(buf=>{
            if(graph!==g)return;g.assets[key]=buf;
            if(key==='rail')return; // one-shot train events, not a continuous train
            const layer=g.layers[key],src=c.createBufferSource();src.buffer=buf;src.loop=true;
            src.connect(layer.filter);src.start(c.currentTime,range(0,Math.max(0,buf.duration-.1)));
            const old=layer.source,at=g.sources.indexOf(old);try{old.stop();old.disconnect();}catch(_){}
            if(at>=0)g.sources[at]=src;else g.sources.push(src);
            layer.source=src;layer.recorded=true;
          }).catch(()=>{});
      }
    }
    if(Snd.amb?.g)param(Snd.amb.g.gain,0,c.currentTime,.25);
    graph=g;return g;
  }
  function backgroundGain(v,fast=false){
    if(!graph||bgGain===v)return;
    bgGain=v;param(graph.bg.gain,v,graph.c.currentTime,fast?.06:1.15);
  }
  function speech(){
    return !!((typeof Voice!=='undefined'&&Voice.busy)||(typeof Radio!=='undefined'&&Radio.cur)||(typeof speechSynthesis!=='undefined'&&speechSynthesis.speaking));
  }
  function personalAudio(){
    return !!((typeof CarRadio!=='undefined'&&CarRadio.playing)||(typeof Portable!=='undefined'&&Portable.playing)||(typeof PartyEvents!=='undefined'&&PartyEvents.audibility>.08)||(typeof FriendSongs!=='undefined'&&FriendSongs.playing));
  }
  function paused(){return !!(UI.open||UI.fading||(typeof document!=='undefined'&&document.hidden));}
  function special(){return !!(Snd.quiet||Snd.score||Snd.beatSession||Snd.combat||Snd.rhythmPaused||(typeof Combat!=='undefined'&&Combat.on)||(typeof Final!=='undefined'&&Final.on)||(typeof Open9!=='undefined'&&Open9.on));}
  function freeMode(){return ['street','train','platform','hub'].includes(Game.mode);}
  function sampleScene(){
    const m=Game.mode,street=m==='street',transit=m==='train'||m==='platform';
    const inside=street&&!!((typeof Home!=='undefined'&&Home.in)||(typeof Inn!=='undefined'&&Inn.on)||(typeof Under==='function'&&Under())||W.city?.visible===false);
    const cabin=!!Game.veh||m==='train',underground=inside?1:unit(W.ug||0);
    let P=Game.P;
    if(transit&&Game.line){
      const p=Game.mapPos(),s=Game.T?.s??Game.st?.s??0;
      P={x:p.x,z:p.z,y:Game.line.y(s),yaw:p.a};
    }
    const outdoor=(street&&!inside||transit)&&underground<.98;
    const hood=outdoor&&typeof hoodAt==='function'?(hoodAt(P.x,P.z)?.k||'sub'):'sub';
    const park=outdoor&&typeof isPark==='function'&&isPark(P.x,P.z);
    const nearby=(list,r,height=8)=>list.filter(o=>o.r&&(o.f??1)>.15&&!o.out&&!o.rag&&Math.abs((o.y??P.y)-P.y)<height).map(o=>({o,...spatial(P,o,r)})).filter(a=>a.gain>0).sort((a,b)=>b.gain-a.gain);
    const traffic=typeof Cars!=='undefined'?[...(Cars.a||[])]:[];
    if(typeof Hail!=='undefined')for(const h of Hail.a||[])if(h.T&&h.T.car?.root){
      const q=h.T.car.root.position;traffic.push({x:q.x,y:q.y,z:q.z,r:true,f:1,v:h.T.v});
    }
    const cars=outdoor&&underground<.35?nearby(traffic,145,12):[];
    const peds=outdoor&&underground<.35&&typeof Peds!=='undefined'?nearby(Peds.a||[],85,5):[];
    // Real track geometry decides audibility; an underground track far below
    // the street cannot sound like an elevated train passing overhead.
    let rail=0,railPan=0;
    if(!inside&&typeof nearTrack==='function'){
      const t=nearTrack(P.x,P.z,95);
      if(t&&Number.isFinite(t.y)){
        const dy=t.y-P.y;
        if(transit||dy>-5)rail=unit(1-Math.hypot(t.d,dy*.9)/95);
      }
    }
    const trains=[Game.opp,Game.leaving,...(Game.svc||[]).map(q=>q.T)].filter(t=>t&&t!==Game.T&&t.line&&!t.line.street);
    for(const t of trains){const q=t.car?.root?.position;if(q){
      const sp=spatial(P,q,130);
      if((transit||q.y>P.y-5)&&sp.gain>rail*.35){rail=Math.max(rail,sp.gain);railPan=sp.pan;}
    }}
    const localUrban=urban({hood});
    if(graph)graph.urban=graph.urban===null?localUrban:lerp(graph.urban,localUrban,.10);
    const pressure=cars.reduce((v,c)=>v+c.gain,0),people=peds.reduce((v,c)=>v+c.gain,0);
    const weather=W.squall?'rain':W.weather||'clear',night=unit(Math.max(0,(W.day>.76? (W.day-.76)/.16:W.day<.29?(.29-W.day)/.18:0)));
    return {P,transit,cabin,underground,outdoor,indoor:inside||m==='hub',station:m==='platform',hood,park,weather,night,theme:Snd.style,
      wind:.5+.28*Math.sin(clock*.31)+.16*Math.sin(clock*.113),urban:graph?.urban??localUrban,density:unit(pressure/2.4),people:unit(people/2.3),rail,railPan,cars,peds};
  }
  function layers(s,l,silent){
    const c=graph.c,t=c.currentTime,spoken=speech(),duck=spoken?.58:1,inside=s?.cabin;
    const trim=unit(Game.save.ambienceVol??DEFAULT);
    param(graph.master.gain,silent?0:trim*duck,t,silent?.07:.32);
    for(const k of ['wind','road','rain','drops','crowd','room','rail']) {
      const layer=graph.layers[k],boost=k==='road'?(layer.recorded?1.4:2.8):k==='crowd'?(layer.recorded?1.7:2.15):1;
      param(layer.gain.gain,silent?0:l[k]*boost,t,k==='road'||k==='crowd'?1.2:.45);
    }
    param(graph.layers.wind.filter.frequency,inside?280:400+430*(s?.wind||0),t,.6);
    param(graph.layers.road.filter.frequency,inside?660:1500+(s?.density||0)*1800,t,.35);
    param(graph.layers.rain.filter.frequency,inside?1050:2450,t,.5);
    // Vary the babble rather than playing a constant hiss.
    param(graph.layers.crowd.filter.frequency,inside?950:2500+450*Math.sin(clock*.83),t,.35);
    const voices=s?.cars||[];
    graph.cars.forEach((a,i)=>{
      const v=voices[i],speed=Math.abs(v?.o.v||0),g1=v?(.22+.78*unit(speed/14))*v.gain:0;
      param(a.gain.gain,silent?0:g1*(inside?.15:.62),t,.18);
      param(a.filter.frequency,inside?340:400+speed*60,t,.16);
      if(a.pan)param(a.pan.pan,v?.pan||0,t,.14);
    });
  }
  function eventBus(pan,life=3000){
    const c=graph.c;if(!c.createStereoPanner)return graph.events;
    // One short effect bus per scheduled event; released after its last note.
    const p=c.createStereoPanner();p.pan.value=pan;p.connect(graph.events);
    setTimeout(()=>{try{p.disconnect();}catch(_){}},life);return p;
  }
  function birds(s,l){
    const c=graph.c,t=c.currentTime,bus=eventBus(range(-.8,.8)),v=l.bird*.043;
    const pigeon=cityKeys.has(s.hood)&&Math.random()<.5;
    for(let i=0;i<(pigeon?3:2+Math.floor(Math.random()*4));i++){
      const f=pigeon?range(420,610):range(1750,3400),at=t+i*range(.12,.21);
      Snd.tone(f,pigeon?.19:.085,{at,to:f*range(.7,1.45),v,type:'sine',a:.015,bus});
      if(!pigeon)Snd.tone(f*1.52,.072,{at:at+.028,to:f*.82,v:v*.43,a:.009,bus});
    }
  }
  function nightLife(l){
    const t=graph.c.currentTime,bus=eventBus(range(-.9,.9));
    for(let i=0;i<5;i++)Snd.nz(.045,range(4200,6000),{at:t+i*.12,v:l.night*.021,q:7,a:.008,bus});
  }
  function pedestrian(s){
    const p=s.peds.find(v=>v.d<22&&!v.o.st&&(v.o.gv??v.o.sp??0)>.25);if(!p)return;
    const bus=eventBus(p.pan),v=p.gain*.11;
    for(let i=0;i<3;i++)Snd.nz(.075,range(260,520),{at:graph.c.currentTime+i*.38,v,q:1.2,bus});
  }
  function trainPass(s,l){
    if(l.rail<.025)return;
    const c=graph.c,amp=l.rail*(s.cabin?.6:1),bus=eventBus(s.railPan||range(-.65,.65),Math.max(3000,(graph.assets.rail?.duration||0)*1000+500));
    if(graph.assets.rail){
      const src=c.createBufferSource(),a=gain(c,bus,amp*2.5);src.buffer=graph.assets.rail;src.connect(a);
      src.onended=()=>{try{src.disconnect();a.disconnect();}catch(_){}};
      src.start();return;
    }
    // Audible substitute: rolling wheel rumble, staggered flange clacks,
    // and a receding metallic pitch sweep; no dependency on a recording.
    for(let i=0;i<8;i++){
      const at=c.currentTime+i*.32,v=amp*(.35+.65*Math.sin((i+1)*Math.PI/9));
      Snd.nz(.29,180+i*45,{at,v:v*.9,q:.75,a:.04,bus});
      Snd.nz(.09,980,{at:at+.08,v:v*.38,q:2,bus});
    }
    Snd.tone(320,1.15,{at:c.currentTime+.75,to:155,type:'triangle',v:amp*.25,a:.13,bus});
  }
  function farHorn(s,l){
    if(l.road<.08)return;
    const t=graph.c.currentTime,bus=eventBus(range(-.9,.9)),v=l.road*.11;
    Snd.tone(355,.3,{at:t,v,type:'triangle',a:.045,bus});Snd.tone(448,.28,{at:t,v:v*.5,type:'triangle',a:.045,bus});
  }
  function passingRain(l){
    if(l.drops<=.001)return;
    Snd.nz(.08,range(850,2100),{v:l.drops*.9,a:.008,q:4,bus:eventBus(range(-.8,.8))});
  }
  function tick(dt){
    if(!Snd.ctx||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.25);clock+=dt;
    if(graph?.c!==Snd.ctx){try{build(Snd.ctx);}catch(e){disposeGraph();return;}}
    const locked=paused()||special()||!freeMode(),musicBlocked=locked||personalAudio()||!Snd.musicVol;
    if((sample-=dt)<=0||!scene){
      sample=.22;scene=freeMode()?sampleScene():null;
      const l=scene?levels(scene):zero;
      // Quiet ambience in menus, cutscenes, minigames and pause; combat still
      // has its own sound effects, and neither the engine nor radio is muted.
      const muted=paused()||!freeMode()||Snd.quiet||Snd.beatSession||Snd.rhythmPaused||!!(typeof Open9!=='undefined'&&Open9.on);
      layers(scene,l,muted);
    }
    if(scene&&!musicBlocked)score.tick(dt,scene,setting(),false);
    const active=score.state.phase==='music'&&(!musicBlocked)&&(setting()!=='off'||score.state.forced);
    backgroundGain(active?1:0,musicBlocked);
    if(!scene||locked||!unit(Game.save.ambienceVol??DEFAULT)||!Snd.sfxVol||speech())return;
    const l=levels(scene);
    if((birdIn-=dt)<=0){birdIn=range(5,16);if(l.bird>.05&&Math.random()<l.bird)birds(scene,l);}
    if((nightIn-=dt)<=0){nightIn=range(4,11);if(l.night>.08&&Math.random()<l.night)nightLife(l);}
    if((footIn-=dt)<=0){footIn=range(1.2,3.8);if(!scene.cabin&&scene.peds.length)pedestrian(scene);}
    if((railIn-=dt)<=0){railIn=range(12,34);if(l.rail>.025)trainPass(scene,l);}
    if((hornIn-=dt)<=0){hornIn=range(12,36);if(Math.random()<urban(scene)&&!graph.layers.road.recorded)farHorn(scene,l);}
    if((roomIn-=dt)<=0){roomIn=range(.45,2.1);passingRain(l);}
  }
  // Called only by the base soundtrack scheduler. Other score/beat buses remain
  // untouched, even when exploration music is resting.
  function selection(){
    if(!graph)return null;
    if(typeof document!=='undefined'&&document.hidden){backgroundGain(0,true);return {stop:true};}
    if(!freeMode()||special())return null;
    const s=score.state;
    if(paused()||personalAudio()||!Snd.musicVol||s.phase!=='music'||(setting()==='off'&&!s.forced)){
      backgroundGain(0,true);return {stop:true};
    }
    if(currentKey!==s.key){currentKey=s.key;Snd.step=0;Snd.next=Snd.ctx.currentTime+.04;}
    backgroundGain(1);return {key:s.key,bus:graph.bg};
  }
  // A distinctive low-density arrangement for each cue. The existing loop
  // engine supplies beat/bar timing; no externally sourced musical material.
  function render(S,st,at,bus){
    const bar=(st>>4)%4,s=st%16,ch=S.ch[bar],groove=S.groove,hz=m=>440*2**((m-69)/12);
    const t=(m,d,o)=>Snd.tone(hz(m),d,{at,bus,...o}),z=(d,f,o)=>Snd.nz(d,f,{at,bus,...o});
    const sparse=groove==='air'||groove==='glass',late=groove==='late';
    if(s===0||(!sparse&&s===9)){
      ch.forEach((m,i)=>{t(m+12,sparse?2.5:1.1,{at:at+i*.027,v:sparse?.046:.054,type:'triangle',a:sparse?.18:.035});
        t(m+24,sparse?1.6:.42,{at:at+i*.032,v:.014,type:'sine',a:.05});});
    }
    const bass=sparse?[0,8]:groove==='pulse'?[0,3,6,8,11,14]:groove==='rail'?[0,4,8,12]:[0,6,10,14];
    if(bass.includes(s))t(ch[0]-12+(s===14?7:0),sparse?.7:.28,{v:sparse?.13:.19,type:'triangle',a:.025});
    if(!sparse&&(s===0||s===8||groove==='pulse'&&s===10))Snd.tone(105,.18,{at,bus,to:37,v:.24});
    if(!sparse&&(s===4||s===12))z(.13,late?1050:1650,{v:late?.065:.105,q:.65,a:.015});
    if(s%2===0&&(!sparse||s===6||s===14))z(.035,sparse?3900:6800,{v:sparse?.018:.039,type:'highpass',a:.008});
    const leadSteps=groove==='glass'?[5,13]:groove==='rail'?[2,7,10,15]:groove==='pulse'?[3,6,11,14]:[2,9,14];
    if(leadSteps.includes(s)&&((st>>6)%3!==2||s===2)){
      const n=ch[(bar+s+(st>>6))%ch.length]+(sparse?24:12);
      t(n,sparse?.6:.27,{v:.038,type:'sine',a:.035});
      if(late||groove==='glass')t(n,.5,{at:at+.18,v:.013,type:'sine',a:.06});
    }
  }
  function request(key){score.play(scene||{hood:'sub',night:0},key);currentKey=null;}
  function rest(){score.rest();currentKey=null;backgroundGain(0,true);}
  Snd.atmosphere={selection,render};
  const step=Game.step;Game.step=function(dt){step.call(this,dt);tick(dt);};
  const init=Snd.init;Snd.init=function(){init.call(this);if(this.ctx&&graph?.c!==this.ctx){try{build(this.ctx);}catch(e){disposeGraph();console.warn('Atmosphere unavailable',e);}}};
  const oldBed=Snd.ambience;Snd.ambience=function(v){if(!graph)oldBed.call(this,v);};
  const begin=Game.begin;Game.begin=function(cont){begin.call(this,cont);Snd.ambienceVol=unit(Game.save.ambienceVol??DEFAULT);score.rest(range(18,40));};
  const juke=Game.juke;Game.juke=function(){juke.call(this);request(Snd.style);};
  if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&graph){backgroundGain(0,true);param(graph.master.gain,0,graph.c.currentTime,.065);}
  });
  // Publisher and player can force a short playtest without waiting minutes.
  if(typeof DevUI!=='undefined'){
    const sky=DevUI.sky;DevUI.sky=function(){const base=sky.call(this);if(!Dev.on)return base;
      return base+this.h('Audio and atmosphere')+this.seg([this.b('Preview exploration cue',()=>request()),this.b('Quiet ambience break',rest)])+'<p data-atmosphere-status role="status"></p>';};
    const devStep=DevUI.step;DevUI.step=function(){devStep.call(this);if(!Dev.on||!this.on)return;
      const s=score.state,desc=s.phase==='music'?(cues[s.key]?.name||s.key):'Ambient only';
      for(const e of document.querySelectorAll('[data-atmosphere-status]')){const t=desc+' · '+Math.ceil(s.left)+'s';if(e.textContent!==t)e.textContent=t;}};
  }
  return {director,levels,spatial,pool,tick,selection,render,request,rest,get state(){return score.state;},get graph(){return graph;},get scene(){return scene;}};
})();
