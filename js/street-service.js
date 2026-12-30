'use strict';
// Only desktop installs supply a compiled accelerator. Browser play uses JS.
const TrafficKernel=globalThis.desktopTraffic || null;
// Local grid keeps the signal query independent of the size of the city.
// OSM gives locations, not timing plans. Opposing approaches share a phase.
const StreetLights={
  grid:new Map(), next:0,
  nearby(x,z,visit){
    if(!this.grid.size) for(const [a,b] of SIGNALS){
      const k=Math.floor(a/32)*8192+Math.floor(b/32);
      if(!this.grid.has(k))this.grid.set(k,[]);
      this.grid.get(k).push({x:a,z:b});
    }
    const i=Math.floor(x/32),j=Math.floor(z/32);
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
      for(const s of this.grid.get(a*8192+b)||[])visit(s);
  },
  red(a,t=U.time.value){return (Math.cos(2*a)>=0)===(t%30>=15);},
  ahead(x,z,y,a,length){
    if(Math.abs(terr(x,z)-y)>2.5 || !this.red(a))return Infinity;
    const u=Math.sin(a),v=Math.cos(a);
    let best=Infinity;
    this.nearby(x,z,s=>{
      const dx=s.x-x,dz=s.z-z,d=dx*u+dz*v-length;
      if(d>0 && d<21 && Math.abs(dx*v-dz*u)<4.4)best=Math.min(best,d);
    });
    return best;
  },
  stop(T,by){
    const r=T.car.root,p=r.position;
    const d=this.ahead(p.x,p.z,p.y-dim(T.line).fl,r.rotation.y+Math.PI,dim(T.line).L/2);
    return d<=3+Math.abs(by);
  },
  driver(v,p){
    const a=v.h+Math.PI, u=Math.sin(a),w=Math.cos(a);
    const x=p.x+u*v.L,z=p.z+w*v.L;
    const last=v.lastNose;
    v.lastNose={x,z};
    if(!last||v.v<=0||v.red||!this.red(a)||Math.abs(p.y-terr(x,z))>2.5)return;
    this.nearby(x,z,s=>{
      if((s.x-last.x)*u+(s.z-last.z)*w>0 && (s.x-x)*u+(s.z-z)*w<=0 &&
         Math.abs((s.x-x)*w-(s.z-z)*u)<4.4 && Math.hypot(x-last.x,z-last.z)<4 && !v.red){
        v.red=true; UI.toast('Red light','25% off the next stop’s fares.',2);
      }
    });
  },
  // Worked out from the crossing alone, a pole can land in a building past the
  // pavement. It steps back to the curb then, or is left out.
  curb(x,z){
    if(solidAt(x,z,.28)?.tag!=='lot')return {x,z};
    const q=roadAt(x,z,14);
    if(!q)return null;
    const c=q.r.pos(q.s),k=(q.r.w+.4)/Math.hypot(x-c.x,z-c.z);
    x=c.x+(x-c.x)*k;z=c.z+(z-c.z)*k;
    return solidAt(x,z,.28)?null:{x,z};
  },
  draw(p,dt){
    if((this.next-=dt)>0)return;
    this.next=.25;
    if(!this.poles){
      const g=new GB();
      g.box(0,2,0,.12,4,.12,'#52575b');g.box(0,4,0,.55,1.36,.37,'#202427');
      this.poles=new T3.InstancedMesh(g.geo(),MAT.vc,64);
      this.lamps=new T3.InstancedMesh(new T3.SphereGeometry(.185,8,6),new T3.MeshBasicMaterial(),64);
      this.lamps.frustumCulled=this.poles.frustumCulled=false;
      W.city.add(this.poles,this.lamps);
    }
    const m=new T3.Matrix4(),color=new T3.Color();
    let n=0;
    for(const dx of [-48,48])for(const dz of [-48,48]){
      this.nearby(p.x+dx,p.z+dz,s=>{
        if(n>=64 || Math.hypot(s.x-p.x,s.z-p.z)>75)return;
        const road=roadAt(s.x,s.z,9);
        if(!road||!road.r.c||road.d>road.r.w+1.5||!District.surface(road.r,road.s))return;
        const a=road.r.ang(road.s),w=road.r.w+.4;
        for(let j=0;j<4;j++){
          const yaw=a+j*Math.PI/2, u=Math.sin(yaw),v=Math.cos(yaw);
          const at=this.curb(s.x+u*5-v*w,s.z+v*5+u*w);
          if(!at)continue;
          const {x,z}=at,y=terr(x,z),red=this.red(yaw);
          this.poles.setMatrixAt(n,m.makeRotationY(yaw).setPosition(x,y,z));
          this.lamps.setMatrixAt(n,m.setPosition(x+u*.19,y+(red?4.35:3.65),z+v*.19));
          this.lamps.setColorAt(n++,color.setHex(red?0xff3020:0x36ff89));
        }
      });
    }
    this.poles.count=this.lamps.count=n;
    this.poles.instanceMatrix.needsUpdate=this.lamps.instanceMatrix.needsUpdate=true;
    if(n)this.lamps.instanceColor.needsUpdate=true;
  }
};

