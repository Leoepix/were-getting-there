/* takeovers.js — fictional timed stunt gatherings on the simulated city grid.
   One scene at a time. In a room everybody near sees the same one (room-world.js), and everybody's score is their own. */
'use strict';
const Takeovers = (() => {
  const TA=2*Math.PI, limit=(v,a,b)=>Math.max(a,Math.min(b,v));
  const roll=(a,b)=>a+Math.random()*(b-a);
  const interval=()=>roll(180,300), COUNT=56, duration=150;
  const styles=['bmw_m3_f80','charger20','challenger20','corvette_c8','muscle'];
  const stats=()=>{const s=Game.save;if(!s.takeover)s.takeover={best:0,eventBest:0,entered:0,wins:0};return s.takeover;};
  SAVE0_EXTRA.takeover={best:0,eventBest:0,entered:0,wins:0};
  if(!Game.save.takeover)Game.save.takeover={...SAVE0_EXTRA.takeover};
  let timer=75,event=null,combo=null,hud=null,lastVenue=null,clock=0,skids=null,skidIndex=0,skidPrev=null,skidCar=null,devMessage='',ended=null;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const roadOK=r=>r&&!r.gone&&!r.ramp&&!r.bfb&&!r.xt&&r.c>=1&&r.c<=4&&r.w>=4.5&&r.len>12;
  function candidates(P,roads=ROADS,nearest=roadAt,random=Math.random,closest=false){
    const out=[];
    // Look at endpoints of actual in-game roads and require a second crossing road.
    // Bounded random probe rather than rebuilding the city's generated road map.
    const nearby=[];
    for(const r of roads){if(!roadOK(r))continue;
      for(const s of [0,r.len]){const p=r.pos(s);const d=dist(p,P);if(d<430&&(closest||d>24))nearby.push({r,s,x:p.x,z:p.z,d});}}
    if(closest)nearby.sort((a,b)=>a.d-b.d);
    for(let n=0;n<(closest?nearby.length:Math.min(520,nearby.length));n++){
      if(!closest){const k=n+Math.floor(random()*(nearby.length-n));[nearby[n],nearby[k]]=[nearby[k],nearby[n]];}
      const a=nearby[n];if(!a||a.r.lifted(a.s))continue;
      const q=nearest(a.x,a.z,4.2,a.r.i);
      if(!q||q.d>1.8||!roadOK(q.r)||q.r===a.r||q.r.n===a.r.n||q.r.lifted(q.s))continue;
      if(Math.abs(Math.sin(a.r.ang(a.s)-q.r.ang(q.s)))<.57)continue;
      const rad=limit(Math.min(a.r.w,q.r.w)-.65,3.8,6.6);
      if(!closest&&(out.some(e=>dist(e,a)<15)||lastVenue&&dist(lastVenue,a)<45))continue;
      const intersection=[a.r.n||'Unnamed road',q.r.n||'Unnamed road'].sort().join(' & ');
      out.push({x:a.x,z:a.z,radius:rad,label:hoodAt(a.x,a.z).n||'Philadelphia',intersection});
      if(!closest&&out.length>=24)break;
    }
    return out;
  }
  function clearAt(x,z,y,pad=.3){
    return !isWater(x,z)&&!cutAt(x,z,pad)&&!solidAt(x,z,pad)&&Math.abs(groundY(x,z,y)-y)<1.35;
  }
  function venueReady(e){
    const y=groundY(e.x,e.z),r=e.radius;
    if(!clearAt(e.x,e.z,y,.8))return null;
    const tr=typeof nearTrack==='function'?nearTrack(e.x,e.z,7):null;
    if(tr&&tr.d<4.8)return null;
    for(let j=0;j<16;j++){
      const a=j*TA/16,x=e.x+Math.cos(a)*(r-1),z=e.z+Math.sin(a)*(r-1);
      if(!clearAt(x,z,y,.85))return null;
      const q=roadAt(x,z,9);if(!q||q.r.c===0||q.d>q.r.w+.2)return null;
    }
    // Build two to three rings of spectators. Leave open approaches, and never
    // put a spectator inside a wall, a cut, or the active driving circle.
    // Reserve two paved bays and their approach corridors before placing spectators.
    const bays=[];
    for(let j=0;j<16&&bays.length<2;j++){
      const a=j*TA/16, R=r+5.2,x=e.x+Math.cos(a)*R,z=e.z+Math.sin(a)*R;
      const q=roadAt(x,z,9);
      if(!q||q.d>q.r.w-1.25||!clearAt(x,z,y,2.35)||bays.some(b=>dist(b,{x,z})<8))continue;
      let safe=true;
      for(let u=r*.46;u<=R;u+=.8){const X=e.x+Math.cos(a)*u,Z=e.z+Math.sin(a)*u;
        if(!clearAt(X,Z,y,1.35)){safe=false;break;}}
      if(safe)bays.push({x,z,a});
    }
    if(bays.length<2)return null;
    const people=[];
    for(let ring=0;ring<4&&people.length<COUNT;ring++){
      const R=r+3.6+ring*1.25,N=64;
      for(let j=0;j<N&&people.length<COUNT;j++){
        const a=(j*TA/N+ring*.055),x=e.x+Math.cos(a)*R,z=e.z+Math.sin(a)*R;
        if(bays.some(b=>Math.abs(Math.sin(a-b.a))*R<2.5&&Math.cos(a-b.a)>0)||Math.abs(Math.sin(a*2))<.11||!clearAt(x,z,y,.32)||people.some(p=>Math.hypot(p.x-x,p.z-z)<.66))continue;
        people.push({x,z,y:groundY(x,z,y),a,seed:j+ring*N});
      }
    }
    return people.length===COUNT?{y,people,bays}:null;
  }
  function makeSpectators(e,people){
    const buckets=Array.from({length:8},()=>[]);
    people.forEach((p,i)=>buckets[i%8].push(p));
    const crowd=[];
    for(let k=0;k<8;k++){
      // The looks of the people on the street, so they can walk off as themselves.
      const w=typeof Peds!=='undefined'&&Peds.w?.[k]||whois({seed:5521+k*127,plain:1,body:k%3===0?'f':'m'});
      const lods=[0,1].map(lod=>{
        const g=fuse(personParts(w,lod),{limb:1,shared:false});posed(g,k%3===0?'cheer':k%3===1?'wave':'stand');g.deleteAttribute('limb');
        const m=new T3.InstancedMesh(g,MAT.soft,buckets[k].length);m.frustumCulled=false;m.castShadow=false;
        e.root.add(m);return m;
      });
      crowd.push({lods,people:buckets[k],height:w.h||1,look:w,v:k,key:k});
    }
    return crowd;
  }
  const matrix=new T3.Matrix4(),position=new T3.Vector3(),quat=new T3.Quaternion(),scale=new T3.Vector3(),rot=new T3.Euler();
  function drawCrowd(e,dt,P){
    for(const b of e.crowd){
      for(const m of b.lods)m.count=0;
      for(let i=0;i<b.people.length;i++){
        const p=b.people[i],d=dist(P,p),danger=Game.veh&&d<4.3&&Math.abs(Game.veh.v)>1.5;
        p.hide=limit((p.hide||0)+(danger?dt*4:-dt*.65),0,1);
        // Spectators duck out when approached; they are decorative event actors,
        // not targets, and never modify the regular pedestrian pool.
        const sc=b.height*(1-p.hide),bob=Math.sin(clock*3+p.seed*.8)*.025*(i%3===0?1:0);
        position.set(p.x,p.y+bob,p.z);rot.set(0,Math.atan2(e.x-p.x,e.z-p.z),0);quat.setFromEuler(rot);scale.setScalar(sc);
        // Use the street pedestrian detail distance. Draw each spectator exactly once.
        const m=b.lods[d<24?0:1];
        matrix.compose(position,quat,scale);m.setMatrixAt(m.count++,matrix);
      }
      for(const m of b.lods){
        m.visible=m.count>0;
        if(m.visible)m.instanceMatrix.needsUpdate=true;
      }
    }
  }
  function build(e){
    const v=venueReady(e);if(!v)return false;
    e.y=v.y;e.root=new T3.Group();e.root.name='Takeover event';W.city.add(e.root);
    try{
      e.crowd=makeSpectators(e,v.people);e.cars=[];
      const ids=styles.filter(id=>MOTORS[id]&&CGEO[MOTORS[id].k]);if(!ids.length)throw Error('No stunt vehicles');
      e.ids||=[0,1].map(()=>Math.floor(Math.random()*ids.length));
      for(let i=0;i<2;i++){const id=ids[e.ids[i]%ids.length],d=MOTORS[id];
        const m=RealFleet.D[id]?RealFleet.driving(id,d.cols[i%d.cols.length]):motorMesh(id,d.cols[i%d.cols.length]);const bay=v.bays[i];m.visible=true;m.position.set(bay.x,groundY(bay.x,bay.z,e.y)+.055,bay.z);m.rotation.y=bay.a-Math.PI/2;
        const c={id,m,bay,vehicle:d.k};e.root.add(m);e.cars.push(c);
        if(typeof Contact!=='undefined')Contact.runners.add(c);}
      const g=new GB(),R=e.radius;
      // Low, amber perimeter dashes and dark tyre marks on the road.
      for(let i=0;i<32;i++){const a=i*TA/32,x=e.x+Math.cos(a)*R,z=e.z+Math.sin(a)*R,y=groundY(x,z,e.y);
        g.box(x,y+.034,z,.40,.025,.10,'#d9a450',{ry:-a-Math.PI/2,glow:.4});
        for(const r of [R*.53,R*.69]){const px=e.x+Math.cos(a)*r,pz=e.z+Math.sin(a)*r;g.box(px,groundY(px,pz,e.y)+.025,pz,.35,.012,.12,'#242225',{ry:-a-Math.PI/2});}}
      e.root.add(g.mesh(MAT.vc,false));e.active=true;return true;
    }catch(err){if(typeof Contact!=='undefined')for(const c of e.cars||[])Contact.runners.delete(c);disposeTree(e.root);e.root=null;console.warn('Takeover scene:',err);return false;}
  }
  function moveCar(e,c,target,dt,P,speed,spin=0){
    const m=c.m,p=m.position,dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
    m.visible=true;
    if(d<.05)return false;
    const step=Math.min(d,dt*speed),x=p.x+dx/d*step,z=p.z+dz/d*step;
    // Never teleport a stunt vehicle or drive it through the player, another
    // car, a wall or a drop. Hold position if there is no safe escape path.
    const near={x,z};
    if(!clearAt(x,z,e.y,1.25)||dist(P,near)<(Game.veh?4.4:2.8)||
       e.cars.some(o=>o!==c&&dist(o.m.position,near)<4.4)||
       Cars.a.some(o=>o.r&&o.f>.4&&dist(o,near)<4.4))return false;
    const h=Math.atan2(-dx,-dz)+spin;
    m.position.set(x,groundY(x,z,e.y)+.055,z);m.rotation.y=h;m.rotation.z=spin*.08;
    for(const w of m.userData.roadWheels||[]){w.pivot.rotation.y=w.front?spin*.55:0;w.spin.rotation.x-=dt*(spin?26:7);}
    return true;
  }
  function stunt(e,dt,P){
    const occupied=dist(P,e)<e.radius+1.8||Cars.a.some(c=>c.r&&c.f>.4&&dist(c,e)<e.radius+2);
    if(!e.cars.length)return;
    const turn=Math.floor(e.live/13)%2,car=e.cars[turn]||e.cars[0],other=e.cars.find(c=>c!==car);
    if(other)moveCar(e,other,other.bay,dt,P,3.5);
    if(occupied||other&&dist(other.m.position,other.bay)>.55){
      moveCar(e,car,car.bay,dt,P,3.5);return;
    }
    const rr=e.radius*.46;
    // Drive into the circle from a fixed approach, then advance the orbit only
    // while the car is actually moving. A blocked frame cannot skip its pose.
    const p=car.m.position;
    if(dist(p,e)>rr+.5){car.angle=Math.atan2(p.z-e.z,p.x-e.x);moveCar(e,car,{x:e.x+Math.cos(car.angle)*rr,z:e.z+Math.sin(car.angle)*rr},dt,P,4);return;}
    const a=(car.angle??Math.atan2(p.z-e.z,p.x-e.x))+dt*1.24;
    const x=e.x+Math.cos(a)*rr,z=e.z+Math.sin(a)*rr;
    if(!moveCar(e,car,{x,z},dt,P,5,.55))return;
    car.angle=a;const h=car.m.rotation.y,m=car.m;
    if((e.smoke=(e.smoke||0)-dt)<=0){e.smoke=.075;
      for(const k of [-1,1])FX8.emit(2,V3(m.position.x+Math.sin(h)*1.35+Math.cos(h)*k*.77,m.position.y+.24,m.position.z+Math.cos(h)*1.35-Math.sin(h)*k*.77),{k:1,c:'#bfc1c5',life:1.05,s:.36,sp:.65,g:-.22});
    }
    if(dist(P,e)<36&&(e.sound=(e.sound||0)-dt)<=0){e.sound=.38;if(Snd.ctx)Snd.nz(.27,1800,{v:.075,to:900,q:2});}
  }
  function trafficLimit(c,go){
    const e=event;if(!e?.active||!c.r||c.f<.3)return go;
    const dx=e.x-c.x,dz=e.z-c.z,d=Math.hypot(dx,dz),edge=e.radius+8;
    if(d<edge-1||d>edge+28)return go; // let vehicles already inside clear the venue
    const a=c.a??(c.r.ang(c.s)+(c.d<0?Math.PI:0)),ahead=dx*Math.sin(a)+dz*Math.cos(a);
    if(ahead<0||Math.abs(dx*Math.cos(a)-dz*Math.sin(a))>edge)return go;
    return Math.min(go,Math.max(0,(d-edge)*.9));
  }
  function newCombo(){return {points:0,streak:0,quiet:0,burn:0,best:0};}
  function score(c,s,dt,collision=false){
    if(!s||!s.grounded||collision){c.quiet=2;c.streak=0;c.burn=0;return 0;}
    const speed=Math.hypot(s.forward,s.lateral),angle=Math.abs(s.slipAngle||0),donut=!!s.donut&&speed>1.3;
    const slide=s.forward>1&&speed>5&&angle>.16&&angle<1.22&&s.drift>.16;
    const burnout=!!s.burnout&&s.wspin>.5&&speed<4;
    if(burnout&&!donut)c.burn+=dt;else c.burn=Math.max(0,c.burn-dt*.5);
    if(!(slide||donut||burnout&&c.burn<5)){c.quiet+=dt;if(c.quiet>1.1)c.streak=0;return 0;}
    c.quiet=0;c.streak+=dt;
    const mult=1+Math.min(3,c.streak/4),base=donut?42:slide?20+speed*2+angle*34:12,points=base*mult*dt;
    c.points+=points;c.best=Math.max(c.best,c.points);return points;
  }
  function hudText(text){
    if(!hud&&!text)return;
    if(!hud){hud=document.createElement('div');hud.id='takeover-hud';hud.style.cssText='position:fixed;left:50%;top:17%;transform:translateX(-50%);z-index:8;pointer-events:none;background:#15191fe8;color:#f7e8d4;border:1px solid #c58b48;border-radius:8px;padding:7px 16px;font:600 15px Barlow,sans-serif;text-align:center;white-space:pre-line;box-shadow:0 2px 15px #0007';document.body.appendChild(hud);}
    hud.textContent=text;hud.style.display=text?'':'none';
  }
  const busy=()=>!!(UI.open||UI.fading||Miss.on||Combat.on||Jobs.j||Home.in||typeof Under==='function'&&Under());
  const devOn=()=>typeof Dev!=='undefined'&&!!Dev.on;
  function devStatus(){
    if(!devOn())return '';
    return event?(event.active?'Active: ':'Gathering at: ')+event.intersection+' · '+event.label+' · '+Math.ceil(event.left)+'s remaining'+(devMessage?' — '+devMessage:''):devMessage||'No takeover active.';
  }
  function start(force=false){
    if(force&&!devOn())return false;
    if(event){if(force)devMessage='End the current takeover first.';return false;}
    if(Game.mode!=='street'||busy()){if(force)devMessage='Takeovers require free-roam outdoor play.';return false;}
    const P=Game.P,list=candidates(P,ROADS,roadAt,Math.random,force);
    let chosen;
    if(force){
      // Unlike random scheduling, test in distance order, including the
      // intersection under the player and the last used venue.
      devMessage='';
      chosen=list.find(e=>venueReady(e));
      if(!chosen){devMessage='No eligible intersection nearby. Move elsewhere and retry.';return false;}
    }else{
      if(!list.length){timer=25;return false;}
      const nearby=list.filter(e=>dist(e,P)<170),valid=nearby.filter(e=>venueReady(e));
      const pool=valid.length?valid:nearby.length?nearby:list;
      chosen=pool[Math.floor(Math.random()*pool.length)];
    }
    event={...chosen,left:duration,live:0,root:null,active:false,score:newCombo(),total:0,joined:false};
    devMessage='';
    lastVenue=chosen;
    UI.toast('Takeover gathering',chosen.label+' · open your map for the stunt circle.',5);
    return true;
  }
  // Somebody else's in the room: the same crossing, cars and clock here. Everybody keeps their own score.
  function join([x,z,radius,left,live,fled,a,b]){
    if(event){if(event.guest&&dist(event,{x,z})<1){if(Math.abs(event.left-left)>2)event.left=left;if(fled&&!event.fled&&event.crowd)BusForce.scatter(event);}return;}
    if(fled||left<4||ended&&dist(ended,{x,z})<1||Game.mode!=='street'||busy()||dist(Game.P,{x,z})>600)return;
    event={x,z,radius,left,live,ids:[a,b],guest:1,label:hoodAt(x,z).n||'Philadelphia',intersection:'crossing',root:null,active:false,score:newCombo(),total:0,joined:false};
    UI.toast('Takeover gathering',event.label+' · open your map for the stunt circle.',5);
  }
  function stop(reason='ended',reward=true){
    const e=event;if(!e)return;
    event=null;if(e.guest)ended=e;if(typeof Contact!=='undefined')for(const c of e.cars||[])Contact.runners.delete(c);if(e.active&&Game.mode==='street'&&typeof BusForce!=='undefined')BusForce.disperse(e);if(e.root)disposeTree(e.root);
    devMessage='';timer=interval();hudText('');
    if(e.joined&&reward){const S=stats(),points=Math.floor(e.total);S.eventBest=Math.max(S.eventBest||0,points);
      const pay=Math.min(300,Math.floor(points/15));
      if(pay>0){S.wins=(S.wins||0)+1;Game.earn(pay,'Takeover stunt bonus',1);}
      UI.toast('Takeover '+reason,points+' points'+(pay?' · +$'+pay:''),4);Game.store();}
  }
  function tyreMarks(v,s){
    if(!s.paved||!s.grounded||Math.hypot(s.forward,s.lateral)<1.1||!(s.drift>.25||s.donut||s.wspin>.6&&s.burnout)){skidPrev=null;return;}
    if(skidCar!==v){skidCar=v;skidPrev=null;}
    const P=Game.P,h=s.h,sw=v.K?.r||.9,wb=s.p.wb;
    const points=[-1,1].map(k=>({x:P.x+Math.sin(h)*wb*.47+Math.cos(h)*k*sw*.79,z:P.z+Math.cos(h)*wb*.47-Math.sin(h)*k*sw*.79}));
    if(!skidPrev){skidPrev=points;return;}
    if(dist(points[0],skidPrev[0])<.20)return;
    if(!skids||skids.parent!==W.city){
      if(skids){skids.removeFromParent();skids.geometry.dispose();skids.material.dispose();skids.dispose();}
      const g=new T3.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);
      const m=new T3.MeshBasicMaterial({color:'#222226',transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
      skids=new T3.InstancedMesh(g,m,320);skids.count=0;skids.frustumCulled=false;W.city.add(skids);skidIndex=0;
    }
    for(let k=0;k<2;k++){
      const a=skidPrev[k],b=points[k],d=dist(a,b);if(d<.10||d>3)continue;
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=groundY(x,z,P.y)+.021;
      position.set(x,y,z);rot.set(0,Math.atan2(b.x-a.x,b.z-a.z),0);quat.setFromEuler(rot);scale.set(.13,1,d+.03);
      matrix.compose(position,quat,scale);skids.setMatrixAt(skidIndex,matrix);skids.count=Math.min(320,skids.count+1);skidIndex=(skidIndex+1)%320;skids.instanceMatrix.needsUpdate=true;
    }
    skidPrev=points;
  }
  function driftTick(dt){
    const v=Game.veh,s=v?.rd;
    if(!s||v.type!=='car'||v.K?.offroad||v.K?.animal){combo=null;skidPrev=null;hudText('');return;}
    tyreMarks(v,s);if(!combo||combo.v!==v)combo={...newCombo(),v};
    const add=score(combo,s,dt,v.t>.1);
    if(add>0){stats().best=Math.max(stats().best||0,Math.floor(combo.points));}
    if(!event||dist(Game.P,event)>event.radius+1.8){
      if(add>0||combo.quiet<.8&&combo.points>0)hudText((s.donut?'DONUT':s.burnout?'BURNOUT':'DRIFT')+'  '+Math.floor(combo.points)+' pts  ×'+(1+Math.min(3,combo.streak/4)).toFixed(1)+'\n'+Math.abs((s.slipAngle||0)*180/Math.PI).toFixed(0)+'° slip');
      else {hudText('');if(combo.quiet>1.1){combo.points=0;combo.best=0;}}
    }
  }
  function update(dt){
    if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.12);clock+=dt;
    const P=Game.P;
    if(busy()){if(event&&!UI.open&&!UI.fading)stop('ended',false);hudText('');return;}
    driftTick(dt);
    if(!event){if((timer-=dt)<=0&&!Net.guest)start();return;}
    const e=event,d=dist(P,e);e.left-=dt;
    if(e.left<0||d>600){stop();return;}
    if(!e.active&&d<95){if(!build(e)){stop('moved',false);timer=12;UI.toast('Takeover moved','Another gathering will appear shortly.',2);return;}}
    if(!e.active)return;
    e.root.visible=d<150;e.live+=dt;
    if(d<150){drawCrowd(e,dt,P);stunt(e,dt,P);}
    if(typeof BusForce!=='undefined'&&!e.guest)BusForce.takeover(e,dt);
    const v=Game.veh,inside=d<e.radius+1.8&&v?.type==='car'&&v.rd&&!v.K?.offroad;
    if(inside){if(!e.joined){e.joined=true;stats().entered=(stats().entered||0)+1;UI.toast('Your turn','Show controlled drifts or donuts in the circle.',3);}
      e.total+=score(e.score,v.rd,dt,v.t>.1);
    }else{e.score.quiet+=dt;if(e.score.quiet>1.1)e.score.streak=0;}
    if(d<42)hudText('TAKEOVER   '+Math.ceil(e.left)+'s\n'+Math.floor(e.total)+' pts  ×'+(1+Math.min(3,e.score.streak/4)).toFixed(1)+(e.fled?' · EVERYBODY RUN!':inside?' · YOUR TURN':' · '+e.crowd.reduce((n,c)=>n+c.people.length,0)+' spectators'));
  }
  return {start,join,stop,update,trafficLimit,score,newCombo,candidates,venueReady,devStatus,hideHUD:()=>{skidPrev=null;hudText('');},get active(){return event;},get timer(){return timer;}};
})();
{
  const street=Game.street;Game.street=function(dt){street.call(this,dt);if(this.mode==='street')Takeovers.update(dt);};
  const step=Game.step;Game.step=function(dt){step.call(this,dt);if(this.mode!=='street'){if(Takeovers.active)Takeovers.stop('ended',false);Takeovers.hideHUD();}};
  const pins=cityPins;cityPins=function(all){const list=pins(all),e=Takeovers.active;return e?[...list,{k:'event',key:'takeover',name:'Takeover gathering',d:'Timed fictional stunt circle · '+Math.ceil(e.left)+' seconds remaining',x:e.x,z:e.z,b:'D',bg:'#e8a348',big:1}]:list;};
  const sky=DevUI.sky;DevUI.sky=function(){
    const base=sky.call(this);if(!Dev.on)return base;
    return base+this.h('Drifting and takeovers')+this.seg([
      this.b('Start takeover at nearest intersection',()=>Takeovers.start(true)),
      this.b('End takeover',()=>{if(Dev.on)Takeovers.stop('ended',false);})
    ])+'<p data-takeover-status role="status">'+esc(Takeovers.devStatus())+'</p>';
  };
  const devStep=DevUI.step;DevUI.step=function(){
    devStep.call(this);if(!Dev.on||!this.on)return;
    const status=Takeovers.devStatus();
    for(const el of document.querySelectorAll('[data-takeover-status]'))if(el.textContent!==status)el.textContent=status;
  };
}
