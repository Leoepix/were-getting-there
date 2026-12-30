
/* Pool order is shuffled per machine. Match a pedestrian by outfit, instance
   and spawn number so a delayed action can't hit the next person in a slot. */
'use strict';
const RoomCrowd = {
  leader: 0, followers: false, at: 0, roster: new Map(),
  parts: ['chest','head','leftArm','rightArm','leftLeg','rightLeg','legs'],
  slot(p) { return p.v * 12 + p.k; }, // a room uses twelve of each look, however many the game keeps (server/room.js allows 144)
  frame(m) {
    const leader = m.leader || 0;
    if (leader !== this.leader) {
      this.clear();
      this.leader = leader;
      if (leader && leader !== Net.id) {
        for (const p of Peds.a) {
          if (p.k >= 12) { if (p.r && !p.rag) hidePed(p); continue; }
          if (!p.rag) hidePed(p);
          this.roster.set(this.slot(p),p);
        }
      }
    }
    this.followers = !!m.followers;
    if (!this.followers || this.leader !== Net.id || performance.now() < this.at || Net.congested()) return;
    this.at = performance.now()+180;
    const a = [];
    for (const p of Peds.a) {
      if (!p.r || p.rag || p.k >= 12 || !RoomPlay.near(p.x,p.y,p.z,120)) continue;
      const r = [this.slot(p),p.spawnId,p.x,p.y,p.z,p.a%TAU,p.sc,p.trip?.sit&&p.trip.waiting?4:Math.min(1.7,p.gv||0),
        p.ph%TAU,clamp(p.f),p.hp ?? 60];
      if (r.every(Number.isFinite)) a.push(r.map(v=>Math.round(v*100)/100));
    }
    Net.send({t:'crowd',a});
  },
  direction(d) { return [d.x,d.y,d.z].map(v=>Math.round(clamp(v,-1,1)*100)/100); },
  force(f) { return Math.round(clamp(f,0,65)); },
  receive(m) {
    if (m.t === 'crowdHit') {
      if (!this.followers) return;
      const p = Peds.a.find(o=>o.k < 12 && this.slot(o)===m.slot && o.spawnId===m.serial);
      if (p?.r && !p.rag) Folk.hurt(p,m.power,V3(...m.d),m.force,this.parts[m.part],m.down,true);
      return;
    }
    if (m.id !== this.leader || !this.roster.size) return;
    if (m.t === 'fall') {
      const p = this.roster.get(m.slot);
      if (!p?.r || p.remote?.[1] !== m.serial) return;
      Folk.body(Peds.w[p.v],'p'+p.v,p.x,p.y,p.z,p.a,V3(...m.d),m.force,
        { up:m.force*.3,cut:m.part ? this.parts[m.part] : undefined });
      p.remote = null; hidePed(p);
      return;
    }
    const next = new Set();
    for (const row of m.a) {
      const [slot,serial,x,y,z,a,scale,stride,phase,fade,hp] = row;
      const p = this.roster.get(slot);
      if (!p || p.rag) continue;
      if (!p.remote || p.remote[1] !== serial)
        Object.assign(p,{x,y,z,a,sc:scale,h:-1,out:0,st:0,fl:0,r:true});
      // walkMat already advances both local and remote gaits with uT.
      // The host's phase is an offset, not a second animation clock.
      p.remote = row; p.gv = stride; p.ph = phase; p.f = fade; p.hp = hp;
      next.add(slot);
    }
    for (const [slot,p] of this.roster) if (p.remote && !next.has(slot)) {
      p.remote = null; hidePed(p);
    }
  },
  draw(dt) {
    const t = 1-Math.exp(-dt*12);
    for (const p of this.roster.values()) {
      const r = p.remote;
      if (!r) continue;
      p.x += (r[2]-p.x)*t; p.y += (r[3]-p.y)*t; p.z += (r[4]-p.z)*t;
      p.a += angDiff(p.a,r[5])*t;
      drawStreetPed(p);
    }
    showStreetPools();
  },
  clear() {
    for (const p of this.roster.values()) if (p.remote) {
      hidePed(p); p.remote = null; p.hp = undefined;
    }
    this.roster.clear(); this.leader = this.at = 0; this.followers = false;
  }
};
{
  const update = updatePeds, hurt = Folk.hurt, fall = Folk.fall;
  updatePeds = function(dt,p,v) {
    if (RoomCrowd.roster.size) return RoomCrowd.draw(dt);
    return update(dt,p,v);
  };
  Folk.hurt = function(p,dmg,d,f=3,part='chest',down,remote) {
    if (!p.remote) return hurt.call(this,p,dmg,d,f,part,down,remote);
    const c = RoomCrowd;
    const a = p.remote;
    Net.send({t:'crowdHit',id:c.leader,slot:a[0],serial:a[1],power:Math.round(clamp(dmg,1,300)),
      part:Math.max(0,c.parts.indexOf(part)),d:c.direction(d),force:c.force(f),down:!!down});
    Impact.hit(p.x,p.y,p.z,part,dmg,d);
    if (dmg >= p.hp) {
      Game.save.stats.civ = (Game.save.stats.civ || 0)+1;
      p.remote = null; hidePed(p);
      Folk.body(Peds.w[p.v],'p'+p.v,a[2],a[3],a[4],a[5],d,f,{up:f*.3,cut:Impact.cut(part,dmg,d,a[5])});
    }
    Law.crime(Heat.n<3?1:0,'Witnesses called it in');
  };
  Folk.fall = function(p,d,f,dead,cut,remote) {
    const c = RoomCrowd;
    if (c.followers && !p.remote && p.spawnId)
      Net.send({t:'fall',slot:c.slot(p),serial:p.spawnId,d:c.direction(d),
        force:c.force(f),part:Math.max(0,c.parts.indexOf(cut))});
    return fall.call(this,p,d,f,dead,cut,remote);
  };
}