// Car body samples and pedestrians use the same oriented bus envelopes.
// A driven vehicle has its transform on the group, scheduled service on the lead.
function streetBusAt(x,z,y,pad,exclude){
  const hit=(T,p,a,base)=>{
    if(!T||T===exclude||Math.abs(y-base)>2.6)return false;
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx)>18||Math.abs(dz)>18)return false;
    const u=Math.sin(a),v=Math.cos(a);
    return Math.abs(dx*v-dz*u)<1.42+pad && Math.abs(dx*u+dz*v)<dim(T.line).L/2+pad;
  };
  const v=Game.veh;
  if(v?.T && hit(v.T,Game.P,v.h,Game.P.y))return true;
  const test=T=>{
    if(!T || !['bus','tless'].includes(T.line.kind))return false;
    const r=T.car.root;
    return hit(T,r.position,r.rotation.y,r.position.y-dim(T.line).fl);
  };
  if(Game.mode==='train' && test(Game.T))return true;
  for(const h of Hail.a)if(test(h.T))return true;
  return false;
}
function walkerBlocked(x,z,y,exclude){
  if(streetBusAt(x,z,y,.3,exclude))return true;
  const inside=(p,a,w,l)=>{
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx)>7||Math.abs(dz)>7||Math.abs(y-p.y)>2.4)return false;
    return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<w+.36 &&
           Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<l+.36;
  };
  if(Game.veh && !Game.veh.T && inside(Game.P,Game.veh.h,1,Game.veh.L))return true;
  if(TrafficKernel)return !!TrafficKernel.blocked(Cars.a.length,-1,x,z,y,.4,.1);
  for(const c of Cars.a)if(c.r && c.f>.1 && inside(c,c.a,1,2.25+(c.L6||0)))return true;
  return false;
}
function clearWalk(p,q,step,exclude){
  const dx=q.x-p.x,dz=q.z-p.z,a=Math.atan2(dx,dz),d=Math.hypot(dx,dz);
  if(d<.001)return q;
  for(const turn of [0,.65*p.sd,-.65*p.sd,1.3*p.sd,-1.3*p.sd]){
    const r=Math.min(d,Math.max(step,.46)),x=p.x+Math.sin(a+turn)*r,z=p.z+Math.cos(a+turn)*r;
    if(walkerBlocked(x,z,p.y,exclude) || solidAt(x,z,.25) || isWater(x,z))continue;
    return turn?{x,z}:q;
  }
  return p;
}

