/* Natural disasters in Pause and Sandbox. No key binding required on touch. */
'use strict';
const DisasterUI = (() => {
  const icons = {
    tornado: 'M5 7C8 2 36 1 42 6S21 15 8 11M10 16C14 19 30 19 36 15M15 22Q24 26 31 21M19 28Q24 30 28 27M21 33L24 34Q20 39 26 43',
    volcano: 'M3 41L18 18H29L45 41ZM13 26L20 29L23 23L28 30L33 25M19 12L13 6M24 10V3M29 12L36 6M8 14L11 15M38 15L41 13',
    tsunami: 'M3 34C16 32 10 7 31 7Q42 7 44 19C37 13 27 18 28 24C29 32 39 31 44 29M4 41Q10 37 17 40T31 40T44 39M6 27C13 21 10 14 18 9M19 32Q25 24 23 19',
    earthquake: 'M2 24H10L15 14L20 35L26 7L31 28L35 19L38 24H46M4 36H12L17 42M30 39L35 33H44',
    hurricane: 'M40 6C18 3 7 17 11 29C14 40 32 39 35 26C38 12 18 8 14 20M8 42C30 45 41 31 37 19M27 24A3 3 0 1 1 21 24A3 3 0 1 1 27 24',
    hailstorm: 'M11 26C1 26 1 11 13 12C15 1 32 1 34 14C46 11 48 26 37 26H11ZM9 33L6 39M21 32L17 42M33 32L30 39M41 35V36M24 41V42'
  };
  function icon(id) {
    return '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[id] + '"/></svg>';
  }
  function open(back, selected = Disasters.current?.id || 'tornado') {
    const e = Disasters.current, s = Disasters.state(), why = Disasters.blocked();
    const items = Object.entries(Disasters.types), count = items.filter(([id]) => s.survived[id]).length;
    const buttons = items.map(([id, d]) => {
      const runs = s.survived[id] || 0;
      return `<button data-disaster="${id}" aria-pressed="${id === selected}" style="--accent:${d.color}" ${e ? 'disabled' : ''}>
        ${icon(id)}<span><strong>${d.name}</strong><small>${d.seconds}s${runs ? ' · ✓ ' + runs : ''}</small></span>
        <em>${d.hint}</em></button>`;
    }).join('');
    UI.card(`<div id="disaster-panel">
      <header><div><small>PHILADELPHIA · SOLO</small><h2>Natural disasters</h2></div>
      <b>${count} / 6 survived</b></header>
      <div class="disaster-action">
        <div aria-live="polite"><strong id="disaster-choice"></strong><small id="disaster-help"></small></div>
        ${e ? '<button id="disaster-stop">End disaster</button>' :
          '<button class="big" id="disaster-start" aria-describedby="disaster-choice disaster-help">Start disaster</button>'}
      </div>
      <div class="disaster-list" role="group" aria-label="Choose a disaster">${buttons}</div>
      <label>Random events<select id="disaster-rate">
        <option value="off">Off</option><option value="occasional">Every 8–14 min</option>
        <option value="frequent">Every 1–2 min</option></select></label>
      <footer><small>Earn $30 for your first survival of each kind. Repair damage in Sandbox.</small>
      <button id="disaster-back">Back</button><button id="disaster-resume" ${e ? 'class="big"' : ''}>Resume</button></footer>
    </div>`);
    const rate = $('disaster-rate');
    rate.value = s.rate;
    rate.onchange = () => Disasters.rate(rate.value);
    $('disaster-back').onclick = () => { UI.card(null, false, true); back(); };
    $('disaster-resume').onclick = () => UI.card(null);
    const cards = $('disaster-panel').querySelectorAll('[data-disaster]');
    function select(id) {
      selected = id;
      for (const card of cards) card.setAttribute('aria-pressed', String(card.dataset.disaster === id));
      $('disaster-choice').textContent = Disasters.types[id].name + (e ? ' in progress' : ' selected');
    }
    select(selected);
    const help = $('disaster-help');
    if (e) {
      help.textContent = 'Resume to keep going or end this disaster early.';
      $('disaster-stop').onclick = () => { Disasters.stop(); open(back, selected); };
      return;
    }
    for (const card of cards) card.onclick = () => select(card.dataset.disaster);
    const start = $('disaster-start');
    start.disabled = !!why;
    help.textContent = why || 'Choose a disaster below. You’ll get a 6-second warning.';
    start.onclick = () => {
      if (Disasters.start(selected)) UI.card(null);
      else help.textContent = Disasters.blocked() || 'Wait a moment and try again.';
    };
  }
  function hud(e) {
    let el = $('disaster-alert');
    if (!e) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'disaster-alert';
      el.style.setProperty('--accent', e.def.color);
      el.innerHTML = `${icon(e.id)}<div><strong>${e.def.name}</strong><b></b><span>${e.def.hint}</span></div><i></i>`;
      $('goal').after(el);
    }
    const alert = e.t < 0, left = alert ? -e.t : e.def.seconds - e.t;
    const label = (alert ? 'Warning' : e.status) + ' · ' + Math.ceil(left) + 's';
    if (label !== e.label) { el.querySelector('b').textContent = e.label = label; }
    el.classList.toggle('surge', e.status === 'In surge');
    el.querySelector('i').style.transform = 'scaleX(' + left / (alert ? e.lead : e.def.seconds) + ')';
  }
  function map(g, scale) {
    const e = Disasters.current;
    if (!e) return;
    g.save();
    g.translate(e.x, e.z); g.rotate(-e.angle);
    g.strokeStyle = e.def.color; g.fillStyle = e.def.color + '4a'; g.lineWidth = 3 / scale;
    const circle = r => { g.moveTo(r, 0); g.arc(0, 0, r, 0, TAU); };
    g.beginPath();
    switch (e.id) {
      case 'hurricane': circle(58); circle(11); break;
      case 'tsunami': g.rect(-68, -32, 136, 36); break;
      case 'earthquake': circle(e.t < 0 ? 66 : e.radius); break;
      case 'volcano': circle(e.radius); break;
      case 'hailstorm': circle(46); break;
      case 'tornado': circle(10); break;
    }
    if (e.id !== 'earthquake') g.fill('evenodd');
    g.stroke();
    if (e.id === 'hurricane') {
      g.beginPath(); circle(11); g.strokeStyle = '#97ffed'; g.stroke();
      g.strokeStyle = e.def.color;
    }
    if (['tornado','hurricane','tsunami'].includes(e.id)) {
      g.beginPath(); g.setLineDash([6, 5]);
      g.moveTo(0, 0);
      const forecast = { ...e };
      for (let i = 1; i <= 16; i++) {
        forecast.t = lerp(Math.max(0, e.t), e.def.seconds, i / 16);
        Disasters.position(forecast);
        const x = forecast.x - e.x, z = forecast.z - e.z;
        g.lineTo(x * e.c - z * e.s, x * e.s + z * e.c);
      }
      g.stroke();
    }
    g.restore();
  }
  function entry(id, back) {
    const button = document.createElement('button');
    button.id = id;
    button.innerHTML = icon('tornado') + '<strong>Natural disasters</strong><span>' +
      (Disasters.current ? 'Manage' : 'Choose event') + ' ›</span>';
    button.onclick = () => open(back);
    return button;
  }
  const pause = UI.pause;
  UI.pause = function () {
    pause.call(this);
    const actions = document.querySelector('#pause-menu .pause-actions');
    if (actions && !$('p-disasters')) actions.prepend(entry('p-disasters', () => UI.pause()));
  };
  const sandbox = Sand.menu;
  Sand.menu = function () {
    sandbox.call(this);
    const heading = document.querySelector('#card .sbx h2');
    if (heading && !$('sb-disasters')) heading.after(entry('sb-disasters', () => Sand.menu()));
  };
  const key = Game.onKey;
  Game.onKey = function (k) {
    if (k === 'escape' && $('disaster-panel')) { $('disaster-back').click(); return; }
    return key.call(this, k);
  };
  const sky = DevUI.sky;
  DevUI.sky = function () {
    return sky.call(this) + this.h('Natural disasters') + this.seg([
      this.b('Event controls', () => { if (!this.busy()) open(() => Inp.lock()); })
    ]);
  };
  return { hud, map, open };
})();
