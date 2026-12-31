/* Courier dispatch: original in-game delivery questline using the same
   mission markers, economy and existing food businesses as local jobs. */
'use strict';
const Courier = (() => {
  const routes = [
    { id: 'local', n: 'Neighborhood rookie', text: 'One nearby delivery on foot or bike.', stops: 1, min: 140, max: 300, reward: 25, pace: 4.4 },
    { id: 'rush', n: 'Cross-town rush', text: 'One longer delivery. A bike or car helps.', stops: 1, min: 480, max: 850, reward: 70, pace: 6.5 },
    { id: 'round', n: 'Dinner rush', text: 'Three consecutive customers, fresh timers at every stop.', stops: 3, min: 180, max: 450, reward: 145, pace: 5.5 }
  ];
  const fresh = () => ({ done: {}, orders: 0 });
  SAVE0_EXTRA.courier = fresh(); Game.save.courier = fresh();
  const state = () => {
    const S = Game.save;
    if (!S.courier || typeof S.courier !== 'object' || !S.courier.done || Array.isArray(S.courier.done)) S.courier = fresh();
    return S.courier;
  };
  const unlocked = (i, S = state()) => i === 0 || !!S.done[routes[i-1].id];
  const available = () => outside() && !Home.in && !Combat.on && !Final.on && !Heat.n && !Miss.on && !Jobs.j && !UI.fading;
  function point(x, z, route, seen) {
    for (let tries = 0; tries < 12; tries++) {
      const p = Jobs.spotNear(x, z, route.min, route.max);
      if (!p || Math.abs(p.x) > 5200 || Math.abs(p.z) > 5200) continue;
      const safe = safePlacePoint(p, 0, 10);
      if (safe && seen.every(q => Math.hypot(q.x-safe.x, q.z-safe.z) > 45))
        return { x:safe.x, z:safe.z, label:p.no + ' ' + p.n };
    }
    return null;
  }
  function pickStore(P) {
    const places = (P ? [P] : PLACES.filter(p => p.h?.food?.length && p.B)).filter(p => p.h?.food?.length);
    places.sort((a,b) => Math.hypot(a.x-Game.P.x,a.z-Game.P.z)-Math.hypot(b.x-Game.P.x,b.z-Game.P.z));
    for (const p of places) {
      if (!p.h.pos) continue;
      const q = safePlacePoint(p.h.pos, p.ry || 0, 30);
      if (q) return { place:p, x:q.x, z:q.z };
    }
    return null;
  }
  function start(i, P) {
    if (!routes[i] || !unlocked(i) || !available()) { UI.toast('Courier unavailable','Finish the active job or get outdoors first.',3); return false; }
    const r = routes[i], source = pickStore(P);
    if (!source) { UI.toast('No pickup nearby','Try from a restaurant job board.',3); return false; }
    const stops = [], seen = [source]; let last = source;
    for (let j=0;j<r.stops;j++) {
      const p = point(last.x,last.z,r,seen);
      if (!p) { UI.toast('No clear route available','Try again from another block.',3); return false; }
      stops.push(p); seen.push(p); last=p;
    }
    const M = Miss.start({ n:'Courier · '+r.n, courier:r.id, color:'#ff9a2a', fail:why=>UI.toast('Order cancelled',why+' Try again from the phone.',4) });
    const advance = j => {
      if (Miss.on !== M) return;
      if (j === stops.length) {
        Miss.end();
        const S=Game.save, q=state(), first=!q.done[r.id];
        q.done[r.id]=true; q.orders=(Number(q.orders)||0)+r.stops;
        S.stats.del=(S.stats.del||0)+r.stops;
        const pay=Math.round(r.reward*(S.items.tote?1.4:1)*(S.items.partner?1.3:1)*(Game.veh?.K?.haul?1.25:1));
        Game.awardPrint?.();
        Game.earn(pay,first?'Courier milestone completed':'Route completed'); Game.store(); Game.reguide(); UI.hud();
        Snd.play('win'); UI.toast(first?'New courier stamp':'Delivery complete',r.n+' · '+r.stops+' order'+(r.stops>1?'s':''),4); return;
      }
      const target=stops[j], from=j?stops[j-1]:source, distance=Math.hypot(target.x-from.x,target.z-from.z);
      Miss.go({x:target.x,z:target.z,r:4,time:Math.ceil(distance/r.pace+42),
        n:'Deliver to '+target.label,txt:'Drop '+(j+1)+'/'+stops.length+' · '+target.label,fn:()=>advance(j+1)});
    };
    Miss.go({x:source.x,z:source.z,r:3.8,time:0,n:'Pick up: '+source.place.h.name,txt:'Collect the order at '+source.place.h.name,fn:()=>advance(0)});
    return true;
  }
  function open(back, P) {
    const S=state(), active=Miss.on?.courier;
    UI.card(`<div id="courier-menu"><h2>Courier dispatch</h2><p class="lead">${S.orders||0} orders delivered · ${routes.filter(r=>S.done[r.id]).length}/3 milestones</p><div class="list">${routes.map((r,i)=>`<button data-route="${i}" ${!unlocked(i)||!available()?'disabled':''}><span><b>${r.n}</b><br><small>${r.text}</small></span><em>${S.done[r.id]?'✓ · ':''}$${r.reward}</em></button>`).join('')}</div><div class="row">${active?'<button id="courier-cancel">Cancel active route</button>':''}<button id="courier-back">Back</button></div></div>`);
    $('courier-menu').querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{UI.card(null);start(+b.dataset.route,P);});
    $('courier-back').onclick=()=>back?back():UI.card(null);
    if(active)$('courier-cancel').onclick=()=>{Miss.fail('Cancelled.');UI.card(null);};
  }
  // A normal delivery cannot overwrite the courier mission waypoint.
  const startJob=Jobs.start;
  Jobs.start=function(P) { if(Miss.on?.courier){UI.toast('Courier route in progress','Finish or cancel it first.',3);return;} return startJob.call(this,P); };
  const ko=Game.ko; Game.ko=function(...a){if(Miss.on?.courier)Miss.fail('Delivery interrupted.');return ko.apply(this,a);};
  return { routes, state, unlocked, start, open };
})();
