/* Local police perception. Only a report or a live sighting moves the search point.
   World headings run from +Z towards +X, including on the rotating minimap. */
const Dispatch = {
  distance(a,b) { return Math.hypot(a.x-b.x,a.z-b.z); },
  report(P) {
    this.last = {x:P.x,z:P.z};
    this.contact = 0;
    this.zap = null;
    this.attempt = 0;
    this.nextShot = 0;
    this.stage = 0;
  },
  /* They saw you shoot. Until the chase is over there are no warnings and no Taser: whoever sees you fires, at one star as at five. */
  hot: false,
  open() { if (this.hot) return; this.hot = true; if (Heat.n) this.shout('Shots fired! Take them down!'); },
  reset() {
    this.report(Game.P); this.hot = false;
    for (const o of Law.a) { o.retired = true; o.los = false; }
  },
  // Parked cars are in COL. A stopped patrol vehicle is a live oriented box.
  blocked(x,z,self) {
    const b = solidAt(x,z,-.06);
    if (b && !['near','share','prop'].includes(b.tag)) return true;
    for (const c of Heat.cops) {
      if (c === self || c.bye || Math.abs(c.v)>1 || Math.abs(c.x-x)>3 || Math.abs(c.z-z)>3) continue;
      const dx=x-c.x, dz=z-c.z, s=Math.sin(c.a), k=Math.cos(c.a);
      if (Math.abs(dx*k-dz*s)<(c.swat?1.2:.96) && Math.abs(dx*s+dz*k)<(c.swat?2.95:2.3)) return true;
    }
    return false;
  },
  reach(u,a,max) {
    const dx=Math.sin(a), dz=Math.cos(a);
    for(let r=.5;r<=max;r+=.75)
      if(this.blocked(u.x+dx*r,u.z+dz*r,u)) return r;
    return max;
  },
  senses(u,P,foot,dt) {
    const range=(foot?34:46)*Panic.sight(), half=foot ? .84 : .65;
    // Cache the visible fan at 7 Hz. Always check the exact ray for narrow obstacles.
    u.refresh=(u.refresh||0)-dt;
    if(u.refresh<=0 || !u.fan) {
      u.refresh=.14;
      u.fan=[];
      for(let i=-10;i<=10;i++) {
        const a=u.a+half*i/10, r=this.reach(u,a,range);
        u.fan.push([Math.sin(a)*r,Math.cos(a)*r]);
      }
    }
    const a=Math.atan2(P.x-u.x,P.z-u.z), d=this.distance(u,P);
    return d<=range && Math.abs(angDiff(u.a,a))<=half &&
      Math.abs(P.y-u.y)<5 && this.reach(u,a,d)>=d;
  },
  observe(dt,P) {
    let seen=false;
    for(const c of Heat.cops) {
      c.eye=!c.bye && !c.dead && !c.men && this.senses(c,P,false,dt);
      if(c.eye) seen=true;
    }
    for(const o of Law.a) {
      o.los=!o.retired && this.senses(o,P,true,dt);
      if(o.los) seen=true;
    }
    if(seen) { this.last.x=P.x; this.last.z=P.z; }
    return seen;
  },
  map(g,k,d) {
    if(!Heat.n || Game.mode!=='street') return;
    g.save();
    g.globalAlpha=1; g.setLineDash([]);
    const size=d/k;
    const unit=(u,foot)=>{
      if(u.bye || u.dead || u.retired) return;
      const spotted=foot?u.los:u.eye;
      g.save();g.translate(u.x,u.z);
      g.strokeStyle=spotted?'#ff5265':'#ffce69'; g.lineWidth=1.4*size;
      if(u.fan && (foot || !u.men)) {
        g.beginPath();g.moveTo(0,0);
        for(const p of u.fan) g.lineTo(...p);
        g.closePath();g.fillStyle=spotted?'#ff304d66':'#ffc54f44';g.fill();g.stroke();
      }
      g.rotate(-u.a);g.scale(size,size);
      g.lineWidth=1.6;g.strokeStyle='#fff';g.fillStyle=spotted?'#d72543':'#1564c4';
      g.beginPath();
      if(foot) g.arc(0,0,3.2,0,TAU);
      else {g.moveTo(0,7);g.lineTo(-5,-5);g.lineTo(5,-5);g.closePath();}
      g.fill();g.stroke();g.restore();
    };
    Heat.cops.forEach(c=>unit(c,false)); Law.a.forEach(o=>unit(o,true));
    g.restore();
  },
  shout(text) {
    UI.toast('Police',text,2);
    Snd.say(text,{rate:1.12,pitch:.86,cut:false});
  },
  // Shared timing stops backup units skipping warnings or stacking stuns.
  escalate(dt,P,quiet) {
    const eyes=Law.a.filter(o=>o.los && !o.retired).sort((a,b)=>this.distance(a,P)-this.distance(b,P));
    const first=eyes[0];
    this.nextShot-=dt;
    if(quiet || !first) {
      this.zap=null;
      if(Heat.t>2 && this.stage) this.report(this.last);
      return;
    }
    this.contact+=dt;
    if(this.hot) { this.zap=null; this.stage=5; return; }
    if(!this.stage) { this.stage=1; this.shout(Game.veh?'Pull over!':'Police! Stop running!'); }
    if(this.stage===1 && this.contact>=3) {
      this.stage=2; this.shout(Game.veh?'Stop the vehicle!':'Stop resisting! Hands up!');
    }
    if(this.stage===2 && this.contact>=6 && !Game.veh && this.distance(first,P)<=10) {
      this.stage=3; this.shout('Taser! Taser!');
    }
    if(this.stage===3 && !Game.veh && this.distance(first,P)<=10) {
      if(!this.zap) this.zap={o:first,x:P.x,z:P.z,t:.95};
      const z=this.zap;
      if(!eyes.includes(z.o) || this.distance(z.o,P)>10) this.zap=null;
      else if((z.t-=dt)<=0) {
        this.stage=4; this.attempt=this.contact; this.zap=null;
        const origin=V3(z.o.x,z.o.y+1.2,z.o.z);
        const aim=V3(z.x,P.y+1,z.z).sub(origin);
        Law.tracer(origin,aim.clone().normalize(),aim.length());
        Snd.tone(145,.22,{type:'sawtooth',v:.09});
        if(this.distance(z,P)<1.45 && !(Game.inv>0)) {
          Game.slow=Math.max(Game.slow,1.65); Game.shake(.35);
          UI.toast('Tased','Movement slowed briefly.',1.6);
        }
      }
    } else this.zap=null;
    if(this.stage===4 && Heat.n>=2 && this.contact-this.attempt>=3) {
      this.stage=5; this.shout('Last warning! Stop now!');
    }
  },
  armed() { return this.hot && Heat.n>0 || Heat.n>=2 && this.stage===5 && this.contact-this.attempt>=5; },
  // Find a shielded point on the far side of a vehicle and a clear end to peek from.
  cover(o,P) {
    const candidates=Heat.cops.filter(c=>c.men && !c.dead && !c.bye && Math.abs(c.v)<1);
    for(let i=0;i<12;i++) {
      const a=i*TAU/12, b=solidAt(o.x+Math.sin(a)*4,o.z+Math.cos(a)*4);
      if(b?.tag==='car' && !candidates.includes(b)) candidates.push(b);
    }
    for(const c of candidates) {
      if(Law.a.some(other=>other.cover?.car===c) || this.distance(o,c)>15) continue;
      const s=c.s??Math.sin(c.a), k=c.c??Math.cos(c.a);
      const w=c.w??(c.swat?1.2:.96), h=c.d??(c.swat?2.95:2.3), dx=P.x-c.x,dz=P.z-c.z;
      const side=Math.abs(dx*k-dz*s)/w>Math.abs(dx*s+dz*k)/h;
      const nx=side?k:s,nz=side?-s:k;
      const offset=(dx*nx+dz*nz>0?-1:1)*((side?w:h)+.64);
      const point=t=>({x:c.x+nx*offset-nz*t,z:c.z+nz*offset+nx*t});
      const hide=point(0);
      if(this.blocked(hide.x,hide.z) || isWater(hide.x,hide.z)) continue;
      if(this.reach(hide,Math.atan2(P.x-hide.x,P.z-hide.z),this.distance(hide,P))>=this.distance(hide,P)) continue;
      const preferred=Math.sign((o.z-c.z)*nx-(o.x-c.x)*nz)||o.side;
      for(const sign of [preferred,-preferred]) {
        const peek=point(sign*((side?h:w)+2.1));
        // Walk around the near corner first, then move along the sheltered face.
        const near={x:peek.x-2*nx*offset,z:peek.z-2*nz*offset};
        if(this.blocked(near.x,near.z) || isWater(near.x,near.z)) continue;
        if(!this.blocked(peek.x,peek.z) && !isWater(peek.x,peek.z) &&
           this.reach(peek,Math.atan2(P.x-peek.x,P.z-peek.z),this.distance(peek,P))>=this.distance(peek,P))
          return {hide,peek,path:[near,peek,hide],t:0,travel:0,car:c};
      }
    }
  }
};
