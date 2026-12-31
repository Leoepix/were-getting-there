'use strict';
// Local grid keeps the signal query independent of the size of the city.
// OSM gives locations, not timing plans. Opposing approaches share a phase.
const StreetLights={
  grid:new Map(), next:0, green:11, amber:3, cycle:30, joined:15,
  // Mapped signals often mark each approach. One junction has one light.
  load(){
    const put=J=>{
      const k=Math.floor(J.x/32)*8192+Math.floor(J.z/32);
      if(!this.grid.has(k))this.grid.set(k,[]);
      this.grid.get(k).push(J);
    };
    const raw=new Map(), cell=(x,z)=>Math.floor(x/9)*8192+Math.floor(z/9), all=[];
    for(const [x,z] of SIGNALS){
      let J=null;
      const i=Math.floor(x/9),j=Math.floor(z/9);
      for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
        for(const q of raw.get(a*8192+b)||[])if(!J&&Math.hypot(q.a[0][0]-x,q.a[0][1]-z)<9)J=q;
      if(J)J.a.push([x,z]);
      else{
        J={a:[[x,z]]};all.push(J);
        const k=cell(x,z);
        if(!raw.has(k))raw.set(k,[]);
        raw.get(k).push(J);
      }
    }
    const mid=J=>{
      J.x=J.a.reduce((s,q)=>s+q[0],0)/J.a.length;
      J.z=J.a.reduce((s,q)=>s+q[1],0)/J.a.length;
      J.spread=Math.max(...J.a.map(q=>Math.hypot(q[0]-J.x,q[1]-J.z)));
      return J;
    };
    // A divided street, or two streets meeting at a slant, is one place to a
    // driver. So are two crossings with no room to wait between them. Each such
    // place has one light: first by distance, then by the width of its roads.
    const join=(list,reach,most,close)=>{
      const near=new Map(),pairs=[];
      list.forEach((J,n)=>{
        const k=Math.floor(J.x/32)*8192+Math.floor(J.z/32);
        J.n=n;
        if(!near.has(k))near.set(k,[]);
        near.get(k).push(J);
      });
      for(const J of list){
        const i=Math.floor(J.x/32),j=Math.floor(J.z/32);
        for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)for(const K of near.get(a*8192+b)||[]){
          const d=Math.hypot(J.x-K.x,J.z-K.z);
          if(K.n>J.n&&d<reach&&close(J,K,d))pairs.push([d,J,K]);
        }
      }
      pairs.sort((a,b)=>a[0]-b[0]);
      const into=J=>{while(J.up)J=J.up;return J;};
      for(const [,p,q] of pairs){
        const J=into(p),K=into(q);
        if(J===K)continue;
        const one=mid({a:[...J.a,...K.a]});
        if(one.spread>most)continue;
        Object.assign(J,one);K.up=J;
      }
      return list.filter(J=>!J.up);
    };
    all.forEach(mid);
    let left=join(all,this.joined,13,()=>true);
    for(const J of left){J.m=J.a;this.size(J);}
    left=join(left,46,22,(J,K)=>this.gap(J,K).d<7);
    for(const J of left){J.m=J.a;delete J.a;this.size(J);put(J);}
    // Settle the phases now. A light must not change its mind in play.
    for(const J of left)this.fit(J);
  },
  nearby(x,z,visit,R=32){
    if(!this.grid.size)this.load();
    for(let a=Math.floor((x-R)/32);a<=Math.floor((x+R)/32);a++)for(let b=Math.floor((z-R)/32);b<=Math.floor((z+R)/32);b++)
      for(const s of this.grid.get(a*8192+b)||[])visit(s);
  },
  at(x,z,R){
    let best=null,d=R;
    this.nearby(x,z,J=>{for(const q of J.m){const e=Math.hypot(q[0]-x,q[1]-z);if(e<d){d=e;best=J;}}},R+14);
    return best;
  },
  // How far ahead the first part of a junction is that a street in this
  // direction goes through. Behind us counts too: then we are in it already.
  first(J,x,z,u,v,wide){
    let best=Infinity;
    for(const q of J.m){
      const dx=q[0]-x,dz=q[1]-z;
      if(Math.abs(dx*v-dz*u)<wide)best=Math.min(best,dx*u+dz*v);
    }
    return best;
  },
  // The larger street sets which way is "first", so a crooked crossing never
  // shows green to both roads. Half the box is the wider road plus its crosswalk.
  size(J){
    J.ax=0;J.w=2;J.road=null;
    if(typeof Knit==='undefined')return;
    let best=null,w=2;
    const see=(r,d,s)=>{
      if(r.gone||!r.c||r.kind==='walk')return;
      w=Math.max(w,r.w);
      const k=r.kind?20:r.c;
      if(!best||k<best.k)best={k,a:r.ang(s),r};
    };
    Knit.near(-1,J.x,J.z,4+J.spread,see);District.neighbors(J.x,J.z,4+J.spread,see);
    if(best){J.ax=best.a;J.road=best.r;}
    J.w=w;
  },
  // The room between two lights' stop lines, and the way from one to the other.
  gap(J,K){
    let d=1e9,a=0;
    for(const p of J.m)for(const q of K.m){
      const e=Math.hypot(p[0]-q[0],p[1]-q[1]);
      if(e<d){d=e;a=Math.atan2(q[0]-p[0],q[1]-p[1]);}
    }
    return {d:d-J.w-K.w-3.8,a};
  },
  fit(J){
    if(J.r)return J;
    if(typeof Knit==='undefined'){J.ax=0;J.r=5;return J;}
    J.r=J.spread+J.w+1.9;
    // Corners with less than a car's length between them change together.
    if(J.road)this.nearby(J.x,J.z,K=>{
      if(K===J||!K.road)return;
      const g=this.gap(J,K);
      if(g.d<9)this.tie(J,K,g.a);
    },52);
    return J;
  },
  clock(a,t,J){
    const ax=J?this.fit(J).ax:0;
    let g=J;while(g?.tied)g=g.tied; // off: where adaptive-lights.js has moved this light, with those tied to it
    return ((typeof Net!=='undefined'&&Net.time?Net.time(t):t)+(g?.off||0)+((Math.cos(2*(a-ax))>=0)===!J?.flip?0:this.cycle/2))%this.cycle;
  },
  // Two lights with no room to stop between them, on a street running along a,
  // turn green together. False: each is already tied to another.
  tie(J,K,a){
    const group=q=>{while(q.tied)q=q.tied;return q;};
    this.fit(J);this.fit(K); // each may tie others, so before the groups are read
    const p=group(J),q=group(K);
    if(p!==q){
      if(this.clock(a,0,J)!==this.clock(a,0,K)){
        for(const o of q.with||[q])o.flip=!o.flip;
      }
      (p.with||=[p]).push(...(q.with||[q]));
      q.tied=p;
    }
    return this.clock(a,0,J)===this.clock(a,0,K);
  },
  // 0 green, 1 amber, 2 red. Every light is red for a moment between phases.
  state(a,t=U.time.value,J){const k=this.clock(a,t,J);return k<this.green?0:k<this.green+this.amber?1:2;},
  left(a,t,J){return this.cycle-this.clock(a,t,J);},
  red(a,t=U.time.value,J){return this.state(a,t,J)===2;},
  ahead(x,z,y,a,length){
    if(Math.abs(terr(x,z)-y)>2.5)return Infinity;
    const u=Math.sin(a),v=Math.cos(a);
    let best=Infinity;
    this.nearby(x,z,s=>{
      const d=this.first(s,x,z,u,v,4.4+Math.min(4,s.spread))-length;
      if(d>0 && d<26 && this.red(a,U.time.value,s))best=Math.min(best,d);
    },40);
    return best;
  },
  // How far a bus may still roll. A nose already over the line carries on, so
  // it never waits in the middle of a crossing.
  room(T){
    const r=T.car.root,p=r.position,a=r.rotation.y+Math.PI,u=Math.sin(a),v=Math.cos(a),L=dim(T.line).L/2;
    if(Math.abs(terr(p.x,p.z)-(p.y-dim(T.line).fl))>2.5)return Infinity;
    let best=Infinity;
    this.nearby(p.x,p.z,J=>{
      this.fit(J);
      const line=this.first(J,p.x,p.z,u,v,4.4+Math.min(4,J.spread))-L-J.w-1.9;
      if(line<-.4||line>26)return;
      const s=this.state(a,U.time.value,J);
      if(s===2||s===1&&line>T.v*T.v/7)best=Math.min(best,line);
    },40);
    return best;
  },
  stop(T,by){
    const room=this.room(T);
    if(room===Infinity)return false;
    T.v=Math.min(T.v,Math.sqrt(Math.max(0,7*(room-.2))));
    return room<=.3+Math.abs(by);
  },
  driver(v,p){
    const a=v.h+Math.PI, u=Math.sin(a),w=Math.cos(a);
    const x=p.x+u*v.L,z=p.z+w*v.L;
    const last=v.lastNose;
    v.lastNose={x,z};
    if(!last||v.v<=0||v.red||Math.abs(p.y-terr(x,z))>2.5)return;
    this.nearby(x,z,s=>{
      const wide=4.4+Math.min(4,s.spread);
      if(this.first(s,last.x,last.z,u,w,wide)>0 && this.first(s,x,z,u,w,wide)<=0 && Math.hypot(x-last.x,z-last.z)<4 && !v.red && this.red(a,U.time.value,s)){
        v.red=true; UI.toast('Red light','25% off your pay at the next stop.',2);
      }
    });
  },
  // One signal for each way traffic arrives, on the far corner and off the
  // road. A side nobody can drive in from has none.
  heads(J){
    if(J.h)return J.h;
    this.fit(J);
    J.h=[];
    const road=J.road;
    if(!road)return J.h;
    const arrives=yaw=>{
      const u=Math.sin(yaw),v=Math.cos(yaw);
      let found=false;
      const see=(r,d,s)=>{
        if(found||r.gone||!r.c||r.kind==='walk'||r.kind==='alley'||d>r.w+1)return;
        const c=Math.cos(r.ang(s)-yaw),way=oneWay(r);
        if(Math.abs(c)>.7&&(!way||way*c>0))found=true;
      };
      for(const q of J.m)for(const back of [J.w+4,J.w+8]){
        const x=q[0]-u*back,z=q[1]-v*back;
        Knit.near(-1,x,z,6,see);
        if(!found)District.neighbors(x,z,6,see);
        if(found)return true;
      }
      return false;
    };
    for(let j=0;j<4;j++){
      const yaw=J.ax+j*Math.PI/2,u=Math.sin(yaw),v=Math.cos(yaw);
      if(!arrives(yaw))continue;
      const far=Math.max(...J.m.map(q=>(q[0]-J.x)*u+(q[1]-J.z)*v))+J.w+1.3;
      const wide=Math.max(...J.m.map(q=>(q[1]-J.z)*u-(q[0]-J.x)*v))+(j%2?J.w:road.w)+.5;
      for(let e=0;e<9;e+=.75){
        const x=J.x+u*far-v*(wide+e),z=J.z+v*far+u*(wide+e),y=terr(x,z);
        if(onRoadway(x,z,y,.15))continue;
        J.h.push({x,y,z,yaw});
        break;
      }
    }
    return J.h;
  },
  draw(p,dt){
    if((this.next-=dt)>0)return;
    this.next=.2;
    if(!this.poles){
      const g=new GB();
      g.box(0,2.4,0,.12,4.8,.12,'#52575b');g.box(0,5,0,.55,1.62,.37,'#202427'); // clear of the street sign
      // A hood over each lens, and the two dark ones showing.
      for(const [y,c] of [[5.5,'#4a1713'],[5,'#4a3a10'],[4.5,'#12402a']]){g.box(0,y+.215,-.27,.42,.04,.2,'#202427');g.box(0,y,-.19,.32,.3,.02,c);}
      this.poles=new T3.InstancedMesh(g.geo(),MAT.vc,200);
      this.lamps=new T3.InstancedMesh(new T3.SphereGeometry(.18,14,10).scale(1,1,.5),new T3.MeshBasicMaterial(),200);
      this.lamps.frustumCulled=this.poles.frustumCulled=false;
      W.city.add(this.poles,this.lamps);
      this.poles.visible=this.lamps.visible=!Live.on; // the 1:1 city has its own signals, which show these lights (street-details.js)
    }
    const m=new T3.Matrix4(),color=new T3.Color();
    let n=0;
    this.nearby(p.x,p.z,J=>{
      if(n>196 || Math.hypot(J.x-p.x,J.z-p.z)>85)return;
      for(const h of this.heads(J)){
        const s=this.state(h.yaw,U.time.value,J);
        // The lamp faces the traffic that has to obey it.
        this.poles.setMatrixAt(n,m.makeRotationY(h.yaw).setPosition(h.x,h.y,h.z));
        this.lamps.setMatrixAt(n,m.setPosition(h.x-Math.sin(h.yaw)*.19,h.y+[4.5,5,5.5][s],h.z-Math.cos(h.yaw)*.19));
        this.lamps.setColorAt(n++,color.setHex([0x36ff89,0xffd000,0xff2418][s]));
      }
    },85);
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
  if(typeof BusForce!=='undefined')for(const R of BusForce.runs)if(test(R.T))return true;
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
  return Around.visit(x,z,6,c=>c.f>.1 && inside(c,c.a,1,2.25+(c.L6||0)));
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

// Everyone who gets on, gets off, or goes through a door. A trip is a list of
// points to walk to. `fixed` points are inside a bus, a doorway or a staircase.
const Transfers={
  stops:new Map(),scan:0,shopClock:4,stairClock:2,last:null,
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
  spawn(start,side,trip,look){
    if(!side || RoomCrowd.roster.size)return;
    const free=p=>!p.r&&!p.rag&&!(Net.id&&p.k>=12);
    const p=look!==undefined&&Peds.a.find(p=>p.v===look&&free(p))||Peds.a.find(free);
    if(!p)return;
    Object.assign(p,{r:side.r,s:side.s,sd:side.sd,o:side.o,x:start.x,z:start.z,y:start.y??terr(start.x,start.z),a:0,age:0,
      spawnId:(p.spawnId||0)+1,joining:false,cross:null,go:0,bl:0,d:Math.random()<.5?-1:1,sp:rnd(1.15,1.7),
      hp:undefined,f:1,st:0,fl:0,ck:0,xg:0,gv:0,out:0,trip,alighted:trip.end==='join'});
    return p;
  },
  key:(line,st,dir)=>line.id+':'+st.i+':'+(dir>0?1:-1),
  crowd(key){return Peds.a.filter(p=>p.r&&!p.rag&&p.trip?.key===key&&(p.trip.waiting||p.trip.sit));},
  // null: nobody has been placed here, so the timetable's estimate stands.
  waitingFor(line,st,dir){
    const key=this.key(line,st,dir),stop=this.stops.get(key);
    return stop?Math.min(stop.want,this.crowd(key).length+stop.short):null;
  },
  /* Whoever stands at a stop with a free seat takes it, and stays there until the bus is in. Out of sight they simply sit. */
  seats(P){
    const free=[];
    for(const G of Near.m.values())for(const s of G.userData.seats||[])
      if(!(s.p&&s.p.r&&!s.p.rag&&s.p.trip?.sit===s)&&Math.hypot(s.x-P.x,s.z-P.z)<90)free.push(s);
    if(!free.length)return;
    for(const p of Peds.a){
      const t=p.trip;
      if(!p.r||p.rag||!t?.waiting||t.sit||p.out)continue;
      let best=null,near=9;
      for(const s of free){const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<near&&Math.abs(s.y-p.y)<1.2){near=d;best=s;}}
      if(!best)continue;
      free.splice(free.indexOf(best),1);best.p=p;
      if(!inView(p.x,p.z,3)&&!inView(best.x,best.z,3)){
        Object.assign(p,{x:best.x,z:best.z,y:best.y,a:best.a});
        p.trip={key:t.key,waiting:true,face:best.a,sit:best};
      }else p.trip={key:t.key,path:[this.front(best),{x:best.x,z:best.z,y:best.y,fixed:true}],end:'wait',face:best.a,sit:best,age:0};
    }
  },
  front(s){return {x:s.x+Math.sin(s.a)*.62,z:s.z+Math.cos(s.a)*.62};},
  // A free place to stand along the kerb by the pole.
  place(side,j){
    const u=side.s+(j%2?1:-1)*Math.ceil(j/2)*.8;
    if(u<.5 || u>side.r.len-.5)return null;
    const o=side.o+(j%3)*.42,q=side.r.pos(u,side.sd*(side.r.w+o));
    if(solidAt(q.x,q.z,.3)||isWater(q.x,q.z)||
       Peds.a.some(p=>p.r&&Math.hypot((p.trip?.path?.at(-1)||p).x-q.x,(p.trip?.path?.at(-1)||p).z-q.z)<.6))return null;
    const cross=walkRoad(q.x,q.z,side.r.i);
    if(cross && cross.d<cross.r.w+.2)return null;
    return {x:q.x,z:q.z,s:u,o,a:side.r.ang(u)-side.sd*Math.PI/2};
  },
  /* People stand at a stop before the player can see it, and go when the player leaves. */
  load(P){
    const jumped=!this.last||Math.hypot(P.x-this.last.x,P.z-this.last.z)>45;
    this.last={x:P.x,z:P.z};
    const near=new Set(), cap=Math.round((Net.id?30:110)*Traffic.scale());
    let total=Peds.a.reduce((n,p)=>n+(p.r&&p.trip?.key?1:0),0);
    for(const st of nearbyStops(P.x,P.z,92,'curb'))for(const dir of [1,-1]){
      if(!st.line.st[st.i+dir]||!['bus','tless'].includes(st.line.kind))continue;
      const pole=Hail.pole(st,dir),d=Math.hypot(pole.x-P.x,pole.z-P.z);
      if(d>92)continue;
      const key=this.key(st.line,st,dir);
      near.add(key);
      let stop=this.stops.get(key);
      if(!stop){
        const side=this.sidewalk(pole);
        if(!side)continue;
        this.stops.set(key,stop={side,key,want:Math.min(9,Flow.boarding(st.line,st,dir)),t:0,short:0});
        if(jumped||d>46||!inView(pole.x,pole.z,4)){
          for(let j=0,n=0;j<34&&n<stop.want&&total<cap;j++){
            const q=this.place(side,j);
            if(q&&this.spawn(q,{...side,s:q.s,o:q.o},{key,waiting:true,face:q.a})){n++;total++;}
          }
          // With fewer people about, the ones who aren't shown still ride and pay.
          stop.short=Math.min(Traffic.density()<1?9:3,stop.want-this.crowd(key).length);
          continue;
        }
      }
      // Later arrivals walk up along the pavement.
      if((stop.t-=.5)>0||total>=cap||this.crowd(key).length>=stop.want)continue;
      stop.t=rnd(3,9);
      const side=stop.side,walker=Peds.a.find(p=>p.r===side.r&&p.sd===side.sd&&!p.trip&&!p.rag&&!p.out&&!p.joining&&!p.st&&Math.abs(p.s-side.s)<24);
      if(!walker)continue;
      for(let j=0;j<20;j++){
        const q=this.place(side,j);
        if(!q)continue;
        walker.trip={key,path:[q],end:'wait',face:q.a,age:0};
        walker.s=q.s;walker.o=q.o;total++;
        break;
      }
    }
    for(const key of this.stops.keys())if(!near.has(key))this.stops.delete(key);
  },
  /* Riders who leave stand up, use the rear door and walk off. Then the queue gets on at the front, and each takes a seat. */
  bus(T,st,added,leaving){
    const drop=()=>leaving.forEach(r=>disposeTree(r.m));
    if(RoomCrowd.roster.size||!T.grp.parent)return drop();
    const D=dim(T.line),root=T.car.root;
    root.updateWorldMatrix(true,true);
    const at=(x,z)=>root.localToWorld(V3(x,0,z)), aboard=(x,z)=>Object.assign(at(x,z),{fixed:true});
    const front=Math.min(...D.doors),rear=Math.max(...D.doors),x=T.side<0?-1:1;
    const out=this.sidewalk(at(x*3.1,rear)),entry=this.sidewalk(at(x*3.1,front));
    const ground=(q,o={})=>({x:q.x,z:q.z,...o});
    const gap=n=>Math.min(.55,5.5/Math.max(1,n));
    leaving.forEach((r,i)=>{
      const z=r.m.position.z,delay=.5+i*gap(leaving.length);
      if(!out)return disposeTree(r.m);
      const u=clamp(out.s+(i%2?1:-1)*Math.ceil(i/2)*.8,0,out.r.len),k=out.r.pos(u,out.sd*(out.r.w+out.o+(i%3)*.25));
      const curb=solidAt(k.x,k.z,.25)||isWater(k.x,k.z)?out.q:k;
      const p=this.spawn(at(r.slot*.55,z),{...out,s:u},{T,delay,rider:r,end:'join',age:0,speed:1.9,
        path:[aboard(0,z),aboard(0,rear),aboard(x*1.42,rear),ground(at(x*2.2,rear),{fixed:true}),ground(curb)]},r.look);
      if(!p)return disposeTree(r.m);
      p.f=0;p.a=root.rotation.y;
    });
    const key=this.key(T.line,st,T.dir),queue=this.crowd(key).sort((a,b)=>{
      const q=at(x*1.6,front);
      return Math.hypot(a.x-q.x,a.z-q.z)-Math.hypot(b.x-q.x,b.z-q.z);
    });
    const stop=this.stops.get(key);
    if(stop){stop.t=rnd(5,14);stop.short=0;}
    added.forEach((r,i)=>{
      const p=queue.shift();
      const door=at(x*1.42,front);
      // Too far off to walk over while the doors are open: take the seat at once.
      if(!p||!entry||r.look===undefined||Math.hypot(p.x-door.x,p.z-door.z)>16)return;
      dressRider(r,p.v);r.m.visible=false;
      const z=r.m.position.z,up=p.trip.sit&&p.trip.waiting?[{...this.front(p.trip.sit),fixed:true}]:[];
      p.trip={T,delay:.4+i*gap(added.length),rider:r,end:'seat',age:0,speed:2.3,path:[...up,ground(at(x*2.3,front)),aboard(x*1.42,front),
        aboard(0,front),aboard(0,z),aboard(r.slot*.6,z)]};
    });
  },
  finish(p){
    const t=p.trip;
    p.trip=null;
    if(t.end==='seat'){if(t.rider)t.rider.m.visible=true;hidePed(p);}
    else if(t.end==='hide')hidePed(p);
    else if(t.end==='wait')p.trip={key:t.key,waiting:true,face:t.face,...(t.sit&&{sit:t.sit})};
    else p.joining=true;
  },
  move(p,dt){
    const t=p.trip,P=Game.mode==='platform'||Game.mode==='train'?EYE.p:Game.P;
    if(p.fl>0&&!t.T){p.trip=null;return false;}
    if(!t.T&&Math.hypot(p.x-P.x,p.z-P.z)>96){hidePed(p);return true;}
    if(t.waiting){
      if(t.sit){
        // The seat went with the street, or somebody broke it.
        if(t.sit.p!==p)t.sit=null;
        else Object.assign(p,{x:t.sit.x,z:t.sit.z,y:t.sit.y});
      }
      p.age+=dt;p.gv=0;p.a+=clamp(angDiff(p.a,t.face+(t.sit?.4:1)*.35*Math.sin(p.ph+U.time.value*.13)),-2*dt,2*dt);
      drawStreetPed(p);return true;
    }
    // The bus has gone: people inside went with it.
    if(t.T && (!t.T.grp.parent || Math.abs(t.T===Game.veh?.T?Game.veh.v:t.T.v)>1)){
      const inside=t.path[0]?.fixed;
      if(t.end==='seat'){this.finish(p);return true;}
      if(t.rider&&!t.up)disposeTree(t.rider.m);
      if(inside){hidePed(p);return true;}
      t.T=null;
    }
    t.age+=dt;
    if(t.age<(t.delay||0)){if(p.f>0)drawStreetPed(p);return true;}
    if(t.end==='join'&&t.rider&&!t.up){t.up=1;disposeTree(t.rider.m);}
    p.f=t.fade?clamp(p.f-dt*3):1;
    const q=t.path[0],dist=Math.hypot(q.x-p.x,q.z-p.z);
    if(dist<.14||t.age-(t.delay||0)>30){
      t.path.shift();t.stuck=0;
      if(!t.path.length||t.age-(t.delay||0)>30)this.finish(p);
      if(p.r)drawStreetPed(p);
      return true;
    }
    if(q.last)t.fade=1;
    const speed=t.speed||1.45,step=Math.min(dist,speed*dt);
    const to=q.fixed||t.stuck>1.2?q:clearWalk(p,q,step,t.T);
    const dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz);
    if(d>.01){
      const k=Math.min(1,step/d);
      p.x+=dx*k;p.z+=dz*k;
      p.a+=clamp(angDiff(p.a,Math.atan2(dx,dz)),-9*dt,9*dt);
    }
    // Held up by furniture or another car: after a moment, walk straight on.
    t.stuck=d<.01||to!==q&&dist>=(t.best??1e9)-.01?(t.stuck||0)+dt:t.stuck>1.2?t.stuck:0;
    t.best=Math.min(t.best??1e9,dist);
    if(dist<step*2)t.best=1e9;
    p.gv=damp(p.gv||0,d>.01?speed/1.45:0,8,dt);
    const y=q.y!==undefined&&q.fixed?p.y+(q.y-p.y)*Math.min(1,step/Math.max(step,dist)):damp(p.y,groundY(p.x,p.z,p.y+.3),9,dt);
    p.y=y;
    drawStreetPed(p);return true;
  },
  // Shop doors within reach: the places you can enter, and every ordinary shopfront.
  doors(P){
    const list=[];
    for(const p of PLACES)if(p.h?.pos&&p.B?.door&&p.dist<60)list.push({out:p.h.pos});
    const i=Math.floor(P.x/TILE),j=Math.floor(P.z/TILE);
    const tiles=typeof Live!=='undefined'&&Live.on?LiveLots.near(P,62):[0,1,2,3,4,5,6,7,8].map(k=>Tiles.get(tkey(i-1+(k/3|0),j-1+k%3)));
    for(const T of tiles)for(const L of T?.lots||[]){
      if(L.st!==1||L.gone||Math.abs(L.x-P.x)>62||Math.abs(L.z-P.z)>62)continue;
      const f=L.d/2,u=Math.sin(L.ry),v=Math.cos(L.ry);
      list.push({out:{x:L.x+u*(f+.55),z:L.z+v*(f+.55)},in:{x:L.x+u*(f-.55),z:L.z+v*(f-.55),fixed:true,last:true}});
    }
    return list;
  },
  // Out of sight down (or up) a station staircase, and back again.
  stairs(e){
    const l=e.st.line,s=Math.sin(e.ry),c=Math.cos(e.ry),y=groundY(e.x,e.z),rise=l.y(e.st.s)-y;
    if(l.kind==='sky'||l.kind==='bullet'||e.st.closed)return null;
    const at=(z,h)=>({x:e.x+s*z,z:e.z+c*z,y:y+h,fixed:true});
    const mouth={x:e.x-s*1.4,z:e.z-c*1.4};
    if(!e.st.under&&rise>3)return {mouth,path:[at(-.3,.1),at(1.2,.35),{...at(6.9,rise),last:true}]};
    if(e.st.under||rise<=-2)return {mouth,path:[at(-.3,.05),at(.3,-.15),{...at(3.2,-2.3)}]};
    return null;
  },
  visit(out,path,side,going){
    if(!side||Math.hypot(side.q.x-out.x,side.q.z-out.z)>10)return;
    if(going){
      const p=Peds.a.find(p=>p.r&&!p.rag&&!p.trip&&!p.out&&!p.joining&&!(p.fl>0)&&p.f>.9&&Math.abs(p.y-(path[0].y??p.y))<2&&Math.hypot(p.x-out.x,p.z-out.z)<9);
      if(p){p.st=0;p.trip={path:[{x:out.x,z:out.z},...path],end:'hide',age:0};}
      return;
    }
    const back=path.slice().reverse().map(q=>({...q,last:false})),start=back.shift();
    const p=this.spawn(start,side,{path:[...back,{x:out.x,z:out.z,fixed:true},{x:side.q.x,z:side.q.z}],end:'join',age:0});
    if(p)p.y=start.y??groundY(out.x,out.z);
  },
  /* ---- station platforms: figures in the station's own space, z along the tracks, the stairs at z 14.6 ---- */
  figure(S,path,wait){
    const v=Math.floor(Math.random()*Peds.v);
    const g=fuse(personParts(Peds.w[v],1),{limb:1,shared:false}),ph=new T3.InstancedBufferAttribute(new Float32Array([Math.random()*6,0,1]),3);
    g.setAttribute('aPh',ph);
    const m=new T3.InstancedMesh(g,MAT.walk,1);
    m.setMatrixAt(0,new T3.Matrix4());m.frustumCulled=false;m.scale.setScalar(Peds.w[v].h);
    S.grp.add(m);
    const q={m,ph,path,wait};
    const a=path.shift();
    m.position.set(a.x,a.y??S.ph,a.z);
    if(wait)m.rotation.y=wait*Math.PI/2;
    (S.walk||=[]).push(q);
    return q;
  },
  // From the lane beside the tracks to the stairs, or the other way.
  way(S,x,z,leave){
    const up=S.st.under,lane=Math.sign(x||1)*2.75,h=S.ph;
    const flight=[{x:0,z:16.2,y:h+(up?3.3:-1.5)},{x:0,z:12.9,y:h},{x:0,z:12.2},{x:lane,z:z>12?12.6:12},{x:lane,z},{x,z}];
    return leave?flight.reverse():flight;
  },
  platform(S,dt){
    const [A,B]=platEnds(S.st),spot=()=>({x:pick([-1,1])*rnd(1.9,2.25),z:rnd(Math.max(-B+2,-20),Math.min(10.5,A-2))});
    if(!S.walk){
      S.walk=[];S.more=2;
      if(!S.st.closed)for(let i=0;i<7;i++){const q=spot();this.figure(S,[q],Math.sign(q.x));}
    }
    if((S.more-=dt)<0&&!S.st.closed){
      S.more=rnd(1.4,3.6);
      if(S.walk.filter(q=>q.wait).length<7){const q=spot();this.figure(S,this.way(S,q.x,q.z,false),Math.sign(q.x));}
    }
    S.walk=S.walk.filter(q=>{
      if((q.delay||0)>0){q.delay-=dt;return true;}
      const p=q.m.position,to=q.path[0];
      if(!to){
        q.ph.array[1]=damp(q.ph.array[1],0,9,dt);q.ph.needsUpdate=true;
        if(q.wait){q.m.rotation.y+=angDiff(q.m.rotation.y,q.wait*Math.PI/2)*Math.min(1,dt*4);return true;}
        disposeTree(q.m);return false;
      }
      q.m.visible=true;
      const dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz),step=Math.min(d,1.75*dt);
      if(d<.06)q.path.shift();
      else{
        p.x+=dx/d*step;p.z+=dz/d*step;p.y+=((to.y??S.ph)-p.y)*step/d;
        q.m.rotation.y+=clamp(angDiff(q.m.rotation.y,Math.atan2(dx,dz)),-8*dt,8*dt);
      }
      q.ph.array[1]=damp(q.ph.array[1],1.2,8,dt);q.ph.needsUpdate=true;
      return true;
    });
  },
  rail(T){
    const st=T===Game.T?T.at:Game.st,S=Sta.map.get(st);
    if(!T.line || T.line.street || !S)return;
    this.platform(S,0);
    S.grp.updateWorldMatrix(true,false);
    const [A,B]=platEnds(st),doors=[];
    for(const car of T.cars)for(const z of dim(T.line).doors){
      car.root.updateWorldMatrix(true,false);
      const q=S.grp.worldToLocal(car.root.localToWorld(V3((T.side||-1)*1.1,0,z)));
      if(q.z<A-1&&q.z>-B+1)doors.push(q);
    }
    if(!doors.length)return;
    const side=Math.sign(doors[0].x);
    S.walk.filter(q=>q.wait===side&&!q.path.length).forEach((q,i)=>{
      const d=doors.reduce((a,b)=>Math.abs(a.z-q.m.position.z)<Math.abs(b.z-q.m.position.z)?a:b);
      q.wait=0;q.delay=1.6+i*.3;q.path=[{x:side*2.6,z:d.z},{x:d.x,z:d.z}];
    });
    shuffle(doors.slice()).slice(0,6).forEach((d,i)=>{
      const q=this.figure(S,[{x:d.x,z:d.z},...this.way(S,side*2.6,d.z,true)],0);
      q.delay=.7+i*.35;q.m.visible=false;
    });
  },
  tick(dt){
    const mode=Game.mode;
    if((this.scan-=dt)<0){
      this.scan=.5;
      if((mode==='street'||mode==='train'&&Game.T?.line.street)&&!RoomCrowd.roster.size&&!W.deep){const at=mode==='street'?Game.P:EYE.p;this.load(at);this.seats(at);}
      for(const T of Around.buses){
        const p=T.car.root.position,mine=T===Game.T&&mode==='train'||T===Game.veh?.T;
        // Whoever was to take this seat never made it.
        if(T.riders.some(r=>!r.m.visible)){
          const coming=new Set(Peds.a.filter(p=>p.trip?.T===T).map(p=>p.trip.rider));
          for(const r of T.riders)if(!coming.has(r))r.m.visible=true;
        }
        if(['bus','tless'].includes(T.line.kind))riderDetail(T,mine||Math.hypot(p.x-EYE.p.x,p.z-EYE.p.z)<11);
      }
    }
    if(mode==='platform'||mode==='train')for(const S of Sta.map.values())
      if(S===Game.S||S.walk||Game.T&&(Game.T.next===S.st||Game.T.at===S.st))this.platform(S,dt);
    if(mode!=='street'||RoomCrowd.roster.size)return;
    const P=Game.P;
    if((this.shopClock-=dt)<0){
      this.shopClock=rnd(1.8,5);
      const all=this.doors(P);
      if(all.length){const d=pick(all);this.visit(d.out,d.in?[d.in]:[{...d.out,fixed:true,last:true}],this.sidewalk(d.out),Math.random()<.5);}
    }
    if((this.stairClock-=dt)<0){
      this.stairClock=rnd(1.2,3.2);
      const near=(typeof OneStation!=='undefined'&&Live.on?OneStation.entrances():ENTS).filter(e=>Math.abs(e.x-P.x)<62&&Math.abs(e.z-P.z)<62);
      const e=near.length&&pick(near),way=e&&this.stairs(e);
      if(way)this.visit(way.mouth,way.path,this.sidewalk(way.mouth),Math.random()<.5);
    }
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
// On top of the fares, the driver earns $1 to $10 at every stop.
function driverPay(red,random=Math.random){return Math.round((1+Math.floor(random()*10))*100*(red?.75:1));}
