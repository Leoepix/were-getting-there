/* car-radio.js — dashboard stereo, bundled station catalog, and optional browser-local imports. */
'use strict';
const CarRadio = (() => {
  const STATIONS=[
    {id:'all',fm:'88.1',name:'Philly FM'},
    {id:'routes',fm:'91.5',name:'City Routes'},
    {id:'local',fm:'97.3',name:'Local Legends'},
    {id:'night',fm:'104.7',name:'After Hours'}
  ];
  const KEY='wgt-car-radio-v1', DB='wgt-private-radio', STORE='tracks';
  const audio=new Audio();audio.preload='metadata';
  let portable=null, menuPaused=false, menuResume=false;
  const ride=()=>typeof Driver!=='undefined'?Driver.on:Game.veh; // the 1:1 map has its own driving
  const defaults={power:true,paused:false,volume:.58,station:'all',track:null,time:0,shuffle:false,stationOverrides:{}};
  let settings={...defaults}, tracks=[], db=null, active=null, current=null, objectURL=null, blocked=false, fault='', status='', loaded=false, version=0, menuKey='', lastMix=-1, epoch=0, pendingSeek=null, seekDirty=0, screenTick=0;
  try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');settings={...defaults,...s};}catch(e){}
  const clamp01=x=>Math.min(1,Math.max(0,Number.isFinite(+x)?+x:defaults.volume));
  settings.volume=clamp01(settings.volume);
  if(!STATIONS.some(s=>s.id===settings.station))settings.station='all';
  if(!settings.stationOverrides||typeof settings.stationOverrides!=='object'||Array.isArray(settings.stationOverrides))settings.stationOverrides={};
  const bundled=(typeof RADIO_CATALOG==='undefined'?[]:RADIO_CATALOG).filter(t=>typeof t.url==='string'&&t.url.startsWith('audio/radio/')).map(t=>({...t,bundled:true,station:STATIONS.some(s=>s.id===settings.stationOverrides[t.id]&&s.id!=='all')?settings.stationOverrides[t.id]:t.station}));
  tracks=bundled.slice();
  const existingBundle=t=>bundled.find(b=>t.id.startsWith(b.sourceName+'|'+b.sourceBytes+'|'));
  const station=()=>STATIONS.find(s=>s.id===settings.station)||STATIONS[0];
  const playlist=()=>tracks.filter(t=>settings.station==='all'||t.station===settings.station);
  const titleOf=name=>String(name).replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim();
  const classify=name=> /dark|night|midnight|after.hours|seam/i.test(name)?'night':/route|street|station|rail|septa|line|fairmount|transit/i.test(name)?'routes':'local';
  const format=t=>Number.isFinite(+t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';
  const menu=()=>document.getElementById('cr-menu');
  const playing=()=>!!(active&&settings.power&&!settings.paused&&!audio.paused&&!audio.ended&&!blocked&&!fault);
  // Only a position in the built-in catalog can leave this browser. In particular,
  // local tracks have file names in their IDs, so never serialize a track object.
  function broadcast(){
    if(!playing()||!current?.bundled||current.blob||!settings.volume||!Number.isFinite(audio.currentTime))return null;
    const i=RADIO_CATALOG.findIndex(t=>t.id===current.id&&t.url===current.url);
    return i<0?null:[i,Math.round(audio.currentTime*10),Math.max(1,Math.round(settings.volume*100))];
  }
  const canPlay=()=>!!(!menuPaused&&active&&settings.power&&!settings.paused&&current);
  const sort=()=>tracks.sort((a,b)=>a.title.localeCompare(b.title,undefined,{numeric:true,sensitivity:'base'}));
  function save(){
    if(current&&Number.isFinite(audio.currentTime)){settings.track=current.id;settings.time=pendingSeek===null?audio.currentTime:pendingSeek;}
    try{localStorage.setItem(KEY,JSON.stringify(settings));}catch(e){}
  }
  function write(records){
    if(!db)return Promise.resolve(false);
    return new Promise(resolve=>{
      try{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
        for(const t of records)store.put(t);
        tx.oncomplete=()=>resolve(true);tx.onerror=tx.onabort=()=>resolve(false);
      }catch(e){resolve(false);}
    });
  }
  function openDB(){
    return new Promise(resolve=>{
      if(!window.indexedDB){resolve(false);return;}
      try{const req=indexedDB.open(DB,1);
        req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'});};
        req.onerror=req.onblocked=()=>resolve(false);
        req.onsuccess=()=>{
          db=req.result;
          db.onversionchange=()=>{db.close();db=null;};
          const tx=db.transaction(STORE,'readonly'),get=tx.objectStore(STORE).getAll();
          get.onerror=()=>resolve(false);
          get.onsuccess=()=>{const merged=new Map();
            for(const t of get.result.filter(t=>t.blob instanceof Blob)){
              const b=existingBundle(t);
              if(b){if(settings.track===t.id)settings.track=b.id;if(!settings.stationOverrides[b.id]&&t.station!==b.station&&STATIONS.some(s=>s.id===t.station&&s.id!=='all')){b.station=t.station;settings.stationOverrides[b.id]=t.station;}continue;}
              merged.set(t.id,t);
            }
            for(const t of tracks)merged.set(t.id,t);tracks=[...merged.values()];sort();resolve(true);};
        };
      }catch(e){resolve(false);}
    });
  }
  function loadedTrack(){
    if(!playlist().length&&tracks.length)settings.station='all';
    const p=playlist(),t=p.find(t=>t.id===settings.track)||p[0];
    if(t){const resume=t.id===settings.track?settings.time:0;select(t,false,resume);}
  }
  function mix(force=false){
    const spoken=typeof Voice!=='undefined'&&Voice.busy,narrative=spoken||(typeof Radio!=='undefined'&&Radio.cur)||(typeof speechSynthesis!=='undefined'&&speechSynthesis.speaking);
    const personal=portable?.mix(narrative);
    const moment=typeof FriendSongs!=='undefined'&&FriendSongs.mix(narrative);
    const live=playing()||personal||moment;
    const nearby=streetMix(live,narrative);
    // Duck only the game soundtrack, never engines, dialogue, or sound effects.
    if(Snd.ctx&&Snd.mus){
      const party=typeof PartyEvents==='undefined'?0:PartyEvents.audibility;
      const target=live?0:Snd.musicVol*.5*(1-nearby)*(1-.85*party)*(spoken?.45:1);
      if(force||!nearby&&target!==lastMix||Math.abs(target-lastMix)>.002){Snd.mus.gain.setTargetAtTime(target,Snd.ctx.currentTime,.12);lastMix=target;}
    }
    const v=clamp01(settings.volume)*(narrative ? .23 : 1);
    if(Math.abs(audio.volume-v)>.002)audio.volume=v;
  }
  // One nearest stereo, played from our own game files. Hysteresis prevents two
  // passing cars from taking turns every frame. A passenger hears their driver.
  let street=null, source=null, stationIndex=-1, lastAttempt=0;
  function quietStreet(){
    if(source===null)return;
    street.pause();source=null;stationIndex=-1;
    street.removeAttribute('src');street.load();
  }
  function streetMix(live,narrative){
    const driver=typeof RoomPlay!=='undefined'&&RoomPlay.driver;
    if(menuPaused||live||active||typeof Net==='undefined'||!Net.world||!Net.id||!outside()||(Game.veh&&!driver)||
       document.hidden||!Snd.musicVol||Snd.combat==='boss'||Snd.score||Snd.beatSession){
      quietStreet();return 0;
    }
    const now=performance.now(),P=Game.P;
    let best=24,tune=null;
    for(const [id,q] of Net.a){
      if(!q.open||driver&&id!==driver||!Array.isArray(q.radio)||!Number.isFinite(q.radioAt)||now-q.radioAt>1500)continue;
      const [i,time,vol]=q.radio,t=RADIO_CATALOG[i];
      if(!Number.isInteger(i)||!t||!t.url.startsWith('audio/radio/')||!Number.isInteger(time)||time<0||time>864000||
         !Number.isInteger(vol)||vol<1||vol>100)continue;
      const dist=driver?0:Math.hypot(q.x-P.x,q.y-P.y,q.z-P.z);
      const d=dist-(source===id?1.5:0);
      if(dist>=24||!(d<best))continue;
      best=d;tune={id,i,time:time/10+(now-q.radioAt)/1000,vol:vol/100,dist,url:t.url};
    }
    if(!tune){quietStreet();return 0;}
    if(!street)street=new Audio();
    if(source!==tune.id||stationIndex!==tune.i){
      street.pause();source=tune.id;stationIndex=tune.i;street.src=tune.url;lastAttempt=-Infinity;
    }
    if(street.readyState>=1&&Number.isFinite(street.duration)&&Math.abs(street.currentTime-tune.time)>.85&&!street.seeking)
      street.currentTime=Math.min(tune.time,Math.max(0,street.duration-.1));
    const gain=driver?1:.68*(1-tune.dist/24)**2;
    street.volume=clamp01(gain*tune.vol*Snd.musicVol*(narrative ? .23 : 1));
    if(street.paused&&!street.ended&&now-lastAttempt>3000){
      lastAttempt=now;street.play()?.catch(()=>{});
    }
    return street.paused?0:gain*tune.vol;
  }
  window.addEventListener('pagehide',quietStreet);
  window.addEventListener('visibilitychange',()=>{if(document.hidden)quietStreet();});
  function pause(){
    epoch++;audio.pause();mix(true);save();refresh();
  }
  function play(){
    if(!current&&playlist().length)select(playlist()[0],false);
    if(!canPlay()){refresh();return;}
    fault='';blocked=false;const token=++epoch;
    // A rejected autoplay attempt is not retried every frame. A real control
    // click / keypress can resume it without resetting the playlist.
    const p=audio.play();
    if(p&&p.catch)p.catch(err=>{if(token!==epoch)return;blocked=err.name==='NotAllowedError';fault=blocked?'':'Unable to play this file';mix(true);refresh();});
    refresh();
  }
  function select(t,autoplay=true,resume=0){
    if(!t)return false;
    epoch++;audio.pause();if(objectURL)URL.revokeObjectURL(objectURL);
    current=t;settings.track=t.id;settings.time=Math.max(0,+resume||0);pendingSeek=settings.time;
    objectURL=t.bundled?null:URL.createObjectURL(t.blob);audio.src=t.bundled?t.url:objectURL;blocked=false;fault='';
    if(autoplay){settings.power=true;settings.paused=false;play();}
    save();refresh(true);return true;
  }
  function tune(id,autoplay=true){
    if(!STATIONS.some(s=>s.id===id))return;
    settings.station=id;const p=playlist();
    if(!p.some(t=>current&&t.id===current.id)){
      if(p.length)select(p[0],false);
      else{pause();audio.removeAttribute('src');audio.load();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;current=null;pendingSeek=null;settings.track=null;settings.time=0;}
    }
    if(autoplay&&settings.power&&!settings.paused)play();
    save();refresh(true);
  }
  function stationStep(d){
    // Cycle all presets, including an empty station so the assignment UI stays accessible.
    const i=STATIONS.findIndex(s=>s.id===settings.station);
    tune(STATIONS[(i+d+STATIONS.length)%STATIONS.length].id);
  }
  function skip(d=1,automatic=false){
    const p=playlist();if(!p.length)return;
    if(d<0&&!automatic&&audio.currentTime>3){audio.currentTime=0;save();refresh();return;}
    let i=p.findIndex(t=>current&&t.id===current.id),n=(i+d+p.length)%p.length;
    if(settings.shuffle&&d>0&&p.length>1){let a=Math.floor(Math.random()*(p.length-1));if(a>=i&&i>=0)a++;n=a;}
    select(p[n],!!(settings.power&&!settings.paused));
  }
  function power(){
    settings.power=!settings.power;if(settings.power){settings.paused=false;play();}else pause();
    save();refresh();
  }
  function toggle(){
    if(!current){if(!tracks.length){openMenu();return;}loadedTrack();}
    if(playing()){settings.paused=true;pause();}
    else{settings.power=true;settings.paused=false;play();}
    save();refresh();
  }
  function setVolume(v){settings.volume=clamp01(v);mix();save();refresh();}
  function seek(v){if(current&&Number.isFinite(audio.duration)){audio.currentTime=Math.max(0,Math.min(audio.duration,v));pendingSeek=null;save();refresh();}}
  async function importFiles(files,group='auto',autoplay=true){
    const accepted=[...files].filter(f=>!f.name.startsWith('.')&&/\.(mp3|ogg|opus|wav|m4a|aac|flac|webm)$/i.test(f.name));
    const seen=new Set(tracks.map(t=>t.id)),added=[];
    for(const f of accepted){const id=f.name+'|'+f.size+'|'+f.lastModified;if(seen.has(id)||existingBundle({id}))continue;seen.add(id);
      added.push({id,title:titleOf(f.name),station:STATIONS.some(s=>s.id===group&&s.id!=='all')?group:classify(f.name),blob:f});
    }
    if(!added.length){status=accepted.length?'Those songs are already in your library.':'No supported audio files selected.';refresh();return 0;}
    tracks.push(...added);sort();version++;status='Importing '+added.length+' tracks…';
    if(!playlist().length)settings.station='all';
    if(!current||!playlist().some(t=>t.id===current.id))select(playlist()[0],false);
    if(autoplay){settings.power=true;settings.paused=false;play();}
    refresh(true);
    // Persist immediately; files never leave this origin, and session playback
    // still works if the browser denies storage or exceeds its quota.
    const persisted=loaded?await write(added):await ready.then(()=>write(added));
    status=persisted?added.length+' tracks imported and saved on this browser.':added.length+' tracks loaded for this session (browser storage unavailable).';
    refresh(true);return added.length;
  }
  async function assign(t,id){
    if(!t||!STATIONS.some(s=>s.id===id&&s.id!=='all'))return;
    const was=playing();t.station=id;version++;if(t.bundled){settings.stationOverrides[t.id]=id;save();}else await write([t]);
    if(settings.station!=='all'&&!playlist().some(x=>x.id===current?.id))tune(settings.station,was);
    refresh(true);
  }
  audio.addEventListener('loadedmetadata',()=>{
    if(pendingSeek!==null){try{audio.currentTime=Math.min(pendingSeek,Math.max(0,(audio.duration||0)-.2));}catch(e){}pendingSeek=null;}refresh();
  });
  audio.addEventListener('playing',()=>{blocked=false;fault='';if(!canPlay())audio.pause();mix(true);refresh();});
  audio.addEventListener('pause',()=>{mix(true);refresh();});
  audio.addEventListener('ended',()=>{if(canPlay())skip(1,true);else{mix(true);refresh();}});
  audio.addEventListener('error',()=>{if(!current||!audio.getAttribute('src'))return;fault='Track could not be loaded. Check that the game audio folder is present, or skip the track.';mix(true);refresh();});
  audio.addEventListener('timeupdate',()=>{if(++seekDirty>=10){seekDirty=0;save();}refreshProgress();});
  window.addEventListener('pagehide',save);
  const ready=openDB().then(ok=>{
    loaded=true;sort();version++;
    if(!current)loadedTrack();
    if(active&&settings.power&&!settings.paused)play();
    if(!ok)status=tracks.some(t=>t.bundled)?'Default stations ready. Custom imports last for this session when browser storage is disabled.':'Browser storage is unavailable; imported tracks will last for this session.';
    refresh(true);
  });
  function stateLabel(){if(!settings.power)return 'POWER OFF';if(fault)return 'FILE ERROR';if(blocked)return 'PRESS PLAY';if(!current)return loaded?'NO TRACKS':'LOADING';if(settings.paused)return 'PAUSED';return playing()?'PLAYING':'READY';}
  function refreshProgress(){
    const el=menu();if(!el)return;
    const p=el.querySelector('#cr-seek'),duration=Number.isFinite(audio.duration)?audio.duration:0;
    p.max=String(duration||1);p.disabled=!duration;
    if(document.activeElement!==p)p.value=String(audio.currentTime||0);
    el.querySelector('#cr-time').textContent=format(audio.currentTime)+' / '+format(duration);
  }
  function refresh(force=false){
    const el=menu();if(!el)return;
    const st=station(),p=playlist(),k=settings.station+'|'+version+'|'+(current?.id||'');
    el.querySelector('#cr-station').value=st.id;
    el.querySelector('#cr-freq').textContent=st.fm+' FM  ·  '+st.name;
    el.querySelector('#cr-title').textContent=current?.title||'No tracks available';
    el.querySelector('#cr-state').textContent=stateLabel()+'  ·  '+p.length+' tracks';
    el.querySelector('#cr-msg').textContent=fault||status||(blocked?'Browser blocked autoplay. Press Play.':'');
    el.querySelector('#cr-power').textContent=settings.power?'Power: on':'Power: off';
    el.querySelector('#cr-play').textContent=playing()?'Pause':'Play';
    el.querySelector('#cr-shuffle').textContent=settings.shuffle?'Shuffle: on':'Shuffle: off';
    el.querySelector('#cr-volume-text').textContent=Math.round(settings.volume*100)+'%';
    const vol=el.querySelector('#cr-volume');if(document.activeElement!==vol)vol.value=String(Math.round(settings.volume*100));
    if(force||menuKey!==k){
      menuKey=k;const list=el.querySelector('#cr-tracks');list.replaceChildren();
      if(!p.length){const msg=document.createElement('p');msg.className='dim';msg.textContent='No tracks in this station. Import files or select Philly FM.';list.append(msg);}
      for(const t of p){
        const row=document.createElement('div');row.className='cr-track';
        const b=document.createElement('button');b.type='button';b.className=current===t?'cr-current':'';b.textContent=(current===t?'▶  ':'')+t.title;b.onclick=()=>select(t,true);
        const sel=document.createElement('select');sel.setAttribute('aria-label','Station for '+t.title);
        for(const s of STATIONS.filter(s=>s.id!=='all')){const op=document.createElement('option');op.value=s.id;op.textContent=s.name;sel.append(op);}sel.value=t.station;sel.onchange=()=>assign(t,sel.value);
        row.append(b,sel);list.append(row);
      }
    }
    refreshProgress();
  }
  function openMenu(){
    if(!active||Game.mode!=='street')return;
    if(menu()){UI.card(null);return;}
    const options=STATIONS.map(s=>'<option value="'+s.id+'">'+s.fm+' FM — '+s.name+'</option>').join('');
    const groups='<option value="auto">Auto by song title</option>'+STATIONS.filter(s=>s.id!=='all').map(s=>'<option value="'+s.id+'">'+s.name+'</option>').join('');
    UI.card('<section id="cr-menu"><div class="cr-header"><h2>Car radio</h2><button id="cr-close">Back to driving</button></div><div class="cr-deck"><div class="cr-display"><div id="cr-freq"></div><strong id="cr-title"></strong><div id="cr-state"></div><div class="cr-progress"><input id="cr-seek" type="range" min="0" max="1" step=".1" aria-label="Track position"><span id="cr-time"></span></div></div><div class="cr-buttons"><button id="cr-power">Power</button><button id="cr-prev">◀◀</button><button id="cr-play">Play</button><button id="cr-next">▶▶</button><button id="cr-shuffle">Shuffle</button></div><div class="cr-control"><label>Station <select id="cr-station">'+options+'</select></label><label>Volume <input id="cr-volume" type="range" min="0" max="100" aria-label="Radio volume"><b id="cr-volume-text"></b></label></div></div><div class="cr-import"><label>Optional imports into <select id="cr-group">'+groups+'</select></label><button id="cr-files-btn">Add songs</button><button id="cr-folder-btn">Import folder</button><input id="cr-files" type="file" accept="audio/*,.mp3,.ogg,.m4a,.flac,.wav" multiple hidden><input id="cr-folder" type="file" webkitdirectory multiple hidden><p id="cr-msg" aria-live="polite"></p></div><div id="cr-tracks"></div><p class="dim cr-keys">K radio · J play/pause · [ / ] stations · , / . tracks · − / = volume</p></section>',1);
    const e=menu(),$r=id=>e.querySelector('#cr-'+id);
    $r('close').onclick=()=>UI.card(null);$r('power').onclick=power;$r('play').onclick=toggle;
    $r('prev').onclick=()=>skip(-1);$r('next').onclick=()=>skip(1);$r('shuffle').onclick=()=>{settings.shuffle=!settings.shuffle;save();refresh();};
    $r('station').onchange=()=>tune($r('station').value);$r('volume').oninput=()=>setVolume(+$r('volume').value/100);
    $r('seek').oninput=()=>seek(+$r('seek').value);
    for(const id of ['files','folder']){$r(id+'-btn').onclick=()=>$r(id).click();$r(id).onchange=()=>{importFiles($r(id).files,$r('group').value);$r(id).value='';};}
    menuKey='';refresh(true);
  }
  const commands={k:openMenu,j:toggle,'[':()=>stationStep(-1),']':()=>stationStep(1),',':()=>skip(-1),'.':()=>skip(1),'-':()=>setVolume(settings.volume-.05),'=':()=>setVolume(settings.volume+.05)};
  function screen(v){
    const group=new T3.Group(), m3=v.mot==='bmw_m3_f80';
    group.position.set(...(v.c.userData.radioAnchor||[m3 ? .59 : .10,m3?-.19:-.49,m3?-.805:-.65]));
    const g=new GB();
    g.box(0,0,0,.396,.196,.066,'#17191d');
    g.box(0,0,.036,.388,.19,.010,'#32353c');
    g.box(0,.034,.043,.35,.105,.012,'#0b0e10');
    g.box(0,-.049,.045,.248,.032,.014,'#12151a');
    group.add(g.mesh(MAT.vc,false));
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=156;
    const texture=new T3.CanvasTexture(canvas);texture.colorSpace=T3.SRGBColorSpace;texture.minFilter=T3.LinearFilter;
    const material=new T3.MeshBasicMaterial({map:texture});material.userData.own=true;
    const display=new T3.Mesh(new T3.PlaneGeometry(.335,.091),material);
    display.position.set(0,.035,.051);display.userData.action='k';group.add(display);
    const hits=[display],add=(x,y,w,h,action,color,round=false)=>{
      const geo=round?new T3.CylinderGeometry(w/2,w/2,.029,16).rotateX(Math.PI/2):new T3.BoxGeometry(w,h,.018);
      const mat=new T3.MeshStandardMaterial({color,roughness:.5,metalness:.45});mat.userData.own=true;
      const mesh=new T3.Mesh(geo,mat);mesh.position.set(x,y,.057);mesh.userData.action=action;group.add(mesh);hits.push(mesh);
      const cap=document.createElement('canvas');cap.width=96;cap.height=64;
      const ink=cap.getContext('2d');ink.fillStyle='#101610';ink.fillRect(0,0,96,64);ink.fillStyle='#d9e7dd';ink.font='bold 38px sans-serif';ink.textAlign='center';ink.fillText(({j:'▶Ⅱ',']':'FM',',':'|◀','-':'−','=':'+', '.':'▶|'})[action],48,45);
      const ct=new T3.CanvasTexture(cap);ct.colorSpace=T3.SRGBColorSpace;
      const cm=new T3.MeshBasicMaterial({map:ct});cm.userData.own=true;
      const label=new T3.Mesh(new T3.PlaneGeometry(w*.82,h*.65),cm);label.position.set(x,y,.073);group.add(label);
    };
    add(-.165,-.045,.040,.04,'j','#a0a6ac',true);add(.165,-.045,.04,.04,']','#a0a6ac',true);
    add(-.094,-.048,.04,.028,',','#505763');add(-.032,-.048,.04,.028,'-','#505763');add(.032,-.048,.04,.028,'=','#505763');add(.094,-.048,.04,.028,'.','#505763');
    v.c.add(group);v.c.userData.carRadio={group,canvas,texture,hits,last:''};
    paint(v.c.userData.carRadio);
  }
  function paint(model){
    const st=station(),title=current?.title||'ADD MUSIC',progress=Math.floor(audio.currentTime||0),label=stateLabel(),key=[title,st.id,label,progress,settings.volume].join('|');
    if(model.last===key)return;model.last=key;
    const g=model.canvas.getContext('2d');g.fillStyle='#07100d';g.fillRect(0,0,512,156);
    g.fillStyle=settings.power?'#a9e4bd':'#49534d';g.font='bold 22px monospace';g.fillText(st.fm+' FM  '+st.name.toUpperCase(),16,28);
    let font=34;do{g.font='bold '+font+'px sans-serif';font-=2;}while(g.measureText(title).width>480&&font>15);
    g.save();g.beginPath();g.rect(16,36,480,57);g.clip();g.fillText(title,16,78);g.restore();
    g.font='20px monospace';g.fillText(label+'  '+format(progress),16,113);
    g.textAlign='right';g.fillText('VOL '+Math.round(settings.volume*100),496,113);g.textAlign='left';
    g.fillStyle='#213a2c';g.fillRect(16,132,480,8);
    if(Number.isFinite(audio.duration)&&audio.duration>0){g.fillStyle='#9ee0b8';g.fillRect(16,132,480*clamp01(audio.currentTime/audio.duration),8);}
    model.texture.needsUpdate=true;
  }
  function enter(v){
    quietStreet();
    if(v)portable?.suspend();
    if(!v||v.type!=='car'||v.K?.noRadio||v.K?.ride)return;
    active=v;screen(v);if(settings.power&&!settings.paused&&current)play();
    if(loaded&&!tracks.length&&!CarRadio.hint){CarRadio.hint=true;UI.toast('Car radio',(Inp.touch?'Tap Radio':'Press K')+' to open the stereo and import your songs.',4);}
  }
  function exit(){
    if(!active)return;pause();active=null;mix(true);
    if(menu())UI.card(null);
  }
  // The 1:1 Esc menu freezes simulation ticks, but HTML audio keeps running.
  // Leave the user's stereo power, track, and play/pause preferences unchanged.
  function pauseMenu(on){
    if(menuPaused===on)return;
    menuPaused=on;
    if(on){
      menuResume=menuResume||!audio.paused;
      if(!audio.paused)pause();
      quietStreet();portable?.suspend();
    }
  }
  function tick(dt){
    if(active&&(ride()!==active||Game.mode!=='street'))exit();
    if(menuResume&&!menuPaused){menuResume=false;if(canPlay())play();}
    portable?.sync();
    mix();screenTick-=dt;
    if(screenTick<=0){screenTick=.16;if(active?.c?.userData?.carRadio)paint(active.c.userData.carRadio);}
  }
  function click(e){
    if(!active||UI.open||Game.save.chase||e.button!==0||!active.c.userData.carRadio||!Inp.cv)return;
    if(e.target!==Inp.cv&&!Inp.locked)return;
    const r=Inp.cv.getBoundingClientRect(),x=Inp.locked?0:((e.clientX-r.left)/r.width)*2-1,y=Inp.locked?0:-((e.clientY-r.top)/r.height)*2+1;
    W.cam.updateMatrixWorld(true);active.c.updateWorldMatrix(true,true);
    const ray=new T3.Raycaster();ray.setFromCamera(new T3.Vector2(x,y),W.cam);
    const hit=ray.intersectObjects(active.c.userData.carRadio.hits,false)[0];
    if(hit&&hit.object.userData.action){e.preventDefault();e.stopImmediatePropagation();commands[hit.object.userData.action]();}
  }
  return {ready,stations:STATIONS,enter,exit,tick,pauseMenu,click,commands,openMenu,importFiles,assign,tune,skip,toggle,power,setVolume,seek,mix,broadcast,
    connectPortable(player){portable=player;},get active(){return !!active;},get status(){return status;},
    get tracks(){return tracks.slice();},get current(){return current;},get settings(){return {...settings};},get audio(){return audio;},get playing(){return playing();}};
})();
{
  const on=Drive.on;Drive.on=function(...args){on.apply(this,args);CarRadio.enter(Game.veh);};
  const off=Drive.off;Drive.off=function(...args){CarRadio.exit();off.apply(this,args);};
  const step=Game.step;Game.step=function(dt){step.call(this,dt);CarRadio.tick(dt);};
  const key=Game.onKey;Game.onKey=function(k){
    const ownMenu=document.getElementById('cr-menu');
    if(ownMenu&&(k==='escape'||k==='k')){UI.card(null);return;}
    if(!UI.open&&this.veh?.type==='car'&&!this.veh.K?.noRadio&&this.mode==='street'&&CarRadio.commands[k]){CarRadio.commands[k]();return;}
    key.call(this,k);
  };
  const vol=Snd.setVol;Snd.setVol=function(){vol.call(this);CarRadio.mix(true);};
  addEventListener('mousedown',CarRadio.click,true);
}

