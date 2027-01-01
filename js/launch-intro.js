/* The developer film on a normal launch. It can run while the city loads.
   One page, one intro: going back to the title from Esc never replays it.
   Hosted Dox exposes map/*.bin but not video/*.mp4. The binary mirror contains
   the exact same MP4 bytes; a typed Blob lets the browser play them normally. */
'use strict';
const LaunchIntro=(()=>{
 const MP4='video/intro.mp4',DATA='map/launch-intro-06611b5b.bin',TIMEOUT=30000;
 let active=null,finished=false,spaceHeld=false;
 function status(s,text){s.message.textContent=text;s.message.hidden=!text}
 function finish(s){
  if(active!==s)return;
  active=null;finished=true;clearTimeout(s.timer);s.request?.abort();
  s.video.pause();s.video.removeAttribute('src');s.video.load();
  if(s.blob)URL.revokeObjectURL(s.blob);
  s.dialog.close();s.dialog.remove();
  for(const after of s.after)after()
 }
 function failed(s,text){
  if(active!==s)return;
  clearTimeout(s.timer);s.attemptId++;s.failed=true;s.video.pause();
  status(s,text);s.sound.hidden=false;s.sound.textContent='Retry'
 }
 function mediaError(s){
  if(active!==s||s.fetching||s.failed)return;
  if(s.mode==='direct'){binary(s);return}
  failed(s,'Could not play the intro. Retry or press Space to skip.')
 }
 function watch(s){
  if(active!==s||document.hidden||s.fetching||s.failed)return;
  clearTimeout(s.timer);s.timer=setTimeout(()=>mediaError(s),TIMEOUT)
 }
 function attempt(s,muted=s.video.muted){
  if(active!==s||document.hidden||s.fetching||s.failed)return;
  const v=s.video,attemptId=++s.attemptId;v.muted=muted;
  watch(s);
  v.play()?.then(()=>{
   if(active!==s||attemptId!==s.attemptId)return;
   clearTimeout(s.timer);status(s,'');s.sound.hidden=!v.muted;s.sound.textContent='Enable sound'
  }).catch(e=>{
   if(active!==s||attemptId!==s.attemptId)return;
   if(e.name==='NotAllowedError'){
    if(!muted)return attempt(s,true);
    clearTimeout(s.timer);s.sound.hidden=false;s.sound.textContent='Play intro';status(s,'Click Play intro to start the video.')
   }else if(e.name!=='AbortError')mediaError(s)
  })
 }
 async function binary(s){
  if(active!==s||s.fetching)return;
  s.mode='binary';s.fetching=true;s.failed=false;s.attemptId++;
  clearTimeout(s.timer);s.video.pause();s.video.removeAttribute('src');s.video.load();
  if(s.blob){URL.revokeObjectURL(s.blob);s.blob=null}
  status(s,'Loading intro…');s.sound.hidden=true;
  const request=s.request=new AbortController(),timer=setTimeout(()=>request.abort(),60000);
  try{
   const response=await fetch(DATA,{signal:request.signal,cache:'no-cache'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const bytes=await response.arrayBuffer();if(active!==s||s.request!==request)return;
   // An error-page body must not be mistaken for an MP4.
   const magic=new Uint8Array(bytes,0,8);
   if(String.fromCharCode(...magic.slice(4))!=='ftyp')throw Error('Not an MP4');
   s.blob=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
   s.fetching=false;s.video.src=s.blob;attempt(s)
  }catch(e){
   if(active!==s||s.request!==request)return;
   s.fetching=false;console.warn('Launch intro asset:',e.message);
   failed(s,'Could not load the intro. Retry or press Space to skip.')
  }finally{clearTimeout(timer);if(s.request===request)s.request=null}
 }
 function play(after){
  if(finished){after?.();return}
  if(active){if(after)active.after.push(after);return}
  const dialog=document.createElement('dialog');dialog.id='launch-intro';dialog.setAttribute('aria-label','Game intro');
  const video=document.createElement('video');video.playsInline=true;video.preload='auto';video.disablePictureInPicture=true;video.volume=Hud.soundVolume;
  const buttons=document.createElement('div');buttons.className='intro-actions';
  const message=document.createElement('span');message.className='intro-status';message.setAttribute('role','status');message.textContent='Loading intro…';
  const skip=document.createElement('button');skip.type='button';skip.innerHTML='Skip <kbd>Space</kbd>';skip.setAttribute('aria-label','Skip intro (Space)');
  const sound=document.createElement('button');sound.type='button';sound.textContent='Enable sound';sound.hidden=true;
  buttons.append(message,sound,skip);dialog.append(video,buttons);document.body.append(dialog);
  const s=active={dialog,video,sound,message,after:after?[after]:[],timer:0,attemptId:0,mode:'direct',fetching:false,failed:false,request:null,blob:null};
  skip.onclick=()=>finish(s);sound.onclick=()=>s.failed?binary(s):attempt(s,false);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(s)});
  dialog.addEventListener('close',()=>finish(s));
  video.addEventListener('ended',()=>finish(s));
  video.addEventListener('error',()=>mediaError(s));
  video.addEventListener('playing',()=>{clearTimeout(s.timer);status(s,'')});
  video.addEventListener('waiting',()=>watch(s));
  document.exitPointerLock?.();dispatchEvent(new Event('blur'));
  Snd.ctx?.suspend?.();CarRadio.pauseMenu(true);Tunes.mix();
  dialog.showModal();skip.focus({preventScroll:true});
  // Gridlocky's HubShell serves the established map asset route, not video/.
  if(typeof HubShell!=='undefined')binary(s);
  else{video.src=MP4;attempt(s)}
 }
 // Catch Space before the title's buttons can receive the key or auto-repeat.
 addEventListener('keydown',e=>{
  if(e.code==='Space'&&(active||spaceHeld&&e.repeat)){
   e.preventDefault();e.stopImmediatePropagation();spaceHeld=true;if(active)finish(active);return
  }
  if(e.code==='Space'&&spaceHeld)spaceHeld=false;
  if(active)e.stopImmediatePropagation()
 },true);
 addEventListener('keyup',e=>{
  if(e.code==='Space'&&spaceHeld){spaceHeld=false;e.preventDefault();e.stopImmediatePropagation()}
  else if(active)e.stopImmediatePropagation()
 },true);
 document.addEventListener('visibilitychange',()=>{
  if(!active)return;
  if(document.hidden){active.attemptId++;active.video.pause();clearTimeout(active.timer)}
  else attempt(active)
 });
 return {play,get on(){return !!active}}
})();
