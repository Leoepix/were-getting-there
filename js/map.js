/* map.js — the passport map: wheel or pinch to zoom on the cursor, drag to move, from the whole region down to one corner */
'use strict';
const MapV = {
  x: 0, z: 0, k: 0, tz: null, pin: null,
  /* roads, parks and water as paths in world units, cut into squares so only what is on screen gets drawn */
  build() {
    const Q = this.Q = 1400, S = this.S = new Map(), at = (i, j) => { const k = i * 64 + j; let q = S.get(k); if (!q) S.set(k, q = { i, j, names: [], r: [0, 1, 2, 3, 4, 5].map(() => null) }); return q; };
    for (const r of ROADS.concat(District.roads)) { if (r.gone) continue; let last = -1, path = null; for (let i = 0; i < r.p.length; i++) { const p = r.p[i], a = Math.floor((p[0] - MK.x0) / Q), b = Math.floor((p[1] - MK.z0) / Q), key = a * 64 + b; if (key !== last) { if (path) path.lineTo(p[0], p[1]); const q = at(a, b), c = r.kind ? r.kind==="walk"?7:r.kind==="alley"?8:6 : Math.min(5, r.c); path = q.r[c] || (q.r[c] = new Path2D()); path.moveTo(...(i ? r.p[i - 1] : p)); last = key; } path.lineTo(p[0], p[1]); } }
    const poly = L => { const h = new Path2D(); for (const p of L) { h.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) h.lineTo(p[i], p[i + 1]); h.closePath(); } return h; }; this.parks = poly(PHL.parks); this.water = PHL.water.map(p => { const h = poly([p]); return h; });
    for (const [surface,,points] of parkTrails) {
      const key = surface === 'gravel' ? 'forbidden' : 'trails';
      for (let i=1;i<points.length;i++) {
        const [x,z] = points[i-1];
        const cell = at(Math.floor((x-MK.x0)/Q), Math.floor((z-MK.z0)/Q));
        cell[key] ??= new Path2D();
        cell[key].moveTo(x,z);
        cell[key].lineTo(...points[i]);
      }
    }
    this.paths();
    /* street names: the longest straight run of each road, and more of them on long roads */
    this.N = []; for (const r of ROADS.concat(District.roads)) { if (!r.n || r.gone || r.len < (r.kind ? 19 : 60)) continue; const n = Math.max(1, Math.round(r.len / 700)); for (let i = 0; i < n; i++) { const s = r.len * (i + .5) / n, p = r.pos(s), a = r.pos(Math.max(0, s - 30)), b = r.pos(Math.min(r.len, s + 30)); let t = Math.atan2(b.z - a.z, b.x - a.x); if (t > Math.PI / 2) t -= Math.PI; if (t < -Math.PI / 2) t += Math.PI; this.N.push([r.n, p.x, p.z, t, r.c, r.len]); } } this.N.sort((a, b) => a[4] - b[4] || b[5] - a[5]);
    this.N.forEach((label, rank) => {
      const i = Math.floor((label[1] - MK.x0) / Q), j = Math.floor((label[2] - MK.z0) / Q);
      at(i, j).names.push(rank);
    });
    this.H = HOODS.map(h => [h.n, h.x, h.z]);
  },
  /* the lines, worked out again whenever SEPTA+ adds or takes one away */
  paths() {
    // SEPTA+ replaces edited lines. Keep built paths for every unchanged line.
    const old = new Map((this.L || []).map(q => [q.l, q]));
    this.platforms = STOPS.filter(s => !s.curb);
    this.L = [...LIST].reverse().filter(id => LN[id]).map(id => {
      const l = LN[id];
      if (old.has(l)) return old.get(l);
      const h = new Path2D(), point = V3();
      let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
      for (let s = 0; s < l.len + 8; s += 8) {
        const p = l.pos(Math.min(s, l.len), 0, point);
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
        s ? h.lineTo(p.x, p.z) : h.moveTo(p.x, p.z);
      }
      return { l, h, minX, minZ, maxX, maxZ };
    });
  },
  /* the point under (x,y) on the canvas stays put while the scale changes */
  zoom(f, x, y) { const c = this.c, w = c.width, h = c.height; x = x === undefined ? w / 2 : x; y = y === undefined ? h / 2 : y; const k = clamp(this.k * f, this.min, 9 * this.d), X = (x - w / 2) / this.k + this.x, Z = (y - h / 2) / this.k + this.z; this.k = k; this.x = X - (x - w / 2) / k; this.z = Z - (y - h / 2) / k; this.keep(); },
  /* the view never drifts off the region: far out it settles in the middle, close in it can reach every edge */
  keep() { const [ax, az, aw, ah] = typeof Live !== 'undefined' && Live.on ? OuterMap.BOX : [-7200, -6600, 13100, 10900], f = (v, a, b, h) => a + h > b - h ? (a + b) / 2 : clamp(v, a + h, b - h); this.x = f(this.x, ax, ax + aw, this.c.width / 2 / this.k * .9); this.z = f(this.z, az, az + ah, this.c.height / 2 / this.k * .9); this.ask(); },
  ask() {
    const c = this.c;
    if (!c || this.q === c) return;
    this.q = c;
    requestAnimationFrame(() => {
      if (this.q !== c) return;
      this.q = null;
      if (UI.open === 'pass' && $('mapc') === c) this.draw();
    });
  },
  least(c) { const B = typeof Live !== 'undefined' && Live.on && OuterMap.BOX; return B ? Math.min(c.width / B[2], c.height / B[3]) * 1.05 : Math.min(c.width / 14000, c.height / 11500) * 1.05; },
  whole() { this.k = this.min; this.keep(); }, me(k) { const p = Game.mapPos(); this.x = p.x; this.z = p.z; if (k) this.k = k * this.d; this.keep(); },
  resizeCanvas(){
    const c=this.c;if(!c||!c.isConnected)return;
    const d=this.d||1,w=Math.round(c.parentNode.clientWidth*d),h=Math.round(c.parentNode.clientHeight*d);
    if(w<2||h<2||w===c.width&&h===c.height)return;
    c.width=w;c.height=h;this.min=this.least(c);
    this.k=clamp(this.k,this.min,9*d);this.draw();
  },
  open() {
    if (!this.S) this.build(); const c = this.c = $('mapc'), d = this.d = Math.min(2, devicePixelRatio || 1), W0 = c.parentNode; c.width = W0.clientWidth * d; c.height = W0.clientHeight * d; this.min = this.least(c); if (!this.k) this.me(.32); this.k = clamp(this.k, this.min, 9 * d);
    const hb = UI.sel && HUBS.find(h => h.id === UI.sel); if (hb && UI.sel !== this.was) { const p = hb.pos || hb.st.line.pos(hb.st.s); this.x = p.x; this.z = p.z; this.k = Math.max(this.k, .7 * d); this.pick = { t: 'hub', o: hb, x: p.x, z: p.z }; } this.was = UI.sel;
    const bx = document.createElement('div'); bx.id = 'mapb'; bx.innerHTML = '<button data-a="in" aria-label="Zoom in">+</button><button data-a="out" aria-label="Zoom out">−</button><button data-a="me">Me</button><button data-a="all">All</button>'; W0.append(bx); bx.querySelectorAll('button').forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === 'in') this.zoom(1.6); else if (a === 'out') this.zoom(1 / 1.6); else if (a === 'me') this.me(Math.max(1.1, this.k / d)); else this.whole(); });
    const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height]; }, F = new Map(); let mv = 0, gap = 0, lastTap = null;
    c.addEventListener('wheel', e => { e.preventDefault(); lastTap = null; const u = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1; this.zoom(Math.exp(-clamp(e.deltaY * u, -240, 240) * (e.ctrlKey ? .01 : .0022)), ...at(e)); }, { passive: false });
    c.onpointerdown = e => { try { c.setPointerCapture(e.pointerId); } catch (q) { } F.set(e.pointerId, at(e)); if (F.size === 1) mv = 0; else { mv = 99; const [a, b] = [...F.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
    c.onpointermove = e => { const o = F.get(e.pointerId); if (!o) return; const p = at(e); mv += Math.hypot(p[0] - o[0], p[1] - o[1]); if (F.size === 1) { if (mv > 5 * d) { this.x -= (p[0] - o[0]) / this.k; this.z -= (p[1] - o[1]) / this.k; c.style.cursor = 'grabbing'; this.keep(); } F.set(e.pointerId, p); } else { const m0 = [...F.values()], a0 = (m0[0][0] + m0[1][0]) / 2, b0 = (m0[0][1] + m0[1][1]) / 2; F.set(e.pointerId, p); const m = [...F.values()], a = (m[0][0] + m[1][0]) / 2, b = (m[0][1] + m[1][1]) / 2, g = Math.hypot(m[0][0] - m[1][0], m[0][1] - m[1][1]); this.x -= (a - a0) / this.k; this.z -= (b - b0) / this.k; if (gap > 4) this.zoom(g / gap, a, b); gap = g; this.keep(); } };
    const up = e => {
      const p = F.get(e.pointerId);
      F.delete(e.pointerId);
      c.style.cursor = '';
      if (!p || e.type !== 'pointerup' || mv > 5*d) { lastTap = null; return; }
      const now = performance.now();
      if (!Plus.on && lastTap && now-lastTap.time < 400 && Math.hypot(p[0]-lastTap.x,p[1]-lastTap.y) < 22*d) {
        lastTap = null;
        if (this.pick?.t === 'pin') {
          Game.reguide();
          UI.closePass();
          UI.toast('Pin set', this.pick.n);
        } else $('mg')?.click();
        return;
      }
      this.tap(...p);
      lastTap = Plus.on ? null : {x:p[0], y:p[1], time:now};
    };
    c.onpointerup = up;
    c.onpointercancel = up;
    c.ondblclick = e => e.preventDefault();
    this.info(); this.draw();
    // A monitor resize, browser zoom or passport sidebar reflow changes the
    // canvas CSS size; rebuild the backing pixels and picking coordinates too.
    this.observer?.disconnect();
    if(typeof ResizeObserver!=='undefined'){
      this.observer=new ResizeObserver(()=>{if(!c.isConnected){this.observer?.disconnect();return;}if(this.c===c)this.resizeCanvas();});
      this.observer.observe(W0);
    }
  },
  key(k) { const s = 90 * this.d / this.k; if (k === '=' || k === '+') this.zoom(1.4); else if (k === '-' || k === '_') this.zoom(1 / 1.4); else if (k === 'arrowleft' || k === 'a') this.x -= s; else if (k === 'arrowright' || k === 'd') this.x += s; else if (k === 'arrowup' || k === 'w') this.z -= s; else if (k === 'arrowdown' || k === 's') this.z += s; else return false; this.keep(); return true; },
  tap(x, y) {
    if (this.q) this.draw(); // Use hit targets at the latest zoom and pan.
    const d = this.d; let b = null, bd = 24 * d; for (const p of this.pts) { const e = Math.hypot(p.X - x, p.Y - y) - (p.t === 'hub' ? 3 : 0); if (e < bd) { bd = e; b = p; } } Snd.play('ui'); if (b) { this.pick = b; UI.sel = this.was = b.t === 'hub' ? b.o.id : null; } else { const X = (x - this.c.width / 2) / this.k + this.x, Z = (y - this.c.height / 2) / this.k + this.z, q = LocalRouting.nearest(X,Z,30,true), n = q && q.r.n; UI.sel = this.was = null; this.pick = { t: 'pin', x: X, z: Z, n: n ? n + ', ' + hoodAt(X, Z).n : hoodAt(X, Z).n }; Game.save.wp = { x: X, z: Z, n: 'Your pin near ' + (n || hoodAt(X, Z).n) }; Game.reguide(); } this.info(); this.ask(); },
  /* ---- the panel beside the map ---- */
  info() {
    const el = $('mapinfo'), p = this.pick; let h = '', go = null; const guide = (x, z, n) => () => { Game.save.wp = { x, z, n }; Game.reguide(); Snd.play('sel'); UI.closePass(); UI.toast('Pin set', n); };
    if (!p) h = `<h3>Where to?</h3><p>Scroll or pinch to zoom, drag to move. Tap to inspect or drop a pin. Double-tap to start directions.</p><p><b>G</b> is a game, <b>F</b> is food, green is stamped. <b>$</b> is a store, pink is a friend, orange cones are jams, red <b>T</b> is a Tow Crew lot.</p><p><b>C</b> sells cars, <b>B</b> is a body shop, <b>H</b> is a home for sale (green is yours), <b>$</b> on green is a bank and on orange a job. <b>⌂</b> is a building you can walk into.</p><p><b>?</b> is something you haven’t found yet: get close and it gets a name. A red <b>?</b> is trouble. An orange <b>!</b> is happening right now.</p><p class="dim">${(([n, t]) => `Found ${n} of ${t} hidden places and people.`)(Disc.count())}</p>`;
    else if (p.t === 'hub') { const hb = p.o, got = Game.save.stamps[hb.id], L = hb.st.line; h = `<h3>${esc(hb.name)}</h3><p style="--c:${L.color};--ci:${L.ink}"><span class="bul">${hb.l === 'P' ? 'PATCO' : hb.l}</span> ${esc(hb.st.name)}</p><p>${esc(hb.blurb)}</p>${hb.perk ? `<p><b>${esc(PERK[hb.perk][0])}</b></p>` : ''}<p class="dim">${got ? 'Stamped.' : hb.kind === 'food' ? `Eat “${esc(hb.sig)}” for the stamp.` : `Win “${esc(MGS[hb.mini].title)}” for the stamp.`}</p><button class="big" id="mg">Guide me there</button>`; go = () => { Game.save.target = hb.id; Game.save.wp = null; Game.save.track = null; Game.reguide(); Snd.play('sel'); UI.closePass(); UI.toast('Destination set', hb.name); }; }
    else if (p.t === 'pin') { h = `<h3>Your pin</h3><p>${esc(p.n)}</p><button id="mg">Take the pin away</button>`; go = () => { Game.save.wp = null; this.pick = null; Game.reguide(); this.info(); this.ask(); }; }
    else { const o = p.o, T = { stop: () => o.one ? OneStation.info(o.one) : [o.name, `<p style="--c:${o.line.color};--ci:${o.line.ink}"><span class="bul">${bul(o.line)}</span> ${esc(o.line.name)}</p>${transfersAt(o).length ? `<p>Change here for ${transfersAt(o).map(t => esc(t.line.id === 'P' ? 'PATCO' : t.line.id)).join(', ')}.</p>` : ''}${o.closed ? '<p>Closed for now.</p>' : ''}`], store: () => [o.name, '<p>A store.</p>'], city: () => [o.name, `<p>${esc(o.d)}</p>`], jam: () => [o.n, '<p>Nothing here has moved in days. Clear out whoever is holding it.</p>'], lot: () => [o.n || o.name || 'Tow Crew lot', '<p>Tow Crew lot. They have guns, and so will you.</p>'], friend: () => [o.name, `<p>${esc(o.tag || '')}</p>`], sight: () => [o.name, `<p>${esc(o.hint || '')}</p>`] }[p.t](); h = `<h3>${esc(T[0])}</h3>${T[1]}<button class="big" id="mg">Guide me there</button>`; go = guide(p.x, p.z, T[0]); }
    if(Game.save.wp && !Game.save.wp.job) h+='<button id="street-mode">'+(Game.save.wp.transit?'Use street directions':'Use transit directions')+'</button>';
    if(Dev.on){
      const names=['Buildings','Collision','Tile detail','Triangle count','Road width and grade','Transit clearance','Camera frustum','Off'];
      h+='<button id="district-view">Map overlay · '+names[this.debugLayer||0]+'</button>';
    }
    el.innerHTML = h + (Dev.on && p ? '<button id="mgo2">Go there now</button>' : '') + '<p class="dim">© OpenStreetMap contributors · City of Philadelphia GIS · Neighborhoods © Robert Cheetham, CC BY 4.0.</p>'; if (go) $('mg').onclick = go;
    if($('district-view')) $('district-view').onclick=()=>{
      this.debugLayer=((this.debugLayer||0)+1)%8;this.info();this.ask();
    };
    if($('street-mode')) $('street-mode').onclick=()=>{
      Game.save.wp.transit=!Game.save.wp.transit; Game.reguide(); this.info(); this.ask();
    }; if ($('mgo2')) $('mgo2').onclick = () => { UI.closePass(); Dev.mark(); Dev.go(p.x, p.z); };
  },
  draw() {
    this.q = null;
    const c = this.c, g = c.getContext('2d'), w = c.width, h = c.height, d = this.d, k = this.k, K = k / d, vx = this.x, vz = this.z, X = x => (x - vx) * k + w / 2, Z = z => (z - vz) * k + h / 2, x0 = vx - w / 2 / k, x1 = vx + w / 2 / k, z0 = vz - h / 2 / k, z1 = vz + h / 2 / k, vis = (x, z, m = 0) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#131c28'; g.fillRect(0, 0, w, h); const world = () => g.setTransform(k, 0, 0, k, w / 2 - vx * k, h / 2 - vz * k); const city = typeof Live !== 'undefined' && Live.on && CityMap.onto(c, vx, vz, k, d); /* the 1:1 city brings its own map: land, streets, names, tracks and stations */ world(); if (!city) { g.fillStyle = '#1d3a2c'; g.fill(this.parks); g.fillStyle = '#17415f'; for (const p of this.water) g.fill(p); } g.lineCap = g.lineJoin = 'round';
    /* wide roads always; side streets fade in as they get wide enough to read */
    const show = [0, 0, .045, .075, .13, .17], col = ['#c98a3a', '#a9b3c2', '#8a95a6', '#6f7b8d', '#55606f', '#485363'], min = [2, 1.7, 1.5, 1.2, 1, .9], ql = (city ? [] : [...this.S.values()]).filter(q => MK.x0 + q.i * this.Q < x1 + 60 && MK.x0 + (q.i + 1) * this.Q > x0 - 60 && MK.z0 + q.j * this.Q < z1 + 60 && MK.z0 + (q.j + 1) * this.Q > z0 - 60);
    for (const pass of K > .8 ? [0, 1] : [1]) for (let n = 5; n >= 0; n--) { if (K < show[n]) continue; g.globalAlpha = pass ? clamp((K - show[n]) / .04 + .35) : 1; g.strokeStyle = pass ? col[n] : '#0b1119'; g.lineWidth = Math.max(min[n] * d / k, RW[n] * 2 * .92 + (pass ? 0 : 2.4)); for (const q of ql) if (q.r[n]) g.stroke(q.r[n]); } g.globalAlpha = 1;
    // Local streets, walks and alleys keep separate widths and inspection colours.
    if (K>.19) for (let i=6;i<=8;i++) {
      g.strokeStyle=(Dev.on?['#33d8c6','#fee76f','#fb9279']:['#56616e','#988970','#696570'])[i-6];
      g.lineWidth=Math.max(.85*d/k,[3.1,1.4,1.9][i-6]);
      for (const q of ql) if(q.r[i]) g.stroke(q.r[i]);
    }
    if (Dev.on && this.debugLayer!==7) {
      g.save();
      const frustum=this.debugLayer===6 ? new T3.Frustum().setFromProjectionMatrix(
        new T3.Matrix4().multiplyMatrices(W.cam.projectionMatrix,W.cam.matrixWorldInverse)) : null;
      if(this.debugLayer===4){
        for(const r of District.roads){
          const [u,v]=r.p[0];
          if(u<x0-r.len||u>x1+r.len||v<z0-r.len||v>z1+r.len)continue;
          g.lineWidth=2*r.w;
          g.strokeStyle=r.kind==='walk'?'#ffcf76':'#23cad0';
          g.beginPath();for(const [a,b] of r.p)g.lineTo(a,b);g.stroke();
          if(K>2){
            const p=r.pos(r.len*.5);
            g.font=10/K+'px sans-serif';g.fillStyle='#fff6ca';
            g.fillText((2*r.w).toFixed(1)+'w / '+r.hs(r.len*.5).toFixed(1)+'y',p.x,p.z);
          }
        }
      }
      if(this.debugLayer===5){
        for(const line of Object.values(LN)){
          g.lineWidth=1/K;g.strokeStyle='#f5c457';g.beginPath();
          let active=false;
          for(let s=0;s<line.len;s+=5){
            const p=line.pos(s);
            if(p.x<x0-5||p.x>x1+5||p.z<z0-5||p.z>z1+5){active=false;continue}
            if(active)g.lineTo(p.x,p.z);else g.moveTo(p.x,p.z);
            active=true;
          }
          g.stroke();
        }
      }
      for(const t of Tiles.values()){
        const x=t.i*TILE,z=t.j*TILE;
        if(x>x1+16||x+TILE<x0-16||z>z1+16||z+TILE<z0-16)continue;
        if(this.debugLayer===4)continue;
        if(this.debugLayer===5){
          for(const lot of t.lots){
            const issue=lotOnRail(lot,.85);
            g.fillStyle=issue?'#f64249':'#7bd9a377';
            g.fillRect(lot.x-1,lot.z-1,2,2);
          }
          continue;
        }
        if(this.debugLayer>=2){
          const level=t.g2?'close':t.g1?'middle':t.blocks?.visible?'grouped':'base';
          g.strokeStyle='#ffde9a';g.lineWidth=1/K;
          g.strokeRect(x,z,TILE,TILE);
          let text=level;
          if(this.debugLayer===3 || frustum){
            let triangles=0,calls=0,culled=0;
            for(const group of [t.g0,t.g1,t.g2])group?.traverseVisible(m=>{
              if(!m.isMesh)return;
              if(frustum && m.frustumCulled && !frustum.intersectsObject(m)){culled++;return}
              const geo=m.geometry;
              triangles+=(geo.index?.count||geo.attributes.position.count)*(m.isInstancedMesh?m.count:1)/3;
              calls++;
            });
            text=frustum?calls+' visible / '+culled+' culled':Math.round(triangles/1000)+'k / '+calls+' meshes';
          }
          if(K>.72){
            g.fillStyle='#ffeda9';g.font=(12/K)+'px sans-serif';
            g.fillText(text,x+4,z+16/K);
          }
        }else if(K>.6 && this.debugLayer===1){
          for(const o of [...t.colO,...(t.col2||[])])if(!o.gone){
            g.save();g.translate(o.x,o.z);g.rotate(-Math.atan2(o.s,o.c));
            g.fillStyle=o.tag==='lot'?'#e79b4166':'#ff687699';
            g.fillRect(-o.w,-o.d,2*o.w,2*o.d);g.restore();
          }
        }else if(K>.6){
          for(const l of t.lots)if(l.k==='infill'||l.k==='wing'){
            g.save();g.translate(l.x,l.z);g.rotate(-l.ry);
            g.fillStyle=l.k==='wing'?'#bd96f799':'#69c3ff7a';
            g.fillRect(-l.w/2,-l.d/2,l.w,l.d);g.restore();
          }
        }
      }
      g.restore();
    }
    const pad = Math.max(2, 2 / K);
    for (const cell of ql) {
      if (cell.trails && K > .25) {
        g.strokeStyle = '#bfad82';
        g.lineWidth = Math.max(1.2,1/K);
        g.stroke(cell.trails);
      }
      if (cell.forbidden && K > .09) {
        g.strokeStyle = '#f2ce86';
        g.lineWidth = Math.max(3,1.6/K);
        g.stroke(cell.forbidden);
      }
    }
    for (const { l, h: p, minX, minZ, maxX, maxZ } of this.L) {
      if (maxX < x0 - pad || maxZ < z0 - pad || minX > x1 + pad || minZ > z1 + pad) continue;
      const bus = l.kind === 'bus' || l.kind === 'tless'; if (city && !bus) continue;
      if (bus && (K < (l.kind === 'bus' ? .16 : .06) || this.hide('bus') && l.kind === 'bus')) continue;
      g.strokeStyle = l.color; g.globalAlpha = bus ? .55 : 1;
      g.lineWidth = Math.max((bus ? 1.6 : l.kind === 'metro' ? 3.4 : 2.6) * d / k, bus ? 1.2 : 3.2);
      g.stroke(p);
    }
    g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
    g.save(); world(); StreetGPS.draw(g,K); g.restore();
    /* labels: the important ones claim their space first */
    const B = [], fits = (x, y, a, b) => { if (x - a < 0 || x + a > w || y - b < 0 || y + b > h) return false; for (const q of B) if (Math.abs(q[0] - x) < q[2] + a && Math.abs(q[1] - y) < q[3] + b) return false; B.push([x, y, a, b]); return true; }, lab = (s, x, y, z, col, wt = 600) => { g.font = `${wt} ${z * d}px ${FONT}`; const a = g.measureText(s).width / 2 + 5 * d; if (!fits(x, y, a, z * d * .62)) return false; tx(g, s, x, y, z * d, col, 'center', wt, 1); return true; }, pts = this.pts = [], add = (t, o, x, z, f) => { if (!vis(x, z, 20 / k) || this.hide(t, o)) return; const a = X(x), b = Z(z); f(a, b); pts.push({ t, o, x, z, X: a, Y: b }); };
    const big = K > .12, z1_ = clamp(.75 + K * .9, .75, 1.25) * d; g.textBaseline = 'middle';
    const stops = K < .7 ? this.platforms : nearbyStops(vx, vz, (Math.max(w, h) / 2 + 20) / k);
    for (const s of stops) { const m = s.line.kind === 'metro', bus = s.curb; if (city && !bus && !s.now) continue; if (!m && !bus && K < .1) continue; if (s.twin || s.one && !s.pin1) continue; const p = s; add('stop', s, p.x, p.z, (x, y) => { if (city && !bus) return; /* the city's map has drawn it */ const r = (bus ? 3.4 : m ? 5 : 4.4) * z1_; disc(g, x, y, r + 1.6 * d, '#0b1119'); disc(g, x, y, r, bus ? s.line.color : '#fff'); }); }
    for (const j of JAMS) if (Jam.live(j) && big) add('jam', j, j.x, j.z, (x, y) => { g.fillStyle = '#ff6a14'; g.beginPath(); g.moveTo(x, y - 9 * z1_); g.lineTo(x - 8 * z1_, y + 6 * z1_); g.lineTo(x + 8 * z1_, y + 6 * z1_); g.fill(); });
    const badge = (x, y, t, bg, fg, r = 9) => { disc(g, x, y, (r + 2) * z1_, '#0b1119'); disc(g, x, y, r * z1_, bg); tx(g, t, x, y + d * .5, r * 1.35 * z1_, fg, 'center', 800); };
    if (big) { for (const l of LOTS) if (Arms.live(l)) add('lot', l, l.c.x, l.c.z, (x, y) => badge(x, y, l.boss ? 'R' : 'T', '#c8202a', '#fff')); for (const s of STORES) add('store', s, s.pos.x, s.pos.z, (x, y) => badge(x, y, '$', '#8f6ae0', '#fff')); } for (const q of cityPins()) if (big || q.big) add('city', q, q.x, q.z, (x, y) => badge(x, y, q.b, q.bg, q.fg || '#fff')); for (const id in FRIENDS) { const F = FRIENDS[id], N = PN(id); add('friend', N, F.x, F.z, (x, y) => badge(x, y, N.b, N.bg, '#fff', 8)); }
    if (Game.save.items.finder && big) for (const q of Tok.a) if (!Game.save.tok.includes(q.i) && vis(q.x, q.z)) disc(g, X(q.x), Z(q.z), 3 * d, '#ffd23f'); if (K > .2) for (const s of SIGHTS) add('sight', s, s.p.x, s.p.z, (x, y) => { g.fillStyle = '#5cc8ff'; g.save(); g.translate(x, y); g.rotate(.785); g.fillRect(-4 * z1_, -4 * z1_, 8 * z1_, 8 * z1_); g.restore(); });
    for (const hb of HUBS) { const p = hb.pos || hb.st.line.pos(hb.st.s), got = Game.save.stamps[hb.id]; add('hub', hb, p.x, p.z, (x, y) => { if (UI.sel === hb.id) disc(g, x, y, 15 * z1_, '#ffd23f'); badge(x, y, got ? '✓' : hb.kind === 'food' ? 'F' : 'G', got ? '#2fbf71' : '#fff', got ? '#fff' : '#14161a', 10); }); }
    for (const p of pts) B.push([p.X, p.Y, 6 * d, 6 * d]); const wp = Game.save.wp; if (wp) { const x = X(wp.x), y = Z(wp.z); B.push([x, y - 12 * d, 10 * d, 13 * d]); g.fillStyle = '#e0243a'; g.beginPath(); g.arc(x, y - 17 * d, 8 * d, Math.PI * .85, Math.PI * .15); g.lineTo(x, y); g.fill(); disc(g, x, y - 17 * d, 3 * d, '#fff'); }
    if (Heat.n) { g.save(); world(); Dispatch.map(g,k,d); g.restore(); }
    if (Game.mode === 'street' && !Under()) for (const o of Posse.dots()) if (vis(o.x, o.z)) { disc(g, X(o.x), Z(o.z), (o.r + 2) * d, '#fff'); disc(g, X(o.x), Z(o.z), o.r * d, o.c); }
    { const p = Game.mapPos(), x = X(p.x), y = Z(p.z); g.save(); g.translate(x, y); disc(g, 0, 0, 15 * d, '#ffd23f44'); g.rotate(-p.a); g.fillStyle = '#ffd23f'; g.strokeStyle = '#0b1119'; g.lineWidth = 2.5 * d; g.beginPath(); g.moveTo(0, -12 * d); g.lineTo(-8 * d, 9 * d); g.lineTo(0, 4 * d); g.lineTo(8 * d, 9 * d); g.closePath(); g.stroke(); g.fill(); g.restore(); B.push([x, y, 14 * d, 14 * d]); lab('You', x, y - 22 * d, 15, '#ffd23f', 800); }
    if (this.pick) { const p = this.pick, x = X(p.x), y = Z(p.z); g.strokeStyle = '#ffd23f'; g.lineWidth = 3 * d; g.beginPath(); g.arc(x, y, 17 * z1_, 0, TAU); if (p.t !== 'pin') g.stroke(); }
    if (K < .5) for (const [n, x, z] of this.H) if (vis(x, z)) lab(n.toUpperCase(), X(x), Z(z), clamp(9 + K * 22, 10.5, 16), '#dfe6ee', 700);
    if (K > .16) for (const p of pts) { if (p.t === 'hub' || p.t === 'friend' && K > .3 || (p.t === 'store' || p.t === 'jam' || p.t === 'lot' || p.t === 'city') && K > (p.o.big ? .2 : .5)) lab(p.o.name || p.o.n || '', p.X, p.Y + 19 * z1_, 13, p.t === 'friend' ? '#ff9ac8' : p.t === 'hub' ? '#ffe28a' : '#fff', 700); } if (K > .13) for (const p of pts) if (p.t === 'stop' && (K > (p.o.curb ? 1.6 : p.o.line.kind === 'metro' ? .13 : .2))) lab(p.o.name, p.X, p.Y + 14 * z1_, p.o.curb ? 11 : 12.5, '#fff', 600); if (K > .4) for (const p of pts) if (p.t === 'sight') lab(p.o.name, p.X, p.Y + 14 * z1_, 12, '#9fdcff', 600);
    /* street names lie along the street */
    if (K > .09 && !city) {
      const from = [.09, .2, .3, .45, .7, 1], used = new Map();
      // Follow the original class and length priority, even across cell seams.
      let names = this.N;
      if (ql.length < 12) {
        const ranks = [];
        for (const cell of ql) for (const i of cell.names) {
          const q = this.N[i];
          if (vis(q[1], q[2])) ranks.push(i);
        }
        names = ranks.sort((a, b) => a - b).map(i => this.N[i]);
      }
      let n = 0;
      for (const [s, x, z, t, cl, len] of names) {
        if (n > 170) break;
        if (K < from[cl] || !vis(x, z)) continue;
        const a = X(x), b = Z(z), u = used.get(s); if (u && u.some(q => Math.hypot(q[0] - a, q[1] - b) < 330 * d)) continue; const zf = cl === 0 ? 12.5 : clamp(10 + K * 1.2, 10.5, 15); g.font = `600 ${zf * d}px ${FONT}`; const L = g.measureText(s).width / 2 + 4 * d; if (len * k < L * 1.7 || !fits(a, b, Math.abs(Math.cos(t)) * L + 7 * d, Math.abs(Math.sin(t)) * L + 7 * d)) continue; g.save(); g.translate(a, b); g.rotate(t); tx(g, s, 0, 0, zf * d, cl === 0 ? '#ffcf8f' : '#e6ebf2', 'center', 600, 1); g.restore(); n++; u ? u.push([a, b]) : used.set(s, [[a, b]]);
      }
    }
    { const mi = [.05, .1, .25, .5, 1, 2, 5], L = m => m * CityScale.mile * k, m = mi.filter(q => L(q) < 150 * d).pop() || .05, x = 14 * d, y = h - 16 * d; g.strokeStyle = '#fff'; g.lineWidth = 2 * d; g.beginPath(); g.moveTo(x, y - 5 * d); g.lineTo(x, y); g.lineTo(x + L(m), y); g.lineTo(x + L(m), y - 5 * d); g.stroke(); tx(g, m + (m === 1 ? ' mile' : ' miles'), x + 6 * d, y - 9 * d, 12 * d, '#fff', 'left', 600, 1); }
  }
};
UI.map = () => MapV.open();
{ const ok = Game.onKey; Game.onKey = function (k) { if (UI.open === 'pass' && $('mapc') && MapV.key(k)) return; ok.call(this, k); }; addEventListener('resize', () => { if (UI.open === 'pass' && $('mapc')) UI.tab('map'); }); }
