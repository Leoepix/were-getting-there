// Run in a fresh rig page with ./j -f street-physics.js
const check = (ok,label) => { if (!ok) throw Error(label); };
Game.hold=true;
if (Game.mode==='title') Game.begin(false);
for (let i=0;i<90 && (!Game.space || UI.fading);i++) await new Promise(r=>setTimeout(r,100));
$('io')?.click();
if(Talk.on) Talk.end(1);
UI.card(null); Game.noSave=1;
const P=Game.P;
check(Game.playing(),'begin game');
sb().god=1; sb().cops=0;
// Find a reasonably level patch of open ground in the starting area.
let point;
for(let i=-40;i<=40 && !point;i+=4) for(let j=-40;j<=40;j+=4) {
  const x=P.x+i,z=P.z+j,y=groundY(x,z);
  if(Game.wet(x,z) || Wreck.near(x,z,5).length || Math.abs(y-groundY(x,z-4))>.1 || Math.abs(y-groundY(x,z+4))>.1) continue;
  point={x,y,z}; break;
}
check(point,'test road');
const {x,y,z}=point;
// Check the models used for the work trucks and venue displays.
function checkParked(place,u,v,yaw,key) {
  const p=L2W(place,u,v), shape=Coachwork.shapes.get(key);
  const o=Wreck.near(p.x,p.z,.1).find(c=>c.vehicle?.k===key && Math.hypot(c.x-p.x,c.z-p.z)<.01);
  check(o && o.w===shape.w && o.d===shape.L && Math.abs(o.s-Math.sin(place.ry+yaw))<.001,'parked '+key);
  check(Contact.parked({x:p.x+o.s*(o.d-.05),z:p.z+o.c*(o.d-.05),y:o.vehicle.y},.34,o),'end '+key);
}
for(const d of Object.values(SHIFTS)) checkParked(d.P,2.9,-4.4,Math.PI/2,MOTORS[d.mot].k);
checkParked(venue('bowl').P,-9.2,-2.6,0,'wagon');
checkParked(venue('bowl').P,-4.2,-2.5,Math.PI,'minivan');
const jam=JAMS[0];
Jam.stream({x:jam.x+30,z:jam.z});
check(jam.o.length===12 && new Set(jam.o.map(o=>o.vehicle.k)).size>1,'jam models');
check(jam.o.some(o=>Math.abs(o.s-Math.sin(jam.a))>.08 || Math.abs(o.c-Math.cos(jam.a))>.08),'jam yaw');
for(const o of jam.o) {
  const s=Coachwork.shapes.get(o.vehicle.k);
  check(o.w===s.w && o.d===s.L && Number.isFinite(o.vehicle.y),'jam bounds');
}
Jam.stream(point);
for(const [vehicle,m] of [[MOTORS.wiss.k,cjCar()],['flatbed',flatbed()]]) {
  const runner=new Runner([{x,z},{x,z:z+15}],m,{vehicle});
  runner.update(1/60,5);
  const L=Contact.profile(vehicle).L;
  for(const side of [-1,1]) check(collideLive({x,z:runner.z+side*(L-.05)},.34,y),'runner bumper '+vehicle);
  check(Contact.floor(x,runner.z+L*.72,y+4)>y+.55,'runner top '+vehicle);
  if(vehicle==='flatbed') {
    const top=()=>Contact.floor(x+.48,runner.z-.1,y+4);
    check(top()>y+1.4,'bike mounted');
    runner.m.userData.b[0].visible=false;
    check(top()<y+1,'bike gone');
  }
  runner.kill();
  check(!Contact.runners.size,'runner removed');
}
Game.save.chase=true;
Drive.on('car',x,z,0,{mot:'commuter',hush:1});
const car=Game.veh;
check(car.c.userData.realisticCabin && car.c.userData.radioAnchor && car.c.userData.needles.length===2,'live dashboard');
const idleNeedle=car.c.userData.needles[0].rotation.z;
car.v=9;
Drive.update(.016);
check(Number.isFinite(car.c.userData.needles[0].rotation.z) &&
      car.c.userData.needles[0].rotation.z!==idleNeedle,'speedometer responds');
car.v=0;
Object.assign(P,{x,y,z,yaw:0});
Drive.off(1);
for(let i=0;i<20;i++) streamNear(point);
const slot=SHARES.find(c=>c.x===x && c.z===z && !c.taken);
check(slot?.o?.vehicle?.k==='sedan','parked share');
Object.assign(P,{x,y:groundY(x,z-3,y),z:z-3,yaw:Math.PI,pitch:0,kx:0,kz:0,vy:0});
const move=n=>{ for(let i=0;i<n;i++){ Game.move(1/60); Inp.t.clear(); }};
Inp.k.add('w'); move(18); Inp.k.clear(); move(24);
check(P.z<z-2 && P.y<y+.22,'solid bumper');
Inp.t.add(' '); Inp.k.add('w'); move(28); Inp.k.clear(); move(50);
check(P.y>y+.42 && P.vy===0,'land on hood '+[P.y-y,P.z-z]);
Inp.t.add(' '); Inp.k.add('w'); move(18); Inp.k.clear(); move(55);
check(P.y>y+1.22 && P.vy===0,'land on roof '+[P.y-y,P.z-z]);
const height=P.y;
move(20);
check(Math.abs(height-P.y)<.01,'stay on roof');
Inp.k.add('d'); move(38); Inp.k.clear(); move(55);
check(P.y<y+.2,'fall off roof');
const body=Folk.body(LOOKS[0],'test',x+3,y,z,0,V3(0,.1,-1),3,{cut:'leftArm'});
Impact.hit(x+3,y,z,'leftArm',150,V3(0,.1,-1));
for(let i=0;i<90;i++){ Phys.tick(1/60); Impact.tick(1/60); }
check(body.P.length===15 && body.P.every(p=>Number.isFinite(p.y)) && body.cut==='leftArm','independent joints');
check(Impact.stains.count && Impact.drops.some(p=>p.down),'landed drops');
Wreck.hurt(slot.o,500,V3(x,y,z));
for(let i=0;i<150;i++){ Phys.tick(1/60); Boom.tick(1/60); }
const wreck=Phys.a.find(b=>b.wreck==='sedan');
check(slot.taken && wreck && wreck.m.geometry!==CGEO.sedan[0],'burnt vehicle shell');
const start=FX8.at;
wreck.tick(wreck,1,0);
check(FX8.at!==start,'smoking wreck');
Game.draw();
const st=STOPS.find(s=>!s.curb && !s.twin && !s.closed && !s.under);
Game.toPlatform(st);
const [a,b]=platEnds(st);
Object.assign(P,{x:PLAT.w-1,z:0,y:Game.S.ph+1,kx:0,kz:0,vy:-5});
move(30);
check(P.y===Game.S.ph && P.vy===0,'station landing');
P.z=100; move(1); check(P.z<a,'positive end');
P.z=-100; move(1); check(P.z>-b,'negative end');
Game.draw();
return 'Passed displays, work trucks, jam, moving missions, street jump, hood and roof, fall, dashboard, ragdoll, impact, wreck and station landing';
