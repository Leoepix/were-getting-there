/* Parking shared by this room. Landmark lots live outside the streamed tiles.
   Stock vehicles have stable slots. Anything added by a player stays private. */
'use strict';
const RoomParking = (() => {
  const stock = [], lots = new Map(), removed = new Map();
  const init = initPlaces, take = takeShare, park = parkShare;
  let offline, pending, driving;
  const position = c => ({ x:c.x, y:c.y, z:c.z, h:c.h, hp:c.hp, fuse:c.fuse, taken:c.taken });
  initPlaces = function () {
    init();
    // Capture before any personal, docked, stolen or garage entries are added.
    SHARES.forEach((slot,i) => {
      if (!slot.own && !slot.gid) stock[i] = { slot, spawn:position(slot) };
    });
  };
  const publicSlot = i => Number.isInteger(i) && !!stock[i] && stock[i].slot === SHARES[i] &&
    !SHARES[i].own && !SHARES[i].gid;
  function place(i, state) {
    clearShare(i); // Remove the old mesh and solid before moving its spawn.
    Object.assign(SHARES[i],state);
  }
  function begin() {
    if (offline) return;
    offline = [];
    for (const T of Sets.lots) for (const c of T.cars) {
      lots.set([Math.round(c[0]*100),Math.round(c[1]*100)].join(), { T,c });
    }
    stock.forEach(({slot,spawn},i) => {
      if (!publicSlot(i)) return;
      offline[i] = position(slot);
      place(i,spawn);
      // A driver can join a room from behind the wheel. Keep that drive going,
      // even if this particular slot is already checked out in the new room.
      if (Game.veh?.src === i+1) {
        offline[i].taken = 0;
        clearShare(i);
        Net.send({t:'share',i});
      }
    });
  }
  function clear() {
    restoreLots(); lots.clear();
    offline?.forEach((state,i) => {
      if (!publicSlot(i)) return;
      if (Game.veh?.src === i+1) clearShare(i);
      else place(i,state);
    });
    offline = pending = driving = null;
  }

  // Remember each splice so even adjacent spaces restore in the right order.
  function noteLot(T,k) {
    if (!offline) return;
    const c = T.cars[k], entries = removed.get(T) || [];
    const solid = Wreck.near(c[0],c[1],.05).find(o => o.tag === 'mark' &&
      Math.abs(o.x-c[0]) < .006 && Math.abs(o.z-c[1]) < .006 && o.w === .85 && o.d === 2.1);
    entries.push({ k,c,solid }); removed.set(T,entries);
  }
  function takeLot(u,v) {
    const slot = lots.get([u,v].join());
    if (!slot) return false;
    const { T,c } = slot, k = T.cars.indexOf(c);
    if (k >= 0) {
      RoomDistrict.applying = true;
      try { Steal.take(T,k); }
      finally { RoomDistrict.applying = false; }
    }
    return true;
  }
  function restoreLots() {
    for (const [T, entries] of removed) {
      for (const { k,c,solid } of entries.reverse()) {
        T.cars.splice(k,0,c);
        if (solid && !Wreck.near(c[0],c[1],.05).includes(solid))
          addCol(c[0],c[1],solid.w,solid.d,c[2],solid.tag);
      }
      if (T.m) disposeTree(T.m);
      T.m = parkedMesh(T.cars,true);
      if (T.m) T.lot.add(T.m);
    }
    removed.clear();
  }

  function canTake(i) {
    const c = SHARES[i];
    if (c.taken || !RoomPlay.available() || !Game.playing() || Steal.w || Miss.on?.race) return false;
    const [x,z] = nearestOn(c,Game.P);
    if (Math.hypot(x-Game.P.x,z-Game.P.z) > (c.line ? 3 : 3.4)) return false;
    if (!c.line && !c.paid && Game.save.cash < 8) {
      UI.toast('$8 to unlock','Earn a little first.',2.6); return false;
    }
    return true;
  }
  takeShare = function(i) {
    if (!SHARES[i] || SHARES[i].taken) return;
    if (!offline || !publicSlot(i)) return take(i);
    if (!canTake(i) || pending && performance.now() < pending.until) return;
    // Only charge and enter after the server has awarded the slot to this rider.
    if (Net.send({t:'share',i})) pending = { i,until:performance.now()+3500 };
  };
  function receive({i,id,p}) {
    if (!offline || !publicSlot(i)) return;
    const request = pending?.i === i ? pending : null;
    if (request) pending = null;
    if (id === Net.id) {
      if (request && performance.now() < request.until && canTake(i)) take(i);
      if (Game.veh?.src === i+1 && !Game.veh.gid) {
        driving = Game.veh;
        clearShare(i);
      } else Net.send({t:'share',i,p:null});
      return;
    }
    if (id) clearShare(i);
    else if (p == null) place(i,stock[i].spawn);
    else if (Array.isArray(p) && p.length === 5 && p.every(Number.isFinite)) {
      const [x,y,z,h,hp] = p;
      place(i,{x,y,z,h,hp,taken:0,fuse:0});
    }
    if (request) UI.toast('Vehicle unavailable','Try another parked vehicle.',2);
  }
  parkShare = function(v,x,z) {
    const i = v.src-1;
    if (!offline || !publicSlot(i) || v.gid || v.own) return park(v,x,z);
    // An offline driver who joined a busy room has no right to replace its car.
    if (driving !== v) return;
    driving = null;
    const p = v.gone || v.test || v.fuse > 0 || v.hp <= 0 ? null :
      [x,Game.P.y,z,(v.h+Math.PI)%TAU,Math.max(1,Math.min(100,Math.round(v.hp)))];
    Net.send({t:'share',i,p});
  };
  return { begin, clear, receive, noteLot, takeLot, restoreLots };
})();
