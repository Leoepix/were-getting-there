
/* Street scenery is generated locally. Send total damage for a collider, not
   the random debris. Totals are idempotent across reloads and late joins. */
'use strict';
const RoomDistrict = {
  rows: new Map(), pending: new Map(), timer: 0, applying: false,
  renderWreck: Boom.wreck, repair: Wreck.fix,
  record(kind,x,z,damage) {
    const row = [kind,Math.round(100*x),Math.round(100*z)];
    const key = row.join();
    const prev = this.pending.get(key);
    this.pending.set(key,[...row,Math.min(1e8,(prev?.[3] || 0)+Math.max(1,Math.round(damage*100)))]);
  },
  receive(a) {
    for (const row of a) {
      const [tag,x,z] = row;
      const key = [tag==='taken'?'car':tag,x,z].join();
      this.rows.set(key,row);
    }
    this.timer = 0;
  },
  tick(dt) {
    if (!RoomPlay.street()) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = .25;
    if (this.pending.size) {
      const batch = [...this.pending.entries()].slice(0,60);
      if (Net.send({t:'district',a:batch.map(([,r])=>r)}))
        for (const [key] of batch) this.pending.delete(key);
    }
    if (!this.rows.size) return;
    const p = Game.P;
    // The nearest tiles may not have loaded when the snapshot arrived.
    // Spread the cost of rebuilding a heavily damaged block across ticks.
    let budget = 10;
    for (const [key,[kind,u,v,amount]] of this.rows) {
      const x = u/100, z = v/100;
      if (kind === 'home') { // a building of the 1:1 city (live-wreck.js)
        if (Math.abs(x-p.x)>320 || Math.abs(z-p.z)>320 || typeof LiveWreck === 'undefined') continue;
        const done = LiveWreck.shared(x,z,amount/100);
        if (done === undefined) continue; // not built here yet
        this.dirty = true;
        if (done && --budget <= 0) break;
        continue;
      }
      if (Math.abs(x-p.x)>320 || Math.abs(z-p.z)>320) continue;
      if (kind === 'taken' && RoomParking.takeLot(u,v)) {
        this.rows.delete(key);
        if (--budget <= 0) break;
        continue;
      }
      const tag = kind==='taken'?'car':kind;
      const o = Wreck.near(x,z,.05).find(c => c.tag===tag && Math.abs(c.x-x)<.006 && Math.abs(c.z-z)<.006);
      if (!o || o.gone || o.roomDamage === amount) continue;
      const delta = amount - (o.roomDamage || 0);
      if (delta <= 0) continue;
      this.dirty = true;
      o.roomDamage = amount;
      this.applying = true;
      try {
        if (kind === 'taken') {
          for (const T of Wreck.tile(o)) {
            const i = T.cars.findIndex(c=>Math.hypot(c[0]-x,c[1]-z)<.05);
            if (i !== -1) { Wreck.note(o,'car'); Steal.take(T,i); o.gone = 1; break; }
          }
        } else Wreck.hurt(o,delta/100,V3(x,terr(x,z)+1,z));
      } finally { this.applying = false; }
      if (o.gone) this.rows.delete(key);
      if (--budget <= 0) break;
    }
  },
  reset(force = false) {
    const dirty = force || this.dirty || this.rows.size;
    this.rows.clear(); this.pending.clear(); this.dirty = false;
    RoomParking.restoreLots();
    if (dirty && W.city && Game.mode !== 'title') this.repair.call(Wreck);
  },
  remoteWreck(id,x,y,z,a) {
    this.applying = true;
    try { this.renderWreck.call(Boom,id,x,y,z,a); }
    finally { this.applying = false; }
  }
};
{
  const hit = Wreck.hurt, take = Steal.take, blast = Boom.at;
  Wreck.hurt = function(o,dmg,p,push) {
    if (RoomPlay.street() && !RoomDistrict.applying && !o.gone) {
      if (o.sand?.peer) return RoomProps.sendHit(o.sand,dmg);
      if (['lot','prop','car'].includes(o.tag)) {
        RoomDistrict.record(o.tag,o.x,o.z,dmg);
        return;
      }
    }
    return hit.call(this,o,dmg,p,push);
  };
  Steal.take = function(T,k) {
    const c = T.cars[k];
    if (T.lot && c) RoomParking.noteLot(T,k);
    if (RoomPlay.street() && !RoomDistrict.applying && c) {
      RoomDistrict.record('taken',c[0],c[1],1);
      if (!T.lot) {
        RoomDistrict.dirty = true;
        const o = solidAt(c[0],c[1],0);
        if (o?.tag === 'car') Wreck.note(o,'car');
      }
    }
    return take.call(this,T,k);
  };
  Wreck.fix = function() {
    if (Net.world) {
      RoomDistrict.pending.clear();
      Net.send({t:'rebuild'});
      return;
    }
    return RoomDistrict.repair.call(this);
  };
  Boom.wreck = function(id,x,y,z,a,v) {
    if (!RoomDistrict.applying && RoomPlay.street())
      Net.send({t:'wreck',model:id || 'commuter',a:[x,y,z,a%TAU]});
    return RoomDistrict.renderWreck.call(this,id,x,y,z,a,v);
  };
  Boom.at = function(x,y,z,r,power,who) {
    if (RoomDistrict.applying) return;
    if (RoomPlay.street()) Net.send({t:'blast',a:[x,y,z,r,power]});
    return blast.call(this,x,y,z,r,power,who);
  };
}

