/* Run after raw/t2.js on a fresh page. The player runs in place for the pursuit
   test so the neighborhood stays loaded. Intercept damage and speech only. */
(() => {
  TT.start(); TT.geo(39.945,-75.164,0,.5,0,0);
  const P=Game.P, fire=Law.fire, say=Snd.say, random=Math.random, cops=sb().cops;
  const check=(ok,msg)=>{if(!ok)throw Error(msg);};
  let seed=427, time=0, firstShot, zap, spawned, hid=false, peeked=false;
  const calls=[];
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  Law.fire=()=>{firstShot??=time;};
  Snd.say=t=>calls.push([time,t]);
  sb().cops=true;
  try {
    const actor={x:P.x,z:P.z,y:P.y,a:0};
    const point={...actor,z:P.z+4};
    check(Dispatch.senses(actor,point,true,.2),'forward sight');
    check(!Dispatch.senses(actor,{...point,z:P.z-4},true,.2),'rear vision');
    for(const tag of ['lot','car']) {
      const wall=addCol(P.x,P.z+2,1,.65,0,tag);
      try {
        check(!Dispatch.senses(actor,point,true,.2),'sees through '+tag);
        check(actor.fan[10][1]<4,'map through '+tag);
      } finally {rmCol(wall);}
    }
    Heat.add(3,'Test');
    for(let i=0;i<720;i++) {
      time=i/20;
      P.kx=2;Heat.update(.05,P);Law.tick(.05,P);
      if(Heat.cops.length && !spawned) {
        spawned=time;
        check(time>=2.4 && Dispatch.distance(Heat.cops[0],P)>69,'instant spawn');
      }
      if(Dispatch.stage===4) zap??=time;
      for(const o of Law.a) if(o.cover) {
        if(Dispatch.distance(o,o.cover.hide)<.4 && !o.los) hid=true;
        if(o.cover.t>1.25 && o.los) peeked=true;
      }
      if(i%10===0) Mini2.draw(1);
      if(i===180) {
        const c=document.createElement('canvas');c.width=720;c.height=450;
        if(!MapV.S)MapV.build();
        Object.assign(MapV,{c,x:P.x,z:P.z,k:4,d:1});
        MapV.draw();
      }
    }
    check(calls.length>=4 && calls[2][1].includes('Taser'),'warning sequence');
    check(firstShot>=zap+4.95 && zap>calls[0][0]+6,'gun before taser');
    check(hid && peeked,'no cover cycle '+JSON.stringify({hid,peeked}));
    Heat.wipe();Heat.add(1,'Escape');
    // Face away from a target who slipped behind the unit. No fresh dispatch.
    const last={...Dispatch.last};
    Heat.sp=60; Heat.met=1;
    const watcher={...actor,los:false,retired:false};
    Law.a.push(watcher);
    try {
      const hidden={...P,z:P.z-4};
      for(let i=0;i<210;i++) Heat.update(.05,hidden);
      check(Heat.n===1 && !watcher.los && Dispatch.distance(last,Dispatch.last)===0,'hidden position leaked');
      for(let i=0;i<20;i++) Heat.update(.05,hidden);
      check(!Heat.n && watcher.retired,'escape failed');
      Heat.add(1,'Dodge');
      watcher.retired=false;watcher.los=true;
      const runner={...P,z:P.z+5};
      Game.slow=0;
      for(let i=0;i<180;i++) {
        time+=.05;
        if(i===126) runner.x+=3;
        Dispatch.escalate(.05,runner,false);
      }
      check(Dispatch.stage===4 && Game.slow===0,'taser dodge failed');
      check(!Dispatch.armed(),'one star shooting');
    } finally {Law.a.pop();}
    return {spawned,calls,firstShot,zap,hid,peeked};
  } finally {Math.random=random;Law.fire=fire;Snd.say=say;sb().cops=cops;Heat.wipe();P.kx=0;}
})()
