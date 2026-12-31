
'use strict';

// Room-scoped street events. Only the socket hosting a chase simulates its AI.
// No client gets to choose its sender ID, assign someone else's seat, or relay
// file paths. A room and its map disappear with its last connection.
module.exports = function street(tell, broadcast, clock = Date) {
  const int = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  const point = (x,y,z) => Math.abs(x) < 1e5 && x < 59000 && Math.abs(y) < 1000 && Math.abs(z) < 1e5;
  const near = (q,x,y,z,r) => q.open && Math.hypot(x-q.p[0],y-q.p[1],z-q.p[2]) < r;
  const inReach = (a,b,r) => b?.open && near(a,b.p[0],b.p[1],b.p[2],r);
  const peers = (q,m) => broadcast(q.room,m,b => b !== q && b.world);
  const followers = (q,m) => broadcast(q.room,m,b => b !== q && b.leader === q.id);
  const props = new Set(['wall','bounce','barrel','crate','cone']);
  const kinds = new Set(['lot','prop','car','taken','home']);
  const round = x => Math.round(x * 100) / 100;
  function eject(q) {
    if (!q.driver) return;
    q.driver = q.seat = 0;
    tell(q.w, { t:'seat', id:0 });
  }
  function empty(q) {
    for (const b of q.room.values()) if (b.driver === q.id) eject(b);
  }
  function seat(q, id) {
    if (!id) return eject(q);
    const car = q.room.get(id);
    if (car?.car && !q.k && !q.driver && Math.abs(car.p[4]) < 3 && inReach(q, car, 5)) {
      const taken = new Set();
      for (const b of q.room.values()) if (b.driver === id) taken.add(b.seat);
      for (let i = 1; i <= car.car; i++) if (!taken.has(i)) {
        q.driver = id; q.seat = i;
        return tell(q.w, { t:'seat', id, seat:i });
      }
    }
    tell(q.w, { t:'busy' });
  }
  function pose(q,m) {
    if (!q.world) return;
    q.lastPose = clock.now();
    q.ambient = !!m.ambient;
    q.open = m.open === true && point(...q.p);
    if (int(m.look,0,5)) q.look = m.look;
    if (q.driver && (!q.open || q.k)) eject(q);
    const seats = q.open && q.k && int(m.seats,1,3) ? m.seats : 0;
    if (q.car && (q.car !== seats || q.model !== q.k)) empty(q);
    q.car = seats; q.model = q.k;
    const a = m.radio;
    q.radio = seats && nums(a,3) && int(a[0],0,63) && int(a[1],0,864000) && int(a[2],1,100) ? a : null;
    const units = m.units;
    // [local ID, kind, x,y,z, yaw, speed, appearance seed]. Kinds: 0 cruiser, 1 officer, 2 armored officer,
    // 3 helicopter, 4 tank (seed: turret angle in thousandths), 5 bus that drives through a takeover (seed: its line), 6 SWAT truck, 7 SWAT officer.
    q.units = q.open && Array.isArray(units) && units.length <= 40 &&
      units.every(r => nums(r,8) && int(r[7],0,100000) && int(r[0],1,1e7) && int(r[1],0,7) && point(r[2],r[3],r[4]) &&
        near(q,r[2],r[3],r[4],500) && Math.abs(r[5]) < 7 && Math.abs(r[6]) < 180) ? units.map(r=>r.map(round)) : [];
    if (q.open && nums(m.sky,2) && int(m.sky[0],0,100000) && int(m.sky[1],0,2)) q.sky = m.sky;
  }
  function frame(R) {
    let sky;
    const a = [], leads = [], patrols = [], now = clock.now();
    for (const q of R.values()) {
      if (q.open && now - q.lastPose > 1500) {
        q.open = false; q.units = []; q.radio = q.sky = null; q.car = 0;
        empty(q); eject(q);
      }
      // Form independent street groups. A leader always runs local simulation,
      // never a copy of a copy. Distant players still get a full neighborhood.
      q.followers = false;
      q.leader = 0;
      if (!q.open || !q.ambient) continue;
      // Whoever is already in a group stays until they are clearly out of it, so it doesn't break up at every step.
      const host = leads.find(b => q.group === b.id && inReach(q,b,100)) || leads.find(b => inReach(q,b,80));
      if (host) { q.leader = q.group = host.id; host.followers = true; }
      else { q.leader = q.id; q.group = 0; leads.push(q); }
    }
    for (const q of R.values()) if (q.p) {
      // Re-electing a leader must not re-enable hits on its last group's pool.
      if (!q.followers) q.traffic = q.crowd = null;
      if (q.units?.length) patrols.push(q);
      const car = R.get(q.driver);
      const row = [q.id, q.name, q.look, q.k, q.c, ...(car ? car.p : q.p)];
      if (q.world) {
        if (q.open && !sky && q.sky) sky = [q.id, ...q.sky];
        row.push({ open:q.open, seats:q.car, driver:q.driver || 0, radio:q.radio });
      }
      a.push(row);
    }
    // Followers without patrols in view receive exactly the same packet.
    // Keep the leader's own flags and each player's patrol list private.
    const groups = new Map();
    for (const b of R.values()) {
      const msg = { t:'s', a };
      if (b.world) msg.now = now % 1e9;
      if (b.world && b.open) {
        if (sky) msg.sky = sky;
        msg.leader = b.leader; msg.followers = b.followers;
        for (const q of patrols) if (q !== b && inReach(b,q,850)) {
          (msg.units ||= []).push([q.id,q.units]);
        }
      }
      if (msg.units || msg.followers || msg.leader === b.id) tell(b.w,msg);
      else {
        const key = b.world ? msg.leader : 'old';
        let group = groups.get(key);
        if (!group) groups.set(key,group = {msg, riders:[]});
        group.riders.push(b);
      }
    }
    for (const {msg,riders} of groups.values()) broadcast(riders,msg);
  }
  function strike(q,m) {
    const b = q.room.get(m.id);
    if (!b?.world || q === b || q.driver || !int(m.power,1,100) || !int(m.part,0,3)) return;
    const now = clock.now();
    if (now < q.nextHit) return;
    if (m.unit) {
      const u = b.units?.find(r => r[0] === m.unit);
      if (!u || !near(q,u[2],u[3],u[4],240)) return;
    } else if (!inReach(q,b,m.melee ? 4 : 240) || b.driver) return;
    q.nextHit = now + (m.melee ? 180 : 65);
    tell(b.w,{ t:'strike', id:q.id, power:m.power, part:m.part, unit:m.unit || 0 });
  }
  function damage(q,a) {
    if (!q.open || !Array.isArray(a) || a.length > 60) return;
    const city = q.room.city, changed = new Map();
    for (const r of a) {
      // Tile-generated colliders are identified by type and centre, in cm.
      if (!Array.isArray(r) || r.length !== 4) continue;
      const [kind,x,z,amount] = r;
      if (!kinds.has(kind) || !int(x,-9999999,5899999) || !int(z,-9999999,9999999) ||
          !int(amount,1,1e8) || !near(q,x/100,q.p[1],z/100,480)) continue;
      const key = [kind === 'taken' ? 'car' : kind,x,z].join();
      const prev = city.get(key);
      if (prev?.[0] === 'taken') continue;
      if (!prev && city.size >= 2048) {
        // Explicit, room-wide rebuild instead of silently diverging after the cap.
        city.clear(); changed.clear(); broadcast(q.room,{t:'rebuild'});
      }
      const v = [kind,x,z,Math.min(1e8,(prev?.[3] || 0) + amount)];
      city.set(key,v); changed.set(key,v);
    }
    if (changed.size) broadcast(q.room,{ t:'district', a:[...changed.values()] });
  }
  function objects(q,a) {
    // Stable owner-local IDs allow moving crates and remote hits to match up.
    if (!Array.isArray(a) || a.length > 60 || !a.every(r => Array.isArray(r) && r.length === 6 &&
      props.has(r[0]) && int(r[1],1,1e7) && nums(r.slice(2),4) && point(r[2],r[3],r[4]) && Math.abs(r[5]) < 7)) return;
    q.props = a.map(([k,i,...v])=>[k,i,...v.map(round)]);
    peers(q,{ t:'objects',id:q.id,a:q.props });
  }

  // A single nearby simulation supplies pooled street vehicles and pedestrians
  // to the group. Only a currently reported spawn can receive a remote action.
  function pool(q,m) {
    if (!q.followers || !q.open || q.leader !== q.id) return;
    const cars = m.t === 'traffic', a = m.a, n = cars ? 40 : 144, now = clock.now();
    if (now < q[m.t+'At'] || !Array.isArray(a) || a.length > n) return;
    const seen = new Set();
    for (const row of a) {
      if (!nums(row,11)) return;
      const [slot,serial,x,y,z,yaw,pitch,speed,paint,fade,hp] = row;
      if (!int(slot,0,n-1) || seen.has(slot) || !int(serial,1,2147483647) || !point(x,y,z) ||
          !near(q,x,y,z,cars?275:135) || Math.abs(yaw)>6.3 || fade<0 || fade>1 || hp<0 || hp>100) return;
      // Pedestrian slots use scale, stride and gait phase in place of pitch, speed and paint.
      if (cars ? Math.abs(pitch)>1.58 || speed<0 || speed>60 || !int(paint,0,16777215)
               : pitch<.3 || pitch>2 || speed<0 || speed>45 || Math.abs(paint)>7) return;
      seen.add(slot);
    }
    q[m.t+'At'] = now + 120;
    q[m.t] = a;
    followers(q,{t:m.t,id:q.id,a});
  }
  function poolHit(q,m) {
    const b = q.room.get(m.id), cars = m.t === 'trafficHit', part = m.part;
    if (!b || b === q || !inReach(q,b,120) || !int(part,0,6)) return;
    const reply = cars && part === 6;
    const host = reply ? q : b, follower = reply ? b : q;
    if (host.leader !== host.id || follower.leader !== host.id) return;
    const row = host[cars ? 'traffic' : 'crowd']?.find(r=>r[0]===m.slot && r[1]===m.serial);
    if (!row || !near(follower,row[2],row[3],row[4],cars && (part===3 || part===5) ? 9 : 245)) return;
    if (cars && part>=3 ? m.power!==0 : !int(m.power,1,300)) return;
    const hit = {t:m.t,id:q.id,slot:m.slot,serial:m.serial,part,power:m.power};
    if (!cars) {
      if (!nums(m.d,3) || !m.d.every(v=>Math.abs(v)<=1) || !int(m.force,0,65)) return;
      Object.assign(hit,{d:m.d,force:m.force,down:!!m.down});
    }
    tell(b.w,hit);
  }
  function fall(q,m) {
    if (!q.open || !q.followers || !int(m.part,0,6) || !nums(m.d,3) || !m.d.every(v=>Math.abs(v)<=1) ||
      !int(m.force,0,65) || !q.crowd?.some(r=>r[0]===m.slot && r[1]===m.serial)) return;
    followers(q,{t:'fall',id:q.id,slot:m.slot,serial:m.serial,d:m.d,force:m.force,part:m.part});
  }

  // What happens on the street, for the others near it. The player whose game runs the people and
  // cars (the leader) also runs attackers, police, pickpockets and angry drivers. Players who follow
  // tell the leader what they did, and are told what was done to them.
  const news = {
    // to everybody within reach: a = rows or one row of numbers
    fx: (q,a) => Array.isArray(a) && a.length > 0 && a.length <= 12 && a.every(r => nums(r,8) && int(r[0],0,3) && point(r[1],r[2],r[3]) && near(q,r[1],r[2],r[3],320) && r.slice(4,7).every(v => Math.abs(v) <= 400) && r[7] >= 0 && r[7] <= 400),
    storm: (q,a) => nums(a,5) && int(a[0],0,5) && point(a[1],0,a[2]) && near(q,a[1],q.p[1],a[2],160) && Math.abs(a[3]) < 100 && Math.abs(a[4]) < 60,
    takeover: (q,a) => nums(a,8) && point(a[0],0,a[1]) && near(q,a[0],q.p[1],a[1],640) && a[2] >= 3 && a[2] <= 8 && a[3] > 0 && a[3] <= 200 && a[4] >= 0 && a[4] <= 200 && int(a[5],0,1) && int(a[6],0,20) && int(a[7],0,20),
    party: (q,a) => nums(a,6) && int(a[0],0,1) && point(a[1],0,a[2]) && near(q,a[1],q.p[1],a[2],360) && a[3] > 0 && a[3] <= 300 && int(a[4],0,200) && int(a[5],0,200)
  };
  const word = {
    // to one player: whoever they follow (up), whoever follows them (down), or anybody close by
    raise: { up: 1, ok: a => nums(a,1) && int(a[0],0,1) },
    grab: { up: 1, ok: a => nums(a,0) },
    harm: { ok: a => nums(a,4) && int(a[0],1,999) && int(a[1],0,9) && Math.abs(a[2]) <= 20 && Math.abs(a[3]) <= 20 },
    seen: { down: 1, ok: a => nums(a,1) && int(a[0],0,1) },
    pay: { down: 1, ok: a => nums(a,1) && int(a[0],1,40) },
    rob: { down: 1, ok: a => nums(a,2) && int(a[0],0,143) && int(a[1],1,2147483647) },
    loot: { down: 1, ok: a => nums(a,4) && int(a[0],0,2) && point(a[1],a[2],a[3]) }
  };
  function world(q,m) {
    if (!q.open || typeof m.k !== 'string') return;
    const now = clock.now();
    q.voice = Math.min(24,(q.voice ?? 24) + (now - (q.voiceAt ?? now)) / 1000 * 24);
    q.voiceAt = now;
    if (q.voice < 1) return;
    const a = m.a;
    if (Object.hasOwn(news,m.k)) {
      if (!news[m.k](q,a)) return;
      q.voice--;
      broadcast(q.room,{t:'world',k:m.k,id:q.id,a},b => b !== q && b.world && inReach(q,b,m.k === 'takeover' ? 640 : 330));
      return;
    }
    if (!Object.hasOwn(word,m.k)) return;
    const w = word[m.k], b = q.room.get(m.id);
    if (!b || b === q || !b.world || !inReach(q,b,320) || !w.ok(a)) return;
    if (w.up && (b.leader !== b.id || q.leader !== b.id) || w.down && (q.leader !== q.id || b.leader !== q.id)) return;
    q.voice--;
    tell(b.w,{t:'world',k:m.k,id:q.id,a});
  }

  function share(q,m) {
    if (!int(m.i,0,63)) return;
    const i = m.i, slots = q.room.shares;
    const old = slots.get(i) || {t:'share',i,id:0,p:null};
    if (m.p === undefined) {
      if (!q.open || old.id || q.claim != null) return tell(q.w,old);
      q.claim = i;
      old.id = q.id;
    } else {
      if (old.id !== q.id) return;
      const a = m.p;
      if (a !== null && nums(a,5) && point(...a) && Math.abs(a[3])<7 && a[4]>=0 && a[4]<=100)
        old.p = a.map(round);
      old.id = 0;
      q.claim = null;
    }
    slots.set(i,old);
    broadcast(q.room,old);
  }
  function leave(q) {
    empty(q);
    if (q.claim != null) share(q,{i:q.claim,p:null});
  }
  function event(q,m) {
    if (!q.world) return;
    switch (m.t) {
      case 'share': return share(q,m);
      case 'crowd': case 'traffic': return pool(q,m);
      case 'crowdHit': case 'trafficHit': return poolHit(q,m);
      case 'fall': return fall(q,m);
      case 'world': return world(q,m);
      case 'pulse':
        if (q.open && typeof m.id === 'string' && /^[\w-]{1,40}$/.test(m.id) && !(clock.now() < q.flashAt)) {
          q.flashAt = clock.now()+1000;
          peers(q,{t:'pulse',id:m.id});
        }
        break;
      case 'seat': return seat(q,m.id);
      case 'strike': return strike(q,m);
      case 'district': return damage(q,m.a);
      case 'objects': return objects(q,m.a);
      case 'rebuild':
        if (q.open && q.room.city.size && !(clock.now() < q.room.rebuildAt)) {
          q.room.rebuildAt = clock.now()+3000;
          q.room.city.clear(); broadcast(q.room,{t:'rebuild'});
        } else if (!q.room.city.size) tell(q.w,{t:'rebuild'});
        else tell(q.w,{t:'waitRebuild'});
        break;
      case 'objectHit': {
        const b = q.room.get(m.id);
        if (!b || b === q || !int(m.power,1,1000)) break;
        const r = b.props?.find(r=>r[1]===m.i);
        if (r && near(q,r[2],r[3],r[4],240))
          tell(b.w,{t:'objectHit',i:m.i,power:m.power});
        else if (int(m.ramp,0,59)) {
          const v = b.ramps?.[m.ramp];
          if (v && near(q,v[1],v[2],v[3],240)) tell(b.w,{t:'objectHit',ramp:m.ramp,power:m.power});
        }
        break;
      }
      case 'blast': {
        const a = m.a;
        if (nums(a,5) && point(...a) && near(q,a[0],a[1],a[2],400) && a[3] >= 1 && a[3] <= 45 && a[4] >= 0 && a[4] <= 5000)
          peers(q,{ t:'blast', id:q.id, a:a.map(round) });
        break;
      }
      case 'wreck': {
        const a = m.a;
        if (nums(a,4) && point(...a) && near(q,a[0],a[1],a[2],400) && Math.abs(a[3]) < 7 && typeof m.model === 'string' && /^[a-zA-Z0-9_-]{1,24}$/.test(m.model))
          peers(q,{ t:'wreck', model:m.model, a:a.map(round) });
        break;
      }
    }
  }
  function join(q,m) {
    q.room.shares ||= new Map();
    q.room.city ||= new Map();
    q.world = m.world === 1;
    if (!q.world) return;
    for (const slot of q.room.shares.values()) tell(q.w,slot);
    const a = [...q.room.city.values()];
    for (let i=0;i<a.length;i+=60) tell(q.w,{t:'district',a:a.slice(i,i+60)});
    for (const b of q.room.values()) if (b.props?.length) tell(q.w,{t:'objects',id:b.id,a:b.props});
  }
  return { join, pose, event, frame, leave };
};
