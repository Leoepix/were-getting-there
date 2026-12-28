/* Pulse cabinets share the existing rhythm engine's clock, music, judgement
   weights and results. Only the chart interpretation and playfield change. */
'use strict';
const Pulse = {
  modes: {
    keys: {
      name: 'Four Keys', color: '#55cfff', game: null,
      icon: '<path d="M4 4v16M10 4v16M16 4v16M22 4v16" opacity=".35"/><path d="M2 15h4m2-7h4m2 4h4m2-6h4M2 20h21"/>',
      help: 'Tap the matching key or lane at the white line. Hold long notes until their tails reach it.'
    },
    drum: {
      name: 'Drumline', color: '#ff817a', game: PulseDrum,
      icon: '<ellipse cx="12" cy="13" rx="10" ry="4"/><path d="M2 13v5c0 5 20 5 20 0v-5M3 2l6 9M21 2l-6 9M7 17v4m10-4v4"/>',
      help: 'Strike red dots on the center pads and blue diamonds on the rim pads. Hit every note in a gold roll.'
    },
    catch: {
      name: 'Fruit Catch', color: '#57f1d5', game: PulseCatch,
      icon: '<path d="M2 15h20l-3 6H5zM12 6c0-3 2-4 5-4"/><circle cx="12" cy="9" r="4"/>',
      help: 'Catch the fruit on the beat. Move with A and D or the arrows, hold Shift to sprint, or drag the cart.'
    },
    orbit: {
      name: 'Orbit', color: '#ffd351', game: PulseOrbit,
      icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v4m0 10v4M3 12h4m10 0h4"/>',
      help: 'Tap the outer targets or use Q W E / A D / Z X C. For a gold arrow, swipe to the next target or press its key.'
    }
  },
  selected() {
    const mode = Beat.cfg().pulseMode;
    return Object.hasOwn(this.modes, mode) ? mode : 'keys';
  },
  cabinet(title, tracks, star) {
    const game = beatGame(title, tracks, theatre, []);
    game.pulse = true;
    game.star = star;
    game.goal = score => score + '%';
    return game;
  },
  setup(el, id, redraw) {
    const mode = this.modes[id], root = el.closest('.mg');
    root.classList.add('pulse-setup');
    root.style.setProperty('--signal', mode.color);
    const bar = document.createElement('div');
    bar.className = 'pulse-select';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Play style');
    for (const [key, opt] of Object.entries(this.modes)) {
      const b = document.createElement('button');
      b.dataset.mode = key;
      b.style.setProperty('--tint', opt.color);
      b.setAttribute('aria-pressed', key === id);
      b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 26 24">' + opt.icon + '</svg>' + opt.name;
      b.onclick = () => {
        if (key === id) return;
        Beat.cfg().pulseMode = key;
        Snd.play('ui');
        redraw();
        el.querySelector('[data-mode="' + key + '"]').focus({ preventScroll: true });
      };
      bar.append(b);
    }
    const help = document.createElement('p');
    help.className = 'pulse-help';
    help.setAttribute('aria-live', 'polite');
    help.textContent = mode.help;
    const keys = el.querySelector('.bkeys');
    if (id === 'catch' || id === 'orbit') keys.replaceChildren(keys.querySelector('[data-t]'));
    if (id === 'drum') {
      keys.firstChild.textContent = 'Rim / Center / Center / Rim';
      keys.querySelectorAll('[data-b]').forEach((b, i) => {
        b.style.setProperty('--c', i === 0 || i === 3 ? '#55cfff' : '#ff635e');
      });
    }
    el.prepend(bar, help);
    $('mgo').textContent = 'Play ' + mode.name;
  },
  init(S) {
    S.pulseId = this.selected();
    S.pulseGame = this.modes[S.pulseId].game;
    S.pulseGame?.init(S);
    S.pointers = new Set();
    // Pointer capture keeps a continuous swipe even if the finger leaves
    // the canvas. Listen only for this round, including across pauses.
    S.events = new AbortController();
    const canvas = $('mini');
    for (const phase of ['down', 'move', 'up', 'cancel']) {
      canvas.addEventListener('pointer' + phase, e => {
        if (UI.open || S.wait || S.over || Mini.S !== S) return;
        const id = e.pointerId;
        if (phase === 'down') {
          if (e.button !== 0) return;
          S.pointers.add(id);
          if (e.isTrusted) canvas.setPointerCapture(id);
        } else if (!S.pointers.has(id)) return;
        if (phase === 'up' || phase === 'cancel') S.pointers.delete(id);
        const k = Math.min(innerWidth / VW, innerHeight / VH);
        const x = (e.clientX - (innerWidth - VW * k) / 2) / k;
        const y = (e.clientY - (innerHeight - VH * k) / 2) / k;
        if (S.pulseGame) {
          S.pulseGame.pointer(S, id, x, y, phase, Beat.time(S, e.timeStamp) - Beat.cfg().off / 1000);
        } else if (phase !== 'move') {
          Mini.cur.touch(S, id, x, y, phase === 'down');
        }
      }, { signal: S.events.signal });
    }
  },
  reset(S) {
    S.pulseGame?.reset(S);
    S.pointers.clear();
  },
  hit(S, n, j, d) {
    if (n.j) return false;
    n.j = j + 1;
    if (j !== 4 && Number.isFinite(d)) {
      S.err.push(d);
      S.last = { d, t: 0 };
    }
    Beat.score(S, j, n.l);
    if (j < 4 && S.pulseId !== 'drum' && Beat.cfg().tick) Snd.nz(.025, 3600, { v: .12 });
    return true;
  },
  draw(S, g) {
    const t = S.pos ?? -S.lead, mode = this.modes[S.pulseId];
    g.fillStyle = '#0b1021';
    g.fillRect(0, 0, VW, VH);
    g.save();
    S.pulseGame.draw(S, g, t);
    g.restore();
    g.fillStyle = '#090e1e';
    g.fillRect(0, 0, VW, 82);
    g.fillStyle = '#293049'; g.fillRect(0, 76, VW, 6);
    g.fillStyle = mode.color; g.fillRect(0, 76, VW * clamp(t / S.mu.len), 6);
    tx(g, mode.name.toUpperCase(), 28, 38, 29, mode.color, 'left', 800);
    tx(g, S.sg.name, 292, 26, 28, '#fff', 'left', 800);
    tx(g, DIFFS[S.diff] + '  /  ' + S.sg.bpm + ' BPM', 292, 56, 19, '#b2bed6', 'left', 600);
    tx(g, 'COMBO', 853, 22, 16, '#b2bed6', 'center', 700);
    tx(g, S.combo + 'x', 853, 51, 32, mode.color, 'center', 800);
    tx(g, (S.of ? S.score.toFixed(1) : '100.0') + '%', 1250, 38, 44, '#fff', 'right', 800);
    if (S.wait > 0 || t < 0) {
      const count = S.wait > 0 ? Math.ceil(S.wait * 2) : t > -.45 ? 'GO' : Math.ceil(-t);
      disc(g, 640, 400, 84, '#0b1021e8');
      tx(g, count, 640, 400, 88, mode.color, 'center', 800);
    }
    if (S.msg) tx(g, S.msg[0], S.pulseId === 'orbit' ? 1054 : 640, 115, 24, '#fff', 'center', 700, 1);
  }
};
