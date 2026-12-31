
/* A driver owns the vehicle simulation. Passengers follow the interpolated car,
   never create a second driveable car, and only the server grants seats. */
'use strict';
const RoomPlay = {
  driver: 0, seat: 0, yaw: 0, sky: ['clear', 'rain', 'snow'],
  street() { return Net.world && Net.id && outside() && !Home.in && !Inn.deck && !Sand.dead && !Game.down; },
  pose(m) {
    m.open = !!this.street(); m.look = Game.save.look || 0;
    if (!m.open) return;
    m.ambient = !Combat.on && !Dev.fly && !Miss.on?.race;
    m.sky = [Math.round(W.day * 100000), Math.max(0,this.sky.indexOf(W.weather))];
    if (Game.veh?.type === 'car' && !Game.veh.K?.offroad && m.k) {
      m.seats = /coupe|sport|super|slingshot|corvette_c8/.test(m.k + ' ' + MOTORS[m.k]?.k) ? 1 : 3;
      if (typeof CarRadio !== 'undefined' && CarRadio.broadcast) m.radio = CarRadio.broadcast();
    }
    m.units = RoomPolice.snapshot();
  },
  frame(m) {
    if (this.street() && m.sky && m.sky[0] !== Net.id) {
      W.day = m.sky[1] / 100000;
      W.weather = this.sky[m.sky[2]] || 'clear';
    }
    RoomPolice.receive(m.units || []);
    RoomCrowd.frame(m);
    if (typeof RoomTraffic !== 'undefined') RoomTraffic.frame(m);
    const riders = new Map();
    for (const row of m.a) {
      const [id,name] = row, extra = row[10];
      if (!extra?.driver) continue;
      const names = riders.get(extra.driver) || [];
      names.push(name); riders.set(extra.driver,names);
      if (id === Net.id && this.driver !== extra.driver) Net.send({t:'seat', id:0});
    }
    for (const q of Net.a.values()) {
      const list = riders.get(q.id);
      const s = list ? [q.n, ...list].join(' + ') : q.n;
      if (q.tag.textContent !== s) q.tag.textContent = s;
    }
    const mine = (riders.get(Net.id) || []).join(', ');
    if (mine && mine !== this.riders) UI.toast('Riding with you', mine);
    this.riders = mine;
  },
  available() {
    return this.street() && !Game.veh && !Game.cam && !Combat.on && !UI.fading && !this.driver;
  },
  receive(m) {
    switch (m.t) {
      case 'seat': {
        if (!m.id) return this.exit(false);
        const q = Net.a.get(m.id);
        if (!this.available() || !q?.seats) return Net.send({t:'seat', id:0});
        this.driver = m.id; this.seat = m.seat; this.yaw = 0;
        Game.P.pitch = -.1; Game.P.vy = Game.P.kx = Game.P.kz = Game.dash = 0;
        Game.act = () => this.exit(true);
        UI.toast('Riding with ' + q.n, 'Seat ' + m.seat + '  ·  Use to get out');
        return;
      }
      case 'busy': return UI.toast('Can’t board', 'Move closer to a stopped car with a free seat.');
      case 'world': return RoomWorld.receive(m);
      case 'crowd': case 'crowdHit': case 'fall': return RoomCrowd.receive(m);
      case 'share': return RoomParking.receive(m);
      case 'traffic': case 'trafficHit': return RoomTraffic.receive(m);
      case 'strike': return RoomPolice.hit(m);
      case 'district': return RoomDistrict.receive(m.a);
      case 'rebuild': return RoomDistrict.reset(true);
      case 'waitRebuild': return UI.toast('City repairs', 'Try again outdoors in a few seconds.');
      case 'objects': return RoomProps.receive(m.id,m.a);
      case 'objectHit': return RoomProps.hit(m);
      case 'pulse':
        if (this.street() && typeof StreetApps !== 'undefined') StreetApps.flash(m.id);
        return;
      case 'wreck': {
        if (this.street() && Object.hasOwn(MOTORS,m.model) && this.near(...m.a.slice(0,3),200))
          RoomDistrict.remoteWreck(m.model,...m.a);
        return;
      }
      case 'blast': {
        if (!this.street() || !this.near(...m.a.slice(0,3),180)) return;
        const [x,y,z,r,power] = m.a, p = Game.P;
        // The sender already reported damage to buildings. Replaying Boom.at
        // here would damage them twice and cause cascading network echoes.
        Boom.show(x,y,z,r); Snd.play('boom');
        // Police in this game feel it too. Whoever set it off is the one they will blame.
        const reach = o => clamp(1.15-Math.hypot(x-o.x,(y-o.y-.9)*.7,z-o.z)/r);
        for (const h of Chopper.a) h.hp -= power*reach(h);
        if (Tank.e) Tank.e.hp -= power*reach(Tank.e);
        for (const c of Force.cars()) if (reach(c) > 0 && (c.hp = (c.hp ?? 100)-power*reach(c)) <= 0 && !c.fuse) { c.fuse = .4; c.remoteFuse = 1; }
        for (const o of [...Law.a]) if (reach(o) > 0) Law.hurt(o,power*reach(o),V3(o.x-x,.4,o.z-z).normalize(),'chest',6,true);
        for (const o of [...Posse.men]) if (reach(o) > 0) Posse.hit(o,power*reach(o),V3(o.x-x,.4,o.z-z).normalize(),{wait:0});
        const strength = clamp(1.15 - Math.hypot(x-p.x,(y-p.y-.9)*.7,z-p.z)/r);
        if (strength > 0 && Game.playing()) {
          if (Game.veh) Boom.mine(Game.veh,power*strength*.45);
          Game.hurt(power*strength*(Game.veh || this.driver ? .2 : .42),1);
        }
        return;
      }
    }
  },
  near(x,y,z,r) { const p = Game.P; return Math.hypot(p.x-x,p.y-y,p.z-z) < r; },
  exit(send) {
    if (!this.driver) return;
    const q = Net.a.get(this.driver);
    this.driver = this.seat = 0;
    if (send) Net.send({t:'seat',id:0});
    if (Game.veh || !outside() || Sand.dead || Game.down) return;
    const p = Game.P;
    // Try the curb, opposite door and ends. Keep bridge/deck height.
    const h = q?.yaw ?? p.yaw;
    for (const offset of [0,Math.PI,Math.PI/2,-Math.PI/2]) {
      const d = Math.abs(offset) === Math.PI/2 ? 3.6 : 1.95;
      const x = p.x + Math.cos(h+offset)*d, z = p.z - Math.sin(h+offset)*d;
      const y = groundY(x,z,p.y+1);
      if (solidAt(x,z,.35) || Math.abs(y-p.y)>2 || (isWater(x,z) && !deckAt(x,z,p.y))) continue;
      Object.assign(p,{x,y,z,vy:0}); break;
    }
    Game.act = null; UI.prompt(null);
  },
  move() {
    const q = Net.a.get(this.driver);
    if (!q?.seats || !this.street() || Game.veh || Combat.on) { this.exit(true); return false; }
    const p = Game.P;
    this.yaw -= Inp.dx * .0023 * Game.save.sens;
    p.pitch = clamp(p.pitch - Inp.dy * .002 * Game.save.sens,-.75,.48);
    p.yaw = q.yaw + this.yaw;
    this.follow(q);
    return true;
  },
  follow(q) {
    const p = Game.P, cam = W.cam;
    p.x = q.x; p.y = q.y; p.z = q.z;
    const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw);
    let d = 6.6;
    while (d > 1 && solidAt(q.x+sx*d,q.z+sz*d,.25)) d -= .5;
    cam.position.set(q.x+sx*d,q.y+2.25-Math.sin(p.pitch)*d,q.z+sz*d);
    cam.position.y = Math.max(groundY(cam.position.x,cam.position.z,q.y+2)+.65,cam.position.y);
    cam.lookAt(q.x-sx*2,q.y+1.15,q.z-sz*2);
    if (Me.G) Me.G.visible = false;
    Game.hand.visible = Game.lid.visible = false;
  },
  drop(id) {
    if (id === this.driver) this.exit(false);
    RoomPolice.drop(id); RoomProps.drop(id);
  },
  clear() {
    this.exit(false); this.riders = '';
    RoomPolice.drop(); RoomProps.drop(); RoomCrowd.clear();
    if (typeof RoomTraffic !== 'undefined') RoomTraffic.clear();
    if (typeof RoomParking !== 'undefined') RoomParking.clear();
    RoomDistrict.reset();
  },
  tick(dt) {
    if (this.driver && (!this.street() || Game.veh || Combat.on)) this.exit(true);
    RoomPolice.tick(dt); RoomProps.tick(dt); RoomDistrict.tick(dt);
  },
  afterFrame() {
    const q = Net.a.get(this.driver);
    if (q && this.street()) this.follow(q);
  }
};

