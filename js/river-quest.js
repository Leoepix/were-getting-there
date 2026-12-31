/* Broad & Pattison. The radio saves an alert, then one terminal outcome per ride.
   Leaving a live sortie returns to the alert. Destruction is independent of Wreck. */
'use strict';
SAVE0_EXTRA.river = { phase: 'quiet' };
Game.save.river = { ...SAVE0_EXTRA.river };
const RiverQuest = (() => {
  const title = 'All Hands on the Schuylkill';
  const sites = ['Citizens Bank Park', 'Lincoln Financial Field', 'South Philadelphia arena'];
  const state = () => Game.save.river ||= { ...SAVE0_EXTRA.river };
  const hub = () => HUBS.find(h => h.id === 'stadium');
  let ruined = false, lots, rubble, pedestal, entrance, booth, pin, original;
  function monument(g) {
    // The Pretzel Marshal, cast in weathered bronze on two courses of granite.
    const bronze = '#957151', light = '#c79560', patina = '#406e64', dark = '#2d443e', gold = '#f4bc60';
    g.bx(0,-3,0, 13,5,13, '#414248');
    g.bx(0,2,0, 11,1,11, '#a8a096');
    g.bx(0,3,0, 9,5,9, '#504e52');
    g.bx(0,8,0, 10,.51,10, gold);
    g.bx(0,8.51,0, 11,.74,11, '#878079');
    g.box(0,5.5,4.54, 6.8,2.8,.12, bronze);
    g.box(0,5.5,4.64, 6.39,2.41,.12, dark);
    for (const s of [-1,1]) {
      g.add('sph', s*2.12,10.28,0, 1.6,1.16,2.12, dark);
      g.add('sph', s*2.04,11.92,0, 1.49,2.42,1.67, bronze);
    }
    g.add('sph',0,16,0, 5.37,6.14,4.85, patina);
    g.add('sph',0,16.4,.9, 4.95,5.32,4.19, bronze);
    for (let i = 0; i < 14; i++) {
      const t = i/13, x = 7*t-3.5, y = 20.3-t*7.4;
      const z = .9+4.23*Math.sqrt(Math.max(.01,1-(x/5)**2-((y-16.4)/5.4)**2));
      g.add('sph',x,y,z,.85,.84,.32, dark);
    }
    for (const s of [-1,1]) {
      g.add('sph',s*4.3,17.6,1.4, 1.68,3.51,1.72,patina, { rz: s*.4 });
      g.add('sph',s*4.83,19.94,1.83, 1.78,.61,1.95,gold);
      g.add('sph',s*3.06,15.83,4.13, 1.77,1.37,1.39,bronze);
      g.add('sph',s*2.24,15.86,4.9, 1.14,1.05,.97,dark);
      g.add('torus', s*.68,15.62,5.94, 1.1,1.36,1.7,gold,{rz:-s*.66});
    }
    g.add('sph',0,23.16,.46, 5.48,5.14,4.8,bronze);
    g.add('sph',0,21.92,3.85, 3.22,2.21,2.03,light);
    g.add('sph',0,22.05,5.42, 2.52,1.52,.96,bronze);
    for (const s of [-1,1]) {
      g.add('sph',s*.98,22.15,6.29,.44,.73,.22,dark);
      g.add('sph',s*2.58,24.14,4.43,.61,.58,.45,dark);
      g.sph(s*2.53,24.22,4.83,.17,gold);
      g.add('sph',s*2.67,24.92,4.27,1.33,.34,.56,patina,{rz:s*.29});
      g.add('cone',s*4.27,27.13,.34, 2.36,5.56,1.04,light,{rz:-s*.53});
      g.add('cone',s*4.33,27.05,1.08, 1.22,3.77,.59,patina,{rz:-s*.53});
    }
    g.cyl(0,27.46,.45,3.24,.65,gold,{hi:1});
    for (let k=0;k<9;k++) g.pyr(2.76*Math.cos(k*TAU/9),28,.45+2.76*Math.sin(k*TAU/9),.63,2.45,gold);
  }
  function wreckage() {
    const root = new T3.Group(), rng = new RNG(713);
    for (const [i, p] of lots.entries()) {
      const g = new GB(), size = i === 2 ? 21 : 29, base = groundY(p.x,p.z);
      for (let j = 0; j < 146; j++) {
        const a = rng.f()*TAU, r = Math.sqrt(rng.f()) * size;
        if (!i && r < 9) continue;
        const x = Math.cos(a)*r, z = Math.sin(a)*r;
        const y = terr(p.x+x,p.z+z)-base;
        g.box(x,y+.09,z, rng.r(.6,4.2),rng.r(.16,.68),rng.r(.6,2.63),
          rng.pick(['#423c3b','#594e49','#726e67','#5f4539']), { ry:a, rx:rng.r(-.18,.18) });
        if (j%10 === 0 && r > 15) g.rod(V3(x,y,z),V3(x+3,y+rng.r(1.7,5.2),z-1),.21,'#413f3f',{t:'box'});
      }
      if (!i) {
        monument(g);
        Sights.sign(root, 'THE PRETZEL MARSHAL', p.x, base + 5.5, p.z + 4.72, 6.18, 1.16, '#2d443e', '#f4bc60');
      }
      const m = g.mesh(); m.position.set(p.x, base, p.z); root.add(m);
    }
    return root;
  }
  function sync() {
    const loss = state().phase === 'lost';
    if (!lots || loss === ruined) return;
    ruined = loss;
    const h = hub(), p = lots[0];
    booth.visible = !loss;
    h.P.landmark.visible = !loss;
    for (const q of [...lots, h.P]) {
      if (q !== h.P) {
        if (loss) q.G.removeFromParent(); else W.city.add(q.G);
      }
      if (loss) q.solids.forEach(rmCol);
      else q.solids = q.solids.map(o => {
        const c = addCol(o.x,o.z,o.w,o.d,Math.atan2(o.s,o.c),o.tag);
        c.y0 = o.y0; c.y1 = o.y1; return c;
      });
    }
    if (loss) {
      rubble ||= wreckage(); W.city.add(rubble);
      pedestal = addCol(p.x,p.z,6.5,6.5,0,'mark');
      pedestal.y0 = groundY(p.x,p.z); pedestal.y1 = pedestal.y0 + 31;
      h.name = 'Sports Complex ruins';
      h.blurb = 'Broad & Pattison. The fans kept the home run derby alive in the parking lot.';
      h.P.npcs[0].line = 'Our stadiums are gone. We still play here on Sundays.';
    } else {
      rubble.removeFromParent(); rmCol(pedestal);
      h.name = original.name; h.blurb = original.blurb; h.P.npcs[0].line = original.line;
    }
  }
  function place() {
    const h = hub(), p = h.P;
    lots = sites.map(name => Sights.a.find(q => q.sight === name));
    original = { name: h.name, blurb: h.blurb, line: p.npcs[0].line };
    entrance = safePlacePoint(L2W(p, 23, 1.8), p.ry) || safePlacePoint(L2W(p,-9,1),p.ry);
    if (!entrance) entrance = L2W(p, 6, 1);
    booth = RiverModels.radio();
    booth.position.set(entrance.x, groundY(entrance.x,entrance.z), entrance.z);
    booth.rotation.y = p.ry;
    W.city.add(booth);
    pin = { k: 'lead', b: '!', big: 1, bg: '#097b83', name: 'Tailgate radio', d: 'Try the PA near the Sports Complex.', x: entrance.x, z: entrance.z };
    sync();
  }
  function resolve(win) {
    if (state().phase !== 'alert') return;
    state().phase = win ? 'won' : 'lost';
    if (win) Game.earn(300, title, true);
    sync(); Game.store();
  }
  function close() { UI.card(null); }
  function prompt() {
    if (state().phase === 'won') { UI.say('Pennsport', 'We’re keeping the radio unplugged for the rest of the season.'); return; }
    if (state().phase === 'lost' || Miss.busy()) return;
    if (state().phase === 'quiet') {
      UI.card('<h2>Tailgate radio</h2><p class="lead">One microphone. Every stadium speaker. Somebody taped over the channel labels.</p><p>The red button says “Send visiting team a challenge.” There’s a little anchor next to it.</p><div class="row"><button class="big" id="riverSend">Send the chant</button><button id="mno">Walk away</button></div>');
      $('riverSend').onclick = () => { state().phase = 'alert'; Game.store(); Snd.play('alarm'); prompt(); };
    } else {
      UI.card('<h2>' + title + '</h2><p class="lead">You sent “Come get some” over an international marine channel. Russia answered with a fleet. They’re coming up the Schuylkill.</p><p>Call every neighborhood. Keep the <b>Pennsport</b> afloat through three waves and sink the invasion fleet.</p><p class="perk">If the ship sinks, all three stadiums are permanently destroyed on this save. The derby and stamp stay available.</p><p>Switch stations any time. Hold fire for salvos, send missiles at fighters and release decoys when warned. Esc pauses the battle.</p><div class="row"><button class="big" id="riverGo">Take command</button><button id="mno">Come back later</button></div>', 1);
      $('riverGo').onclick = begin;
    }
    $('mno').onclick = close;
  }
  function report(win) {
    const heading = win ? 'Broad & Pattison still stands' : 'The Sports Complex is gone';
    const message = win ? 'Every neighborhood made it home. The stadium crew has changed the radio label to “DO NOT TOUCH.”' :
      'The last barrage leveled all three venues. The Pretzel Marshal now stands on the old ballfield. The fans moved the derby to the parking lot.';
    UI.card('<h2>' + heading + '</h2><p class="lead">' + message + '</p><div class="row"><button class="big" id="mno">Back to South Philly</button></div>');
    $('mno').onclick = close;
  }
  // The save has already been written. Bring each building back for its
  // last shot only, without re-registering any of its street barriers.
  function aftermath(S, dt) {
    if (S.win || S.over > 5.6) { RiverBattle.animate(S, dt); return; }
    if (!S.impact) {
      for (const m of S.g.children) m.visible = m === S.particles;
      S.g.position.set(0,0,0); S.g.rotation.y = 0;
      S.puffs.length = 0;
      const p = lots[0];
      streamWorld(null, 0, p, true); streamNear(p);
      S.impact = [lots[1],lots[2],p].map((q,i) => {
        W.city.add(q.G);
        const missile = S.missile.clone(); missile.scale.setScalar(3);
        S.g.add(missile);
        const end = V3(q.x, q.y + 6, q.z), start = end.clone().add(V3(-110, 135, 78));
        return { q, end, start, missile, at: 1.1 + i * .45 };
      });
    }
    const t = 5.6 - S.over, p = lots[0];
    for (const r of S.impact) {
      if (r.hit) continue;
      r.missile.position.copy(r.start).lerp(r.end, clamp(1 + (t-r.at)/1.1));
      r.missile.lookAt(r.end); r.missile.rotateY(Math.PI);
      if (t < r.at) continue;
      r.hit = true; r.missile.visible = false;
      r.q.G.removeFromParent();
      RiverBattle.spark(S, r.end, 96, 8.4);
      Snd.nz(1.4, 189, { v:.65, to:40 }); Snd.tone(112, .96, { to:25, v:.46 });
    }
    const move = smooth(1.25, 5.25, t);
    W.cam.position.set(p.x + lerp(126,21,move), lerp(167,15,move), p.z + lerp(274,41,move));
    W.cam.lookAt(p.x - 59 * (1-move), lerp(0,14,move), p.z + 93 * (1-move));
    W.cam.updateMatrixWorld(); updateShadow(W.cam.position);
    RiverBattle.clouds(S,dt);
  }
  const sortie = {
    title, three: true, nohud: true, cursor: 'crosshair',
    init(S) {
      S.quitLabel = $('mq').textContent; $('mq').textContent = 'Pause';
      RiverBattle.init(S); RiverModels.volunteers(S);
    },
    update: RiverHUD.update, draw: RiverHUD.draw, touch: RiverHUD.touch,
    still(S,dt) { RiverBattle.animate(S,dt); },
    after: aftermath,
    pause(S) { S.buttons.clear(); S.fingers.clear(); S.action = null; },
    end(S) {
      $('mq').textContent = S.quitLabel;
      if (S.impact) for (const r of S.impact) r.q.G.removeFromParent();
      RiverBattle.end(S);
    }
  };
  function begin() {
    if (Mini.cur || state().phase !== 'alert' || Game.mode !== 'street') return;
    Game.cam = false; Game.store();
    Mini.D = sortie; Mini.id = 'schuylkill'; Mini.name = title;
    Mini.done = () => { Game.afterMini(); Mini.S = null; Inp.lock(); };
    Mini.begin();
  }
  // One result per save. Do not offer the arcade retry button after a defeat.
  const finish = Mini.finish;
  Mini.finish = function () {
    if (this.cur !== sortie) return finish.call(this);
    const win = this.S.win;
    this.stop(); Game.afterMini(); this.S = null;
    Snd.play(win ? 'win' : 'lose');
    report(win);
  };
  const init = initPlaces;
  initPlaces = function () { init(); place(); };
  const resume = Game.resume, toggle = Dev.toggle;
  Game.resume = function () { resume.call(this); sync(); };
  Dev.toggle = function () { toggle.call(this); sync(); };
  INTER.push((add, a, mode) => {
    if (mode !== 'street' || Under() || Home.in || Game.veh || Combat.on || Miss.on || !entrance) return;
    if (ruined) {
      const p = lots[0];
      add(p.x, p.z + 7, 3, 'Read the bronze plaque', () => UI.say('The Pretzel Marshal', 'Here stood Citizens Bank Park. The fans have declined to retire the number 1.'));
    } else add(entrance.x, entrance.z, 3.5, state().phase === 'alert' ? 'Rally Philadelphia' : 'Try the tailgate radio', prompt, -3);
  });
  const pins = cityPins;
  let src, phase, out;
  cityPins = function (all) {
    const o = pins(all), q = state().phase;
    if (!pin || q === 'won') return o;
    if (!all && src === o && phase === q) return out;
    const next = q === 'lost' ? { ...pin, x: lots[0].x, z: lots[0].z + 8, name: 'The Pretzel Marshal', b: '★', bg: '#965622', d: 'A bronze monument in the ruins of Citizens Bank Park.' }
      : q === 'alert' ? { ...pin, name: title, d: 'Return to the radio to rally the city.' } : pin;
    const list = o.concat(next);
    if (!all) { src = o; phase = q; out = list; }
    return list;
  };
  const places = DevUI.places, missions = DevUI.missions;
  DevUI.places = function () {
    const a = places.call(this);
    if (pin && !a.some(q => q.n === pin.name)) a.push({ c: 'Leads', n: pin.name, s: title, x: pin.x, z: pin.z, f: (pin.name + ' ' + title).toLowerCase() });
    return a;
  };
  DevUI.missions = function () {
    const a = missions.call(this);
    if (!pin) return a;
    const q = state().phase, go = () => this.to({ x: pin.x, z: pin.z, n: pin.name }, 1);
    const set = phase => { state().phase = phase; sync(); };
    a.push({ k: 'Leads', n: title, s: q, d: q === 'won' || q === 'lost', go,
      start: () => { if (this.busy()) return; this.stop(); set('alert'); go(); this.soon(prompt); },
      fin: () => set('won'), reset: () => set('quiet') });
    return a;
  };
  return { prompt, resolve, sync, state };
})();
