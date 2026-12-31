
/* Y opens the in-game phone. Phone in phone.js still handles device/touch support. */
'use strict';
const Handset = (() => {
  const drafts = [], liked = new WeakSet();
  const icons = {
    tuid: 'M3 5h18v14H3zM6 15h5m-2.5-3a2 2 0 1 0 0-4 2 2 0 1 0 0 4M14 9h4m-4 4h3',
    tuportal: 'M3 8l9-5 9 5H3zm3 3v6m6-6v6m6-6v6M3 21h18',
    courier: 'M3 6h12v13H3zm12 4h3l3 4v5h-6M6 19a2 2 0 1 0 4 0m7 0a2 2 0 1 0 4 0',
    leads: 'M12 3a7 7 0 0 1 4 12.7V19H8v-3.3A7 7 0 0 1 12 3M9 22h6',
    tips: 'M3 9v6h4l9 5V4L7 9zM19 8q3 4 0 8',
    map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
    chat: 'M3 4h18v13H9l-5 4v-4H3zM7 9h10m-10 4h6',
    bank: 'M2 9l10-6 10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M3 21h18',
    music: 'M9 17V6l11-3v11M9 9l11-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0m11-3a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
    studio: 'M3 9v6m4-9v12m5-15v18m5-14v10m4-8v6',
    alias: 'M2 4h20v16H2zM7 15h5m-2.5-8a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5M15 9h4m-4 4h4',
    pulse: 'M3 4v5h5m8-5h5v5M3 15v5h5m8 0h5v-5M6 12h4l2-5 2 10 2-5h2',
    career: 'M2 7h20v14H2zM8 7V3h8v4M2 12h20M10 12v3h4v-3',
    social: 'M6 11a5 5 0 1 1 4 5l-4 4v-4a5 5 0 0 1 0-5M15 4q5 1 5 6m-5-2q1 0 1 2',
    snapper: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17l-3.2-3.2a2 2 0 0 1 3.2-2.4 2 2 0 0 1 3.2 2.4z',
    bjl: 'M12 22Q4 14 4 9a8 8 0 0 1 16 0q0 5-8 13M12 14l-4-4a2.4 2.4 0 0 1 4-2.5 2.4 2.4 0 0 1 4 2.5z',
    people: 'M11 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20v-2a5 4 0 0 1 11 0v2m2-15a4 4 0 0 1 0 7m2 2q5 1 5 6',
    city: 'M2 21h20M4 21V9h6M10 21V3h6v18m0-10h4v10M13 7v1m0 3v1M7 13v2',
    stamp: 'M3 5h18v14H3zM7 5v14m5-7 2 2 4-5',
    photo: 'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M17 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    gear: 'M4 8h16v13H4zM8 8V5a4 3 0 0 1 8 0v3m-9 7h10m-5-2v4',
    stomach: 'M9 2v5q0 3-2 5a6 6 0 0 0 4 10q9 1 10-8 0-6-5-6-3 0-3-3V2M8 21q-2 0-3 1',
    cornhub: 'M12 2q5 6 4 12l-4 7-4-7q-1-6 4-12M12 5v13M8.3 9h7.4M8.3 13h7.4M7 12q-4 1-4 6 5 0 9 3 4-3 9-3 0-5-4-6',
    health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    camera: 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    tools: 'M3 7l9-5 9 5-9 5zM3 7v10l9 5 9-5V7m-9 5v10',
    players: 'M2 9q10-10 20 0M5 13q7-7 14 0M8 17q4-4 8 0M12 20v1',
    settings: 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zm6 6h4v4h-4zm-8 6h4v4H6z',
    controls: 'M3 6h18v13H3zM6 10h1m4 0h1m4 0h1M8 15h8',
    rail: 'M5 4q7-3 14 0v13H5zM5 11h14M8 17l-3 4m11-4 3 4M8 14h1m6 0h1',
    radio: 'M3 8h18v13H3zm0 0 15-6M7 12h10m-10 5h6m4 0h1',
    wheel: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v6m0 6v6M3 12h6m6 0h6',
    dev: 'M9 6l-7 6 7 6m6-12 7 6-7 6M14 3l-4 18'
  };
  const pause = panel => {
    UI.card(null, false, true); UI.pause();
    document.querySelector(`#pause-menu button[data-panel="${panel}"]`).click();
  };
  function feed() {
    const online = Net.id && Net.modern;
    UI.card(`<article id="handset" class="social">
      <header><button id="apps-back">Apps</button><b>On Broad</b><button id="apps-close">Close</button></header>
      <p id="feed-status" class="dim"></p>
      <form id="post-form"><input id="post-text" required maxlength="180" placeholder="What's happening in Philly?" aria-label="New post" autocomplete="off"><button class="big">${online ? 'Post to room' : 'Post'}</button></form>
      <div id="posts"></div></article>`);
    $('apps-back').onclick = open;
    $('apps-close').onclick = () => UI.card(null);
    $('feed-status').textContent = online ? `Shared in ${Net.room} and its chat for this session.` : 'Only you can see these posts this session.';
    $('post-form').onsubmit = e => {
      e.preventDefault();
      const text = $('post-text').value.trim();
      if (!text) return;
      if (online) {
        if (!Net.send({ t: 'chat', text, post: true })) { $('feed-status').textContent = 'Disconnected. Reopen the app to try again.'; return; }
      } else {
        drafts.unshift({ name:StreetApps.rider(), text }); drafts.length = Math.min(drafts.length, 20); renderPosts();
      }
      $('post-text').value = '';
    };
    renderPosts();
  }
  const city = [
    { name:'69th Street regular', text:'Somebody just sprinted past the bus, tripped over a cone and still beat it to the next stop.' },
    { name:'Philly night shift', text:'Who else is doing laundry after midnight near Frankford? I swear the machines move.' }
  ];
  function renderPosts() {
    const list = $('posts');
    if (!list) return;
    const posts = Net.id && Net.modern ? RoomChat.history.filter(m => m.post).reverse() : drafts;
    list.replaceChildren();
    for (const p of posts.concat(city)) {
      const row = document.createElement('section'), name = document.createElement('b'), body = document.createElement('p'), like = document.createElement('button');
      name.textContent = p.name; body.textContent = p.text;
      const update = () => { like.textContent = liked.has(p) ? '♥ Liked' : '♡ Like'; like.setAttribute('aria-pressed', String(liked.has(p))); };
      like.onclick = () => { if (liked.has(p)) liked.delete(p); else liked.add(p); update(); };
      update(); row.append(name, body, like); list.append(row);
    }
  }
  SAVE0_EXTRA.printAllocation = 0;
  Game.awardPrint = function () {
    if (Dev.on || Math.random() >= .3) return;
    this.save.printAllocation = (this.save.printAllocation || 0) + 250;
    UI.toast('+$2.50 print allocation', 'Phone · TUID', 4);
  };
  function campus(portal) {
    const balance = (Game.save.printAllocation || 0) / 100;
    const student = esc(StreetApps.rider());
    const header = portal ? 'TUportal' : 'TUID';
    const allocation = `<div class="allocation">Print allocation<strong>$${balance.toFixed(2)}</strong></div>`;
    UI.card(`<article id="handset" class="campus">
      <header><button id="apps-back">Apps</button><b>${header}</b><button id="apps-close">Close</button></header>
      <section><div class="temple">Temple University</div>
      ${portal ? `<h3>Welcome, ${student}</h3>
        <small>Student tools</small>${allocation}
        <p>Complete jobs and delivery missions around Philadelphia for a chance to earn print credit.</p>
        <button id="campus-jobs">Courier missions →</button>` :
        `<div class="owl"><span>T</span><div><small>Student • Main Campus</small><h3>${student}</h3>OWLcard</div></div>
        ${allocation}<small>Philadelphia • Fictional in-game ID</small>`}
      <button id="campus-switch">${portal ? 'Show TUID' : 'Open TUportal'} →</button>
      </section></article>`);
    $('apps-back').onclick = open;
    $('apps-close').onclick = () => UI.card(null);
    $('campus-switch').onclick = () => campus(!portal);
    if (portal) {
      $('campus-jobs').disabled = Final.on || GuestFight.on;
      $('campus-jobs').onclick = () => Courier.open(() => campus(true));
    }
  }
  function open() {
    const S = Game.save, back = () => UI.card(null), tab = id => () => { UI.card(null, false, true); UI.passport(id); };
    const live = fn => () => { back(); fn(); };
    const limited = Final.on || GuestFight.on;
    const apps = [
      ['map','Map',tab('map'),limited], ['bank','Bank',() => Bank.open()], ['music','Music',() => Portable.open(open)], ['social','On Broad',feed],
      ['snapper','Jawn Snapper',() => Snapper.open(open)],
      ['studio','Studio',StreetApps.studio,limited], ['alias','Rider IDs',StreetApps.identities],
      ['bjl','Bad Jawn Locater',() => BJL.open(open),limited],
      ['pulse','Hacks',StreetApps.scanner,limited], ['career','Career',() => Career.open(open)], ['courier','Courier',() => Courier.open(open),limited],
      ['leads','Leads',() => Leads.open(open),limited], ['tips','Tip line',() => TipLine.open(open),limited],
      ['tuid','TUID',() => campus(false)], ['tuportal','TUportal',() => campus(true)],
      ['chat','Chat',() => { if (!Net.id || !Net.modern) pause('friends'); else RoomChat.open(); }],
      ['people','Friends',tab('friends'),limited], ['city','City',tab('city'),limited], ['stamp','Stamps',tab('stamps'),limited],
      ['photo','Photos',tab('photos'),limited], ['gear','Gear',tab('perks'),limited], ['stomach','Stomach',() => Stomach.open(open)],
      ['cornhub','Cornhub',() => Cornhub.open(open)],
      ['health','Health',() => Sick.app(open)],
      ['camera','Camera',live(() => Game.onKey('c')),limited || !!Game.veh],
      ['tools','Sandbox',live(() => Sand.menu()),limited || !outside()],
      ['settings','Settings',() => pause('settings')], ['controls','Controls',() => pause('controls')],
      ['players','Players',() => pause('friends')], ['wheel','Loadout',live(() => Loadout.open()),Game.cam || !!Game.veh]
    ];
    if (Game.veh?.type === 'car') apps.push(['radio','Car radio',live(() => CarRadio.openMenu())]);
    if (Plus.can()) apps.push(['rail','SEPTA+',tab('plus'),limited]);
    if (Dev.on) apps.push(['dev','Dev menu',live(() => DevUI.open())]);
    const time = Math.floor(W.day * 1440);
    UI.card(`<article id="handset"><header><b>${Math.floor(time / 60)}:${String(time % 60).padStart(2,'0')}</b><span id="signal"></span><button id="apps-close">Close</button></header>
      <div class="phone-stats">Level ${Levels.progress().level}<b>$${Math.floor(S.cash).toLocaleString()}</b></div>
      <nav aria-label="Apps">${apps.map(([k,label,,off],i) => `<button data-app="${k}" ${off ? 'disabled' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style="--app:${['#167e72','#4164be','#b12c5d','#793eab','#246b96','#b45424'][i%6]}"><path d="${icons[k]}"/></svg>${label}</button>`).join('')}</nav>
      <footer>${PassportProgress.count(S)} stamps · ${Object.keys(S.photos).length} photos</footer></article>`);
    $('signal').textContent = StreetApps.rider() + ' · ' + (Net.id ? Net.room : 'Philadelphia');
    $('apps-close').onclick = back;
    $('handset').querySelectorAll('[data-app]').forEach((el, i) => el.onclick = apps[i][2]);
  }
  const key = Game.onKey;
  Game.onKey = function (k) {
    if (($('street-apps') || $('beat-room')) && (k === 'y' || k === 'escape')) { Soundstage.stop(); UI.card(null); return; }
    if ($('handset') && (k === 'y' || k === 'escape')) { UI.card(null); return; }
    if (k === 'y' && this.playing() && !UI.fading && !Inp.free && !Sand.dead) { open(); return; }
    return key.call(this, k);
  };
  return { open, renderPosts };
})();