// Passengers leaving a bus retain their street instance after the door animation.
const Transfers={
  platforms:[],shopClock:5,
  sidewalk(pos){
    const f=LocalRouting.nearest(pos.x,pos.z,18,true);
    if(!f || !f.r.c)return null;
    const {r,s}=f, a=r.pos(s), b=r.pos(s,1);
    const sd=(pos.x-a.x)*(b.x-a.x)+(pos.z-a.z)*(b.z-a.z)>=0?1:-1;
    const o=r.kind?.32:1;
    for(const delta of [0,1,-1,2,-2,4,-4]){
      const u=clamp(s+delta,0,r.len),q=r.pos(u,sd*(r.kind==='walk'?.26:r.w+o));
      if(!solidAt(q.x,q.z,.28)&&!isWater(q.x,q.z))return {r,s:u,sd,o,q};
    }
    return null;
  },
  spawn(start,side,trip){
    if(!side || RoomCrowd.roster.size)return;
    const p=Peds.a.find(p=>!p.r&&!p.rag);
    if(!p)return;
    Object.assign(p,{...side,x:start.x,z:start.z,y:start.y??terr(start.x,start.z),a:0,age:0,
      spawnId:(p.spawnId||0)+1,joining:false,bl:0,d:Math.random()<.5?-1:1,sp:rnd(1.15,1.7),
      hp:undefined,f:1,st:0,fl:0,ck:0,xg:0,gv:0,out:0,trip,alighted:!trip.enter});
    return p;
  },
  queue(T,st){
    if(!st || !['bus','tless'].includes(T.line.kind) || T.queued===st || RoomCrowd.roster.size)return;
    const pole=Hail.pole(st,T.dir);
    if(!pole)return;
    const side=this.sidewalk(pole);
    if(!side)return;
    T.queued=st;
    const {target,keep}=Flow.plan(T,st);
    // Reserve curb space by service, even where several routes share a pole.
    let count=0;
    for(let j=0;j<26 && count<target-keep;j++){
      const u=side.s+(j%2?1:-1)*Math.ceil(j/2)*.83;
      if(u<.5 || u>side.r.len-.5)continue;
      const q=side.r.pos(u,side.sd*(side.r.w+side.o));
      if(solidAt(q.x,q.z,.3)||isWater(q.x,q.z)||walkerBlocked(q.x,q.z,terr(q.x,q.z)) ||
         Peds.a.some(p=>p.r && Math.hypot(p.x-q.x,p.z-q.z)<.65))continue;
      const cross=walkRoad(q.x,q.z,side.r.i);
      if(cross && cross.d<cross.r.w+.2)continue;
      const p=this.spawn(q,{...side,s:u},{waiting:true,enter:true,T,st,age:0});
      if(!p)break;
      p.a=side.r.ang(u)-side.sd*Math.PI/2;
      count++;
    }
  },
  bus(T,on,off){
    const waiting=Peds.a.filter(p=>p.r && !p.rag && p.trip?.waiting && p.trip.T===T);
    T.queued=null;
    const D=dim(T.line),r=T.car.root;
    r.updateWorldMatrix(true,false);
    for(const enter of [false,true]){
      const z=enter?Math.min(...D.doors):Math.max(...D.doors);
      const door=r.localToWorld(V3(1.48,0,z));
      const side=this.sidewalk(r.localToWorld(V3(3.1,0,z)));
      if(!side)continue;
      for(let i=0;i<(enter?on:off);i++){
        const u=clamp(side.s+(i%2?1:-1)*Math.ceil(i/2)*.72,0,side.r.len);
        const q=side.r.pos(u,side.sd*(side.r.w+side.o+(i%3)*.23));
        const curb=solidAt(q.x,q.z,.25)||isWater(q.x,q.z)?side.q:q;
        const target=enter?door:curb;
        const trip={T,enter,target,delay:.22+i*.16+(enter?.25:0),age:0};
        if(enter && waiting.length){
          const p=waiting.shift();
          p.trip=trip;
          continue;
        }
        const p=this.spawn(enter?curb:door,{...side,s:u},trip);
        if(p && !enter)p.f=0;
      }
    }
  },
  move(p,dt){
    const t=p.trip;
    if(t.waiting){
      t.age+=dt;
      if(!t.T.grp.parent || t.T.queued!==t.st || t.age>65){
        p.trip=null;
        return false;
      }
      drawStreetPed(p);
      return true;
    }
    if((t.age+=dt)<t.delay){
      if(t.enter)drawStreetPed(p);
      return true;
    }
    if(t.T && (t.T.v>1 || !t.T.grp.parent || t.age>7)){
      p.trip=null;
      p.joining=true;return false;
    }
    const target=t.target, dist=Math.hypot(target.x-p.x,target.z-p.z);
    if(dist<.28 || t.age>8){
      p.trip=null;
      if(t.enter && dist<.28){hidePed(p);return true;}
      p.joining=true;
      return false;
    }
    const speed=t.T?2.35:1.4;
    const q=clearWalk(p,target,speed*dt,t.T),dx=q.x-p.x,dz=q.z-p.z;
    const d=Math.hypot(dx,dz),k=Math.min(1,speed*dt/(d||1));
    p.x+=dx*k;p.z+=dz*k;p.f=1;p.gv=d>.01?1:0;
    if(d>.01)p.a=Math.atan2(dx,dz);
    p.y=damp(p.y,target.y??groundY(p.x,p.z,p.y+.3),6,dt);
    drawStreetPed(p);return true;
  },
  rail(T){
    if(!T.line || T.line.street)return;
    const doors=dim(T.line).doors, side=T.side||-1;
    for(let i=0;i<Math.min(6,2*doors.length);i++){
      const m=person({pose:'stand',lod:1}),enter=i%2===1;
      T.car.root.add(m);
      m.position.set(side*(enter?3.8:1),0,doors[i>>1]);
      m.rotation.y=side*(enter?-1:1)*Math.PI/2;
      m.visible=enter;
      this.platforms.push({m,T,side,enter,t:enter?-1.75:-.35});
    }
  },
  tick(dt){
    for(const h of Hail.a)if(h.ph==='in' && h.T && Math.abs(h.s-h.T.s)<55)this.queue(h.T,h.st);
    if(Game.mode==='train' && Game.T?.state==='run' && Game.T.next?.curb && Math.abs(Game.T.s-Game.T.next.s)<55)
      this.queue(Game.T,Game.T.next);
    const v=Game.veh;
    if(v?.T && v.run && !(v.dw>0) && Math.hypot(Game.P.x-v.run.x,Game.P.z-v.run.z)<55){
      v.T.dir=v.dir;
      this.queue(v.T,v.run.st);
    }
    if(this.platforms.length)this.platforms=this.platforms.filter(q=>{
      const {m,T,side,enter}=q;
      q.t+=dt;
      if(!T.grp.parent || T.v>.2 || q.t>=1.3){disposeTree(m);return false;}
      if(q.t>=0){
        m.visible=true;m.position.x=side*lerp(enter?3.8:1,enter?1:3.8,q.t/1.3);
        m.position.y=.04*Math.abs(Math.sin(q.t*9));
      }
      return true;
    });
    if(Game.mode!=='street'||(this.shopClock-=dt)>0||RoomCrowd.roster.size)return;
    this.shopClock=rnd(12,28);
    const shops=PLACES.filter(p=>p.h?.pos&&p.B?.door&&p.dist<60);
    if(!shops.length)return;
    const door=pick(shops).h.pos,side=this.sidewalk(door);
    if(!side||Math.hypot(side.q.x-door.x,side.q.z-door.z)>10)return;
    const near=Peds.a.find(p=>p.r&&!p.rag&&!p.trip&&!p.alighted&&!p.out&&Math.hypot(p.x-door.x,p.z-door.z)<6);
    if(near && Math.random()<.6)near.trip={enter:true,target:door,delay:0,age:0};
    else this.spawn(door,side,{enter:false,target:side.q,delay:0,age:0});
  }
};

// 2024 NTD fare revenue per unlinked trip relative to a $2 reference fare.
// A yield proxy, including pass and transfer effects, not an evasion statistic.
function driverFare(line,on,red,random=Math.random){
  const chance=line.kind==='tless'?2588023/3840931/2:122928038/105093533/2;
  let paid=0;
  for(let i=0;i<on;i++)if(random()<chance)paid++;
  return {paid,cents:Math.round(paid*10*(red?.75:1))};
}
