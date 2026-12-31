/* Feet and vehicle bodies use the same oriented footprints. Only the walking
   space sees a car as a floor, so neither traffic nor road physics climbs it. */
'use strict';
const Contact = {
  peers: null,
  runners: new Set(),
  flatbed: { w:1.14, L:3.61, H:2.3, top:v=>v< -1.45?2.3:.72 },
  cop: { w:1.02, L:2.4, H:1.45 }, swat: { w:1.25, L:3, H:2.45 }, tank: { w:1.8, L:3.35, H:2 },
  profile(k) { return k==='flatbed' || k==='cop' || k==='swat' || k==='tank' ? this[k] : Coachwork.shapes.get(k); },
  // The platform is asymmetric at many stations. Match the fixtures and
  // truncated ends in buildStation, in the platform's local coordinates.
  platform(q,S,street=false) {
    const [A,B] = platEnds(S.st), lim = PLAT.w-.32;
    const box = (x,z,w,d) => pushBox(q,.32,{x,z,w,d,c:1,s:0});
    for(let z=-26;z<=26;z+=6.5)
      if ((z<11 || z>20) && z<A-.4 && z>-B+.4) box(0,z,.15,.15);
    const air = ['sky','bullet'].includes(S.st.line.kind);
    if (!air) {
      for (const z of [-3.2,-16,-22.7,22.7]) if(z*1.05<A-.4 && z*1.05>-B+.4) box(0,z,.25,1);
      if (!S.st.under && !S.st.closed) for(const z of [-15.5,15.5])
        if(z*1.15<A-.4 && z*1.15>-B+.4) box(0,z,.05,2.5);
    }
    box(-1.2,-8.6,.75,.06);
    box(.9,-13.2,.26,.26);
    box(0,14.6,1.55,1.95);
    for(const p of S.ppl) box(p.position.x,p.position.z,.15,.15);
    if (!street) {
      q.x = clamp(q.x,-lim,lim);
      q.z = clamp(q.z,-B+.36,A-.36);
    }
  },
  stations(q,r,y,foot,floor) {
    let hit = false;
    for (const S of Sta.map.values()) {
      const p=S.grp.position, top=p.y+S.ph;
      if (Math.abs(p.x-q.x)>34 || Math.abs(p.z-q.z)>34 || y+1.8<top-.28 || y>top+3) continue;
      const c=Math.cos(S.grp.rotation.y), s=Math.sin(S.grp.rotation.y), [A,B]=platEnds(S.st);
      const u=(q.x-p.x)*c-(q.z-p.z)*s, v=(q.x-p.x)*s+(q.z-p.z)*c;
      if(Math.abs(u)>PLAT.w+r || v>A+r || v<-B-r) continue;
      if(floor) {
        if(y>=top-.2 && Math.abs(u)<=PLAT.w && v<=A && v>=-B) floor(top);
      } else if(y<top-.2) {
        const z=(A-B)*.5;
        if(pushBox(q,r,{x:p.x+s*z,z:p.z+c*z,w:PLAT.w,d:(A+B)*.5,c,s})) hit=true;
      } else if(foot) {
        const Q={x:u,z:v};
        this.platform(Q,S,true);
        if(Q.x!==u || Q.z!==v) {
          q.x=p.x+c*Q.x+s*Q.z; q.z=p.z-s*Q.x+c*Q.z; hit=true;
        }
      }
    }
    return hit;
  },
  // Match parkedMesh's tilt and height, including while the tile is waiting
  // for its near mesh. Shared vehicles and display cars bring their own pose.
  parked(q,r,o,floor) {
    const data=o.vehicle, p=data?.parked?.p;
    const y=p ? p[0] : data?.y ?? terr(o.x,o.z)+.04;
    return this.one(q,r,q.y,o,data?.k||'sedan',y,p?.[1]||data?.pitch,p?.[2]||data?.roll,floor);
  },
  one(q,r,y,o,k,base,pitch=0,roll=0,floor=null,carrier=null) {
    const shape=this.profile(k), H=shape?.H || (k==='bus'?3.4:1.15);
    const x=q.x-o.x, z=q.z-o.z, u=x*o.c-z*o.s, v=x*o.s+z*o.c;
    if(Math.abs(u)>o.w+r || Math.abs(v)>o.d+r) return false;
    const deck=base-v*Math.sin(pitch)+u*Math.sin(roll);
    // The fall integrator samples the floor first. Keep it visible even on
    // a long downward step so a fast landing can't pass through a roof.
    if(y+1.7<deck || !floor && y>deck+H+.65) return false;
    let height=shape?.top ? shape.top(v) : H;
    if(k==='flatbed' && carrier) {
      const bike=Coachwork.shapes.get(MOTORS.bandit.k);
      for(const b of carrier.m.userData.b) {
        if(b.visible && Math.abs(u-b.position.x)<bike.w && Math.abs(v-b.position.z)<bike.L)
          height=Math.max(height,b.position.y+bike.H);
      }
    }
    const top=deck+height*Math.cos(pitch)*Math.cos(roll);
    if(floor) {
      if(Math.abs(u)<o.w+.045 && Math.abs(v)<o.d+.045 && y>=top-.2) floor(top,carrier,o,u,v);
      return false;
    }
    if (y>=top-(q.walk?.2:0)) return false;
    if (q.walk && y>deck+.42 && Math.abs(u)<o.w && Math.abs(v)<o.d) {
      // A steep windshield or a truck cab stops a walk up from the hood.
      // Retain the last supported position until the next jump clears it.
      const P=Game.P, dx=P.x-o.x, dz=P.z-o.z;
      if (Math.abs(dx*o.c-dz*o.s)<o.w+.05 && Math.abs(dx*o.s+dz*o.c)<o.d+.05) {
        q.x=P.x; q.z=P.z; return true;
      }
    }
    return pushBox(q,r,o);
  },
  live(q,r,y,self,floor) {
    if (typeof SceneSpace !== 'undefined' && SceneSpace.at(q.x,q.z)) return false;
    let hit=false;
    const visit=(body,x,base,z,yaw,k,pitch=0,roll=0,w,L) => {
      if(Math.abs(q.x-x)>16+r || Math.abs(q.z-z)>16+r) return;
      const shape=this.profile(k);
      const o={x,z,c:Math.cos(yaw),s:Math.sin(yaw),w:w||shape?.w||.36,d:L||shape?.L||.94};
      if(this.one(q,r,y,o,k,base,pitch,roll,floor,body)) {
        hit=true;
        if(self && self===Game.veh && this.runners.has(body)) body.bump?.();
      }
    };
    for(const c of Cars.a) if(c.r && c.f>.05) visit(c,c.x,c.y+.05,c.z,c.a+Math.PI,c.k,c.pitch);
    for(const c of typeof Posse==='undefined'?Heat.cops:[...Heat.cops,...Posse.cars]) visit(c,c.x,c.y+.05,c.z,c.a+Math.PI,c.swat?'swat':'sedan',c.m.rotation.x);
    if(typeof Tank!=='undefined' && Tank.e) visit(Tank.e,Tank.e.x,Tank.e.y,Tank.e.z,Tank.e.a+Math.PI,'tank',-(Tank.e.pitch||0));
    for(const c of this.runners) {
      const {position:p,rotation:a}=c.m;
      visit(c,p.x,p.y,p.z,a.y,c.vehicle,a.x,a.z);
    }
    const train=T=>{
      if(!T || T===self?.T) return;
      const D=dim(T.line);
      for (const car of T.cars) {
        const {position:p,rotation:a}=car.root;
        visit(car,p.x,p.y-D.fl,p.z,a.y,'bus',a.x,0,1.42,D.L/2);
      }
    };
    for(const h of Hail.a) train(h.T);
    for(const svc of Game.svc) train(svc.T);
    train(Game.leaving);
    for(const b of Phys.a) if(b.wreck) visit(b,b.x,b.y,b.z,b.ry,b.wreck,0,0,b.width,b.length);
    // The 1:1 city's own trolleys and trains, for vehicles only: people board them through the doors.
    if(self && typeof Bump!=='undefined') for(const o of Bump.rails()) visit(o.q,o.x,o.y,o.z,o.a+Math.PI,'bus',0,0,o.w,o.L);
    this.peers?.(visit);
    return this.stations(q,r,y,q.walk,floor) || hit;
  },
  floor(x,z,y,space) {
    let high=groundY(x,z,y), standing=null;
    if(typeof SceneSpace !== 'undefined' && SceneSpace.at(x,z)) return high;
    const q={x,y,z};
    const offer=(top,carrier,o,u,v)=>{
      if(top<high) return;
      high=top;
      standing=carrier ? {carrier,x,z,u,v} : null;
    };
    for(const o of Wreck.near(x,z,.06)) if(o.vehicle || o.tag==='jam') this.parked(q,.06,o,offer);
    this.live(q,.06,y,null,offer);
    if(space) space.standing=standing;
    return high;
  },
  carry(q,space) {
    const prev=space.standing, P=Game.P;
    if(!prev || P.vy || Math.hypot(prev.x-P.x,prev.z-P.z)>.12) return;
    this.live(q,3,P.y,null,(top,carrier,o)=>{
      if(carrier!==prev.carrier) return;
      const dx=o.x+prev.u*o.c+prev.v*o.s-P.x, dz=o.z-prev.u*o.s+prev.v*o.c-P.z;
      if(Math.hypot(dx,dz)<2.5) { q.x+=dx; q.z+=dz; }
    });
  }
};
{
  const street = Game.streetSpace;
  Game.streetSpace = function() {
    const space=street.call(this), collide=space.collide;
    space.collide=q=>{q.walk=true; Contact.carry(q,space); collide(q);};
    space.fy=(x,z)=>Contact.floor(x,z,this.P.y,space);
    // The normal hop stays unchanged indoors. A higher street jump clears
    // rail platforms and most hoods, then the driver can jump to the roof.
    space.jump=()=>Under()?4.7:5.9;
    return space;
  };
}

