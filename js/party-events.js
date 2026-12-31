/* party-events.js — local, ambient music encounters on the streamed city grid. */
'use strict';
const PartyEvents=(()=>{
  const clamp01=v=>Math.max(0,Math.min(1,v)), rand=(a,b)=>a+Math.random()*(b-a);
  const defs={
    house:{name:'House party',radius:85,life:180,min:5,max:12,colors:['#f5a94e','#ed6577','#725cf7']},
    rave:{name:'Warehouse rave',radius:145,life:240,min:12,max:26,colors:['#4be5fd','#c54aff','#ff437a']}
  };
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  let event=null,ended=null,timer=60,last=null,clock=0,message='',local=[],serial=0,danceTick=0;
  let audio=null,graph=null,queue=[],index=-1,part=0,partsPlayed=0,failed=0,attempted=false,level=0,desired=false;
  const dev=()=>typeof Dev!=='undefined'&&!!Dev.on;
  const outdoors=()=>Game.mode==='street'&&!Game.space?.interior&&!Home.in&&!(typeof Under==='function'&&Under());
  const inside=()=>typeof Inn!=='undefined'&&Inn.on&&Inn.k==='partyEncounter';
  const busy=()=>!inside()&&!outdoors()||!!(Miss.on||Combat.on||Jobs.j||Snd.combat==='boss'||Snd.score||Snd.beatSession);
  const paused=()=>!!(UI.open||UI.fading||document.hidden);
  const night=t=>t>=.79||t<.24;
  const point=(L,u,v)=>({x:L.x+Math.cos(L.ry)*u+Math.sin(L.ry)*v,z:L.z-Math.sin(L.ry)*u+Math.cos(L.ry)*v});
  function freePoint(p,y){
    if(isWater(p.x,p.z)||cutAt(p.x,p.z,.3)||solidAt(p.x,p.z,.33))return false;
    const q=roadAt(p.x,p.z,18);
    if(q&&q.d<q.r.w+.18)return false;
    const t=typeof nearTrack==='function'?nearTrack(p.x,p.z,6):null;
    if(t&&t.d<3.5&&Math.abs((t.y??y)-y)<3)return false;
    return Math.abs(groundY(p.x,p.z,y)-y)<1.6;
  }
  function candidates(P,kind,tiles=Tiles,manual=false){
    const out=[],max=manual?290:Math.min(defs[kind].radius+45,185);
    const metric=typeof Live!=='undefined'&&Live.on;
    for(const T of metric?LiveLots.near(P,max):tiles.values()){
      // Only use existing loaded lots; no rebuilding or changing collision.
      if(!T.near&&(!T.g0||dist(P,{x:(T.i+.5)*TILE,z:(T.j+.5)*TILE})>max+TILE))continue;
      for(const L of T.lots){
        const house=L.k==='house'||L.k==='row'&&(L.shop==null||L.shop<0);
        const warehouse=L.k==='big'&&L.st===2&&!L.church&&!L.nm;
        if(kind==='house'?!house:!warehouse)continue;
        if(![L.x,L.z,L.y,L.ry,L.w,L.d].every(Number.isFinite))continue;
        const p=point(L,0,L.d/2+.35),d=dist(p,P),r=L.road||ROADS[L.r];
        if(d>max||!manual&&d<30||!r||r.gone||r.c===0||r.ramp||r.lifted(L.s))continue;
        if(!manual&&last&&dist(p,last)<45)continue;
        const takeover=typeof Takeovers!=='undefined'&&Takeovers.active;
        if(takeover&&dist(p,takeover)<32)continue;
        out.push({...p,y:L.y,lot:L,tile:T,kind,street:r.n||'Unnamed street',hood:hoodAt(p.x,p.z).n||'Philadelphia',d});
      }
    }
    if(manual)out.sort((a,b)=>a.d-b.d);
    else for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  function crowdPositions(e){
    const L=e.lot,D=defs[e.kind],people=[],width=e.kind==='house'?L.w/2+2:Math.min(13,L.w/2+3);
    // Use the frontage and adjacent sidewalk, never live traffic lanes or walls.
    for(let row=0;row<5&&people.length<D.max;row++){
      const v=L.d/2+.7+row*.78;
      for(let u=-width+.45;u<width&&people.length<D.max;u+=.87){
        const p=point(L,u+(row%2)*.37,v);
        if(!freePoint(p,L.y)||people.some(q=>dist(p,q)<.69))continue;
        // Leave the entrance and pedestrian approach reasonably open.
        if(Math.abs(u)<.65&&row<2)continue;
        people.push({...p,y:groundY(p.x,p.z,L.y),phase:Math.random()*Math.PI*2});
      }
    }
    return people.length>=D.min?people:null;
  }
  function privateMat(color,emission=false){
    const m=new T3.MeshStandardMaterial({color,roughness:.7,emissive:emission?color:0x000000,emissiveIntensity:emission?1.75:0});
    m.userData.own=true;return m;
  }
  function build(e){
    const D=defs[e.kind],L=e.lot,root=new T3.Group();root.name=D.name;W.city.add(root);e.root=root;
    try{
      e.batches=[];e.lights=[];e.props=[];
      for(let k=0;k<6;k++){
        const people=e.people.filter((p,i)=>i%6===k);if(!people.length)continue;
        const w=whois({seed:3119+k*293,plain:1,body:k%2?'f':'m'});
        const g=fuse(personParts(w,1),{limb:1,shared:false});
        posed(g,k%3===0?'cheer':k%3===1?'wave':'stand');g.deleteAttribute('limb');
        const m=new T3.InstancedMesh(g,MAT.soft,people.length);m.frustumCulled=false;m.castShadow=false;
        root.add(m);e.batches.push({m,people,height:w.h||1});
      }
      // Colored light panels sit just proud of the existing facade. No interior
      // geometry, door state, or collision is altered.
      const flash=privateMat(D.colors[0],true);
      const panelW=e.kind==='rave'?1.8:.68;
      for(const u of [-1,1]){
        const p=point(L,u*Math.min(L.w*.25,4),L.d/2+.08);
        const m=new T3.Mesh(new T3.BoxGeometry(panelW,e.kind==='rave'?.65:1,.06),flash);
        m.position.set(p.x,L.y+Math.min(L.h*.58,5),p.z);m.rotation.y=L.ry;root.add(m);
      }
      e.flash=flash;
      // A single close-range dynamic light; no shadow maps.
      const front=point(L,0,L.d/2+.9),light=new T3.PointLight(D.colors[0],7,13,1.7);
      light.position.set(front.x,L.y+2.7,front.z);root.add(light);e.lights.push(light);
      if(e.kind==='rave'){
        // Speaker stacks and LED strips only on clear ground outside the venue.
        for(const u of [-Math.min(3,L.w*.28),Math.min(3,L.w*.28)]){
          const p=point(L,u,L.d/2+.48);if(!freePoint(p,L.y))continue;
          const body=new T3.Mesh(new T3.BoxGeometry(.6,1.18,.48),privateMat('#1b1d23'));
          body.position.set(p.x,groundY(p.x,p.z,L.y)+.59,p.z);body.rotation.y=L.ry;root.add(body);
          const led=new T3.Mesh(new T3.BoxGeometry(.49,.045,.06),flash);
          const f=point(L,u,L.d/2+.75);led.position.set(f.x,body.position.y+.37,f.z);led.rotation.y=L.ry;root.add(led);
        }
      }
      if(e.entry){
        const p=e.entry,mat=privateMat('#f2d18a',true),m=new T3.Mesh(new T3.BoxGeometry(1.25,.035,.46),mat);
        m.position.set(p.x,groundY(p.x,p.z,L.y)+.04,p.z);m.rotation.y=p.ry;root.add(m);
        if(typeof panel==='function'&&typeof signTex==='function'){
          const sign=panel(signTex('PARTY • ENTER',{bg:'#3a244b',ink:'#fff2ca',center:true,w:512,h:128}),1.65,.45,.8,{double:true});
          sign.position.set(p.x,L.y+2.65,p.z);sign.rotation.y=p.ry;root.add(sign);
        }
      }
      return true;
    }catch(err){disposeTree(root);e.root=null;console.warn('Party scene:',err);return false;}
  }
  const mx=new T3.Matrix4(),pos=new T3.Vector3(),rot=new T3.Euler(),q=new T3.Quaternion(),scale=new T3.Vector3();
  function dance(e){
    const D=defs[e.kind],beat=clock*(e.kind==='rave'?7:5);
    for(const b of e.batches){for(let i=0;i<b.people.length;i++){
      const p=b.people[i],fade=Game.veh&&dist(Game.P,p)<2.5?0:1;
      pos.set(p.x,p.y+Math.max(0,Math.sin(beat+p.phase))*.07,p.z);
      rot.set(0,Math.atan2(e.x-p.x,e.z-p.z)+Math.sin(beat*.37+p.phase)*.22,Math.sin(beat+p.phase)*.07);
      q.setFromEuler(rot);scale.setScalar(b.height*fade);mx.compose(pos,q,scale);b.m.setMatrixAt(i,mx);
    }b.m.instanceMatrix.needsUpdate=true;}
    const color=D.colors[Math.floor(clock*(e.kind==='rave'?2.1:.55))%D.colors.length];
    e.flash.color.set(color);e.flash.emissive.set(color);e.flash.emissiveIntensity=1.2+.75*Math.sin(beat);
    for(const l of e.lights){l.color.set(color);l.intensity=4.5+2*Math.sin(beat);}
  }
  // Distance rolloff, directional balance, and muffled bass at a distance.
  // The listener is the player, not the third-person orbit camera.
  function spatial(P,E,insideCar=false){
    const d=Math.hypot(E.x-P.x,(E.y+1)-(P.y??E.y),E.z-P.z),R=defs[E.kind].radius;
    const near=clamp01(1-d/R),g=near*near*(insideCar?.42:1);
    const h=P.yaw||0,dx=E.x-P.x,dz=E.z-P.z;
    return {gain:g,pan:Math.max(-.85,Math.min(.85,(dx*Math.cos(h)-dz*Math.sin(h))/Math.max(3,Math.hypot(dx,dz)))),cutoff:insideCar?380+900*near:240+15500*near**2,distance:d};
  }
  function catalog(kind){
    const bundled=typeof PARTY_CATALOG==='undefined'?[]:PARTY_CATALOG;
    return [...bundled.filter(t=>typeof t.url==='string'&&t.url.startsWith('audio/parties/')), ...local].filter(t=>t.kind===kind||t.kind==='both');
  }
  function playlist(kind){
    return catalog(kind).map(t=>({...t,sort:Math.random()})).sort((a,b)=>a.sort-b.sort);
  }
  function initAudio(){
    if(audio)return audio;
    audio=new Audio();audio.preload='none';
    audio.addEventListener('ended',()=>{if(event)finishPart();});
    audio.addEventListener('error',()=>{if(!event||index<0)return;if(++failed>=queue.length){audio.pause();desired=false;index=-1;level=0;message='Could not play the party playlist. Check the audio files.';return;}nextTrack(false);});
    audio.addEventListener('playing',()=>{if(desired&&event)failed=0;else audio.pause();});
    return audio;
  }
  function initGraph(){
    if(graph||!audio||!Snd.ctx||!Snd.master)return;
    const c=Snd.ctx;
    if(!c.createMediaElementSource)return;
    try{
      const f=c.createBiquadFilter(),g=c.createGain(),p=c.createStereoPanner?c.createStereoPanner():null;
      f.type='lowpass';f.frequency.value=400;g.gain.value=0;
      const src=c.createMediaElementSource(audio);
      src.connect(f);f.connect(g);
      if(p){g.connect(p);p.connect(Snd.master);}else g.connect(Snd.master);
      graph={c,g,f,p};audio.volume=1;
    }catch(err){console.warn('Party positional audio unavailable:',err);}
  }
  function trackParts(){
    const t=queue[index];
    if(!t)return [];
    const valid=Array.isArray(t.parts)?t.parts.filter(p=>typeof p==='string'&&p.startsWith('audio/parties/')):[];
    return valid.length?valid:[t.url];
  }
  function playPart(){
    const a=initAudio(),parts=trackParts();if(!parts.length)return;
    a.pause();a.src=parts[part];attempted=false;
  }
  function nextTrack(reset=true){
    if(!queue.length)return;
    if(reset)failed=0;
    index=(index+1)%queue.length;partsPlayed=0;
    // A long mix can begin at different sections in short-lived encounters.
    const parts=trackParts();part=Math.floor(Math.random()*parts.length);
    playPart();
  }
  function finishPart(){
    const parts=trackParts();
    if(parts.length>1&&++partsPlayed<parts.length){part=(part+1)%parts.length;playPart();}
    else nextTrack();
  }
  function haltAudio(clear=false){
    desired=false;level=0;
    if(graph)graph.g.gain.setTargetAtTime(0,graph.c.currentTime,.035);
    if(audio)audio.pause();
    attempted=false;
    if(clear){index=-1;part=partsPlayed=0;queue=[];failed=0;if(audio){audio.removeAttribute('src');audio.load();}}
  }
  function mix(){
    if(!event||busy()||paused()||!Snd.musicVol||index<0){if(desired||level||audio&&!audio.paused)haltAudio();return;}
    const a=initAudio(),p=inside()?{gain:1,cutoff:16000,pan:0}:spatial(Game.P,event,!!Game.veh),narrative=typeof Voice!=='undefined'&&Voice.busy||typeof Radio!=='undefined'&&Radio.cur||typeof speechSynthesis!=='undefined'&&speechSynthesis.speaking;
    const g=p.gain*(narrative?.25:1),volume=.8*g*clamp01(Snd.musicVol);
    if(volume<.001){if(desired||level||!a.paused)haltAudio();return;}
    desired=true;initGraph();
    if(graph){
      const {c,f,g:bus,p:pan}=graph,t=c.currentTime;
      bus.gain.setTargetAtTime(volume,t,.12);f.frequency.setTargetAtTime(p.cutoff,t,.18);
      if(pan)pan.pan.setTargetAtTime(p.pan,t,.12);
    }else a.volume=volume;
    if(a.paused&&!attempted){attempted=true;try{a.play()?.catch(()=>{});}catch(err){}}
    level=a.paused?0:clamp01(g);
  }
  // Browser autoplay restrictions: retry only following a genuine interaction,
  // never in a tight frame loop.
  function unlock(){if(desired&&audio?.paused){if(Snd.ctx?.state==='suspended')Snd.ctx.resume()?.catch(()=>{});attempted=false;mix();}}
  function addFiles(files,kind){
    if(!defs[kind])return 0;
    let n=0;
    for(const file of files){
      if(!/\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(file.name)&&!file.type?.startsWith('audio/'))continue;
      const key=kind+':'+file.name+':'+file.size;
      if(local.some(t=>t.key===key))continue;
      local.push({id:'local:'+ ++serial,key,title:file.name,kind,url:URL.createObjectURL(file)});n++;
    }
    if(event?.kind===kind&&index<0){queue=playlist(kind);nextTrack();}
    message=n?n+' local tracks added for this session.':'No new supported audio files.';
    return n;
  }
  function importFiles(kind){
    if(!dev())return;
    const input=document.createElement('input');input.type='file';input.accept='audio/*,.mp3,.wav,.ogg,.m4a,.flac,.opus';input.multiple=true;
    input.onchange=()=>{addFiles(input.files,kind);if(DevUI.on)DevUI.draw();};input.click();
  }
  // Somebody else's in the room: the same house, for as long as theirs lasts, and the same music.
  function join([k,x,z,left,i,at]){
    const kind=k?'rave':'house',key=x+','+z;
    if(event||ended===key||left<5||busy()||paused()||dist(Game.P,{x,z})>330)return;
    const e=candidates(Game.P,kind,Tiles,true).find(c=>dist(c,{x,z})<.1);if(!e)return; // not built here yet
    if(!furnish(e,kind))return;
    e.left=left;e.guest=1;e.key=key;
    queue=catalog(kind).filter(t=>!String(t.id).startsWith('local:'));failed=0;index=queue.length?(i%queue.length)-1:-1;if(queue.length){nextTrack();part=at%trackParts().length;playPart();}
  }
  function furnish(e,k){
    const people=crowdPositions(e);if(!people)return false;
    e.people=people;e.left=defs[k].life;e.discovered=false;
    e.entry=null;
    for(const v of [.8,1.4,2.1,3]){const q=point(e.lot,0,e.lot.d/2+v);if(freePoint(q,e.y)&&people.every(p=>dist(p,q)>.7)){e.entry={...q,ry:e.lot.ry};break;}}
    if(!build(e))return false;
    event=e;last=e;message='';dance(e);return true;
  }
  /* what plays: its place in the list everybody has, and the part of it */
  const track=()=>{const t=queue[index],i=t&&event?catalog(event.kind).filter(q=>!String(q.id).startsWith('local:')).findIndex(q=>q.url===t.url):-1;return i<0?[0,0]:[Math.min(200,i),Math.min(200,part)];};
  function start(kind,manual=false){
    if(manual&&!dev())return false;
    if(event){if(manual)message='End the current encounter first.';return false;}
    if(busy()||paused()){if(manual)message='Use outdoor free roam.';return false;}
    const order=kind?[kind]:night(W.day)&&Math.random()<.55?['rave','house']:['house'];
    for(const k of order){
      if(!defs[k])continue;
      for(const e of candidates(Game.P,k,Tiles,manual)){
        if(!furnish(e,k))continue;
        queue=playlist(k);index=-1;failed=0;nextTrack();return true;
      }
    }
    timer=32;if(manual)message='No suitable loaded block nearby. Try another area.';return false;
  }
  function room(B){
    const rave=event?.kind==='rave',g=B.g,w=rave?8:4.5,d=rave?18:12,colors=defs[rave?'rave':'house'].colors;
    B.shell(-w,w,-d,4.5,rave?'#49515c':'#b19281',{dado:'#343640',top:'#ddc9bd'});
    B.floor(-w,-d,w,0,0,rave?'#535761':'#976e51');B.ceil(-w,-d,w,0,4.5,'#494955');
    for(const x of [-w+.8,w-.8])for(const z of [-3,-7,-d+2]){
      g.bx(x,0,z,.7,.5,1.9,'#292a33');B.hit(x,z,.35,.95);
    }
    g.bx(0,0,-d+1.15,3.6,1.05,.8,'#252834');B.hit(0,-d+1.15,1.8,.4);
    for(const x of [-w+1,w-1]){g.bx(x,0,-d+1.1,.75,1.8,.65,'#22232a');B.hit(x,-d+1.1,.375,.325);for(const y of [.5,1.4])g.cyl(x,y,-d+1.55,.25,.08,'#767789',{rx:Math.PI/2});}
    B.sign(rave?'WAREHOUSE RAVE':'HOUSE PARTY',0,3.7,-d+.2,0,5,.65,{bg:'#262635',ink:'#f4e5ff'});
    for(let i=0;i<3;i++){const x=(i-1)*w*.65;B.light(x,3.5,-d*.52,22,colors[i]);g.box(x,4.33,-d*.52,1.3,.1,.2,colors[i],{glow:2});}
    const crowd=rave?16:8;
    for(let i=0;i<crowd;i++){
      const x=(i%2?1:-1)*(1.5+(i%4>1?1.2:0)),z=-3-Math.floor(i/2)*(rave?1.55:1.35);
      const m=B.npc(x,z,i%2?-.8:.8,{pose:i%3?'cheer':'wave',ghost:1,plain:1});
      const rotation=m.rotation.y,y=m.position.y;let t=i*.75;
      B.I.tick.push(dt=>{t+=dt*3;m.rotation.y=rotation+Math.sin(t)*.22;m.position.y=y+Math.abs(Math.sin(t))*.12;});
    }
    B.use(0,-d+2.3,2,'Talk to the DJ',()=>UI.say('DJ','Stay as long as you like. The party keeps playing inside.'));B.exit();
  }
  function enter(){
    if(!event?.entry||busy()||paused()||typeof Inn==='undefined'||Inn.on||Game.veh||!outdoors())return false;
    if(dist(Game.P,event.entry)>2.7)return false;
    const d={n:defs[event.kind].name,hood:event.hood,hi:'Come in and enjoy the music.',aim:'dance or use the <b>EXIT</b> to return to the street.',extra:1,pos:{...event.entry},sky:.9,build:room};
    Object.defineProperty(INN,'partyEncounter',{value:d,writable:true,configurable:true,enumerable:false});
    Inn.enter('partyEncounter');event.discovered=true;return true;
  }
  function stop(){
    if(inside()){if(!UI.fading)Inn.leave(()=>stop());return;}
    if(!event){message='';return;}
    if(event.guest)ended=event.key;if(event.root)disposeTree(event.root);event=null;haltAudio(true);
    timer=rand(175,290);message='';
  }
  function tick(dt){
    if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(.15,dt);
    if(inside()&&event){
      // Interior coords are deliberately remote from the streamed outdoor lot.
      // Keep the same playlist and event while a guest is inside.
      if(paused()){haltAudio();return;}mix();return;
    }
    if(busy()){if(event)stop();return;}
    if(paused()){if(event)haltAudio();return;}
    clock+=dt;
    if(!event){if((timer-=dt)<=0&&!Net.guest)start();return;}
    const e=event,d=dist(Game.P,e);
    if((e.left-=dt)<=0||d>350||(e.tile.near?!Rebuild.tiles.has(tkey(e.tile.i,e.tile.j)):!e.tile.g0||e.tile.g0.parent!==W.city)||e.root.parent!==W.city){stop();return;}
    e.root.visible=d<160;
    if(d<34&&!e.discovered){e.discovered=true;UI.toast(defs[e.kind].name,e.street+' · '+e.hood,3);}
    danceTick-=dt;if(d<100&&danceTick<=0){danceTick=.055;dance(e);}
    mix();
  }
  function status(){
    if(!dev())return '';
    return (event?defs[event.kind].name+' · '+event.street+' · '+Math.ceil(event.left)+'s · '+(index>=0?queue[index].title:'No music loaded'):'No encounter active')+
      ' | House tracks: '+catalog('house').length+' · Rave tracks: '+catalog('rave').length+(message?' | '+message:'');
  }
  return {start,join,stop,tick,enter,spatial,candidates,crowdPositions,addFiles,importFiles,status,unlock,
    get active(){return event;},get track(){return track();},get audibility(){return level;},get tracks(){return [...local];}};
})();
{
  if(typeof INTER!=='undefined')INTER.push((add,list,mode)=>{
    const e=PartyEvents.active;
    if(mode==='street'&&e?.entry&&!Game.veh&&!(typeof Inn!=='undefined'&&Inn.on)&&!Combat.on)
      add(e.entry.x,e.entry.z,2.5,'Enter '+(e.kind==='rave'?'warehouse rave':'house party'),()=>PartyEvents.enter(),-.5);
  });
  const step=Game.step;Game.step=function(dt){step.call(this,dt);PartyEvents.tick(dt);};
  const pins=cityPins;cityPins=function(all){
    const a=pins(all),e=PartyEvents.active;if(!e?.discovered)return a;
    return [...a,{k:'event',key:'party-encounter',name:e.kind==='rave'?'Warehouse rave':'House party',d:e.street+' · '+Math.ceil(e.left)+'s remaining',x:e.x,z:e.z,b:'♪',bg:'#ac6ae9',big:1}];
  };
  const sky=DevUI.sky;DevUI.sky=function(){
    const base=sky.call(this);if(!Dev.on)return base;
    return base+this.h('House parties and raves')+this.seg([
      this.b('Start nearest house party',()=>PartyEvents.start('house',true)),
      this.b('Start nearest rave',()=>PartyEvents.start('rave',true)),
      this.b('End party encounter',()=>{if(Dev.on)PartyEvents.stop();})
    ])+this.seg([
      this.b('Import house party tracks for this session',()=>PartyEvents.importFiles('house')),
      this.b('Import rave tracks for this session',()=>PartyEvents.importFiles('rave'))
    ])+'<p data-party-state role="status">'+esc(PartyEvents.status())+'</p>';
  };
  const devStep=DevUI.step;DevUI.step=function(){
    devStep.call(this);if(!Dev.on||!this.on)return;
    const status=PartyEvents.status();
    for(const el of document.querySelectorAll('[data-party-state]'))if(el.textContent!==status)el.textContent=status;
  };
  addEventListener('pointerdown',PartyEvents.unlock,true);
  addEventListener('keydown',PartyEvents.unlock,true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)PartyEvents.tick(.001);});
}