INTER.push((add,a,m,p) => {
  if (!RoomPlay.available()) return;
  for (const q of Net.a.values()) if (q.seats && Math.abs(q.v) < 3 && Math.abs(p.y-q.y) < 2)
    add(q.x,q.z,4.3,'Ride with ' + q.n,()=>Net.send({t:'seat',id:q.id}),-6);
});
{
  const walk = Game.move, inter = Game.inter, fight = Game.fight, key = Game.onKey;
  Game.move = function(dt) {
    if (!RoomPlay.driver || !RoomPlay.move()) return walk.call(this,dt);
  };
  Game.inter = function() {
    if (!RoomPlay.driver) return inter.call(this);
    this.act = () => RoomPlay.exit(true);
    UI.prompt('Get out  ·  Riding with ' + Net.roster.get(RoomPlay.driver));
  };
  Game.fight = function(dt) {
    if (!RoomPlay.driver) return fight.call(this,dt);
    this.blk = this.blk0 = this.ads = false;
  };
  Game.onKey = function(k) {
    if (RoomPlay.driver && this.playing() && ['x','c','g','b'].includes(k)) return;
    return key.call(this,k);
  };
  if (typeof Contact !== 'undefined') Contact.peers = visit => {
    if (!RoomPlay.street()) return;
    for (const q of Net.a.values()) if (q.open && q.k && q.id !== RoomPlay.driver && !q.driver && Object.hasOwn(MOTORS,q.k))
      visit(q,q.x,q.y,q.z,q.yaw,MOTORS[q.k].k || 'sedan');
    for (const q of RoomPolice.remote.values()) if (!q.kind || q.kind === 4 || q.kind === 6)
      visit(q,q.x,q.y,q.z,q.yaw+Math.PI,q.kind === 4 ? 'tank' : q.kind ? 'swat' : 'sedan');
  };
}