// Remote props never enter the local list of placements. Only their owner
// simulates and removes them. Their stable IDs survive movement and hits.
const RoomProps = {
  owners: new Map(), active: new Map(), serial: 0, last: '', timer: 0,
  local() {
    return [...Sand.st.filter(o=>!o.l), ...Phys.a.filter(o=>o.prop && !o.peer && !o.dead)].slice(-60);
  },
  receive(id,a) {
    if (!Net.roster.has(id) || id === Net.id) return;
    this.owners.set(id,a);
    this.timer = 0;
  },
  remove(key,o) {
    if (o.prop) { if (Phys.a.includes(o)) Phys.gone(o); }
    else Sand.removeShared(o);
    this.active.delete(key);
  },
  drop(id) {
    if (id) this.owners.delete(id);
    else { this.owners.clear(); this.last = ''; }
    for (const [key,o] of this.active) if (!id || id === o.peer.id) this.remove(key,o);
  },
  sendHit(o,dmg) {
    Net.send({t:'objectHit',...o.peer,power:Math.min(1000,Math.max(1,Math.round(dmg)))});
  },
  hit(m) {
    const o = m.ramp === undefined ? this.local().find(q=>q.roomId===m.i) :
      Sand.st.filter(q=>q.l).slice(-60)[m.ramp];
    if (!o) return;
    if (o.prop) Sand.hurt(o,m.power);
    else {
      o.hp -= m.power;
      if (o.hp <= 0) Sand.smash(o);
    }
  },
  tick(dt) {
    this.timer -= dt;
    if (this.timer > 0 || !Sand.on) return;
    this.timer = .25;
    const a = this.local().map(o=>{
      if (!o.roomId) o.roomId = ++this.serial;
      return [o.prop || o.k,o.roomId,...[o.x,o.y,o.z,o.ry%TAU].map(v=>Math.round(v*100)/100)];
    });
    const body = JSON.stringify(a);
    if (body !== this.last && Net.send({t:'objects',a})) this.last = body;
    const keep = new Set();
    if (RoomPlay.street()) for (const [id,rows] of this.owners) for (const [k,i,x,y,z,ry] of rows) {
      if (!Object.hasOwn(PUT,k) || !RoomPlay.near(x,y,z,240)) continue;
      const key = id + '/' + i;
      keep.add(key);
      let o = this.active.get(key);
      if (!o || (o.prop && !Phys.a.includes(o))) {
        o = Sand.place(k,x,z,ry,true,y);
        o.peer = { id,i };
        this.active.set(key,o);
      }
      if (o.prop) {
        Object.assign(o,{x,y,z,ry,zz:1,drawn:1});
        Phys.draw(o);
      }
    }
    for (const [key,o] of this.active) if (!keep.has(key)) this.remove(key,o);
  }
};
{
  const hurt = Sand.hurt, lump = Phys.lump;
  Sand.hurt = function(b,dmg,d) {
    if (b.peer) return RoomProps.sendHit(b,dmg);
    return hurt.call(this,b,dmg,d);
  };
  Phys.lump = function(b,dt) {
    if (b.peer) { b.zz = 1; return; }
    return lump.call(this,b,dt);
  };
}