// The jam generator jitters the batch's cars, then creates approximate boxes.
// Keep the rendered poses long enough to fit the colliders to the actual cars.
if (typeof Jam !== 'undefined') {
  const stream = Jam.stream, build = Batch.prototype.build;
  let layouts;
  Batch.prototype.build = function(parent) {
    const result = build.call(this,parent);
    if (layouts && this.c.length) layouts.set(parent,this.c);
    return result;
  };
  Jam.stream = function(P) {
    layouts = new Map();
    try {
      stream.call(this,P);
      for (const j of JAMS) {
        const G = j.G, rows = layouts.get(G);
        if (!rows || !G.parent) continue;
        j.o.forEach(rmCol);
        j.o = rows.map(row => {
          // seatOn tilts the entire batch. Transform each car's true local
          // position and yaw so even the ends on a hill meet the visible body.
          const p = V3(row[0],row[1],row[2]).applyQuaternion(G.quaternion).add(G.position);
          const a = new T3.Euler(row[8], row[6], row[9], 'YXZ');
          a.setFromQuaternion(new T3.Quaternion().setFromEuler(a).premultiply(G.quaternion), 'YXZ');
          return addVehicleCol(p.x, p.y, p.z, a.y, row.model, 'jam', a.x, a.z);
        });
      }
    } finally { layouts = null; }
  };
}
