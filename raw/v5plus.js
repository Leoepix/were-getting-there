/* helpers for SEPTA+ tests: PL.lay(kind, [[lat, lon, stop?]...]) goes through the same taps, checks and button as the player */
window.PL={
 ed(t,L,far){const S=Game.save;S.done=1;S.plus.seen=1;if(UI.open!=='pass')UI.passport('plus');else UI.tab('plus');Plus.start();Plus.ed.t=t;for(const [la,lo,s=1] of L){const [x,z]=geoXZ(la,lo);Plus.tool=s;MapV.x=x;MapV.z=z;MapV.k=1;Plus.sel=-1;Plus.tap(MapV.c.width/2,MapV.c.height/2)}if(far){Plus.ed.far=1;Plus.calc()}Plus.panel();const m=Plus.plan;return{pts:Plus.ed.p.map(p=>p[3]),len:m.l&&m.l.len|0,cost:m.cost,riders:m.riders,bad:m.bad.map(b=>b.t+' @'+(b.x|0)+','+(b.z|0))}},
 lay(t,L,far){const o=this.ed(t,L,far),t0=performance.now();Plus.build();o.ms=performance.now()-t0|0;o.ok=!!LN['S'+Game.save.plus.r.length];UI.closePass();return o},
 cam(x,y,z,lx,ly,lz){const c=W.cam;c.removeFromParent();c.position.set(x,y,z);c.lookAt(lx,ly,lz);c.updateMatrixWorld(true);if(Game.hand)Game.hand.visible=false}};
