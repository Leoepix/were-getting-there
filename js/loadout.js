'use strict';
const Loadout = {
  names: { pretzel:'Pretzel', hoagie:'Hoagie', bat:'Slugger', whiz:'Whiz', chair:'Lawn chair', cannon:'Cannon' },
  paths: {
    pretzel:'M12 25C-6 19 10 -4 21 11L31 25M28 25C46 19 30 -4 19 11L9 25M9 24Q20 19 31 24',
    hoagie:'M5 18L28 5Q38 2 36 14L12 27Q2 29 5 18M6 21L34 6M12 15L16 16M21 10L25 11',
    bat:'M4 26L32 4Q39 2 36 9L4 26M3 24L6 28',
    chair:'M6 4L12 17H32L12 27M13 17L31 27M9 11H30V16',
    whiz:'M5 10H33V17H18L13 26H7L10 17H5ZM13 9V4H21V9M34 13H38',
    cannon:'M3 8H32V19H3ZM34 5V22M10 20V25H16V20',
    pistol:'M4 6H36V13H21V18H14L11 25H5L9 13H4ZM14 13H21',
    revolver:'M5 9H14V6H21V9H38V12H21V16H13L9 24H4L9 13Z',
    sar:'M2 12H31L39 10M5 12V18L14 12M16 13L14 21M21 12L24 22L28 20L25 12M29 10V14',
    mp5:'M2 18L11 12H36M2 18V11H10M15 12L13 20M21 12Q22 20 27 23M30 12V9',
    lr300:'M2 18V11H33L38 12M2 18L10 11M14 11L12 20M20 12L22 21L26 20L24 12M32 11V6M16 7H25',
    longbow:'M10 2Q34 15 10 28L5 15ZM5 15H35L31 12M35 15L31 18',
    flamer:'M4 10H34V15H4ZM9 15Q1 28 17 24L21 15M24 15V23H28V15M34 9L39 6M34 16L39 19',
    eoka:'M9 10H30V15H14L11 23H6ZM20 10V15M25 10V15',
    custom:'M3 19V12H38M4 18L11 12M15 12L12 20M22 12V24H25V12M28 10V14',
    thompson:'M2 10L11 12H38M2 10V19L11 12M14 12L12 20M20 12L24 22M29 12V20M26 9H34',
    nailer:'M7 6H25V10H34V14H25L12 21H8L11 14H7ZM14 14H23L13 19Z',
    twin:'M2 18L12 11H38V15H14L4 22ZM12 11V8H38V11M15 15V19H20V15',
    bow:'M4 14H38M20 3Q38 14 20 25L8 14ZM34 11L38 14L34 17',
    shotgun:'M2 14L13 10H39M2 19L14 13H30M2 14V19M20 15H29',
    smg:'M5 9H32V15H24V25H20V15H14L11 22H7L9 15H5ZM33 11H38',
    rifle:'M2 18L12 12H28L38 12M2 14L12 11M15 14L13 20M21 14V20H24V14M17 8H24',
    ak47:'M2 17L10 12H30V10H37M2 12H10M14 14L12 20M19 14Q19 20 25 23L28 20L23 14',
    m4:'M2 10V16L11 13H32M12 10H32M32 11H39M14 14L12 20M20 14L22 21H25L23 14M15 9V6H21V9',
    hmlmg:'M2 17V10H9L12 9H29M29 11H39M12 14V22H22V14M29 14V9H12M25 14L28 20M31 11L28 24M31 11L36 24',
    barrett:'M2 16L10 12H39M2 12H24M11 8H21M16 8V11M24 13L29 21M14 14L12 19',
    rocket:'M3 8L9 11H27V8L38 13L27 18V15H9L3 18ZM13 15V22',
    flare:'M8 8H29V15H19L13 24H8L12 15H8ZM30 6V17'
  },
  icon(w) {
    return `<svg aria-hidden="true" viewBox="0 0 40 30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="${this.paths[w]}"/></svg>`;
  },
  name(w) { return GUN[w]?.n || this.names[w]; },
  ammo(w) {
    const s = Game.save;
    if (w === 'whiz') return Math.ceil(s.whiz) + '%';
    if (!GUN[w]) return '';
    if (Arms.rl > 0 && Arms.rw === w) return 'Reloading';
    return `${s.mag[w] || 0} / ${s.ammo[w] || 0}`;
  },
  hud() {
    const w = Game.arms()[Game.wpn], el = $('loadout');
    if (!w) { el.replaceChildren(); return; }
    el.classList.toggle('empty', !!GUN[w] && !Game.save.mag[w] && !Game.save.ammo[w]);
    el.innerHTML = `${this.icon(w)}<strong>${this.ammo(w) || this.name(w)}</strong>${Inp.touch ? '' : '<kbd>Z</kbd>'}`;
    el.title = this.name(w);
  },
  overview() {
    const s = Game.save, t = s.stats, w = Game.arms()[Game.wpn];
    const bars = [['Health', Math.ceil(s.hp), Game.maxHp()], ['Friends', Object.keys(FRIENDS).filter(id => s.q?.[id] >= 99).length, Object.keys(FRIENDS).length],
      ['Photos', Object.keys(s.photos).length, SIGHTS.length]];
    return `<section id="overview"><header>Player overview <b>$${Math.floor(s.cash).toLocaleString()}</b></header>
      <div class="profile">${this.icon(w)}<strong>${this.name(w)}</strong> ${this.ammo(w)}</div>
      ${bars.map(([label,n,max]) => `<div class="progress">${label}<i><u style="width:${100*clamp(n/max)}%"></u></i><b>${n} / ${max}</b></div>`).join('')}
      <footer>${t.rides} rides · ${(t.dist/300).toFixed(1)} km · ${Math.floor(t.time/60)} min · Heat ${Heat.n} · ${s.ice} water ice</footer></section>`;
  },
  open() {
    if (!Game.playing() || UI.fading || Game.cam || Game.veh) return;
    const list = Game.arms(), count = list.length;
    // Keep adjacent buttons apart even with every weapon unlocked.
    const split = count > 18;
    const diameter = split ? 13 : Math.min(16, 76 * Math.sin(Math.PI / count));
    let cursor = Game.wpn;
    UI.card(`<div id="wheel" role="group" aria-label="Weapons">
      ${list.map((w,i) => {
        const inner = split && i >= 16;
        const radius = split ? (inner ? 26 : 42) : 39;
        const a = 2 * Math.PI * (inner ? (i - 16) / (count - 16) : i / (split ? 16 : count));
        return `<button aria-label="${this.name(w)}" style="width:${diameter}%;left:${50+radius*Math.sin(a)}%;top:${50-radius*Math.cos(a)}%">${this.icon(w)}${i<10 ? '<small>'+(i+1)%10+'</small>' : ''}</button>`;
      }).join('')}
      <div id="choice" class="${split ? 'compact' : ''}"></div></div><button id="stow">Cancel${Inp.touch ? '' : ' · Esc'}</button>`);
    const wheel = $('wheel'), buttons = [...wheel.querySelectorAll('button')];
    const preview = i => {
      cursor = i;
      const w = list[i];
      buttons.forEach((b,j) => b.classList.toggle('selected', j === i));
      $('choice').innerHTML = `<small>${i === Game.wpn ? 'Equipped' : 'Equip'}</small>${this.icon(w)}<strong>${this.name(w)}</strong><b>${this.ammo(w)}</b>`;
    };
    const close = i => {
      if (i != null) {
        Game.wpn = i;
        Game.wd = 2;
        UI.weapons();
        Snd.play('ui');
      }
      UI.card(null);
    };
    buttons.forEach((b,i) => {
      b.onpointerenter = b.onfocus = () => preview(i);
      b.onclick = () => close(i);
    });
    $('stow').onclick = () => close();
    preview(cursor);
    wheel.onwheel = e => {
      e.preventDefault();
      preview((cursor + Math.sign(e.deltaY) + count) % count);
    };
    wheel.handleKey = k => {
      if ((k === 'enter' || k === ' ') && document.activeElement === $('stow')) return close();
      if (k === 'escape' || k === 'z') close();
      else if (k === 'enter' || k === ' ') close(cursor);
      else if (/^[0-9]$/.test(k) && (+k || 10) <= count) close((+k || 10)-1);
      else if (k.startsWith('arrow')) preview((cursor + (['arrowup','arrowleft'].includes(k) ? -1 : 1) + count) % count);
    };
  }
};
addEventListener('keydown', e => {
  const wheel = $('wheel');
  if (!wheel || e.metaKey || e.ctrlKey || e.key === 'Tab') return;
  e.stopImmediatePropagation();
  e.preventDefault();
  if (!e.repeat) wheel.handleKey(e.key.toLowerCase());
}, true);
