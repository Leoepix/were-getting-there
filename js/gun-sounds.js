/* gun-sounds.js: recordings for the guns that had none of their own. The AK and
   the rocket launcher keep theirs (audio.js). The files are audio/sfx/gun-*.wav,
   cut by raw/sound/guns.py from public domain recordings; SOURCES.md says which
   real gun each one is. A gun's files are fetched when it is first held, and
   until they are there the built-in sounds play. */
'use strict';
const GunSounds=(()=>{
 // Volume of a shot beside the others, and what is heard while reloading. LEVEL sets
 // them all against the AK, whose recording is far quieter.
 const LEVEL=.35;
 const SET={pistol:[1,'pistol'],revolver:[1.25,'pistol'],eoka:[1.3,'pistol'],flare:[.9,'pistol'],shotgun:[1.4,'shells'],twin:[1.55,'twin'],
  smg:[.85,'smg'],mp5:[.8,'smg'],custom:[.8,'smg'],thompson:[.95,'smg'],nailer:[.7,'smg'],rifle:[1.1,'rifle'],m4:[1.05,'rifle'],lr300:[1.05,'rifle'],sar:[1.15,'rifle'],barrett:[1.7,'rifle'],
  bow:[.9,'bow'],longbow:[.8,'longbow'],flamer:[.6,'smg']};
 // Taking a gun out: which sound, and how fast it plays. The AK has its own.
 const RACK={pistol:['pistol'],flare:['twin',1.2],eoka:['twin',1.1],revolver:['revolver'],shotgun:['shotgun'],twin:['twin'],smg:['smg'],mp5:['smg',1.08],custom:['smg',1.15],thompson:['smg',.9],nailer:['rocket',1.2],
  rifle:['rifle'],m4:['rifle',1.06],lr300:['rifle'],sar:['rifle',.94],barrett:['rifle',.78],ak47:[],rocket:['rocket',.8],flamer:['flamer'],bow:['bow'],longbow:['longbow']},LONG=.55;
 let racked=9,due=null,held=null,sound=null;
 const init=Snd.init;Snd.init=function(){const had=this.ctx;init.call(this);if(!had&&this.ctx)for(const n of new Set(Object.values(RACK).map(r=>r[0]).filter(Boolean)))this.loadSample('gun-'+(n==='shotgun'?'pump':'rack-'+n))};
 /* 0 to 1 and back: pulled all the way at the loud part of the sound. */
 const pull=()=>racked<LONG?Math.sin(Math.PI*clamp(racked/LONG))**2:0;
 function rack(w,dt){
  if(w!==held){held=w;sound?.stop(.02);sound=null;due=RACK[w]?w:null;racked=RACK[w]?0:9}else racked+=dt;
  if(!due||!Snd.ctx)return;
  // Files still on their way may come a moment late, not later.
  const [n,rate=1]=RACK[due];
  if(due==='ak47')sound=Snd.akReady||(Snd.akReady=Snd.sample('ak-ready',4));else sound=play(n==='shotgun'?'pump':'rack-'+n,.75,{rate});
  if(sound||racked>.4)due=null
 }
 const takes=w=>w==='flare'?1:2,asked=new Set(),turn={};let tail=null,fire=null,quiet=0;
 const need=w=>{
  if(!SET[w]||!Snd.ctx)return;
  for(const n of[...(w==='flamer'?['flamer-start','flamer-loop']:Array.from({length:takes(w)},(_,i)=>`${w}-${i+1}`)),...(w==='shotgun'?['pump']:[]),'reload-'+SET[w][1]])
   if(!asked.has(n)){asked.add(n);Snd.loadSample('gun-'+n)}
 };
 function play(n,volume,{rate=1,delay=0,loop=false}={}){
  const buffer=Snd.samples['gun-'+n];if(!buffer||!Snd.sfxVol)return null;
  const c=Snd.ctx,source=c.createBufferSource(),gain=c.createGain(),t=c.currentTime+delay;
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;gain.gain.value=volume*LEVEL;source.connect(gain);gain.connect(Snd.sfx);source.start(t);
  return {stop(d=.06){const now=c.currentTime;gain.gain.setTargetAtTime(0,now,d);source.stop(now+d*6)}}
 }
 const noise=Arms.noise,reload=Arms.reload,update=Arms.update;
 Arms.noise=function(k){
  if(k===held){sound?.stop(.02);sound=due=null;racked=9}
  const [v]=SET[k]||[];need(k);if(!v)return noise.call(this,k);
  if(k==='flamer'){
   if(!Snd.samples['gun-flamer-loop'])return noise.call(this,k);
   quiet=.2;if(!fire){play('flamer-start',v);fire=play('flamer-loop',v,{loop:true})}return
  }
  const n=turn[k]=(turn[k]||0)%takes(k)+1,shot=play(`${k}-${n}`,v,{rate:rnd(.97,1.03)});
  if(!shot)return noise.call(this,k);
  tail?.stop(.05);tail=shot;if(k==='shotgun')play('pump',.55,{delay:.34})
 };
 Arms.reload=function(w){
  const name=SET[w]&&'reload-'+SET[w][1];need(w);if(!name||!Snd.samples['gun-'+name])return reload.call(this,w);
  // The recording takes the place of the three synthetic clicks.
  const nz=Snd.nz;Snd.nz=()=>{};let ok;try{ok=reload.call(this,w)}finally{Snd.nz=nz}
  if(ok)this.reloadSound=play(name,.8,{rate:clamp(Snd.samples['gun-'+name].duration/GUN[w].rl,.8,1.6)});return ok
 };
 Arms.update=function(dt,P){
  update.call(this,dt,P);const w=Game.arms()[Game.wpn];if(SET[w])need(w);rack(GUN[w]?w:null,dt);
  if(fire&&(quiet-=dt)<=0){fire.stop(.09);fire=null}
 };
 return {SET,RACK,need,asked,pull,get racking(){return sound?held:null}}
})();
