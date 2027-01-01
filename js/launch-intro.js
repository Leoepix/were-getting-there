/* The developer film on a normal launch. It can run while the city loads.
   One page, one intro: going back to the title from Esc never replays it. */
'use strict';
const LaunchIntro=(()=>{
 const URL='video/intro.mp4',TIMEOUT=20000;
 let active=null,finished=false,spaceHeld=false;
 function finish(s){
  if(active!==s)return;
  active=null;finished=true;clearTimeout(s.timer);
  s.video.pause();s.video.removeAttribute('src');s.video.load();
  s.dialog.close();s.dialog.remove();
  for(const after of s.after)after()
 }
 function watch(s){
  if(active!==s||document.hidden)return;
  clearTimeout(s.timer);s.timer=setTimeout(()=>finish(s),TIMEOUT)
 }
 function attempt(s,muted=s.video.muted){
  if(active!==s||document.hidden)return;
  const v=s.video,attemptId=++s.attemptId;v.muted=muted;
  watch(s);
  v.play()?.then(()=>{
   if(active!==s||attemptId!==s.attemptId)return;
   clearTimeout(s.timer);s.sound.hidden=!v.muted;s.sound.textContent='Enable sound'
  }).catch(e=>{
   if(active!==s||attemptId!==s.attemptId)return;
   if(e.name==='NotAllowedError'){
    if(!muted)return attempt(s,true);
    clearTimeout(s.timer);s.sound.hidden=false;s.sound.textContent='Play intro'
   }else if(e.name!=='AbortError')finish(s)
  })
 }
 function play(after){
  if(finished){after?.();return}
  if(active){if(after)active.after.push(after);return}
  const dialog=document.createElement('dialog');dialog.id='launch-intro';dialog.setAttribute('aria-label','Game intro');
  const video=document.createElement('video');video.playsInline=true;video.preload='auto';video.disablePictureInPicture=true;video.volume=Hud.soundVolume;
  const buttons=document.createElement('div');buttons.className='intro-actions';
  const skip=document.createElement('button');skip.type='button';skip.innerHTML='Skip <kbd>Space</kbd>';skip.setAttribute('aria-label','Skip intro (Space)');
  const sound=document.createElement('button');sound.type='button';sound.textContent='Enable sound';sound.hidden=true;
  buttons.append(sound,skip);dialog.append(video,buttons);document.body.append(dialog);
  const s=active={dialog,video,sound,after:after?[after]:[],timer:0,attemptId:0};
  skip.onclick=()=>finish(s);sound.onclick=()=>attempt(s,false);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(s)});
  dialog.addEventListener('close',()=>finish(s));
  video.addEventListener('ended',()=>finish(s));
  video.addEventListener('error',()=>finish(s));
  video.addEventListener('playing',()=>clearTimeout(s.timer));
  video.addEventListener('waiting',()=>watch(s));
  document.exitPointerLock?.();dispatchEvent(new Event('blur'));
  Snd.ctx?.suspend?.();CarRadio.pauseMenu(true);Tunes.mix();
  dialog.showModal();skip.focus({preventScroll:true});video.src=URL;attempt(s)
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
