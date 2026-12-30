/* The server elects a nearby driver to simulate each street group. All
   clients have the same model per traffic slot. Replicas use the regular
   instance pools and collision queries without starting a second AI. */
'use strict';
const RoomTraffic = {
  leader: 0, serial: 0, sent: -Infinity, local: null, pending: null,
  hide(c) {
    c.r=null; c.x=1e6; c.f=c.hold=c.heldBy=c.out=c.fuse=0;
    c.target=null; c.hp=c.drv=undefined; c.dead=c.flat=0;
    for(const m of Cars.k[c.k]) {
      m.setMatrixAt(c.j,NOCAR);
      m.instanceMatrix.needsUpdate=true;
    }
  },
  paint(c,value) {
    if(c.paint===value) return;
    const color=new T3.Color(value);
    for(const m of Cars.k[c.k]) {
      m.setColorAt(c.j,color);
      m.instanceColor.needsUpdate=true;
    }
    c.paint=value;
  },
  color(c) {
    const paint=new T3.Color();
    Cars.k[c.k][0].getColorAt(c.j,paint);
    return paint.getHex();
  },
  clear() {
    this.pending=null;
    for(const c of Cars.a) c.heldBy=0;
    if(this.local) {
      if(Steal.w?.car?.remoteTraffic) Steal.stop(1);
      for(const c of Cars.a) {
        this.hide(c);
        this.paint(c,c.original);
      }
      Cars.a=this.local;
      this.local=null;
    }
    this.leader=0;
  },
  frame(m) {
    const leader=m.leader||0, now=performance.now();
    if(leader!==this.leader) {
      this.clear();
      this.leader=leader;
      if(leader && leader!==Net.id) {
        if(Steal.w?.car) Steal.stop();
        this.local=Cars.a;
        Cars.a=this.local.map(c=>{
          const replica={i:c.i,j:c.j,k:c.k,L6:c.L6,remoteTraffic:true,original:this.color(c)};
          this.hide(replica);
          return replica;
        });
        this.last=now;
      }
    }
    if(!leader) return;
    if(this.local) {
      if(now-this.last>1500) this.clear();
      if(this.pending && now>this.pending.until) this.pending=null;
      return;
    }
    for(const c of Cars.a) if(c.heldBy && (!m.followers || now>c.holdUntil || !Net.a.has(c.heldBy))) c.heldBy=0;
    if(!m.followers || now-this.sent<200 || Net.congested()) return;
    const rows=[], round=n=>Math.round(n*100)/100;
    for(const c of Cars.a) {
      if(c.i>=40 || !c.r || c.f<=0 || !RoomPlay.near(c.x,c.y,c.z,255)) continue;
      if(!c.roomSerial) c.roomSerial=this.serial=this.serial%2147483647+1;
      const row=[c.i,c.roomSerial,round(c.x),round(c.y),round(c.z),round(c.a%TAU),
        round(c.pitch||0),round(clamp(c.v,0,60)),this.color(c),round(c.f),Math.round(clamp(c.hp??100,0,100))];
      if(row.every(Number.isFinite)) rows.push(row);
    }
    this.sent=now;
    Net.send({t:'traffic',a:rows});
  },
  receive(m) {
    if(!this.leader || !RoomPlay.street()) return;
    if(m.t==='trafficHit') return this.hit(m);
    if(m.t!=='traffic' || m.id!==this.leader || !this.local) return;
    const live=new Set();
    this.last=performance.now();
    for(const [slot,serial,x,y,z,a,pitch,v,paint,f,hp] of m.a) {
      const c=Cars.a[slot];
      if(!c || !RoomPlay.near(x,y,z,490)) continue;
      live.add(c);
      if(!c.r || c.roomSerial!==serial || Math.hypot(c.x-x,c.z-z)>16) {
        if(Steal.w?.car===c) Steal.stop(1);
        this.hide(c);
        Object.assign(c,{x,y,z,a,pitch,r:true,roomSerial:serial});
      }
      this.paint(c,paint);
      Object.assign(c,{f,hp,v,target:{x,y,z,a,pitch,age:0}});
    }
    for(const c of Cars.a) if(c.r && !live.has(c)) this.hide(c);
  },
  draw(dt) {
    eyeSync();
    const k=1-Math.exp(-dt*16);
    for(const c of Cars.a) if(c.r) {
      const p=c.target;
      p.age=Math.min(.21,p.age+dt);
      // Predict no farther than one sample. A pause in delivery must never
      // send a phantom car through an intersection.
      c.x+=(p.x+Math.sin(p.a)*c.v*p.age-c.x)*k;
      c.z+=(p.z+Math.cos(p.a)*c.v*p.age-c.z)*k;
      c.y+=(p.y-c.y)*k;
      c.a+=angDiff(c.a,p.a)*k;
      c.pitch+=(p.pitch-c.pitch)*k;
      drawTrafficCar(c);
    }
  },
  action(c,part,power=0,id=this.leader) {
    return Net.send({t:'trafficHit',id,slot:c.i,serial:c.roomSerial,part,
      power:part<3?Math.round(clamp(power,1,300)):0});
  },
  hit(m) {
    const c=Cars.a[m.slot];
    if(!c?.r || c.roomSerial!==m.serial) return;
    if(this.local) {
      const p=this.pending;
      if(m.id!==this.leader || m.part!==6 || p?.car!==c || p.serial!==m.serial) return;
      this.pending=null;
      if(performance.now()<=p.until && RoomPlay.available() && Game.playing() && RoomPlay.near(c.x,c.y,c.z,9)) p.done();
      return;
    }
    const player=Net.a.get(m.id);
    if(!player?.open) return;
    if(m.part<3) {
      Hit.car({kind:'car',q:c,part:['body','cabin','wheel'][m.part],remote:true},m.power);
      return;
    }
    if(m.part===4) { if(c.heldBy===m.id) c.heldBy=0; return; }
    if(Math.hypot(player.x-c.x,player.y-c.y,player.z-c.z)>9 || Steal.w?.car===c || c.fuse || c.v>7) return;
    if(m.part===3 && !c.heldBy) {
      c.heldBy=m.id; c.holdUntil=performance.now()+9000;
    } else if(m.part===5 && c.heldBy===m.id && performance.now()<=c.holdUntil) {
      // The owner removes the car once and grants only the winning player
      // permission to run the usual reward, escape and heat sequence.
      if(this.action(c,6,0,m.id)) this.hide(c);
    }
  }
};
{
  const cars=updateCars, hit=Hit.car, jack=Steal.jack;
  updateCars=function(dt,P,py) {
    if(RoomTraffic.local && RoomPlay.street()) return RoomTraffic.draw(dt);
    if(RoomTraffic.local) RoomTraffic.clear();
    return cars(dt,P,py);
  };
  Hit.car=function(h,dmg,d) {
    if(!h.q.remoteTraffic) return hit.call(this,h,dmg,d);
    RoomTraffic.action(h.q,h.part==='wheel'?2:h.part==='cabin'?1:0,dmg);
    Law.crime(Heat.n?0:1,'Shots fired');
  };
  Steal.jack=function(c) {
    if(c.heldBy || RoomTraffic.pending || !c.r) return;
    if(!c.remoteTraffic) return jack.call(this,c);
    if(!RoomTraffic.action(c,3)) return;
    jack.call(this,c);
    const w=this.w, {done,quit,bad}=w, serial=c.roomSerial;
    const release=()=>{ if(c.r && c.roomSerial===serial) RoomTraffic.action(c,4); };
    w.quit=()=>{ release(); quit(); };
    w.bad=()=>{ release(); return bad(); };
    w.done=()=>{
      c.hold=0;
      if(c.r && c.roomSerial===serial && RoomTraffic.action(c,5))
        RoomTraffic.pending={car:c,serial,done,until:performance.now()+1800};
    };
  };
}
