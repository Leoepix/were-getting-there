'use strict';
// Keep the existing card, camera and UI state intact while the simulation stops.
const RideUpdates = (() => {
  const box = $('release'), later = $('release-later'), install = $('release-install');
  const minutes = 5 * 60000;
  const reminder=$('update-reminder'), back=$('release-back');
  const historyButton=$('release-history'), versions=$('release-list');
  let generation=0;
  let checking=false, busy=false, offered, declined, held, locked;
  const active = () => Game.mode !== 'title';
  function show(title, note, action=false, wait=false) {
    generation++;
    box.classList?.remove("timed");
    back.hidden=historyButton.hidden=versions.hidden=true;
    if (!box.open) {
      held=Game.hold; locked=Inp.locked;
      Game.hold=true;
      Inp.unlock();
      Inp.k.clear(); Inp.flush();
      Inp.down=Inp.rdown=Inp.mini.down=false;
      Inp.stick.x=Inp.stick.y=0;
      box.showModal();
    }
    $('release-title').textContent=title;
    box.style?.setProperty?.('--title-length',String(Math.max(22,title.length)));
    $('release-note').textContent=note;
    later.textContent=action ? 'Later' : 'Close';
    later.hidden=wait;
    install.textContent='Update & reload';
    install.hidden=!action;
    if (!wait) later.focus();
  }
  function dismiss() {
    if (busy || !box.open) return;
    if (!install.hidden) declined=offered;
    generation++;
    reminder.hidden=false;
    box.close();
    Game.hold=held;
    if (locked) Inp.lock();
  }
  async function api(version,history=false) {
    const headers={'X-WGT':'update'};
    if(history)headers['X-History']='main';
    if (version) headers['X-Version']=version;
    const response=await fetch('/updates',{method:version?'POST':'GET',headers,cache:'no-store'});
    if ([403,404,405].includes(response.status)) throw Error('Start the game on this computer with PLAY.bat or node server/server.js --local.');
    const data=await response.json();
    if (!response.ok) throw Error(data.error || 'Try again later.');
    return data;
  }
  function checkpoint() {
    if (!active()) return;
    if (Game.noSave || !Game.space || Dev.on) throw Error('Return to a regular ride before updating.');
    Game.lastStoredRide=null;
    Game.store();
    if (!Game.lastStoredRide || Game.saveFailed || localStorage.getItem('wgt')!==Game.lastStoredRide)
      throw Error('Could not verify your save. Check browser storage and try again.');
  }
  async function apply() {
    if (busy || !offered) return;
    busy=true;
    try {
      checkpoint();
      if (active()) sessionStorage.setItem('wgt-update',offered);
      show('Updating the game', 'Keep this tab open. The game will reload when the files are ready.',false,true);
      const result=await api(offered);
      if (result.installed!==offered) throw Error('The update could not be verified.');
      // Do not let beforeunload replace the verified checkpoint.
      Game.noSave=true;
      location.reload();
    } catch (e) {
      busy=false;
      try { sessionStorage.removeItem('wgt-update'); } catch {}
      show('Update stopped',e.message);
    }
  }
  async function check(manual=false) {
    if (checking || busy || box.open || (!manual && (document.hidden || UI.fading || Dev.on))) return;
    checking=true;
    if (manual) show('Checking for updates', 'Looking for a new version on GitHub…',false,true);
    try {
      const {available,title,rollback,offline}=await api();
      if (!available) {
        if (manual) {
          show(offline?'GitHub unavailable':'You’re up to date',offline?'You can restore the saved build offline.':'This is the latest game build on main.');
          back.hidden=!rollback; historyButton.hidden=!!offline;
        }
        return;
      }
      offered=available;
      if (!manual && (offered===declined || document.hidden || UI.fading || Dev.on)) return;
      if (manual && !active() && !rollback) return await apply();
      show(title || 'Game update available', active()
        ? 'Update now? Your progress will be saved. You’ll return at your location or nearest stop. Any active boss fight will reset.'
        : 'A new version is ready on main. Update and reload the game now?',true);
      if (manual) {back.hidden=!rollback;historyButton.hidden=false;}
      else {
        const current=generation;
        box.classList?.add("timed");
        setTimeout(()=>{if(current===generation && !busy) dismiss();},5000);
      }
    } catch (e) {
      if (manual) show('Couldn’t check for updates',e.message);
    } finally { checking=false; }
  }
  function start() {
    if ($('load').style.display!=='none') return;
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden && active() && !busy && !Game.noSave && !UI.fading) Game.store();
    });
    // Only a game served by this computer can update itself.
    if (!['localhost','127.0.0.1','[::1]'].includes(location.hostname)) { document.body.classList.add('no-updates'); return; }
    $('check-release').disabled=false;
    historyButton.onclick=async()=>{
      show('Version history','Looking up builds on GitHub…',false,true);
      const current=generation;
      try{
        const data=await api(null,true);
        if(generation!==current)return;
        if(!data.versions?.length)throw Error('No other builds are available on this server.');
        show('Version history','Choose a recent main build. Older builds may not read newer saves.');
        versions.replaceChildren(new Option('Select a build…',''));
        for(const item of data.versions)versions.add(new Option(
          item.date+' · '+item.sha.slice(0,7)+' · '+item.title,item.sha));
        versions.hidden=false;
        versions.onchange=()=>{
          offered=versions.value;
          install.hidden=!offered;
          install.textContent='Install selected build';
        };
        versions.focus();
      }catch(e){if(current===generation)show('History unavailable',e.message);}
    };
    back.onclick=()=>{
      offered='rollback';
      show('Restore the previous build?', 'Your ride will be saved before reloading. Older builds may not support newer saves.',true);
      install.textContent='Restore & reload';
    };
    later.onclick=dismiss;
    install.onclick=apply;
    box.oncancel=e=>{e.preventDefault();dismiss();};
    addEventListener('keydown',e=>{ if (box.open) e.stopImmediatePropagation(); },true);
    document.addEventListener('click',e=>{ if (e.target.closest('[data-update]')) check(true); });
    let resume=false;
    try {
      resume=!!sessionStorage.getItem('wgt-update');
      sessionStorage.removeItem('wgt-update');
    } catch {}
    if (resume && Game.saved) Game.begin(true);
    setTimeout(()=>check(),4000);
    setInterval(()=>check(),minutes);
  }
  return {start,check};
})();
