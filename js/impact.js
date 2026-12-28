/* The simulation uses the same rest mesh, limb labels and joint heights
   as the walking player. All disconnected pieces stay in one draw call. */
'use strict';
const Impact = {
  // A bounded pool of drops. They land on the same terrain as loose debris,
  // flatten into a mark and fade by shrinking. The sandbox can turn them off.
  drops: [],
  // Crumple a private copy of the original shell, char the paint, smash
  // the lights and collapse the front tyres. Never deform the shared kit.
  wreck(M,x,y,z,a,v) {
    const shape=Coachwork.shapes.get(M.k), src=KIT.m[(M.ride?'ride_':'car_')+M.k];
    const g=fuse([{m:src,col:carCol}],{shared:false});
    const {position:p,color:col,glow}=g.attributes;
    const L=shape.L, W=shape.w, H=shape.H;
    for(let i=0;i<p.count;i++) {
      const X=p.getX(i), Y=p.getY(i), Z=p.getZ(i);
      const nose=clamp(-Z/L*2-.9), roof=clamp(Y/H*2-1), wrinkle=Math.sin(9*Z+X*7)*Math.cos(Y*13-X*3);
      p.setXYZ(i,X*(1-.125*roof+.06*nose*wrinkle),
        Math.max(.015,Y*(1-.28*roof-.19*nose)+.13*nose*wrinkle), Z+.27*nose+.11*roof*wrinkle);
      const ash=clamp(.43+.22*wrinkle-.19*nose-.17*roof,.08,.68);
      col.setXYZ(i,ash*.15,ash*.117,ash*.095);
      glow.setX(i,0);
    }
    g.computeVertexNormals();
    const m=new T3.Mesh(g,MAT.shiny);
    m.castShadow=m.receiveShadow=true;
    const detail=new GB();
    for(const side of [-1,1]) {
      detail.rod(V3(side*W*.65,.3,-.8*L),V3(side*W,.35,-L),.038,'#55473b');
      detail.box(side*W*.5,.46,-L*.86,W*.83,.21,L*.23,'#2f2722',{rz:side*.32,rx:-.34});
      detail.box(side*W*.36,.61,-L*.73,W*.42,.056,.13,'#943516');
    }
    m.add(detail.mesh());
    const wreck=Phys.piece(m,x,y+.45,z,{
      wreck:M.k,width:W,length:L, vx:Math.sin(a)*v*.5+rnd(-2,2),vz:Math.cos(a)*v*.5+rnd(-2,2),vy:rnd(5,8),
      wx:rnd(-3,3),wz:rnd(-3,3),wy:rnd(-2,2),ry:a+Math.PI,r:W,h:0,w:9,up:H*.76,side:Math.PI,bounce:.22,fric:3.4,life:75,
      tick(b,dt,d) {
        b.sm=(b.sm||0)-dt;
        if(b.sm>0 || b.t>54 || d>100) return;
        b.sm=.105+.22*b.t/54;
        const hood=V3(0,.68,-L*.67).applyQuaternion(b.m.quaternion).add(b.m.position);
        hood.y=Math.max(b.y+.55,hood.y);
        const fade=1-b.t/58;
        FX8.emit(2,hood,{k:1,c:b.t<18?'#232122':'#595654',sp:.41,v:V3(.15,.82,-.12),life:3.9,s:.45+.65*fade,g:-.58,r:.35});
        if(b.t<17) FX8.emit(4,hood,{c:'#ff7628',sp:.86,life:.54,s:.33,g:-3,r:.51});
      }
    });
    for(const side of [-1,1]) {
      const rim=new GB();
      rim.add('cyl24',0,0,0,.312,.22,.312,'#151415',{rz:Math.PI/2});
      rim.add('cyl',0,0,0,.19,.231,.19,'#554f48',{rz:Math.PI/2});
      Phys.piece(rim.mesh(),x+side*W,y+.6,z,{vx:rnd(-6,6),vy:rnd(4,8),vz:rnd(-6,6),wx:rnd(-9,9),r:.31,h:.3,w:.6,bounce:.52,fric:1.45});
    }
    return wreck;
  },
  hit(x,y,z,part,dmg,d) {
    if(!sb().blood || dmg<=0) return;
    const height = part==='head'?1.63:/legs|Leg/.test(part)?.55:1.24;
    const n = Math.min(24,Math.ceil(3+dmg*.14));
    for(let i=0;i<n;i++) {
      const f=rnd(.25,2.4);
      this.drops.push({x,y:y+height,z,vx:d.x*f+rnd(-1,1),vy:rnd(-.4,1.7),vz:d.z*f+rnd(-1,1),size:rnd(.015,.043),life:rnd(9,19)});
    }
    if(this.drops.length>192) this.drops.splice(0,this.drops.length-192);
  },
  tick(dt) {
    if(!sb().blood) {
      this.drops.length=0;
      for(let i=Phys.a.length-1;i>=0;i--) {
        const b=Phys.a[i];
        if(b.P && b.cut) Phys.gone(b);
      }
    }
    if(!this.drops.length && !this.stains) return;
    if(!this.stains) {
      const g = new GB(); g.add('ico0',0,0,0,1,1,1,'#941421');
      this.stains = new T3.InstancedMesh(g.geo(),MAT.soft,192);
      this.stains.frustumCulled=false;
      W.city.add(this.stains);
    }
    let n=0;
    for(const p of this.drops) {
      p.life-=dt;
      if(p.life<=0 || Math.hypot(p.x-Game.P.x,p.z-Game.P.z)>95) continue;
      if(!p.down) {
        Phys.fall(p,dt); p.x+=p.vx*dt; p.z+=p.vz*dt;
        const y=groundY(p.x,p.z,p.y+.26);
        if(p.y<=y+.035) { p.y=y+.035; p.down=true; }
      }
      const r=p.size*Math.min(1,p.life);
      this.stains.setMatrixAt(n,p.down?_m.makeScale(r*2,.009,r*1.7).setPosition(p.x,p.y,p.z):_m.makeScale(r,r*1.25,r).setPosition(p.x,p.y,p.z));
      this.drops[n++]=p;
    }
    this.drops.length=this.stains.count=n;
    this.stains.instanceMatrix.needsUpdate=true;
  },
  cut(part,dmg,d,yaw) {
    if(!sb().blood || dmg<80) return;
    if(part==='head' || /^(left|right)(Arm|Leg)$/.test(part)) return part;
    const side=d.x*Math.cos(yaw)-d.z*Math.sin(yaw)>0?'left':'right';
    return side+(part==='legs'?'Leg':'Arm');
  },
  // Set up a rigid torso and independently hinged arms and legs. Constraints
  // crossing a separated joint are omitted, both pieces still obey gravity.
  body(m,rest,x,y,z,yaw,d,force,o) {
    const cut=sb().blood && o.cut, h=Phys.STEP, c=Math.cos(yaw), s=Math.sin(yaw);
    const P=[], links=[], bones=[];
    function joint(a,b,r,key) {
      const off=key && key===cut, speed=force*(.48+.43*b);
      const X=x+c*a, Y=y+b, Z=z-s*a;
      P.push({x:X,y:Y,z:Z,a,b,r,
        px:X-h*(d.x*speed+rnd(-.35,.35)+(off?Math.sign(a)*c*3:0)),
        py:Y-h*(Math.max(0,d.y*force)+(o.up||.6)+(off?2:0)),
        pz:Z-h*(d.z*speed+rnd(-.35,.35)-(off?Math.sign(a)*s*3:0))});
      return P.length-1;
    }
    const link=(a,b,min=0)=>{
      const A=P[a], B=P[b];
      links.push({A,B,len:min||Math.hypot(A.a-B.a,A.b-B.b),min});
    };
    joint(0,JOINT.hip,.16); joint(0,JOINT.sh,.16); joint(0,1.625,.155,'head');
    const torso=[0,1], limbs=[];
    for (const [side,name] of [[1,'left'],[-1,'right']]) {
      for(const arm of [true,false]) {
        const a=side*(arm?.226:.094), key=name+(arm?'Arm':'Leg');
        const A=joint(a,arm?JOINT.sh:JOINT.hip,.1,key);
        const B=joint(a,arm?JOINT.el:JOINT.knee,.085,key);
        const C=joint(a,arm?.865:.089,.083,key);
        if(key!==cut) torso.push(A);
        link(A,B); link(B,C); link(A,C,arm?.21:.38);
        limbs.push({A,B,C,key});
      }
    }
    for(let i=0;i<torso.length;i++) for(let j=0;j<i;j++) link(torso[i],torso[j]);
    if(cut!=='head') { link(1,2); link(0,2,.59); }
    const region=new Uint8Array(rest.p.length/3);
    for(let i=0;i<region.length;i++) {
      const a=3*i, k=rest.l[a], Y=rest.p[a+1], limb=(k<0?2:0)+(Math.abs(k)>1.5?0:1);
      region[i]=k?2+2*limb+(Y<P[limbs[limb].B].b?1:0):Y>1.485?1:0;
    }
    if(cut) {
      // Never stretch a triangle between two disconnected sets of joints.
      const part=limbs.findIndex(l=>l.key===cut), detached=i=>part<0?region[i]===1:(region[i]>>1)===part+1;
      const I=m.geometry.index.array, keep=[];
      for(let j=0;j<I.length;j+=3) if(detached(I[j])===detached(I[j+1]) && detached(I[j])===detached(I[j+2])) keep.push(I[j],I[j+1],I[j+2]);
      m.geometry.setIndex(keep);
      const g=new GB(); g.sph(0,0,0,part<0?.095:.076,'#7c1522');
      for (const id of part<0?[1,2]:[part%2?0:1,limbs[part].A]) {
        const cap=g.mesh(MAT.soft,false); cap.userData.point=id; m.add(cap);
      }
    }
    for(let i=0;i<10;i++) bones.push(new T3.Matrix4());
    const b=Phys.add({m,rest,P,links,limbs,bones,region,w:1,life:26,sp:9,...o,cut});
    this.draw(b);
    return b;
  },
  step(b,h) {
    let speed=0;
    for(const p of b.P) {
      const vx=(p.x-p.px)*.995, vy=(p.y-p.py)*.995, vz=(p.z-p.pz)*.995;
      p.px=p.x; p.py=p.y; p.pz=p.z;
      p.x+=vx; p.y+=vy-Phys.g*h*h; p.z+=vz;
      collide(p,p.r);
      p.floor=groundY(p.x,p.z,p.y+.25)+p.r;
    }
    for(let i=0;i<5;i++) {
      for(const {A,B,len,min} of b.links) {
        const x=B.x-A.x,y=B.y-A.y,z=B.z-A.z,l=Math.hypot(x,y,z);
        if(l<1e-6 || min && l>=min) continue;
        const k=(l-len)/l*.5;
        A.x+=k*x; A.y+=k*y; A.z+=k*z; B.x-=k*x; B.y-=k*y; B.z-=k*z;
      }
      for(const p of b.P) p.y=Math.max(p.y,p.floor);
    }
    for(const p of b.P) {
      if(p.y<=p.floor+.001) {
        p.px+=(p.x-p.px)*.27; p.pz+=(p.z-p.pz)*.27;
        p.py=p.y-Math.max(0,p.py-p.y)*.10;
      }
      speed+=Math.hypot(p.x-p.px,p.y-p.py,p.z-p.pz);
    }
    b.sp=speed/b.P.length/h;
    b.idle=b.sp<.10?b.idle+h:0;
    if(b.idle>.6) b.zz=1;
  },
  draw(b) {
    const {P,bones,limbs,rest,region}=b, pelvis=P[0], shoulder=P[1];
    const delta=(a,b)=>V3(a.x-b.x,a.y-b.y,a.z-b.z);
    const up=delta(shoulder,pelvis).normalize();
    const across=/Arm/.test(b.cut)?delta(P[6],P[12]):delta(P[3],P[9]);
    const forward=across.cross(up).normalize(), right=V3().crossVectors(up,forward).normalize();
    const basis=new T3.Matrix4().makeBasis(right,up,forward);
    const place=(index,point,rot)=>{
      const e=bones[index].copy(rot).elements;
      e[12]=point.x-e[0]*point.a-e[4]*point.b;
      e[13]=point.y-e[1]*point.a-e[5]*point.b;
      e[14]=point.z-e[2]*point.a-e[6]*point.b;
    };
    place(0,pelvis,basis); place(1,P[2],basis);
    const down=up.negate(), q=new T3.Quaternion(), rot=new T3.Matrix4();
    limbs.forEach(({A,B,C},j)=>{
      for(let i=0;i<2;i++) {
        const a=P[i?B:A], end=P[i?C:B];
        q.setFromUnitVectors(down,delta(end,a).normalize());
        place(2+j*2+i,a,rot.makeRotationFromQuaternion(q).multiply(basis));
      }
    });
    const {position,normal}=b.m.geometry.attributes;
    const v=V3();
    for(let i=0;i<region.length;i++) {
      const matrix=bones[region[i]];
      v.fromArray(rest.p,i*3).applyMatrix4(matrix).toArray(position.array,i*3);
      v.fromArray(rest.n,i*3).transformDirection(matrix).toArray(normal.array,i*3);
    }
    for(const cap of b.m.children) cap.position.copy(P[cap.userData.point]);
    position.needsUpdate=normal.needsUpdate=true;
  }
};