// Every chase has one owner. Remote units interpolate between snapshots, take
// part in ray tests and accept hits through that owner, without duplicating AI.
const RoomPolice = {
  remote: new Map(), serial: 0,
  snapshot() {
    const rows = [];
    const add = (q,kind,seed = q.m.userData.seed || 0) => {
      if (!q.roomId) q.roomId = ++this.serial;
      const a = [q.roomId,kind,q.x,q.y,q.z,q.a%TAU,q.v || 0,kind === 4 ? Math.round((seed%6283+6283)%6283) : seed];
      if (a.every(Number.isFinite) && RoomPlay.near(q.x,q.y,q.z,490)) rows.push(a.map(v => Math.round(v*100)/100));
    };
    // What is after somebody comes first, so a crowd of officers can't push a helicopter out.
    for (const h of Chopper.a) add(h,3);
    if (Tank.e) add(Tank.e,4,(Tank.e.ta-Tank.e.a)*1000);
    for (const R of BusForce.runs) if (!R.dead) {
      const o = R.T.car.root;
      R.m ||= {userData:{seed:Math.max(0,Object.keys(LN).indexOf(R.T.line.id))}};
      Object.assign(R,{x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y});
      add(R,5);
    }
    for (const c of Heat.cops) add(c,c.swat?6:0);
    for (const c of Posse.cars) add(c,0);
    for (const o of Law.a) add(o,o.swat ? 7 : o.gun === 'm4' ? 2 : 1);
    for (const o of Posse.men) add(o,o.gun === 'm4' ? 2 : 1);
    return rows.slice(0,40);
  },
  receive(units) {
    const live = new Set();
    if (RoomPlay.street()) for (const [id,rows] of units) {
      if (!Net.roster.has(id)) continue;
      for (const [unit,kind,x,y,z,yaw,v,seed] of rows) {
        if (!RoomPlay.near(x,y,z,360)) continue;
        const key = id + '/' + unit;
        live.add(key);
        let q = this.remote.get(key);
        if (!q) {
          const bus = kind === 5 && LN[Object.keys(LN)[seed]];
          if (kind === 5 && !bus) continue;
          const T = bus && makeTrain(bus,1,true);
          if (T) { ledText(T.car.parts,'NOT STOPPING'); setDoors(T,0); BusForce.pods(T); }
          const m = T ? T.car.root : kind === 4 ? Tank.mesh() : kind === 3 ? Chopper.mesh() : kind === 6 ? Swat.mesh() : kind === 7 ? Law.mesh(5,seed,'m4',1) : kind ? Law.mesh(kind === 2 ? 4 : 2,seed) : Heat.mesh();
          if (!T) W.city.add(m); m.position.set(x,y,z);
          q = {id,unit,kind,m,T,x,y,z,yaw};
          if (kind === 3) q.hb = Chopper.parts(); else if (kind === 4) q.hb = Tank.parts(); else if (kind === 6) q.hb = Swat.parts();
          this.remote.set(key,q);
        }
        q.to = {x,y,z,yaw,v}; q.turn = seed/1000;
      }
    }
    for (const [key,q] of this.remote) if (!live.has(key)) this.gone(key,q);
  },
  gone(key,q) { if (q.T) Game.kill(q.T); else disposeTree(q.m); this.remote.delete(key); },
  drop(id) {
    for (const [key,q] of this.remote) if (!id || id === q.id) this.gone(key,q);
  },
  tick(dt) {
    const t = 1 - Math.exp(-dt*12);
    for (const q of this.remote.values()) {
      const b = q.to, m = q.m;
      q.x += t*(b.x-q.x); q.y += t*(b.y-q.y); q.z += t*(b.z-q.z);
      q.yaw += t*angDiff(q.yaw,b.yaw);
      m.position.set(q.x,q.y+(q.kind > 2 && q.kind < 6 ? 0 : .04),q.z);
      m.rotation.y = q.yaw + (q.kind && q.kind !== 6 ? 0 : Math.PI);
      if (q.kind === 5) { ledTick(q.T.car.parts,dt); continue; }
      if (q.kind === 4) { m.userData.T.rotation.y += angDiff(m.userData.T.rotation.y,q.turn)*t; continue; }
      if (q.kind === 3) {
        const D = m.userData, on = U.time.value*4%1 < .5, d = Math.hypot(q.x-EYE.p.x,q.y-EYE.p.y,q.z-EYE.p.z);
        D.R.rotation.y += dt*24; D.T.rotation.x += dt*30; D.L[0].visible = on; D.L[1].visible = !on;
        if (d < 130 && (q.st = (q.st || 0)-dt) < 0) { q.st = .105; Snd.nz(.09,105,{v:.22*(1-d/130),type:'lowpass',to:60}); }
        continue;
      }
      if (q.kind && q.kind !== 6) m.userData.walk(clamp(b.v/3.2,0,1.5));
      else {
        const l = m.userData.L;
        l[0].visible = U.time.value*5%1 < .5; l[1].visible = !l[0].visible;
      }
    }
  },
  targets(visit) {
    for (const q of [...Net.a.values(),...this.remote.values()]) {
      if (!q.unit && (!q.open || q.driver)) continue;
      if (q.kind === 5) continue;
      const car = q.unit ? !q.kind || q.kind > 2 && q.kind !== 7 : q.seats;
      const T = {kind:'peer',q,x:q.x,y:q.y,z:q.z,s:1,a:q.yaw};
      if (car) T.p = q.hb || (q.hb = Hit.carParts(.93,2.15));
      visit(T);
    }
  },
  shoot(q,damage,part,melee=false) {
    const power = Math.max(1,Math.min(100,Math.round(damage)));
    const index = part === 'head' ? 1 : part === 'cabin' || part.startsWith?.('crew') ? 2 : part === 'body' || part === 'wheel' ? 3 : 0;
    Net.send({ t:'strike', id:q.id, unit:q.unit || 0, power, part:index, melee });
    Snd.play('hit');
    if (q.unit) Law.crime(2,'Shots at a patrol');
  },
  hit(m) {
    if (!RoomPlay.street() || !Game.playing()) return;
    const q = Net.a.get(m.id);
    if (!q) return;
    const p = Game.P, d = V3(p.x-q.x,0,p.z-q.z).normalize();
    if (m.unit) {
      const officer = Law.a.find(o=>o.roomId===m.unit);
      if (officer) Law.hurt(officer,m.power,d,m.part===1?'head':'chest',4,true);
      // Police who came for somebody else stay on them; whoever shoots at them gets their own.
      const other = Posse.men.find(o=>o.roomId===m.unit);
      if (other) Posse.hit(other,m.power,d,{wait:0});
      const heli = Chopper.a.find(o=>o.roomId===m.unit);
      if (heli) {
        const crew = m.part===2 ? heli.crew.find(c=>c.hp>0) : null;
        if (crew) Chopper.crewHit(heli,crew.i,m.power,d); else heli.hp -= m.power*.6;
      }
      if (Tank.e?.roomId===m.unit) Tank.e.hp -= m.power*.04;
      const patrol = Posse.cars.find(o=>o.roomId===m.unit);
      if (patrol && (patrol.hp = (patrol.hp ?? 100)-m.power*.5) <= 0 && !patrol.fuse) { patrol.fuse = 1; patrol.remoteFuse = 1; }
      const car = Heat.cops.find(o=>o.roomId===m.unit);
      if (car) Hit.car({q:car,kind:'cruiser',remote:true,part:m.part===2?'cabin':'body'},m.power,d);
      return;
    }
    if (Game.veh) Boom.mine(Game.veh,m.power*.55);
    if (!Game.veh || m.part===2) Game.hurt(m.power*(Game.veh?.type === 'car' ? .35 : 1));
  }
};
{
  const ray = Hit.ray, strike = Hit.strike, melee = Hit.melee;
  Hit.ray = function(o,d,max) {
    let best = ray.call(this,o,d,max);
    if (RoomPlay.street() && !RoomPlay.driver)
      RoomPolice.targets(T=>{ best = this.one(o,d,max,T,best); });
    return best;
  };
  Hit.strike = function(h,dmg,d,av) {
    if (h.kind !== 'peer') return strike.call(this,h,dmg,d,av);
    RoomPolice.shoot(h.q,dmg*h.m,h.part);
  };
  Hit.melee = function(w,n,pw) {
    melee.call(this,w,n,pw);
    if (!RoomPlay.street() || RoomPlay.driver) return;
    const p = Game.P, range = w === 'bat' ? 2.5 : 1.9;
    let target, best = range;
    RoomPolice.targets(T=>{
      const x = T.x-p.x, z = T.z-p.z, dist = Math.hypot(x,z);
      if (!T.p && dist < best && Math.abs(T.y-p.y)<1.6 &&
          -x*Math.sin(p.yaw)-z*Math.cos(p.yaw) > .5*dist && Heat.see(p.x,p.z,T.x,T.z)) {
        target = T.q; best = dist;
      }
    });
    if (target) RoomPolice.shoot(target,(w==='bat'?[34,34,62]:[15,15,26])[n]*pw,'chest',true);
  };
}
