/* drive-physics.js — arcade road-car handling; bikes and SEPTA vehicles keep
   their original controllers. Horizontal velocities are game metres/second;
   engine forces use kg, Nm, gear ratios, and a game-scale speed conversion. */
'use strict';
const RoadDrive = (() => {
  let G=9.81; const SCALE=1.30, RAD=.345;
  const gears=[4.11,2.32,1.55,1.18,1,.85], final=3.45;
  const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  const blend=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
  const approach=(a,b,d)=>a+limit(b-a,-d,d);
  const config=(K={},id='')=>{
    const heavy=!!K.haul||K.L>2.85, sport=K.t==='l'||K.acc>13, awd=['suv','pickup','hyper','lux','stoga','ridge','comet'].includes(K.k||id);
    if(K.road)return {...K.road,idle:850,max:K.max,brk:K.brk,turn:K.turn,gears:K.offroad?[3.0,1.85,1.38,1.08,.88]:gears,final:K.offroad?3.8:3.45};
    if(id==='bmw_m3_f80')return {mass:1620,torque:550,red:7500,idle:850,wb:2.81,radius:.345,drive:'RWD',grip:1.10,max:K.max||36,brk:K.brk||25,turn:K.turn||1.72,gears,final:3.46};
    const mass=heavy?2400:awd?1950:sport?1550:1400;
    return {mass,torque:Math.max(130,(K.acc||8)*mass*.020),red:heavy?4700:sport?7100:6200,idle:heavy?700:850,wb:limit((K.L||2.15)*1.20,2.05,3.8),radius:heavy?.40:RAD,drive:awd?'AWD':(sport||heavy||K.k==='muscle'?'RWD':'FWD'),grip:heavy?.85:sport?1.09:.99,max:K.max||25,brk:K.brk||17,turn:K.turn||1.55,gears:heavy?[4.5,2.5,1.6,1.15,.86,.69]:gears,final:heavy?4.1:final};
  };
  function state(profile,h=0,speed=0,ground=0){
    return {p:profile,h,vx:-Math.sin(h)*speed,vz:-Math.cos(h)*speed,steer:0,yaw:0,gas:0,brake:0,gear:1,rpm:profile.idle,shift:0,slip:0,wspin:0,frontRot:0,rearRot:0,wheelFront:0,wheelRear:0,forward:speed,lateral:0,ax:0,ay:0,y:ground,vy:0,support:ground,grounded:true,airTime:0,landing:0,pitch:0,roll:0,heave:0};
  }
  function step(s,input,mu,slope,dt,health=1){
    const p=s.p, grip=mu*p.grip, ground=s.grounded, hand=!!input.hand;
    s.gas=blend(s.gas,input.gas,8,dt);s.brake=blend(s.brake,input.brake,12,dt);
    s.steer=blend(s.steer,input.steer,input.steer?8:11,dt);
    let fx=-Math.sin(s.h),fz=-Math.cos(s.h),rx=Math.cos(s.h),rz=-Math.sin(s.h);
    let f=s.vx*fx+s.vz*fz,l=s.vx*rx+s.vz*rz,spd=Math.hypot(f,l);
    const burnout=input.gas>.75&&input.brake>.75&&spd<5&&ground;
    const reverse=!burnout&&((s.gear===-1&&!input.gas)||(input.brake>.5&&f<.35&&!input.gas));
    if(reverse)s.gear=-1;else if(s.gear<1)s.gear=1;
    const ratio=()=>s.gear===-1?3.45:p.gears[s.gear-1];
    const drivePedal=reverse?s.brake:s.gas, brakePedal=burnout?1:reverse?s.gas:s.brake;
    const wheelRPM=Math.abs(f)*SCALE/p.radius*60/(Math.PI*2);
    const engineRPM=wheelRPM*ratio()*p.final;
    const launch=drivePedal>0.04? p.idle+(p.red-p.idle)*drivePedal*(1-limit(spd/8,0,1))*.40:p.idle;
    s.shift=Math.max(0,s.shift-dt);
    let target=limit(Math.max(engineRPM,launch)+(s.wspin||0)*650,p.idle,p.red+250);
    if(s.gear>0&&s.shift===0&&!burnout&&ground){
      if(target>p.red*.96&&s.gear<p.gears.length&&spd>5){s.gear++;s.shift=.19;}
      else if(s.gear>1&&engineRPM<p.red*(drivePedal>.45?.43:.32)&&engineRPM*p.gears[s.gear-2]/ratio()<p.red*.91){s.gear--;s.shift=.16;}
    }
    if(!ground&&drivePedal>.1)target=p.idle+(p.red-p.idle)*drivePedal;
    s.rpm=blend(s.rpm,target,12,dt);
    const rev=limit(s.rpm/p.red,0,1.03), curve=limit(.55+.58*Math.sin(Math.PI*limit(rev*.88,0,1))-.35*Math.max(0,(rev-.86)/.2),.38,1.06);
    const rawTorque=p.torque*curve*drivePedal*(s.shift>0?.34:1)*health;
    let force=rawTorque*ratio()*p.final*.88/p.radius, direction=reverse?-1:1;
    const axleLoad=p.drive==='AWD'?.91:p.drive==='RWD'?.57:.52;
    const weightTransfer=limit(s.ax*.023,-.12,.15)*(p.drive==='RWD'?1:p.drive==='FWD'?-1:0);
    const driveGrip=p.mass*G*grip*limit(axleLoad+weightTransfer,.36,.98);
    const lateralUse=limit(Math.abs(l)*.08+Math.abs(s.yaw*f)*.055,0,.79);
    const available=driveGrip*Math.sqrt(1-lateralUse*lateralUse)*(hand?.62:1);
    const over=Math.max(0,force-available)/Math.max(1,driveGrip);
    s.wspin=blend(s.wspin,ground?limit(over+(burnout?1.7:0),0,2.7):drivePedal*.75,ground?12:6,dt);
    const maxF=ground?Math.min(force,available):0;
    const cap=p.max*(input.boost?1.4:1)*(health<=.2?.16:health<.7?.78:1);
    const limitPower=direction>0?limit((cap-Math.max(0,f))/Math.max(1.5,cap*.10),0,1):limit((8+f)/2,0,1);
    // Rolling and aero drag, engine braking, brake force within contact grip.
    if(input.boost&&ground&&f>-1)f+=15*limit((cap-f)/cap*1.6,0,1)*dt;
    const drag=(.23+.0027*spd*spd)+(drivePedal<.08? .43:0);
    let acc=direction*maxF/p.mass/SCALE*1.30*limitPower;
    const before=f;
    if(ground){
      if(!burnout) f+=acc*dt;
      const brakeA=Math.min(p.brk*.72,grip*G/SCALE*1.45)*brakePedal;
      const handA=hand?grip*3.4:0;
      f=approach(f,0,(drag+brakeA+handA)*dt);
      if(burnout)f=approach(f,0,12*dt);
      if(Math.abs(f)>.06||drivePedal>.1)f-=G*limit(slope,-.55,.55)*dt*.82;
      if(drivePedal<.06&&Math.abs(f)<.1)f=0;
    }else{f=approach(f,0,.035*dt);}
    const steerAngle=s.steer*(.55/(1+Math.pow(spd/12,1.45))+.08)*limit(p.turn/1.55,.75,1.2);
    const steerYaw=f*Math.tan(steerAngle)/p.wb*1.12;
    const gripYaw=grip*G/Math.max(4,Math.abs(f))*1.42;
    // Limited steering authority at speed; deliberate handbrake rotation is
    // looser than standard steering, and counter-steering remains effective.
    const maxYaw=ground?Math.min(1.65,gripYaw*(hand?1.55:1.0)):0;
    const targetYaw=ground?limit(steerYaw*(hand?1.5:1),-maxYaw,maxYaw):s.yaw*.94;
    s.yaw=blend(s.yaw,targetYaw,ground?(hand?4.5:7):.8,dt);
    s.vx=fx*f+rx*l;s.vz=fz*f+rz*l;
    s.h+=s.yaw*dt;
    fx=-Math.sin(s.h);fz=-Math.cos(s.h);rx=Math.cos(s.h);rz=-Math.sin(s.h);
    f=s.vx*fx+s.vz*fz;l=s.vx*rx+s.vz*rz;
    const preLat=l;
    if(ground){
      const availableSide=grip*G/SCALE*(hand?.23:(1-.35*limit(s.wspin,0,1)))*1.35;
      l=approach(l,0,Math.min(Math.abs(l)*(hand?1.25:6.5)*dt,availableSide*dt));
      if(!hand&&Math.abs(l)<.09)l=0;
      if(Math.abs(f)<.15&&Math.abs(l)<.16&&!drivePedal)l=0;
    }
    s.vx=fx*f+rx*l;s.vz=fz*f+rz*l;
    s.forward=f;s.lateral=l;s.ax=blend(s.ax,(f-before)/dt,12,dt);s.ay=blend(s.ay,(l-preLat)/dt,9,dt);
    s.slip=blend(s.slip,limit(Math.abs(l)/Math.max(1.4,Math.abs(f))+(hand?Math.abs(s.steer)*.25:0),0,1.5),9,dt);
    const rollSpeed=f,poweredSpeed=f+Math.sign(reverse?-1:1)*s.wspin*(7+spd*.15);
    const rear=hand&&!burnout?rollSpeed*.18:p.drive==='FWD'?rollSpeed:poweredSpeed;
    const front=p.drive==='RWD'?rollSpeed:poweredSpeed;
    s.wheelRear=blend(s.wheelRear,rear,15,dt);s.wheelFront=blend(s.wheelFront,front,15,dt);
    s.frontRot=(s.frontRot+s.wheelFront*dt/p.radius)%(Math.PI*2);s.rearRot=(s.rearRot+s.wheelRear*dt/p.radius)%(Math.PI*2);
    return s;
  }
  // Continuous height integration. The previous road's upward velocity
  // carries through a crest until gravity brings the vehicle back down.
  function vertical(s,surface,dt){
    const old=s.support, oldY=s.y, oldVy=s.vy, fall=oldVy-(typeof Phys==='undefined'?13.5:Phys.g*1.04)*dt, predicted=oldY+fall*dt;
    s.support=surface;s.landing=0;
    if(s.grounded){
      const rate=limit((surface-old)/dt,-22,22);
      if((predicted-surface>.036&&Math.abs(s.forward)>4)||(rate<-4&&Math.abs(s.forward)>5&&predicted>surface+.015)){
        s.grounded=false;s.y=predicted;s.vy=fall;s.airTime=dt;
      }else{s.y=surface;s.vy=blend(oldVy,rate,23,dt);if(Math.abs(rate)<.02)s.vy=blend(s.vy,0,20,dt);s.airTime=0;}
    }else{
      s.airTime+=dt;s.vy=fall;s.y=predicted;
      if(predicted<=surface&&fall<=0||surface>oldY+.15){
        s.landing=Math.max(0,-fall);s.grounded=true;s.y=surface;s.vy=0;s.airTime=0;
        s.heave=limit(-s.landing*.018,-.18,0);
      }
    }
    return s;
  }
  // the open city is faster than the figures in the showroom
  const tune=p=>({...p,torque:p.torque*1.2,max:p.max*1.25});
  function gripAt(P){
    const q=roadAt(P.x,P.z,16), paved=q&&q.d<q.r.w+.5;
    return {paved:!!paved,mu:(paved?1:.61)*(W.weather==='snow'?.44:W.weather==='rain'?.72:1)};
  }
  function sync(v){
    const P=Game.P;
    if(!v.rd||v.rd.lastX!==undefined&&Math.hypot(P.x-v.rd.lastX,P.z-v.rd.lastZ)>8){
      const y=groundY(P.x,P.z,P.y);v.rd=state(tune(config(v.K||VEH.car,v.mot)),v.h,v.v,y);P.y=y;
    }
    const s=v.rd;
    if(s.published!==undefined&&Math.abs(v.v-s.published)>.15){s.vx=-Math.sin(v.h)*v.v;s.vz=-Math.cos(v.h)*v.v;}
    if(Math.abs(v.h-s.h)>.001)s.h=v.h;
    return s;
  }
  function impact(v,s,amount){
    if(amount<3.8||v.t>0)return;
    v.t=.65;Snd.play('hit');if(v.K)Motor.crash(v,amount);
    if(amount>10){Game.shake(limit(amount*.045,.2,.8));Snd.play('boom');if(!Game.save.items.helmet&&amount>17)Game.hurt(4,1);}
  }
  function sweep(v,s,dt){
    const P=Game.P,K=v.K||VEH.car,ox=P.x,oz=P.z;
    let x=ox+s.vx*dt,z=oz+s.vz*dt;
    const fx=-Math.sin(s.h),fz=-Math.cos(s.h),len=Math.max(.75,v.L-.75),spd=Math.hypot(s.vx,s.vz);
    const dx=s.vx*dt,dz=s.vz*dt;
    let hit=false;
    // Use the existing collision system, but sweep in bounded substeps and
    // project velocity against collision normals rather than reversing all motion.
    for(const a of [1,-1]){
      const q={x:x+fx*len*a,z:z+fz*len*a,y:s.y+.35},qx=q.x,qz=q.z;
      const solid=collide(q,K.r);
      const live=s.y-s.support<1.5&&collideLive(q,K.r,s.y,v);
      if(solid||live){hit=true;x+=q.x-qx;z+=q.z-qz;}
    }
    if(Game.wet(x,z)){x=ox;z=oz;hit=true;}
    if(hit){
      const nx=x-ox-dx,nz=z-oz-dz,L=Math.hypot(nx,nz);
      if(L>.001){const ux=nx/L,uz=nz/L,into=s.vx*ux+s.vz*uz;
        if(into<0){const force=-into;s.vx-=into*ux*1.12;s.vz-=into*uz*1.12;s.vx*=.86;s.vz*=.86;impact(v,s,force);}
        else if(Math.hypot(x-ox,z-oz)<.025&&spd>1){s.vx*=.68;s.vz*=.68;}
      }else {s.vx*=.65;s.vz*=.65;}
    }
    P.x=x;P.z=z;
    const surface=groundY(x,z,s.y);
    vertical(s,surface,dt);P.y=s.y;
    if(s.landing>5){Game.shake(limit(s.landing*.035,.12,.6));Snd.play('step');if(s.landing>12)impact(v,s,s.landing*.8);}
    v.t=Math.max(0,v.t-dt);
  }
  function draw(v,s,dt){
    const P=Game.P,K=v.K||VEH.car,c=W.cam,fx=-Math.sin(s.h),fz=-Math.cos(s.h),rx=Math.cos(s.h),rz=-Math.sin(s.h);
    const slope=s.grounded?Math.atan2(groundY(P.x+fx*1.3,P.z+fz*1.3,s.y)-groundY(P.x-fx*1.3,P.z-fz*1.3,s.y),2.6):s.pitch*.72;
    const cross=s.grounded?Math.atan2(groundY(P.x+rx*.8,P.z+rz*.8,s.y)-groundY(P.x-rx*.8,P.z-rz*.8,s.y),1.6):0;
    s.pitch=blend(s.pitch,slope+limit(s.ax*.012,-.11,.11),s.grounded?10:2.5,dt);
    s.roll=blend(s.roll,cross+limit(-s.ay*.014,-.18,.18),7,dt);s.heave=blend(s.heave,0,8,dt);
    v.h=s.h;v.st=s.steer;v.sl=Math.tan(s.pitch);v.v=s.vx*fx+s.vz*fz;v.d=(v.d||0)+v.v*dt;
    v.rpm=s.rpm;v.gear=s.gear;v.wheelspin=s.wspin;v.airborne=!s.grounded;s.published=v.v;s.lastX=P.x;s.lastZ=P.z;
    v.m.position.set(P.x,P.y+.05+s.heave,P.z);v.m.rotation.set(s.pitch,v.h,s.roll,'YXZ');
    v.c.visible=!Game.save.chase;v.m.visible=!!Game.save.chase;
    if(v.m.userData.roadWheels)for(const w of v.m.userData.roadWheels){w.pivot.rotation.y=w.front?s.steer*.5/(1+Math.abs(v.v)/20):0;w.spin.rotation.x=-(w.front?s.frontRot:s.rearRot);}
    P.look=limit((P.look||0)-Inp.dx*.0022*Game.save.sens,-2.2,2.2);
    P.pitch=limit(P.pitch-Inp.dy*.002*Game.save.sens,-.7,.6);
    if(Math.abs(v.v)>3)P.look=blend(P.look,0,.8,dt);
    P.yaw=v.h+P.look;
    Game.sh=Math.max(0,Game.sh-dt*1.6);const j=Game.sh*Game.sh*.4;
    if(Game.save.chase){
      const big=Math.max(0,v.L-2.4),D=6.6+big*2.6,H=2.7+big*1.5,a=v.h+P.look*1.2,tx=P.x+Math.sin(a)*D,tz=P.z+Math.cos(a)*D;
      let k=1;for(;k>.25;k-=.12)if(!solidAt(P.x+(tx-P.x)*k,P.z+(tz-P.z)*k,.3))break;
      const cx=P.x+(tx-P.x)*k,cz=P.z+(tz-P.z)*k;
      c.position.set(blend(c.position.x,cx,9,dt),Math.max(blend(c.position.y,P.y+H,6,dt),groundY(c.position.x,c.position.z,P.y+2)+.7),blend(c.position.z,cz,9,dt));
      if(c.position.distanceTo(V3(P.x,P.y,P.z))>18)c.position.set(cx,P.y+H,cz);
      c.lookAt(P.x+fx*3,P.y+1.1,P.z+fz*3);
    }else{
      const seat=K.offroad?0:.38;c.position.set(P.x-rx*seat-fx*.1,P.y+K.eye+s.heave,P.z-rz*seat-fz*.1);
      c.rotation.set(P.pitch+s.pitch+rnd(-j,j)*.2,P.yaw+rnd(-j,j)*.2,s.roll,'YXZ');
      v.c.rotation.set(-P.pitch,-P.look,0);
    }
    c.fov=blend(c.fov,70+limit(Math.abs(v.v)/s.p.max,0,1)*14,4,dt);c.updateProjectionMatrix();
    Snd.train(.06+Math.min(1,Math.abs(v.v)/s.p.max)*.35,0,true);
    if(Snd.ctx&&Snd.motor){const t=Snd.ctx.currentTime;Snd.motor.o.frequency.setTargetAtTime(s.rpm/60*(s.p.drive==='RWD'?3:2),t,.055);Snd.motor.g.gain.setTargetAtTime(.022+s.gas*.045,t,.08);}
    if(Inp.k.has('h')&&!(v.hn>0)){v.hn=.5;Snd.play('honk');}v.hn=(v.hn||0)-dt;
    s.fxT=(s.fxT||0)-dt;
    if(s.grounded&&(s.wspin>.24||s.slip>.26||!s.paved&&Math.abs(v.v)>9)&&s.fxT<=0){
      s.fxT=.09;const col=s.paved?'#b3b1b0':'#9f8d76';
      for(const k of [-1,1])FX8.emit(2,V3(P.x-fx*1.25+rx*k*.78,P.y+.16,P.z-fz*1.25+rz*k*.78),{k:1,c:col,life:.8,s:.18+limit(s.wspin,.0,1)*.10,sp:.7,g:-.3});
      if(s.paved&&(s.slip>.33||s.wspin>.4)&&!(s.squeal>0)){Snd.nz(.20,2100,{v:.10+limit(s.slip+s.wspin,0,1)*.07,to:1300,q:2});s.squeal=.20;}
    }
    s.squeal=(s.squeal||0)-dt;
    const cabin=v.c.userData.f80;
    if(cabin){cabin.needles[0].rotation.z=-2.35+limit(Math.abs(v.v)/s.p.max,0,1)*4.7;cabin.needles[1].rotation.z=-2.35+limit(s.rpm/s.p.red,0,1)*4.7;}
  }
  function update(v,dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    const s=sync(v),P=Game.P,I=Inp.k,stick=Inp.stick;
    const gas=limit((I.has('w')||I.has('arrowup')?1:0)+Math.max(0,-stick.y),0,1);
    const brake=limit((I.has('s')||I.has('arrowdown')?1:0)+Math.max(0,stick.y),0,1);
    const steer=limit((I.has('a')||I.has('arrowleft')?1:0)-(I.has('d')||I.has('arrowright')?1:0)-stick.x,-1,1);
    if(typeof Phys!=='undefined')G=9.81*Phys.k;
    if(v.nos===undefined)v.nos=1;
    const boost=v.nos>0&&!v.nosOut&&(I.has('shift')||I.has('x'))&&gas>.1;v.nos=limit(v.nos+(boost?-dt/4:dt/9),0,1);if(v.nos<=0)v.nosOut=1;else if(v.nos>.25)v.nosOut=0;v.boosting=boost;
    const surface=gripAt(P);s.paved=surface.paved;
    const health=v.hp<=0?.17:v.hp<30?.63:1;
    const h=Math.min(dt,.12), n=Math.max(1,Math.ceil(h/(1/75))),d=h/n;
    for(let i=0;i<n;i++){step(s,{gas,brake,steer,hand:I.has(' '),boost},surface.mu*(v.K?.offroad&&!surface.paved?1.35:1),Math.tan(s.pitch),d,health);sweep(v,s,d);}
    draw(v,s,h);
  }
  return {config,state,step,vertical,update,sync};
})();

